import { createClient } from '@supabase/supabase-js';
import { computePrintOrderCost, parseSelectedPageCount } from './lib/printPricing.js';
import {
  buildFrozenCheckoutSnapshot,
  isTrustedCheckoutRequest,
  parseRecipeObject,
  resolveLockedPaymentDetails,
  serializeRecipeForTable,
} from './lib/checkoutSecurity.js';
import { enforceRateLimit } from './lib/rateLimit.js';

const BUILD_VERSION = 'phonepe-v2-hardened-2026-12-07';

function isMobileUserAgent(ua = '') {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);
}

/**
 * Mobile: block desktop-style UPI QR only — keep INTENT/COLLECT and all apps.
 * Do NOT use enabledPaymentModes on mobile; that allowlist hides UPI entirely
 * when INTENT is not enabled on the merchant account.
 */
function buildPaymentModeConfig(isMobile) {
  if (!isMobile) return undefined;

  return {
    version: 'V2',
    disabledPaymentModes: [{ type: 'UPI', flows: ['QR'] }],
  };
}

function resolveIsMobile(req) {
  const platform = req.body?.platform;
  if (platform === 'mobile') return true;
  if (platform === 'desktop') return false;
  return isMobileUserAgent(req.headers['user-agent'] || '');
}

function sanitizePhoneNumber(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (/^[6-9]\d{9}$/.test(digits)) {
    return digits;
  }
  return null;
}

// ── PhonePe OAuth Token Cache ───────────────────────────────────────────────
let cachedToken = null;
let tokenExpiresAt = 0;

async function getPhonePeToken({ clientId, clientSecret, clientVersion, authURL }) {
  const now = Date.now();
  if (cachedToken && now < tokenExpiresAt) return cachedToken;

  const body = new URLSearchParams({
    client_id: clientId,
    client_version: String(clientVersion),
    client_secret: clientSecret,
    grant_type: 'client_credentials',
  });

  const res = await fetch(authURL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
    signal: AbortSignal.timeout(10_000),
  });

  const rawText = await res.text();
  let data = {};
  try { data = JSON.parse(rawText); } catch { /* non-JSON body */ }

  if (!res.ok || !data.access_token) {
    console.error('❌ PhonePe OAuth token error:', {
      status: res.status,
      body: data && Object.keys(data).length ? data : rawText?.slice(0, 300),
    });
    const err = new Error(
      data.error_description ||
      data.message ||
      data.error ||
      `PhonePe OAuth token request failed (HTTP ${res.status})`
    );
    err.status = res.status;
    throw err;
  }

  cachedToken = data.access_token;
  if (typeof data.expires_at === 'number') {
    tokenExpiresAt = data.expires_at * 1000 - 60_000;
  } else if (typeof data.expires_in === 'number') {
    tokenExpiresAt = now + (data.expires_in - 60) * 1000;
  } else {
    tokenExpiresAt = now + 25 * 60 * 1000;
  }
  return cachedToken;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const IS_PROD = process.env.PHONEPE_ENV === 'production';

  // Legacy /api/phonepe-warm → rewrite sets ?warm=1
  if (req.query?.warm === '1') {
    try {
      const CLIENT_ID = process.env.PHONEPE_CLIENT_ID;
      const CLIENT_SECRET = process.env.PHONEPE_CLIENT_SECRET;
      const CLIENT_VERSION = process.env.PHONEPE_CLIENT_VERSION || '1';
      if (!CLIENT_ID || !CLIENT_SECRET) {
        return res.status(500).json({ ok: false, error: 'Not configured' });
      }
      const AUTH_URL = process.env.PHONEPE_AUTH_URL || (IS_PROD
        ? 'https://api.phonepe.com/apis/identity-manager/v1/oauth/token'
        : 'https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token');
      await getPhonePeToken({
        clientId: CLIENT_ID,
        clientSecret: CLIENT_SECRET,
        clientVersion: CLIENT_VERSION,
        authURL: AUTH_URL,
      });
      return res.status(200).json({ ok: true });
    } catch {
      return res.status(200).json({ ok: false });
    }
  }

  const APP_URL = (process.env.APP_URL || 'https://www.printget.in').replace(/\/$/, '');
  const { jobId, ecomOrderId, orderType, quoteId } = req.body || {};

  const trust = isTrustedCheckoutRequest(req, {
    appUrl: APP_URL,
    isProd: IS_PROD,
    jobId: String(jobId || ''),
    quoteId: String(quoteId || ''),
  });
  if (!trust.ok) {
    console.warn('🚫 Blocked unauthorized initiate request:', trust.reason);
    return res.status(403).json({ error: 'Forbidden' });
  }

  if (!enforceRateLimit(req, res, {
    scope: 'phonepe-initiate',
    maxRequests: 30,
    windowMs: 60_000,
    message: 'Too many payment requests. Please wait a moment.',
  })) {
    return;
  }

  try {
    const isEcom = orderType === 'ecom' || Boolean(ecomOrderId);

    if (!isEcom && !jobId) {
      return res.status(400).json({ error: 'Missing required field: jobId' });
    }
    if (isEcom && !ecomOrderId) {
      return res.status(400).json({ error: 'Missing required field: ecomOrderId' });
    }

    const isMobileCheckout = resolveIsMobile(req);
    const CLIENT_ID = process.env.PHONEPE_CLIENT_ID;
    const CLIENT_SECRET = process.env.PHONEPE_CLIENT_SECRET;
    const CLIENT_VERSION = process.env.PHONEPE_CLIENT_VERSION || '1';

    if (!CLIENT_ID || !CLIENT_SECRET) {
      return res.status(500).json({ error: 'PhonePe credentials not configured' });
    }

    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({ error: 'Server database configuration missing' });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    let amount = 0;
    let computedShopCost = null;
    let computedPlatformFee = null;
    let printSourceTable = 'print_jobs';
    let loadedPrintJob = null;
    let resolvedQuoteId = '';
    let merchantOrderId = '';
    let redirectUrlAfterPay = '';
    let prefillPhone = null;
    let udf1 = '';
    let checkoutMessage = 'PrintGet Order';

    if (isEcom) {
      const { data: ecomOrder, error: ecomErr } = await supabase
        .from('ecom_orders')
        .select('*')
        .eq('id', ecomOrderId)
        .maybeSingle();

      if (ecomErr) {
        console.error('❌ E-Com order lookup failed:', ecomErr.message);
        return res.status(500).json({ error: 'Failed to load order' });
      }
      if (!ecomOrder) {
        return res.status(404).json({ error: 'Order not found' });
      }
      if (ecomOrder.payment_status === 'paid') {
        return res.status(400).json({ error: 'This order has already been paid' });
      }
      if (ecomOrder.order_status === 'cancelled') {
        return res.status(400).json({ error: 'This order has been cancelled' });
      }

      amount = Number(ecomOrder.total_amount);
      merchantOrderId = `ECOM-${String(ecomOrderId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20)}-${Date.now().toString().slice(-8)}`;
      const statusJobId = ecomOrder.print_job_id;
      redirectUrlAfterPay = statusJobId
        ? `${APP_URL}/status/${encodeURIComponent(statusJobId)}?ecomOrderId=${encodeURIComponent(ecomOrderId)}&ppOrderId=${encodeURIComponent(merchantOrderId)}`
        : `${APP_URL}/ecom/index.html?ecomOrderId=${encodeURIComponent(ecomOrderId)}&ppOrderId=${encodeURIComponent(merchantOrderId)}`;
      prefillPhone = sanitizePhoneNumber(ecomOrder.customer_phone);
      udf1 = `ecomId:${ecomOrderId}`;
      checkoutMessage = 'PrintGet Stationery Order';
    } else {
      let { data: job, error: jobError } = await supabase
        .from('print_jobs')
        .select('*')
        .eq('id', jobId)
        .maybeSingle();

      if (!jobError && !job) {
        const draftRes = await supabase
          .from('print_checkouts')
          .select('*')
          .eq('id', jobId)
          .maybeSingle();
        if (!draftRes.error && draftRes.data) {
          job = draftRes.data;
          printSourceTable = 'print_checkouts';
        } else if (draftRes.error && !/does not exist|relation .* not found/i.test(draftRes.error.message || '')) {
          jobError = draftRes.error;
        }
      }

      if (jobError) {
        console.error('❌ Supabase job lookup error:', jobError.message);
        return res.status(500).json({ error: 'Failed to load order' });
      }
      if (!job) {
        return res.status(404).json({ error: 'Order not found' });
      }
      if (job.payment_status === 'paid') {
        return res.status(400).json({ error: 'This order has already been paid' });
      }
      const jobStatus = job.job_status ?? job.status;
      if (jobStatus === 'cancelled') {
        return res.status(400).json({ error: 'This order has been cancelled' });
      }
      if (job.file_url !== '__whatsapp__' && (!job.file_url || job.file_url === '__uploading__')) {
        return res.status(409).json({ error: 'Please wait until your file upload finishes before paying.' });
      }
      loadedPrintJob = job;

      const cleanQuoteId = String(quoteId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
      const quoteDetails = cleanQuoteId
        ? resolveLockedPaymentDetails({ row: job, quoteId: cleanQuoteId })
        : null;

      if (quoteDetails?.quoteSnapshot && quoteDetails.expectedCost > 0) {
        // Immutable per-link snapshot: keep older WhatsApp link's exact locked total
        amount = quoteDetails.expectedCost;
        resolvedQuoteId = cleanQuoteId;
      } else {
        // Authoritative server-side price recalculation from shop cost_configs
        amount = Number(job.total_cost);
        const { data: configs } = await supabase
          .from('cost_configs')
          .select('*')
          .eq('shop_id', job.shop_id)
          .eq('is_active', true);

        const pageCount = parseSelectedPageCount(job.selected_pages, job.total_pages);
        if (Array.isArray(configs) && configs.length > 0 && pageCount > 0) {
          const computed = computePrintOrderCost(configs, {
            paperSize: job.paper_size,
            colorMode: job.color_mode,
            printType: job.print_type,
            pagesPerSheet: job.pages_per_sheet || 1,
            copies: job.copies || 1,
            pages: pageCount,
            orderIdentification: job.order_identification || 'ON_PAGE',
          });
          if (!computed.error && computed.cost > 0) {
            computedShopCost = computed.shopCost;
            computedPlatformFee = computed.platformBuffer;
            if (Math.abs(computed.cost - amount) > 0.01) {
              console.warn('⚠️ Reconciled client-submitted total_cost with server price:', {
                jobId,
                clientCost: amount,
                serverCost: computed.cost,
              });
              amount = computed.cost;
              await supabase
                .from(printSourceTable)
                .update({ total_cost: amount, updated_at: new Date().toISOString() })
                .eq('id', jobId);
            } else {
              amount = computed.cost;
            }
          }
        }
      }

      merchantOrderId = `PG-${String(jobId).replace(/-/g, '').slice(0, 20)}-${Date.now().toString().slice(-8)}`;
      redirectUrlAfterPay = `${APP_URL}/status/${encodeURIComponent(jobId)}?orderId=${encodeURIComponent(merchantOrderId)}`;
      prefillPhone = sanitizePhoneNumber(job.customer_phone);
      udf1 = resolvedQuoteId ? `jobId:${jobId}|q:${resolvedQuoteId}` : `jobId:${jobId}`;
      checkoutMessage = 'PrintGet Print Order';
    }

    const amountPaise = Math.round(Number(amount) * 100);
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      return res.status(400).json({ error: 'Order has no valid payable amount (minimum ₹1)' });
    }

    const baseURL = IS_PROD
      ? 'https://api.phonepe.com/apis/pg'
      : 'https://api-preprod.phonepe.com/apis/pg-sandbox';
    const AUTH_URL = process.env.PHONEPE_AUTH_URL || (IS_PROD
      ? 'https://api.phonepe.com/apis/identity-manager/v1/oauth/token'
      : 'https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token');

    let token;
    try {
      token = await getPhonePeToken({
        clientId: CLIENT_ID,
        clientSecret: CLIENT_SECRET,
        clientVersion: CLIENT_VERSION,
        authURL: AUTH_URL,
      });
    } catch (oauthErr) {
      console.error('❌ PhonePe OAuth failed:', oauthErr.message);
      return res.status(502).json({
        error: 'Payment service temporarily unavailable',
        buildVersion: BUILD_VERSION,
      });
    }

    const mobilePaymentModeConfig = buildPaymentModeConfig(isMobileCheckout);
    const payload = {
      merchantOrderId,
      amount: amountPaise,
      expireAfter: 1200,
      paymentFlow: {
        type: 'PG_CHECKOUT',
        message: checkoutMessage,
        merchantUrls: {
          redirectUrl: redirectUrlAfterPay,
        },
        ...(mobilePaymentModeConfig ? { paymentModeConfig: mobilePaymentModeConfig } : {}),
      },
      ...(prefillPhone ? { prefillUserLoginDetails: { phoneNumber: prefillPhone } } : {}),
      metaInfo: { udf1 },
    };

    const pgRes = await fetch(`${baseURL}/checkout/v2/pay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `O-Bearer ${token}`,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });

    const pgRawText = await pgRes.text();
    let pgData = {};
    try { pgData = JSON.parse(pgRawText); } catch { /* non-JSON */ }

    if (!pgRes.ok || pgData.state === 'FAILED' || !pgData?.redirectUrl) {
      console.error('❌ PhonePe initiation failed:', {
        status: pgRes.status,
        code: pgData.code,
        message: pgData.message,
      });
      return res.status(502).json({
        error: 'PhonePe payment initiation failed. Please try again.',
        buildVersion: BUILD_VERSION,
      });
    }

    // Persist merchantOrderId BEFORE returning redirectUrl and check DB error
    if (isEcom) {
      const { error: updateErr } = await supabase
        .from('ecom_orders')
        .update({
          phonepe_merchant_txn_id: merchantOrderId,
          payment_method: 'UPI',
          updated_at: new Date().toISOString(),
        })
        .eq('id', ecomOrderId);

      if (updateErr) {
        console.error('❌ Failed to save merchant txn on ecom_orders:', updateErr.message);
        return res.status(500).json({ error: 'Could not initialize payment session' });
      }
    } else {
      const existingRecipe = parseRecipeObject(loadedPrintJob?.recipe);
      const nextRecipe = { ...existingRecipe };
      if (printSourceTable === 'print_checkouts') {
        nextRecipe._pgSnapshot = buildFrozenCheckoutSnapshot(loadedPrintJob, amount);
      } else {
        nextRecipe.waTxns = {
          ...(existingRecipe.waTxns && typeof existingRecipe.waTxns === 'object' ? existingRecipe.waTxns : {}),
          [merchantOrderId]: {
            quoteId: resolvedQuoteId || null,
            amount,
            createdAt: Date.now(),
          },
        };
      }

      const jobPatch = {
        phonepe_merchant_txn_id: merchantOrderId,
        payment_method: 'PhonePe',
        recipe: serializeRecipeForTable(printSourceTable, nextRecipe),
        ...(printSourceTable === 'print_checkouts' ? { payment_status: 'paying' } : {}),
        updated_at: new Date().toISOString(),
        ...(computedShopCost != null ? { shop_cost: computedShopCost, platform_fee: computedPlatformFee } : {}),
      };
      let { error: updateErr } = await supabase
        .from(printSourceTable)
        .update(jobPatch)
        .eq('id', jobId);

      if (updateErr && /shop_cost|platform_fee/i.test(updateErr.message || '')) {
        const legacyPatch = { ...jobPatch };
        delete legacyPatch.shop_cost;
        delete legacyPatch.platform_fee;
        const retry = await supabase.from(printSourceTable).update(legacyPatch).eq('id', jobId);
        updateErr = retry.error;
      }

      if (updateErr) {
        console.error(`❌ Failed to save merchant txn on ${printSourceTable}:`, updateErr.message);
        return res.status(500).json({ error: 'Could not initialize payment session' });
      }
    }

    return res.status(200).json({
      success: true,
      redirectUrl: pgData.redirectUrl,
      merchantOrderId,
      checkoutMode: isMobileCheckout ? 'mobile' : 'desktop',
    });
  } catch (error) {
    console.error('❌ PhonePe initiate error:', error);
    return res.status(500).json({
      error: 'Internal server error',
      buildVersion: BUILD_VERSION,
    });
  }
}

import { createClient } from '@supabase/supabase-js';
import { sendStationeryOrderConfirmedEmail } from './ecom-order.js';
import { promoteCheckoutToPrintJob } from './lib/printPricing.js';
import {
  buildWaSettlementPatch,
  parseJobIdFromUdf1,
  verifyCheckoutIntegrityBeforePromote,
} from './lib/checkoutSecurity.js';
import { enforceRateLimit } from './lib/rateLimit.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
    console.error('❌ PhonePe OAuth token error:', { status: res.status });
    throw new Error(data.error_description || data.message || `OAuth failed (${res.status})`);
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

/**
 * GET /api/phonepe-status?orderId=...&jobId=...  (or &ecomOrderId=...)
 * Server-side verification of PhonePe payment status, amount, and order binding.
 * Updates Supabase server-side so browsers cannot spoof payment_status = 'paid'.
 */
function sanitizePublicOrderRow(row, fromDraft = false) {
  if (!row) return null;
  return {
    id: row.id,
    shop_id: row.shop_id,
    filename: row.filename,
    copies: row.copies || 1,
    paper_size: row.paper_size,
    color_mode: row.color_mode,
    print_type: row.print_type,
    pages_per_sheet: row.pages_per_sheet || 1,
    total_pages: row.total_pages || null,
    selected_pages: row.selected_pages || null,
    order_identification: row.order_identification || 'ON_PAGE',
    has_edits: Boolean(row.has_edits),
    total_cost: Number(row.total_cost) || 0,
    shop_order_number: row.shop_order_number || null,
    payment_status: row.payment_status || 'pending',
    payment_method: row.payment_method || 'PhonePe',
    job_status: fromDraft ? 'awaiting_payment' : (row.job_status || 'pending'),
    is_checkout_draft: fromDraft,
    is_uploading: row.file_url === '__uploading__',
    has_customer_email: Boolean(row.customer_email),
    created_at: row.created_at,
    updated_at: row.updated_at,
    estimated_completion: row.estimated_completion || null,
  };
}

async function handlePublicOrderRead(req, res) {
  const rawJobId = Array.isArray(req.query.jobId) ? req.query.jobId[0] : req.query.jobId;
  const targetId = String(rawJobId || '').trim();
  if (!UUID_REGEX.test(targetId)) {
    return res.status(400).json({ error: 'Valid jobId is required' });
  }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(500).json({ error: 'Server database configuration missing' });
  }
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const { data: jobRow, error: jobErr } = await supabase
    .from('print_jobs')
    .select('id, shop_id, filename, file_url, copies, paper_size, color_mode, print_type, pages_per_sheet, total_pages, selected_pages, order_identification, has_edits, total_cost, shop_order_number, payment_status, payment_method, job_status, customer_email, created_at, updated_at, estimated_completion')
    .eq('id', targetId)
    .maybeSingle();

  if (jobErr) return res.status(500).json({ error: 'Failed to load order' });
  if (jobRow) return res.status(200).json({ success: true, order: sanitizePublicOrderRow(jobRow, false) });

  const { data: draftRow } = await supabase
    .from('print_checkouts')
    .select('id, shop_id, filename, file_url, copies, paper_size, color_mode, print_type, pages_per_sheet, total_pages, selected_pages, order_identification, has_edits, total_cost, payment_status, payment_method, customer_email, created_at, updated_at')
    .eq('id', targetId)
    .maybeSingle();

  if (draftRow) return res.status(200).json({ success: true, order: sanitizePublicOrderRow(draftRow, true) });
  return res.status(404).json({ error: 'Order not found' });
}

async function handleAttachNotificationEmail(req, res) {
  if (!enforceRateLimit(req, res, {
    scope: 'attach-email',
    maxRequests: 15,
    windowMs: 60_000,
    message: 'Too many requests. Please wait a minute.',
  })) {
    return;
  }
  const body = req.body || {};
  const targetId = String(body.jobId || req.query.jobId || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  if (!UUID_REGEX.test(targetId)) {
    return res.status(400).json({ error: 'Valid jobId is required' });
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Valid email is required' });
  }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(500).json({ error: 'Server database configuration missing' });
  }
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const { data: jobRow } = await supabase.from('print_jobs').select('id').eq('id', targetId).maybeSingle();
  if (jobRow) {
    const { error } = await supabase
      .from('print_jobs')
      .update({ customer_email: email, updated_at: new Date().toISOString() })
      .eq('id', targetId);
    if (error) return res.status(500).json({ error: 'Could not save email' });
    return res.status(200).json({ success: true });
  }
  const { data: draftRow } = await supabase.from('print_checkouts').select('id').eq('id', targetId).maybeSingle();
  if (draftRow) {
    const { error } = await supabase
      .from('print_checkouts')
      .update({ customer_email: email, updated_at: new Date().toISOString() })
      .eq('id', targetId);
    if (error) return res.status(500).json({ error: 'Could not save email' });
    return res.status(200).json({ success: true });
  }
  return res.status(404).json({ error: 'Order not found' });
}

export default async function handler(req, res) {
  const mode = String(req.query?.mode || '').toLowerCase();
  if (mode === 'order' && req.method === 'GET') {
    return handlePublicOrderRead(req, res);
  }
  if (mode === 'set-email' && req.method === 'POST') {
    return handleAttachNotificationEmail(req, res);
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const rawOrderId = Array.isArray(req.query.orderId) ? req.query.orderId[0] : req.query.orderId;
    const rawJobId = Array.isArray(req.query.jobId) ? req.query.jobId[0] : req.query.jobId;
    const rawEcomOrderId = Array.isArray(req.query.ecomOrderId) ? req.query.ecomOrderId[0] : req.query.ecomOrderId;

    const orderId = String(rawOrderId || '').trim();
    const jobId = String(rawJobId || '').trim();
    const ecomOrderId = String(rawEcomOrderId || '').trim();

    if (!orderId || orderId.length > 80) {
      return res.status(400).json({ error: 'Missing or invalid orderId query param' });
    }

    const CLIENT_ID = process.env.PHONEPE_CLIENT_ID;
    const CLIENT_SECRET = process.env.PHONEPE_CLIENT_SECRET;
    const CLIENT_VERSION = process.env.PHONEPE_CLIENT_VERSION || '1';
    const IS_PROD = process.env.PHONEPE_ENV === 'production';

    if (!CLIENT_ID || !CLIENT_SECRET) {
      return res.status(500).json({ error: 'PhonePe credentials not configured' });
    }

    const baseURL = IS_PROD
      ? 'https://api.phonepe.com/apis/pg'
      : 'https://api-preprod.phonepe.com/apis/pg-sandbox';
    const AUTH_URL = process.env.PHONEPE_AUTH_URL || (IS_PROD
      ? 'https://api.phonepe.com/apis/identity-manager/v1/oauth/token'
      : 'https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token');

    const token = await getPhonePeToken({
      clientId: CLIENT_ID,
      clientSecret: CLIENT_SECRET,
      clientVersion: CLIENT_VERSION,
      authURL: AUTH_URL,
    });

    const statusRes = await fetch(
      `${baseURL}/checkout/v2/order/${encodeURIComponent(orderId)}/status`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `O-Bearer ${token}`,
        },
        signal: AbortSignal.timeout(10_000),
      }
    );

    const rawBody = await statusRes.text();
    let data = {};
    try { data = JSON.parse(rawBody); } catch { /* non-JSON */ }

    if (!statusRes.ok) {
      console.error('❌ PhonePe status HTTP error:', statusRes.status);
      return res.status(502).json({
        success: false,
        state: 'PENDING',
        error: 'Could not verify payment status with gateway',
      });
    }

    const state = data?.state || 'PENDING';
    const isGatewayCompleted = state === 'COMPLETED';
    const paidPaise = Number(data?.amount);
    const amountRupees = Number.isFinite(paidPaise) ? paidPaise / 100 : null;
    const udf1 = String(data?.metaInfo?.udf1 || '');

    let verifiedPaid = isGatewayCompleted;
    let mismatchError = null;
    let resolvedOrderCode = null;

    if (isGatewayCompleted && process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
      const isEcom = Boolean(ecomOrderId) || orderId.startsWith('ECOM-') || udf1.startsWith('ecomId:');

      if (isEcom) {
        const targetId = ecomOrderId || (udf1.startsWith('ecomId:') ? udf1.slice(7) : '');
        let query = supabase.from('ecom_orders').select('id, order_code, total_amount, payment_status, phonepe_merchant_txn_id');
        query = targetId ? query.eq('id', targetId) : query.eq('phonepe_merchant_txn_id', orderId);
        const { data: ecomRow, error: ecomErr } = await query.maybeSingle();

        if (ecomErr || !ecomRow) {
          verifiedPaid = false;
          mismatchError = 'Matching stationery order not found';
        } else {
          resolvedOrderCode = ecomRow.order_code || null;
          const boundMatches =
            ecomRow.phonepe_merchant_txn_id === orderId || udf1 === `ecomId:${ecomRow.id}`;
          const expectedPaise = Math.round(Number(ecomRow.total_amount) * 100);
          const amountMatches = Number.isFinite(paidPaise) && paidPaise >= expectedPaise - 1;

          if (!boundMatches || !amountMatches) {
            verifiedPaid = false;
            mismatchError = 'Payment verification mismatch';
            console.error('❌ E-Com payment verification mismatch:', {
              targetId: ecomRow.id,
              boundMatches,
              paidPaise,
              expectedPaise,
            });
          } else if (ecomRow.payment_status !== 'paid') {
            const pgMode = data?.paymentDetails?.[0]?.paymentMode || null;
            const ecomPatch = {
              payment_status: 'paid',
              payment_method: 'UPI',
              order_status: 'confirmed',
              phonepe_txn_id: data?.orderId || null,
              updated_at: new Date().toISOString(),
              ...(pgMode ? { pg_payment_mode: pgMode } : {}),
            };
            const { data: firstEcom, error: ecomUpdErr } = await supabase
              .from('ecom_orders')
              .update(ecomPatch)
              .eq('id', ecomRow.id)
              .neq('payment_status', 'paid')
              .select('*')
              .maybeSingle();

            let updatedEcom = firstEcom;
            if (ecomUpdErr && /pg_payment_mode/i.test(ecomUpdErr.message || '')) {
              const legacyPatch = { ...ecomPatch };
              delete legacyPatch.pg_payment_mode;
              const retry = await supabase
                .from('ecom_orders')
                .update(legacyPatch)
                .eq('id', ecomRow.id)
                .neq('payment_status', 'paid')
                .select('*')
                .maybeSingle();
              updatedEcom = retry.data;
            }

            if (updatedEcom) {
              try {
                await sendStationeryOrderConfirmedEmail(updatedEcom);
              } catch (mailErr) {
                console.warn('⚠️ E-Com status confirmation email failed:', mailErr.message);
              }
            }
          }
        }
      } else {
        const targetJobId = jobId || parseJobIdFromUdf1(udf1);
        let query = supabase
          .from('print_jobs')
          .select('id, total_cost, total_pages, filename, payment_status, phonepe_merchant_txn_id, phonepe_txn_id, recipe');
        query = targetJobId ? query.eq('id', targetJobId) : query.eq('phonepe_merchant_txn_id', orderId);
        const { data: initialJobRow, error: initialJobErr } = await query.maybeSingle();
        let jobRow = initialJobRow;
        const jobErr = initialJobErr;
        let fromCheckoutDraft = false;

        if (!jobErr && !jobRow) {
          let dq = supabase.from('print_checkouts').select('*');
          dq = targetJobId ? dq.eq('id', targetJobId) : dq.eq('phonepe_merchant_txn_id', orderId);
          const draftRes = await dq.maybeSingle();
          if (!draftRes.error && draftRes.data) {
            jobRow = draftRes.data;
            fromCheckoutDraft = true;
          }
        }

        if (jobErr || !jobRow) {
          verifiedPaid = false;
          mismatchError = 'Matching print order not found';
        } else {
          const boundMatches =
            jobRow.phonepe_merchant_txn_id === orderId ||
            parseJobIdFromUdf1(udf1) === String(jobRow.id);

          if (!boundMatches) {
            verifiedPaid = false;
            mismatchError = 'Payment verification mismatch';
            console.error('❌ Print payment binding mismatch:', {
              targetJobId: jobRow.id,
              orderId,
              udf1,
            });
          } else {
            const pgMode = data?.paymentDetails?.[0]?.paymentMode || null;
            if (fromCheckoutDraft) {
              const integrity = await verifyCheckoutIntegrityBeforePromote(supabase, jobRow, paidPaise);
              if (!integrity.ok) {
                verifiedPaid = false;
                mismatchError = 'Payment verification mismatch';
                console.error('❌ Status checkout integrity failure:', {
                  targetJobId: jobRow.id,
                  reason: integrity.reason,
                });
              } else {
                await promoteCheckoutToPrintJob(supabase, jobRow, {
                  phonePeOrderId: data?.orderId || null,
                  pgMode,
                });
              }
            } else if (jobRow.payment_status !== 'paid') {
              const settlement = buildWaSettlementPatch(jobRow, {
                merchantOrderId: orderId,
                udf1,
                paidPaise,
                phonePeOrderId: data?.orderId || null,
                pgMode,
              });
              if (!settlement.ok) {
                verifiedPaid = false;
                mismatchError = 'Payment verification mismatch';
                console.error('❌ Print payment settlement mismatch:', {
                  targetJobId: jobRow.id,
                  paidPaise: settlement.paidPaise,
                  expectedPaise: settlement.expectedPaise,
                });
              } else {
                const { error: jobUpdErr } = await supabase
                  .from('print_jobs')
                  .update(settlement.patch)
                  .eq('id', jobRow.id)
                  .neq('payment_status', 'paid');

                if (jobUpdErr && /pg_payment_mode/i.test(jobUpdErr.message || '')) {
                  const legacyPatch = { ...settlement.patch };
                  delete legacyPatch.pg_payment_mode;
                  await supabase
                    .from('print_jobs')
                    .update(legacyPatch)
                    .eq('id', jobRow.id)
                    .neq('payment_status', 'paid');
                }
              }
            }
          }
        }
      }
    } else if (state === 'FAILED' && process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
      const isEcom = Boolean(ecomOrderId) || orderId.startsWith('ECOM-') || udf1.startsWith('ecomId:');
      if (!isEcom) {
        const targetJobId = jobId || (udf1.startsWith('jobId:') ? udf1.slice(6) : '');
        let dq = supabase
          .from('print_checkouts')
          .update({ payment_status: 'failed', updated_at: new Date().toISOString() })
          .neq('payment_status', 'paid');
        dq = targetJobId ? dq.eq('id', targetJobId) : dq.eq('phonepe_merchant_txn_id', orderId);
        await dq;
      }
    }

    const finalState = verifiedPaid ? 'COMPLETED' : (isGatewayCompleted ? 'FAILED' : state);
    return res.status(200).json({
      success: verifiedPaid,
      paid: verifiedPaid,
      failed: finalState === 'FAILED',
      state: finalState,
      orderCode: resolvedOrderCode,
      merchantOrderId: data?.merchantOrderId,
      phonePeOrderId: data?.orderId,
      amount: amountRupees,
      paymentMethod: data?.paymentDetails?.[0]?.paymentMode || null,
      errorCode: data?.errorCode || null,
      message: mismatchError || data?.message || null,
    });
  } catch (error) {
    console.error('❌ PhonePe status check error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

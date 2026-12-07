import { createClient } from '@supabase/supabase-js';
import { sendStationeryOrderConfirmedEmail } from './ecom-order.js';
import { promoteCheckoutToPrintJob } from './lib/printPricing.js';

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
export default async function handler(req, res) {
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
            let { data: updatedEcom, error: ecomUpdErr } = await supabase
              .from('ecom_orders')
              .update(ecomPatch)
              .eq('id', ecomRow.id)
              .neq('payment_status', 'paid')
              .select('*')
              .maybeSingle();

            if (ecomUpdErr && /pg_payment_mode/i.test(ecomUpdErr.message || '')) {
              const { pg_payment_mode: _pm, ...legacyPatch } = ecomPatch;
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
        const targetJobId = jobId || (udf1.startsWith('jobId:') ? udf1.slice(6) : '');
        let query = supabase.from('print_jobs').select('id, total_cost, payment_status, phonepe_merchant_txn_id');
        query = targetJobId ? query.eq('id', targetJobId) : query.eq('phonepe_merchant_txn_id', orderId);
        let { data: jobRow, error: jobErr } = await query.maybeSingle();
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
            jobRow.phonepe_merchant_txn_id === orderId || udf1 === `jobId:${jobRow.id}`;
          const expectedPaise = Math.round(Number(jobRow.total_cost) * 100);
          const amountMatches = Number.isFinite(paidPaise) && paidPaise >= expectedPaise - 1;

          if (!boundMatches || !amountMatches) {
            verifiedPaid = false;
            mismatchError = 'Payment verification mismatch';
            console.error('❌ Print payment verification mismatch:', {
              targetJobId: jobRow.id,
              boundMatches,
              paidPaise,
              expectedPaise,
            });
          } else {
            const pgMode = data?.paymentDetails?.[0]?.paymentMode || null;
            if (fromCheckoutDraft) {
              await promoteCheckoutToPrintJob(supabase, jobRow, {
                phonePeOrderId: data?.orderId || null,
                pgMode,
              });
            } else if (jobRow.payment_status !== 'paid') {
              const jobPatch = {
                payment_status: 'paid',
                payment_method: 'PhonePe',
                phonepe_txn_id: data?.orderId || null,
                updated_at: new Date().toISOString(),
                ...(pgMode ? { pg_payment_mode: pgMode } : {}),
              };
              const { error: jobUpdErr } = await supabase
                .from('print_jobs')
                .update(jobPatch)
                .eq('id', jobRow.id);

              if (jobUpdErr && /pg_payment_mode/i.test(jobUpdErr.message || '')) {
                const { pg_payment_mode: _pm, ...legacyPatch } = jobPatch;
                await supabase.from('print_jobs').update(legacyPatch).eq('id', jobRow.id);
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

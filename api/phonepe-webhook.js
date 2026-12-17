import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { sendStationeryOrderConfirmedEmail } from './ecom-order.js';
import { promoteCheckoutToPrintJob } from './lib/printPricing.js';
import {
  buildWaSettlementPatch,
  parseJobIdFromUdf1,
  verifyCheckoutIntegrityBeforePromote,
} from './lib/checkoutSecurity.js';
import { transporter } from './lib/partnerAuthUtils.js';

function constantTimeEquals(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

async function findPrintOrEcomOrder(supabase, { isEcom, merchantOrderId, udf1 }) {
  const tableName = isEcom ? 'ecom_orders' : 'print_jobs';
  const selectFields = isEcom
    ? 'id, order_code, total_amount, payment_status, order_status, phonepe_txn_id, customer_email, customer_name'
    : 'id, total_cost, total_pages, filename, payment_status, job_status, phonepe_txn_id, customer_email, customer_name, recipe';

  const { data: primaryRow, error: fetchError } = await supabase
    .from(tableName)
    .select(selectFields)
    .eq('phonepe_merchant_txn_id', merchantOrderId)
    .maybeSingle();

  if (fetchError) {
    return { existing: null, tableName, fetchError };
  }
  if (primaryRow) {
    return { existing: primaryRow, tableName, fetchError: null };
  }

  if (isEcom && udf1.startsWith('ecomId:')) {
    const ecomId = udf1.slice(7).split('|')[0].trim();
    if (ecomId) {
      const { data: ecomFallback, error: ecomFallbackErr } = await supabase
        .from('ecom_orders')
        .select(selectFields)
        .eq('id', ecomId)
        .maybeSingle();
      if (!ecomFallbackErr && ecomFallback) {
        return { existing: ecomFallback, tableName: 'ecom_orders', fetchError: null };
      }
    }
    return { existing: null, tableName: 'ecom_orders', fetchError: null };
  }

  const targetJobId = parseJobIdFromUdf1(udf1);
  if (targetJobId) {
    const { data: jobById, error: jobByIdErr } = await supabase
      .from('print_jobs')
      .select(selectFields)
      .eq('id', targetJobId)
      .maybeSingle();
    if (!jobByIdErr && jobById) {
      return { existing: jobById, tableName: 'print_jobs', fetchError: null };
    }
  }

  let dq = supabase.from('print_checkouts').select('*');
  dq = targetJobId ? dq.eq('id', targetJobId) : dq.eq('phonepe_merchant_txn_id', merchantOrderId);
  const draftRes = await dq.maybeSingle();
  if (!draftRes.error && draftRes.data) {
    return { existing: draftRes.data, tableName: 'print_checkouts', fetchError: null };
  }

  return { existing: null, tableName, fetchError: null };
}

async function sendRefundEmailSafely(row, amountPaise) {
  const email = String(row?.customer_email || '').trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !process.env.EMAIL_PASS) return;
  const fromEmail = process.env.EMAIL_USER || 'hello@printget.in';
  const orderRef = row.order_code || String(row.id || '').slice(0, 8);
  const amtText = Number.isFinite(amountPaise) ? `₹${(amountPaise / 100).toFixed(2)}` : 'your payment';
  try {
    await transporter.sendMail({
      from: `"PrintGet Support" <${fromEmail}>`,
      sender: fromEmail,
      replyTo: 'support@printget.in',
      to: email,
      subject: `Refund processed — ${orderRef}`,
      text: `Hi ${row.customer_name || 'there'},\n\nYour refund of ${amtText} for PrintGet order ${orderRef} has been processed.\nIt usually reflects in your UPI/bank account within 3–5 business days.\n\nIf you need help, write to support@printget.in.`,
    });
  } catch (err) {
    console.warn('⚠️ Refund confirmation email skipped:', err.message);
  }
}

/**
 * POST /api/phonepe-webhook
 *
 * Receives real-time payment status updates from PhonePe Standard Checkout v2.
 * Enforces fail-closed Basic auth, amount verification, and idempotent state transitions.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // ── 1. Fail-closed Basic Auth check ─────────────────────────────────────
    const authHeader = req.headers['authorization'] || '';
    const expectedUser = process.env.PHONEPE_WEBHOOK_USERNAME;
    const expectedPass = process.env.PHONEPE_WEBHOOK_PASSWORD;

    if (!expectedUser || !expectedPass) {
      console.error('❌ PhonePe webhook credentials are not configured on server');
      return res.status(500).json({ error: 'Webhook authentication not configured' });
    }

    const expectedHeader = `Basic ${Buffer.from(`${expectedUser}:${expectedPass}`).toString('base64')}`;
    if (!constantTimeEquals(authHeader, expectedHeader)) {
      console.warn('⚠️ PhonePe webhook: unauthorized');
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error('❌ Supabase admin env missing in webhook');
      return res.status(500).json({ error: 'Server database configuration missing' });
    }

    const body = req.body;
    const eventType = body?.type;
    const orderPayload = body?.payload || body?.data;
    const merchantOrderId = orderPayload?.merchantOrderId || orderPayload?.merchantTransactionId;
    const phonePeOrderId = orderPayload?.orderId || orderPayload?.transactionId;
    const orderState = orderPayload?.state || '';
    const udf1 = String(orderPayload?.metaInfo?.udf1 || '');

    const SUCCESS_EVENTS = [
      'checkout.order.completed',
      'payment.page.order.completed',
      'pg.order.completed',
    ];
    const FAILED_EVENTS = [
      'checkout.order.failed',
      'payment.page.order.failed',
      'pg.order.failed',
    ];
    const REFUND_EVENTS = ['pg.refund.completed', 'pg.refund.failed'];

    if (REFUND_EVENTS.includes(eventType)) {
      console.log(`💸 PhonePe Refund event: ${eventType} | Order: ${merchantOrderId}`);
      if (eventType === 'pg.refund.completed' && merchantOrderId) {
        const originalMerchantId = orderPayload?.originalMerchantOrderId || merchantOrderId;
        const supabase = createClient(
          process.env.SUPABASE_URL,
          process.env.SUPABASE_SERVICE_ROLE_KEY
        );
        const isEcomRefund = String(originalMerchantId).startsWith('ECOM-') || udf1.startsWith('ecomId:');
        const { existing: refundRow, tableName: refundTable } = await findPrintOrEcomOrder(supabase, {
          isEcom: isEcomRefund,
          merchantOrderId: originalMerchantId,
          udf1,
        });
        if (refundRow) {
          const refundPatch = {
            payment_status: 'refunded',
            updated_at: new Date().toISOString(),
          };
          if (refundTable === 'print_jobs' && refundRow.job_status === 'pending') {
            refundPatch.job_status = 'cancelled';
          } else if (refundTable === 'ecom_orders' && !['shipped', 'delivered'].includes(refundRow.order_status)) {
            refundPatch.order_status = 'cancelled';
          }
          await supabase.from(refundTable).update(refundPatch).eq('id', refundRow.id);
          await sendRefundEmailSafely(refundRow, Number(orderPayload?.amount));
        }
      }
      return res.status(200).json({ message: 'OK - refund processed' });
    }

    if (!merchantOrderId) {
      console.warn('⚠️ PhonePe webhook: no merchantOrderId in payload');
      return res.status(200).json({ message: 'OK - ignored (no order ID)' });
    }

    const isSuccess = SUCCESS_EVENTS.includes(eventType) || orderState === 'COMPLETED';
    const isFailed = FAILED_EVENTS.includes(eventType) || orderState === 'FAILED';
    if (!isSuccess && !isFailed) {
      return res.status(200).json({ message: 'OK - non-terminal state ignored' });
    }

    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    const isEcom = String(merchantOrderId).startsWith('ECOM-') || udf1.startsWith('ecomId:');
    const { existing, tableName, fetchError } = await findPrintOrEcomOrder(supabase, {
      isEcom,
      merchantOrderId,
      udf1,
    });

    if (fetchError) {
      console.error('❌ Webhook DB lookup error:', fetchError.message);
      return res.status(500).json({ error: 'Database lookup failed' });
    }

    if (!existing) {
      console.warn(`⚠️ Webhook: no matching row in ${tableName} for ${merchantOrderId}`);
      const looksLikeLiveOrder = /^(PG-|ECOM-)/.test(String(merchantOrderId));
      return res.status(looksLikeLiveOrder ? 500 : 200).json({
        message: looksLikeLiveOrder ? 'Retry - order record not yet visible' : 'OK - order not found',
      });
    }

    const pgMode = orderPayload?.paymentDetails?.[0]?.paymentMode || null;
    const paidPaise = orderPayload?.amount != null ? Number(orderPayload.amount) : Number.NaN;

    // Fail-closed amount verification on ALL success notifications (missing amount never passes)
    if (isSuccess) {
      if (!Number.isFinite(paidPaise)) {
        console.error('❌ Webhook missing amount on success event — refusing to mark paid:', {
          tableName,
          id: existing.id,
          merchantOrderId,
        });
        return res.status(200).json({ message: 'OK - missing amount rejected' });
      }
      if (tableName === 'ecom_orders') {
        const expectedPaise = Math.round(Number(existing.total_amount) * 100);
        if (paidPaise < expectedPaise - 1) {
          console.error('❌ Webhook e-com amount mismatch — refusing to mark paid:', {
            id: existing.id,
            paidPaise,
            expectedPaise,
          });
          return res.status(200).json({ message: 'OK - amount mismatch rejected' });
        }
      }
    }

    if (tableName === 'print_checkouts') {
      if (isSuccess) {
        const integrity = await verifyCheckoutIntegrityBeforePromote(supabase, existing, paidPaise);
        if (!integrity.ok) {
          console.error('❌ Webhook checkout integrity failure:', {
            id: existing.id,
            reason: integrity.reason,
          });
          return res.status(200).json({ message: 'OK - integrity check rejected' });
        }
        await promoteCheckoutToPrintJob(supabase, existing, { phonePeOrderId, pgMode });
        console.log(`✅ Promoted print_checkouts ${existing.id} (${merchantOrderId}) → print_jobs PAID`);
        return res.status(200).json({ message: 'OK' });
      }
      if (existing.payment_status === 'paid') {
        return res.status(200).json({ message: 'OK - already paid' });
      }
      await supabase
        .from('print_checkouts')
        .update({ payment_status: 'failed', phonepe_txn_id: phonePeOrderId || null, updated_at: new Date().toISOString() })
        .eq('id', existing.id)
        .neq('payment_status', 'paid');
      return res.status(200).json({ message: 'OK' });
    }

    // Idempotency & terminal-state guard: never downgrade an already-paid or refunded order
    if (existing.payment_status === 'paid' || existing.payment_status === 'refunded') {
      return res.status(200).json({ message: `OK - already ${existing.payment_status}` });
    }

    let updates;
    if (!isEcom && isSuccess) {
      const settlement = buildWaSettlementPatch(existing, {
        merchantOrderId,
        udf1,
        paidPaise,
        phonePeOrderId,
        pgMode,
      });
      if (!settlement.ok) {
        console.error('❌ Webhook print_jobs settlement rejected:', {
          id: existing.id,
          paidPaise: settlement.paidPaise,
          expectedPaise: settlement.expectedPaise,
          reason: settlement.reason,
        });
        return res.status(200).json({ message: 'OK - amount mismatch rejected' });
      }
      updates = settlement.patch;
    } else {
      updates = {
        payment_status: isSuccess ? 'paid' : 'failed',
        payment_method: isEcom ? 'UPI' : 'PhonePe',
        phonepe_txn_id: phonePeOrderId || existing.phonepe_txn_id || null,
        updated_at: new Date().toISOString(),
        ...(pgMode ? { pg_payment_mode: pgMode } : {}),
      };
      if (isEcom && isSuccess) {
        updates.order_status = 'confirmed';
      }
    }

    let query = supabase
      .from(tableName)
      .update(updates)
      .eq('id', existing.id);

    if (isSuccess) {
      query = query.neq('payment_status', 'paid');
    }

    let { data: updatedRow, error: updateError } = await query.select('*').maybeSingle();

    if (updateError && /pg_payment_mode/i.test(updateError.message || '')) {
      const legacyUpdates = { ...updates };
      delete legacyUpdates.pg_payment_mode;
      let retryQuery = supabase.from(tableName).update(legacyUpdates).eq('id', existing.id);
      if (isSuccess) retryQuery = retryQuery.neq('payment_status', 'paid');
      const retry = await retryQuery.select('*').maybeSingle();
      updatedRow = retry.data;
      updateError = retry.error;
    }

    if (updateError) {
      console.error('❌ Webhook DB update error:', updateError.message);
      return res.status(500).json({ error: 'Database update failed' });
    }

    if (isEcom && isSuccess && updatedRow) {
      try {
        await sendStationeryOrderConfirmedEmail(updatedRow);
      } catch (mailErr) {
        console.warn('⚠️ E-Com webhook confirmation email failed:', mailErr.message);
      }
    }

    console.log(`✅ ${tableName} ${existing.id} (${merchantOrderId}) → ${isSuccess ? 'PAID' : 'FAILED'}`);
    return res.status(200).json({ message: 'OK' });
  } catch (error) {
    console.error('❌ PhonePe webhook error:', error.message);
    return res.status(500).json({ error: 'Webhook processing failed' });
  }
}

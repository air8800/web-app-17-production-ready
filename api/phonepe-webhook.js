import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { sendStationeryOrderConfirmedEmail } from './ecom-order.js';
import { promoteCheckoutToPrintJob } from './lib/printPricing.js';

function constantTimeEquals(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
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
      return res.status(200).json({ message: 'OK - refund event logged' });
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
    let tableName = isEcom ? 'ecom_orders' : 'print_jobs';
    const amountColumn = isEcom ? 'total_amount' : 'total_cost';

    let { data: existing, error: fetchError } = await supabase
      .from(tableName)
      .select(`id, ${amountColumn}, payment_status, phonepe_txn_id`)
      .eq('phonepe_merchant_txn_id', merchantOrderId)
      .maybeSingle();

    if (!isEcom && !fetchError && !existing) {
      const targetJobId = udf1.startsWith('jobId:') ? udf1.slice(6) : '';
      let dq = supabase.from('print_checkouts').select('*');
      dq = targetJobId ? dq.eq('id', targetJobId) : dq.eq('phonepe_merchant_txn_id', merchantOrderId);
      const draftRes = await dq.maybeSingle();
      if (!draftRes.error && draftRes.data) {
        existing = draftRes.data;
        tableName = 'print_checkouts';
      }
    }

    if (fetchError) {
      console.error('❌ Webhook DB lookup error:', fetchError.message);
      return res.status(500).json({ error: 'Database lookup failed' });
    }

    if (!existing) {
      console.warn(`⚠️ Webhook: no matching row in ${tableName} for ${merchantOrderId}`);
      return res.status(200).json({ message: 'OK - order not found' });
    }

    // Amount check on success
    if (isSuccess && orderPayload?.amount != null) {
      const paidPaise = Number(orderPayload.amount);
      const expectedPaise = Math.round(Number(existing[amountColumn]) * 100);
      if (!Number.isFinite(paidPaise) || paidPaise < expectedPaise - 1) {
        console.error('❌ Webhook amount mismatch — refusing to mark paid:', {
          tableName,
          id: existing.id,
          paidPaise,
          expectedPaise,
        });
        return res.status(200).json({ message: 'OK - amount mismatch rejected' });
      }
    }

    const pgMode = orderPayload?.paymentDetails?.[0]?.paymentMode || null;

    if (tableName === 'print_checkouts') {
      if (isSuccess) {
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

    // Idempotency & terminal-state guard: never downgrade an already-paid order
    if (existing.payment_status === 'paid') {
      return res.status(200).json({ message: 'OK - already paid' });
    }

    const updates = {
      payment_status: isSuccess ? 'paid' : 'failed',
      payment_method: isEcom ? 'UPI' : 'PhonePe',
      phonepe_txn_id: phonePeOrderId || existing.phonepe_txn_id || null,
      updated_at: new Date().toISOString(),
      ...(pgMode ? { pg_payment_mode: pgMode } : {}),
    };
    if (isEcom && isSuccess) {
      updates.order_status = 'confirmed';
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
      const { pg_payment_mode: _pm, ...legacyUpdates } = updates;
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

import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';
import { calculateAuthoritativeEcomCart } from './lib/ecomCatalog.js';

function isAllowedOrigin(originHeader) {
  if (!originHeader) return true;
  try {
    const host = new URL(originHeader).hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'printget.in') return true;
    if (process.env.VERCEL_URL && host === process.env.VERCEL_URL.toLowerCase().replace(/^www\./, '')) return true;
    if (process.env.APP_URL) {
      const appHost = new URL(process.env.APP_URL).hostname.toLowerCase().replace(/^www\./, '');
      if (host === appHost) return true;
    }
    if (process.env.PHONEPE_ENV !== 'production' && (host === 'localhost' || host === '127.0.0.1')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function normalizeIndianPhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

function generateOrderCode() {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `PG-${rand}`;
}

function constantTimeEquals(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a || '')).digest();
  const hashB = crypto.createHash('sha256').update(String(b || '')).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isMeeshoHost(urlOrText) {
  return /meesho/i.test(String(urlOrText || ''));
}

function resolveMaskedCourier(rawCourier) {
  const clean = String(rawCourier || '').trim();
  if (!clean) return null;
  if (isMeeshoHost(clean)) return 'PrintGet Express Courier';
  return clean.slice(0, 80);
}

function resolveMaskedTrackingUrl(rawUrl, courier, trackingNumber) {
  const candidate = String(rawUrl || '').trim();
  if (candidate && !isMeeshoHost(candidate)) {
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'https:') return parsed.toString();
    } catch { /* ignore invalid URL */ }
  }

  const awb = String(trackingNumber || '').trim();
  if (!awb) return null;
  const c = String(courier || '').toLowerCase();
  if (c.includes('delhivery')) return `https://www.delhivery.com/track/package/${encodeURIComponent(awb)}`;
  if (c.includes('xpressbees')) return `https://www.xpressbees.com/track?awb=${encodeURIComponent(awb)}`;
  if (c.includes('shadowfax')) return `https://tracker.shadowfax.in/#/track/${encodeURIComponent(awb)}`;
  if (c.includes('bluedart') || c.includes('blue dart')) return `https://www.bluedart.com/tracking?trackFor=0&trackNo=${encodeURIComponent(awb)}`;
  if (c.includes('dtdc')) return `https://www.dtdc.in/tracking/tracking_results.asp?Ttype=awb_no&strCnno=${encodeURIComponent(awb)}`;
  if (c.includes('ecom')) return `https://ecomexpress.in/tracking/?awb_field=${encodeURIComponent(awb)}`;
  if (c.includes('india post') || c.includes('indiapost')) return `https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx`;
  return null;
}

const ALLOWED_ECOM_STATUSES = new Set([
  'awaiting_payment',
  'pending_verification',
  'confirmed',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
]);

const STATUS_LABELS = {
  awaiting_payment: 'Awaiting Payment',
  pending_verification: 'Order Received (COD)',
  confirmed: 'Order Confirmed',
  packed: 'Packed & Ready for Dispatch',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

async function sendStationeryStatusEmail(order) {
  const email = String(order?.customer_email || '').trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false;
  const EMAIL_USER = process.env.EMAIL_USER || 'hello@printget.in';
  const EMAIL_PASS = process.env.EMAIL_PASS;
  if (!EMAIL_PASS) return false;

  const appUrl = (process.env.APP_URL || 'https://www.printget.in').replace(/\/$/, '');
  const trackLink = `${appUrl}/track?code=${encodeURIComponent(order.order_code)}`;
  const statusLabel = STATUS_LABELS[order.order_status] || order.order_status;
  const courier = resolveMaskedCourier(order.courier);
  const trackingNumber = order.tracking_number ? String(order.tracking_number).trim() : null;

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    auth: { user: EMAIL_USER, pass: EMAIL_PASS },
  });

  const subject = `${statusLabel} — Stationery Order ${order.order_code}`;
  const html = `<!DOCTYPE html><html><body style="font-family:sans-serif;background:#f1f5f9;padding:32px 16px;"><div style="max-width:480px;margin:auto;background:#fff;border-radius:16px;padding:24px;"><h2>${escapeHtml(statusLabel)}</h2><p>Hi <strong>${escapeHtml(order.customer_name || 'there')}</strong>,</p><p>Your PrintGet stationery order <strong>${escapeHtml(order.order_code)}</strong> is now: <strong>${escapeHtml(statusLabel)}</strong>.</p>${courier ? `<p><strong>Courier:</strong> ${escapeHtml(courier)}</p>` : ''}${trackingNumber ? `<p><strong>Tracking ID:</strong> ${escapeHtml(trackingNumber)}</p>` : ''}<p style="margin:20px 0;"><a href="${escapeHtml(trackLink)}" style="display:inline-block;background:#161513;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:700;">Track Your Order &rarr;</a></p><p style="font-size:13px;color:#64748b;">Need help? Contact <a href="mailto:support@printget.in">support@printget.in</a>.</p></div></body></html>`;
  const text = `PrintGet Stationery Update (${order.order_code})\nStatus: ${statusLabel}\n${courier ? `Courier: ${courier}\n` : ''}${trackingNumber ? `Tracking ID: ${trackingNumber}\n` : ''}Track here: ${trackLink}`;

  await transporter.sendMail({
    from: `"PrintGet Stationery" <${EMAIL_USER}>`,
    sender: EMAIL_USER,
    replyTo: 'support@printget.in',
    to: email,
    subject,
    text,
    html,
  });
  return true;
}

function checkAdminAuth(req, res) {
  const adminSecret = process.env.ECOM_ADMIN_SECRET;
  if (!adminSecret) {
    res.status(500).json({ error: 'Stationery admin passcode is not configured on the server.' });
    return false;
  }
  const authHeader = String(req.headers['authorization'] || '');
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const headerToken = String(req.headers['x-admin-secret'] || '').trim();
  const provided = bearer || headerToken;
  if (!provided || !constantTimeEquals(provided, adminSecret)) {
    res.status(401).json({ error: 'Invalid admin passcode.' });
    return false;
  }
  return true;
}

/**
 * GET /api/ecom-order?orderCode=PG-XXXXXX&phone=9876543210  -> Masked customer tracking lookup
 * POST /api/ecom-order (default)                             -> Create authoritative order
 * POST /api/ecom-order { action: 'admin-list' | 'admin-update' } -> Private owner order panel
 */
export default async function handler(req, res) {
  const origin = req.headers['origin'] || '';
  if (origin && isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-secret');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (origin && !isAllowedOrigin(origin)) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

  // ── 1. Public Customer Order Tracking Lookup (Masked, Zero Meesho / Zero Shop) ──
  if (req.method === 'GET') {
    const rawCode = Array.isArray(req.query?.orderCode) ? req.query.orderCode[0] : req.query?.orderCode;
    const rawPhone = Array.isArray(req.query?.phone) ? req.query.phone[0] : req.query?.phone;
    const orderCode = String(rawCode || '').trim().toUpperCase();
    const cleanPhone = normalizeIndianPhone(rawPhone);

    if (!/^PG-[A-Z0-9]{4,12}$/.test(orderCode)) {
      return res.status(400).json({ error: 'Please enter a valid Order Code (e.g. PG-1A2B3C).' });
    }
    if (!cleanPhone) {
      return res.status(400).json({ error: 'Please enter the 10-digit mobile number used at checkout.' });
    }
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({ error: 'Order tracking is not configured yet.' });
    }

    try {
      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
      const { data: order, error } = await supabase
        .from('ecom_orders')
        .select('order_code, customer_name, city, pincode, items, subtotal, shipping_cost, combo_savings, total_amount, payment_method, payment_status, order_status, courier, tracking_number, tracking_url, created_at, shipped_at, delivered_at')
        .eq('order_code', orderCode)
        .eq('customer_phone', cleanPhone)
        .maybeSingle();

      if (error) {
        console.error('❌ Tracking lookup error:', error.message);
        return res.status(500).json({ error: 'Could not look up order right now.' });
      }
      if (!order) {
        return res.status(404).json({ error: 'No stationery order found matching that Order Code and Mobile Number.' });
      }

      const maskedCourier = resolveMaskedCourier(order.courier);
      const maskedUrl = resolveMaskedTrackingUrl(order.tracking_url, order.courier, order.tracking_number);
      const safeItems = Array.isArray(order.items)
        ? order.items.map((it) => ({
            type: it.type,
            id: it.id || null,
            ids: it.ids || null,
            title: it.title,
            qty: it.qty,
            lineTotal: it.lineTotal,
          }))
        : [];

      return res.status(200).json({
        success: true,
        order: {
          orderCode: order.order_code,
          customerName: order.customer_name,
          city: order.city,
          pincode: order.pincode,
          items: safeItems,
          subtotal: Number(order.subtotal),
          shippingCost: Number(order.shipping_cost),
          comboSavings: Number(order.combo_savings),
          totalAmount: Number(order.total_amount),
          paymentMethod: order.payment_method,
          paymentStatus: order.payment_status,
          orderStatus: order.order_status,
          courier: maskedCourier,
          trackingNumber: order.tracking_number || null,
          trackingUrl: maskedUrl,
          createdAt: order.created_at,
          shippedAt: order.shipped_at || null,
          deliveredAt: order.delivered_at || null,
        },
      });
    } catch (err) {
      console.error('❌ Tracking error:', err.message);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  // ── 2. Private Owner Order Panel Actions ─────────────────────────────────────
  const action = String(req.body?.action || '').trim();
  if (action === 'admin-list') {
    if (!checkAdminAuth(req, res)) return;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({ error: 'Order database is not configured yet.' });
    }
    try {
      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
      const { data, error } = await supabase
        .from('ecom_orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) {
        return res.status(500).json({ error: 'Could not load orders.' });
      }
      return res.status(200).json({ success: true, orders: data || [] });
    } catch (err) {
      return res.status(500).json({ error: 'Failed to load orders.' });
    }
  }

  if (action === 'admin-update') {
    if (!checkAdminAuth(req, res)) return;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({ error: 'Order database is not configured yet.' });
    }
    try {
      const { ecomOrderId, orderStatus, courier, trackingNumber, trackingUrl, notifyCustomer } = req.body || {};
      const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!ecomOrderId || !uuidRe.test(String(ecomOrderId))) {
        return res.status(400).json({ error: 'Invalid ecomOrderId.' });
      }
      if (!ALLOWED_ECOM_STATUSES.has(String(orderStatus || ''))) {
        return res.status(400).json({ error: 'Invalid orderStatus.' });
      }

      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
      const { data: existing, error: findErr } = await supabase
        .from('ecom_orders')
        .select('*')
        .eq('id', ecomOrderId)
        .maybeSingle();

      if (findErr || !existing) {
        return res.status(404).json({ error: 'Order not found.' });
      }

      const nowIso = new Date().toISOString();
      const patch = {
        order_status: String(orderStatus),
        courier: courier !== undefined ? (String(courier).trim().slice(0, 80) || null) : existing.courier,
        tracking_number: trackingNumber !== undefined ? (String(trackingNumber).trim().slice(0, 80) || null) : existing.tracking_number,
        tracking_url: trackingUrl !== undefined ? (String(trackingUrl).trim().slice(0, 500) || null) : existing.tracking_url,
        updated_at: nowIso,
      };
      if (orderStatus === 'shipped' && !existing.shipped_at) {
        patch.shipped_at = nowIso;
      }
      if (orderStatus === 'delivered' && !existing.delivered_at) {
        patch.delivered_at = nowIso;
      }

      const { data: updated, error: updErr } = await supabase
        .from('ecom_orders')
        .update(patch)
        .eq('id', ecomOrderId)
        .select('*')
        .single();

      if (updErr) {
        return res.status(500).json({ error: 'Failed to update order.' });
      }

      let emailed = false;
      if (notifyCustomer) {
        try {
          emailed = await sendStationeryStatusEmail(updated);
        } catch (mailErr) {
          console.warn('⚠️ Stationery status email failed:', mailErr.message);
        }
      }

      return res.status(200).json({ success: true, order: updated, emailed });
    } catch (err) {
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  try {
    const { customer, items, paymentMethod = 'UPI', printJobId = null } = req.body || {};

    const cleanName = String(customer?.name || '').trim().slice(0, 120);
    const cleanPhone = normalizeIndianPhone(customer?.phone);
    const cleanEmail = String(customer?.email || '').trim().slice(0, 160);
    const cleanAddress = String(customer?.address || customer?.hostel || '').trim().slice(0, 250);
    const cleanCity = String(customer?.city || customer?.campus || '').trim().slice(0, 80);
    const cleanPincode = String(customer?.pincode || '').replace(/\D/g, '');

    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (!cleanPhone) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number (starting 6–9).' });
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address or leave it blank.' });
    }
    if (!cleanAddress || cleanAddress.length < 5) {
      return res.status(400).json({ error: 'Please enter a complete delivery address.' });
    }
    if (!cleanCity || cleanCity.length < 2) {
      return res.status(400).json({ error: 'Please enter your city or locality.' });
    }
    if (!/^[1-9][0-9]{5}$/.test(cleanPincode)) {
      return res.status(400).json({ error: 'Please enter a valid 6-digit Indian pincode.' });
    }

    const method = String(paymentMethod || 'UPI').toUpperCase() === 'COD' ? 'COD' : 'UPI';

    const priced = calculateAuthoritativeEcomCart(items);
    if (priced.error) {
      return res.status(400).json({ error: priced.error });
    }

    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({ error: 'Order database is not configured yet.' });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const orderCode = generateOrderCode();
    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const validPrintJobId = printJobId && uuidRe.test(String(printJobId)) ? String(printJobId) : null;

    const { data: inserted, error: insertErr } = await supabase
      .from('ecom_orders')
      .insert({
        order_code: orderCode,
        print_job_id: validPrintJobId,
        customer_name: cleanName,
        customer_phone: cleanPhone,
        customer_email: cleanEmail || null,
        address: cleanAddress,
        city: cleanCity,
        pincode: cleanPincode,
        items: priced.items,
        subtotal: priced.subtotal,
        shipping_cost: priced.shippingCost,
        combo_savings: priced.comboSavings,
        total_amount: priced.totalAmount,
        total_meesho_cost: priced.totalMeeshoCost,
        payment_method: method,
        payment_status: 'pending',
        order_status: method === 'COD' ? 'pending_verification' : 'awaiting_payment',
      })
      .select('id, order_code, subtotal, shipping_cost, combo_savings, total_amount, payment_method, payment_status, order_status')
      .single();

    if (insertErr) {
      console.error('❌ ecom_orders insert failed:', insertErr.message);
      return res.status(500).json({ error: 'Could not save order. Please try again.' });
    }

    return res.status(200).json({
      success: true,
      ecomOrderId: inserted.id,
      orderId: inserted.order_code,
      paymentMethod: inserted.payment_method,
      paymentStatus: inserted.payment_status,
      orderStatus: inserted.order_status,
      subtotal: inserted.subtotal,
      shippingCost: inserted.shipping_cost,
      comboSavings: inserted.combo_savings,
      totalPayable: inserted.total_amount,
      requiresOnlinePayment: method === 'UPI',
      estimatedDelivery: '3 to 5 business days',
    });
  } catch (error) {
    console.error('❌ Ecom order processing error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

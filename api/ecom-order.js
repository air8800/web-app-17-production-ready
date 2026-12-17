import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';
import { calculateAuthoritativeEcomCart } from './lib/ecomCatalog.js';
import { enforceRateLimit } from './lib/rateLimit.js';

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

export async function sendStationeryOrderConfirmedEmail(order) {
  const email = String(order?.customer_email || '').trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false;
  const EMAIL_USER = process.env.EMAIL_USER || 'hello@printget.in';
  const EMAIL_PASS = process.env.EMAIL_PASS;
  if (!EMAIL_PASS) return false;

  const orderCode = String(order.order_code || order.id || '').slice(0, 16);
  const appUrl = (process.env.APP_URL || 'https://www.printget.in').replace(/\/$/, '');
  const trackLink = `${appUrl}/track?code=${encodeURIComponent(orderCode)}`;
  const isCod = String(order.payment_method || '').toUpperCase() === 'COD';
  const amountLabel = isCod ? 'Payable on Delivery (COD)' : 'Amount Paid (UPI)';
  const itemLinesHtml = Array.isArray(order.items)
    ? order.items.map((it) => `<li>${escapeHtml(it.qty)}× ${escapeHtml(it.title)} — ₹${escapeHtml(it.lineTotal)}</li>`).join('')
    : '';
  const itemLinesText = Array.isArray(order.items)
    ? order.items.map((it) => `- ${it.qty}x ${it.title} (Rs. ${it.lineTotal})`).join('\n')
    : '';

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    auth: { user: EMAIL_USER, pass: EMAIL_PASS },
  });

  const subject = `Stationery order confirmed — ${orderCode}`;
  const html = `<!DOCTYPE html><html><body style="font-family:sans-serif;background:#f1f5f9;padding:32px 16px;"><div style="max-width:480px;margin:auto;background:#fff;border-radius:16px;padding:24px;"><h2 style="margin-top:0;">Order Confirmed — ${escapeHtml(orderCode)}</h2><p>Hi <strong>${escapeHtml(order.customer_name || 'there')}</strong>, thank you for your stationery order on PrintGet.</p><p><strong>${amountLabel}:</strong> ₹${escapeHtml(order.total_amount)}</p>${itemLinesHtml ? `<ul style="padding-left:18px;font-size:14px;color:#334155;">${itemLinesHtml}</ul>` : ''}<p><strong>Delivery Address:</strong> ${escapeHtml(order.address)}, ${escapeHtml(order.city)} - ${escapeHtml(order.pincode)}</p><p style="margin:20px 0;"><a href="${escapeHtml(trackLink)}" style="display:inline-block;background:#161513;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:700;">Track Your Order &rarr;</a></p><p style="font-size:13px;color:#64748b;">Need help? Contact <a href="mailto:support@printget.in">support@printget.in</a>.</p></div></body></html>`;
  const text = `PrintGet Stationery Order Confirmed (${orderCode})\nHi ${order.customer_name || 'there'}, thank you for your stationery order.\n${amountLabel}: Rs. ${order.total_amount}\n${itemLinesText ? `${itemLinesText}\n` : ''}Address: ${order.address}, ${order.city} - ${order.pincode}\nTrack order: ${trackLink}`;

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

/**
 * GET /api/ecom-order?orderCode=...&phone=9876543210 -> Masked customer tracking lookup (by Order Code or Tracking Number)
 * POST /api/ecom-order                               -> Create authoritative order
 */
export default async function handler(req, res) {
  const origin = req.headers['origin'] || '';
  if (origin && isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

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
    const lookupCode = String(rawCode || '').trim().toUpperCase();
    const cleanPhone = normalizeIndianPhone(rawPhone);

    if (!/^[A-Z0-9-]{4,40}$/.test(lookupCode)) {
      return res.status(400).json({ error: 'Please enter your Order Number (e.g. PG-1A2B3C) or Tracking Number.' });
    }
    if (!cleanPhone) {
      return res.status(400).json({ error: 'Please enter the 10-digit mobile number used at checkout.' });
    }
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({ error: 'Order tracking is not configured yet.' });
    }

    try {
      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
      const trackFields = 'order_code, customer_name, city, pincode, items, subtotal, shipping_cost, combo_savings, total_amount, payment_method, payment_status, order_status, courier, tracking_number, tracking_url, created_at, shipped_at, delivered_at';

      let { data: order, error } = await supabase
        .from('ecom_orders')
        .select(trackFields)
        .eq('order_code', lookupCode)
        .eq('customer_phone', cleanPhone)
        .maybeSingle();

      if (!error && !order) {
        const awbLookup = await supabase
          .from('ecom_orders')
          .select(trackFields)
          .ilike('tracking_number', lookupCode)
          .eq('customer_phone', cleanPhone)
          .maybeSingle();
        order = awbLookup.data;
        error = awbLookup.error;
      }

      if (error) {
        console.error('❌ Tracking lookup error:', error.message);
        return res.status(500).json({ error: 'Could not look up order right now.' });
      }
      if (!order) {
        return res.status(404).json({ error: 'No stationery order found matching that number and mobile number.' });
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

  if (!enforceRateLimit(req, res, {
    scope: 'ecom-create-ip',
    maxRequests: 15,
    windowMs: 10 * 60_000,
    message: 'Too many order attempts. Please wait a few minutes.',
  })) {
    return;
  }

  try {
    const { customer, items, paymentMethod = 'UPI', printJobId = null } = req.body || {};

    const cleanName = String(customer?.name || '').trim().slice(0, 120);
    const cleanPhone = normalizeIndianPhone(customer?.phone);
    if (cleanPhone && !enforceRateLimit(req, res, {
      scope: 'ecom-create-phone',
      key: cleanPhone,
      maxRequests: 6,
      windowMs: 30 * 60_000,
      message: 'Too many orders from this mobile number in a short period. Please try again later.',
    })) {
      return;
    }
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
      .select('*')
      .single();

    if (insertErr) {
      console.error('❌ ecom_orders insert failed:', insertErr.message);
      return res.status(500).json({ error: 'Could not save order. Please try again.' });
    }

    if (method === 'COD' && cleanEmail) {
      try {
        await sendStationeryOrderConfirmedEmail(inserted);
      } catch (mailErr) {
        console.warn('⚠️ E-Com COD confirmation email failed:', mailErr.message);
      }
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

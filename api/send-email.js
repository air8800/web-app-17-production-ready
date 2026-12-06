import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';

const FROM_EMAIL = process.env.EMAIL_USER || 'hello@printget.in';
const FROM_DOMAIN = (FROM_EMAIL.split('@')[1] || 'printget.in').toLowerCase();

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  pool: true,
  connectionTimeout: 8000,
  greetingTimeout: 8000,
  socketTimeout: 10000,
  auth: {
    user: FROM_EMAIL,
    pass: process.env.EMAIL_PASS,
  },
});

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function constantTimeEquals(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function buildPreheader(text) {
  return `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#f1f5f9;opacity:0;">${escapeHtml(text)}</div>`;
}

function buildConfirmedHTML(customerName, filename, shopName, orderId, amount, paymentMethod, displayOrderId) {
  const shortId = orderId ? String(orderId).slice(0, 8) : '';
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Order Confirmed</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  ${buildPreheader(`Hi ${customerName || 'there'}, your PrintGet order ${shortId} has been received and is now in the print queue.`)}
  <table width="100%" cellpadding="0" cellspacing="0" style="padding: 40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 480px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
          <tr>
            <td style="background: linear-gradient(135deg, #0ea5e9 0%, #3b82f6 100%); padding: 32px 24px; text-align: center;">
              <div style="font-size: 40px; margin-bottom: 8px;">⏳</div>
              <h1 style="color: #ffffff; font-size: 22px; font-weight: 800; margin: 0 0 4px 0;">Order Confirmed!</h1>
              <p style="color: rgba(255,255,255,0.8); font-size: 14px; margin: 0;">We've received your order</p>
            </td>
          </tr>
          <tr>
            <td style="padding: 28px 24px;">
              <p style="color: #1e293b; font-size: 15px; line-height: 1.6; margin: 0 0 20px 0;">
                Hi <strong>${escapeHtml(customerName || 'there')}</strong>,<br><br>
                Your payment was successful and your print job is now in the queue. We will notify you again as soon as it is ready for pickup!
              </p>
              ${buildDetailsTable(filename, shopName, orderId, '⏳ In Queue', '#eab308', amount, paymentMethod, displayOrderId)}
            </td>
          </tr>
          ${buildFooter()}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildReadyHTML(customerName, filename, shopName, orderId, amount, paymentMethod, displayOrderId) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Your Print is Ready!</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  ${buildPreheader(`Hi ${customerName || 'there'}, your print job for "${filename || 'your document'}" is ready. Tell the shop ${displayOrderId || (orderId ? `ID - ${String(orderId).slice(0, 8)}` : '')} to collect it.`)}
  <table width="100%" cellpadding="0" cellspacing="0" style="padding: 40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 480px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
          <tr>
            <td style="background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%); padding: 32px 24px; text-align: center;">
              <div style="font-size: 40px; margin-bottom: 8px;">🖨️</div>
              <h1 style="color: #ffffff; font-size: 22px; font-weight: 800; margin: 0 0 4px 0;">Your Print is Ready!</h1>
              <p style="color: rgba(255,255,255,0.8); font-size: 14px; margin: 0;">Come pick it up at the shop</p>
            </td>
          </tr>
          <tr>
            <td style="padding: 28px 24px;">
              <p style="color: #1e293b; font-size: 15px; line-height: 1.6; margin: 0 0 20px 0;">
                Hi <strong>${escapeHtml(customerName || 'there')}</strong>,<br><br>
                Great news! Your print job has been completed and is waiting for you to collect it.
              </p>
              ${buildDetailsTable(filename, shopName, orderId, '✅ Ready for Pickup', '#16a34a', amount, paymentMethod, displayOrderId)}
              ${buildPickupInstruction(orderId, displayOrderId)}
            </td>
          </tr>
          ${buildFooter()}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildCancelledHTML(customerName, filename, shopName, orderId, amount, paymentMethod, displayOrderId) {
  const shortId = orderId ? String(orderId).slice(0, 8) : '';
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Order Cancelled</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  ${buildPreheader(`Hi ${customerName || 'there'}, your PrintGet order ${shortId} has been cancelled by the shop.`)}
  <table width="100%" cellpadding="0" cellspacing="0" style="padding: 40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 480px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
          <tr>
            <td style="background: linear-gradient(135deg, #ef4444 0%, #b91c1c 100%); padding: 32px 24px; text-align: center;">
              <div style="font-size: 40px; margin-bottom: 8px;">❌</div>
              <h1 style="color: #ffffff; font-size: 22px; font-weight: 800; margin: 0 0 4px 0;">Order Cancelled</h1>
            </td>
          </tr>
          <tr>
            <td style="padding: 28px 24px;">
              <p style="color: #1e293b; font-size: 15px; line-height: 1.6; margin: 0 0 20px 0;">
                Hi <strong>${escapeHtml(customerName || 'there')}</strong>,<br><br>
                Unfortunately, your print job has been cancelled by the shop. Please contact them for more details.
              </p>
              ${buildDetailsTable(filename, shopName, orderId, '❌ Cancelled', '#ef4444', amount, paymentMethod, displayOrderId)}
            </td>
          </tr>
          ${buildFooter()}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildPickupInstruction(orderId, displayOrderId) {
  const safeId = escapeHtml(displayOrderId || (orderId ? `ID - ${String(orderId).slice(0, 8)}` : '—'));
  return `
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #ecfdf5; border-radius: 12px; border: 1px solid #bbf7d0; margin-bottom: 24px;">
    <tr>
      <td style="padding: 16px;">
        <p style="color: #14532d; font-size: 14px; font-weight: 800; margin: 0 0 6px 0;">How to collect your prints</p>
        <p style="color: #166534; font-size: 13px; line-height: 1.6; margin: 0;">
          Tell the shop your Order ID <strong style="font-family: monospace; color: #052e16;">${safeId}</strong>. The staff will match it with the ready packet and hand over your order.
        </p>
      </td>
    </tr>
  </table>
  `;
}

function buildDetailsTable(filename, shopName, orderId, statusText, statusColor, amount, paymentMethod, displayOrderId) {
  const safeOrderLabel = escapeHtml(displayOrderId || (orderId ? `ID - ${String(orderId).slice(0, 8)}` : '—'));
  return `
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 24px;">
    <tr>
      <td style="padding: 16px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr><td style="color: #64748b; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; padding-bottom: 12px;">Order Details</td></tr>
          <tr>
            <td style="padding: 6px 0;">
              <table width="100%"><tr><td style="color: #64748b; font-size: 13px;">File</td><td align="right" style="color: #1e293b; font-size: 13px; font-weight: 600;">${escapeHtml(filename || 'Document')}</td></tr></table>
            </td>
          </tr>
          <tr>
            <td style="padding: 6px 0;">
              <table width="100%"><tr><td style="color: #64748b; font-size: 13px;">Shop</td><td align="right" style="color: #1e293b; font-size: 13px; font-weight: 600;">${escapeHtml(shopName || 'PrintGet Partner Shop')}</td></tr></table>
            </td>
          </tr>
          <tr>
            <td style="padding: 6px 0;">
              <table width="100%"><tr><td style="color: #64748b; font-size: 13px;">Order ID</td><td align="right" style="color: #1e293b; font-size: 13px; font-weight: 600; font-family: monospace;">${safeOrderLabel}</td></tr></table>
            </td>
          </tr>
          <tr>
            <td style="padding: 6px 0;">
              <table width="100%"><tr><td style="color: #64748b; font-size: 13px;">Amount Paid</td><td align="right" style="color: #1e293b; font-size: 13px; font-weight: 600;">₹${escapeHtml(amount ?? '0')}</td></tr></table>
            </td>
          </tr>
          <tr>
            <td style="padding: 6px 0;">
              <table width="100%"><tr><td style="color: #64748b; font-size: 13px;">Payment Method</td><td align="right" style="color: #1e293b; font-size: 13px; font-weight: 600;">${escapeHtml(paymentMethod || 'Online')}</td></tr></table>
            </td>
          </tr>
          <tr>
            <td style="padding: 8px 0 0 0;">
              <table width="100%" style="border-top: 1px solid #e2e8f0;">
                <tr>
                  <td style="color: ${escapeHtml(statusColor)}; font-size: 14px; font-weight: 700; padding-top: 8px;">Status</td>
                  <td align="right" style="color: ${escapeHtml(statusColor)}; font-size: 14px; font-weight: 700; padding-top: 8px;">${escapeHtml(statusText)}</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
  `;
}

function buildFooter() {
  return `
  <tr>
    <td style="background-color: #f8fafc; padding: 20px 24px; text-align: center; border-top: 1px solid #e2e8f0;">
      <p style="color: #94a3b8; font-size: 11px; margin: 0 0 4px 0;">This email was sent by <strong style="color: #64748b;">PrintGet</strong></p>
      <p style="color: #94a3b8; font-size: 11px; margin: 0;"><a href="mailto:support@printget.in" style="color: #2563eb; text-decoration: none;">support@printget.in</a></p>
      <p style="color: #cbd5e1; font-size: 10px; margin: 8px 0 0 0;">You're receiving this because you placed an order on PrintGet.</p>
    </td>
  </tr>
  `;
}

function buildPlainText({ heading, intro, customerName, filename, shopName, orderId, displayOrderId, statusText, amount, paymentMethod }) {
  const lines = [
    heading,
    '='.repeat(heading.length),
    '',
    `Hi ${customerName || 'there'},`,
    '',
    intro,
    '',
    'Order Details',
    '-------------',
    `File:           ${filename || 'Document'}`,
    `Shop:           ${shopName || 'PrintGet Partner Shop'}`,
    `Order ID:       ${displayOrderId || (orderId ? `ID - ${String(orderId).slice(0, 8)}` : '—')}`,
    `Amount Paid:    Rs. ${amount ?? '0'}`,
    `Payment:        ${paymentMethod || 'Online'}`,
    `Status:         ${statusText}`,
    '',
    'Need help? Reply to this email or contact support@printget.in',
    '',
    '— PrintGet',
    'https://printget.in',
  ];
  return lines.join('\n');
}

async function resolveShopName(shopId) {
  if (!shopId || !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  try {
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
    const { data } = await supabase.from('shops').select('name').eq('id', shopId).maybeSingle();
    return data?.name || null;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Fail-closed webhook authentication (never log secret values)
  const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET;
  if (!WEBHOOK_SECRET) {
    console.error('❌ WEBHOOK_SECRET is not configured');
    return res.status(500).json({ error: 'Email webhook authentication not configured' });
  }

  const authHeader = req.headers['authorization'] || '';
  if (!constantTimeEquals(authHeader, `Bearer ${WEBHOOK_SECRET}`)) {
    console.warn('⚠️ /api/send-email unauthorized request rejected');
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const { table, record, old_record } = req.body || {};

    if (!record) {
      return res.status(200).json({ message: 'Ignored: no record in payload' });
    }

    if (table === 'ecom_orders') {
      const email = String(record.customer_email || '').trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(200).json({ message: 'Skipped: no valid e-com customer email' });
      }
      const isPaidTransition = record.payment_status === 'paid' && old_record?.payment_status !== 'paid';
      const isNewCodOrder = !old_record && record.payment_method === 'COD';
      if (!isPaidTransition && !isNewCodOrder) {
        return res.status(200).json({ message: 'Ignored: no relevant e-com status change' });
      }
      const orderCode = String(record.order_code || record.id || '').slice(0, 16);
      const appUrl = (process.env.APP_URL || 'https://www.printget.in').replace(/\/$/, '');
      const trackLink = `${appUrl}/track?code=${encodeURIComponent(orderCode)}`;
      const subject = `Stationery order confirmed — ${orderCode}`;
      const entityRef = `ecom-confirmed-${orderCode}`;
      const safeName = escapeHtml(record.customer_name || 'there');
      const amountLabel = record.payment_method === 'COD' ? 'Payable on Delivery (COD)' : 'Amount Paid (UPI)';
      const html = `<!DOCTYPE html><html><body style="font-family:sans-serif;background:#f1f5f9;padding:32px 16px;"><div style="max-width:480px;margin:auto;background:#fff;border-radius:16px;padding:24px;"><h2>Order Confirmed — ${escapeHtml(orderCode)}</h2><p>Hi <strong>${safeName}</strong>, thank you for your stationery order on PrintGet.</p><p><strong>${amountLabel}:</strong> ₹${escapeHtml(record.total_amount)}</p><p><strong>Delivery Address:</strong> ${escapeHtml(record.address)}, ${escapeHtml(record.city)} - ${escapeHtml(record.pincode)}</p><p style="margin:20px 0;"><a href="${escapeHtml(trackLink)}" style="display:inline-block;background:#161513;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:700;">Track Your Order &rarr;</a></p><p style="font-size:13px;color:#64748b;">Need help? Contact <a href="mailto:support@printget.in">support@printget.in</a>.</p></div></body></html>`;
      const text = `Order Confirmed (${orderCode})\nHi ${record.customer_name || 'there'}, thank you for your PrintGet stationery order.\n${amountLabel}: Rs. ${record.total_amount}\nAddress: ${record.address}, ${record.city} - ${record.pincode}\nTrack order: ${trackLink}`;

      await transporter.sendMail({
        from: `"PrintGet Orders" <${FROM_EMAIL}>`,
        sender: FROM_EMAIL,
        replyTo: 'support@printget.in',
        to: email,
        subject,
        text,
        html,
        messageId: `<${entityRef}.${Date.now()}@${FROM_DOMAIN}>`,
      });
      return res.status(200).json({ success: true, message: `E-Com email sent: ${subject}` });
    }

    if (table !== 'print_jobs') {
      return res.status(200).json({ message: 'Ignored: unsupported table event' });
    }

    const customerEmail = String(record.customer_email || '').trim();
    if (!customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return res.status(200).json({ message: 'Skipped: no valid customer email' });
    }

    const customerName = record.customer_name;
    const filename = record.filename;
    const orderId = String(record.id || '');
    const shortId = orderId ? orderId.slice(0, 8) : 'PrintGet';
    const displayOrderId = record.shop_order_number
      ? `ID - ${record.shop_order_number}`
      : (orderId ? `ID - ${shortId}` : '—');
    const amount = record.total_cost;
    const paymentMethod = record.payment_method || (record.payment_status === 'paid' ? 'PhonePe (Online)' : 'Online');
    const shopName = await resolveShopName(record.shop_id);

    let subject = '';
    let emailHTML = '';
    let emailText = '';
    let entityRef = '';

    if (record.job_status === 'pending' && record.payment_status === 'paid' && old_record?.payment_status !== 'paid') {
      subject = `Order received — ${shortId}`;
      entityRef = `confirmed-${orderId || Date.now()}`;
      emailHTML = buildConfirmedHTML(customerName, filename, shopName, orderId, amount, paymentMethod, displayOrderId);
      emailText = buildPlainText({
        heading: 'Order received',
        intro: 'Your payment was successful and your print job is now in the queue. We will notify you again as soon as it is ready for pickup.',
        customerName, filename, shopName, orderId, displayOrderId, amount, paymentMethod,
        statusText: 'In Queue',
      });
    } else if (record.job_status === 'completed' && old_record?.job_status !== 'completed') {
      subject = `Your print is ready for pickup — ${shortId}`;
      entityRef = `ready-${orderId || Date.now()}`;
      emailHTML = buildReadyHTML(customerName, filename, shopName, orderId, amount, paymentMethod, displayOrderId);
      emailText = buildPlainText({
        heading: 'Your print is ready',
        intro: `Great news! Your print job has been completed and is waiting for you to collect it from the shop. Tell the shop ${displayOrderId}; the staff will match it with the ready packet and hand over your order.`,
        customerName, filename, shopName, orderId, displayOrderId, amount, paymentMethod,
        statusText: 'Ready for Pickup',
      });
    } else if (record.job_status === 'cancelled' && old_record?.job_status !== 'cancelled') {
      subject = `Your order was cancelled — ${shortId}`;
      entityRef = `cancelled-${orderId || Date.now()}`;
      emailHTML = buildCancelledHTML(customerName, filename, shopName, orderId, amount, paymentMethod, displayOrderId);
      emailText = buildPlainText({
        heading: 'Order cancelled',
        intro: 'Unfortunately, your print job has been cancelled by the shop. Please contact them for more details, or reply to this email and we will help.',
        customerName, filename, shopName, orderId, displayOrderId, amount, paymentMethod,
        statusText: 'Cancelled',
      });
    } else {
      return res.status(200).json({ message: 'Ignored: no relevant status change' });
    }

    const messageId = `<${entityRef}.${Date.now()}@${FROM_DOMAIN}>`;
    const listUnsubscribeMailto = `mailto:support@printget.in?subject=Unsubscribe%20${encodeURIComponent(orderId)}`;

    await transporter.sendMail({
      from: `"PrintGet Orders" <${FROM_EMAIL}>`,
      sender: FROM_EMAIL,
      replyTo: 'support@printget.in',
      to: customerEmail,
      subject,
      text: emailText,
      html: emailHTML,
      messageId,
      headers: {
        'List-Unsubscribe': `<${listUnsubscribeMailto}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        'X-Entity-Ref-ID': entityRef,
        'X-Auto-Response-Suppress': 'OOF, AutoReply',
        'Auto-Submitted': 'auto-generated',
        'Precedence': 'transactional',
      },
    });

    return res.status(200).json({ success: true, message: `Email sent: ${subject}` });
  } catch (error) {
    console.error('❌ Email sending failed:', error.message);
    return res.status(500).json({ error: 'Failed to send email' });
  }
}

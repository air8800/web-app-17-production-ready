import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import nodemailer from 'nodemailer';

const FROM_EMAIL = process.env.EMAIL_USER || 'hello@printget.in';
const FROM_DOMAIN = (FROM_EMAIL.split('@')[1] || 'printget.in').toLowerCase();
const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function getOtpSecret() {
  const configured = process.env.PARTNER_OTP_SECRET || process.env.WEBHOOK_SECRET;
  if (configured) return configured;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (serviceKey) {
    return crypto.createHmac('sha256', serviceKey).update('printget-partner-otp-key').digest('hex');
  }
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production') {
    throw new Error('PARTNER_OTP_SECRET is not configured');
  }
  return 'printget-dev-partner-otp';
}

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const transporter = nodemailer.createTransport({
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

export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

// Keep CORS compatible with Electron desktop partner app (file:// / custom origin)
export function cors(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return true;
  }
  return false;
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtp(email, code) {
  return crypto.createHash('sha256').update(`${getOtpSecret()}:${email}:${code}`).digest('hex');
}

export async function storeOtp(supabase, email, code) {
  const { error } = await supabase.from('partner_otp').upsert(
    {
      email,
      code_hash: hashOtp(email, code),
      expires_at: new Date(Date.now() + OTP_TTL_MS).toISOString(),
      attempts: 0,
      created_at: new Date().toISOString(),
    },
    { onConflict: 'email' }
  );
  if (error) throw error;
}

export async function verifyStoredOtp(supabase, email, code) {
  const { data: row, error } = await supabase
    .from('partner_otp')
    .select('*')
    .eq('email', email)
    .maybeSingle();

  if (error) throw error;
  if (!row) return { ok: false, error: 'No verification code found. Request a new one.' };

  if (new Date(row.expires_at).getTime() < Date.now()) {
    await supabase.from('partner_otp').delete().eq('email', email);
    return { ok: false, error: 'Code expired. Request a new one.' };
  }

  const currentAttempts = row.attempts || 0;
  if (currentAttempts >= MAX_ATTEMPTS) {
    await supabase.from('partner_otp').delete().eq('email', email);
    return { ok: false, error: 'Too many attempts. Request a new code.' };
  }

  const expectedHash = hashOtp(email, code);
  const hashMatch = crypto.timingSafeEqual(
    Buffer.from(String(row.code_hash || ''), 'utf8').subarray(0, 64).length === 64
      ? Buffer.from(String(row.code_hash), 'utf8')
      : Buffer.alloc(64),
    Buffer.from(expectedHash, 'utf8')
  );

  if (!hashMatch) {
    await supabase
      .from('partner_otp')
      .update({ attempts: currentAttempts + 1 })
      .eq('email', email)
      .lt('attempts', MAX_ATTEMPTS);
    return { ok: false, error: 'Invalid verification code.' };
  }

  // Atomic consume: ensure only one concurrent verification succeeds
  const { data: deletedRows, error: delErr } = await supabase
    .from('partner_otp')
    .delete()
    .eq('email', email)
    .eq('code_hash', row.code_hash)
    .select('email');

  if (delErr || !deletedRows || deletedRows.length === 0) {
    return { ok: false, error: 'Verification code already used. Request a new one.' };
  }

  return { ok: true };
}

export async function findOrCreateAuthUser(supabase, email) {
  const normalizedTarget = normalizeEmail(email);

  // Fast O(1) lookup via indexed shops.email -> auth.admin.getUserById before scanning auth list
  const { data: shopMatch } = await supabase
    .from('shops')
    .select('owner_id')
    .eq('email', normalizedTarget)
    .not('owner_id', 'is', null)
    .limit(1)
    .maybeSingle();

  if (shopMatch?.owner_id) {
    const { data: byId, error: byIdErr } = await supabase.auth.admin.getUserById(shopMatch.owner_id);
    if (!byIdErr && byId?.user?.id) {
      return byId.user;
    }
  }

  let page = 1;
  const perPage = 1000;
  let hasMore = true;

  while (hasMore) {
    const { data: listed, error: listError } = await supabase.auth.admin.listUsers({
      page,
      perPage,
    });
    if (listError) throw listError;

    const users = listed?.users || [];
    const existing = users.find((u) => u.email?.toLowerCase() === normalizedTarget);
    if (existing) return existing;

    hasMore = users.length >= perPage;
    page += 1;
  }

  const { data: created, error: createError } = await supabase.auth.admin.createUser({
    email: normalizedTarget,
    email_confirm: true,
  });
  if (createError) throw createError;
  return created.user;
}

export async function createSessionForEmail(supabase, email) {
  const { data: linkData, error: linkError } = await supabase.auth.admin.generateLink({
    type: 'magiclink',
    email,
  });
  if (linkError) throw linkError;

  const tokenHash = linkData?.properties?.hashed_token;
  if (!tokenHash) throw new Error('Could not generate auth session');

  const { data: sessionData, error: sessionError } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: 'email',
  });
  if (sessionError) throw sessionError;
  if (!sessionData?.session) throw new Error('Could not establish session');

  return sessionData;
}

export async function checkNeedsOnboarding(supabase, userId) {
  const { data: shops } = await supabase
    .from('shops')
    .select('id, name, address, phone')
    .eq('owner_id', userId)
    .limit(1);

  if (!shops?.length) return true;
  const shop = shops[0];
  return !shop.name || !shop.address || !shop.phone;
}

function preheader(text) {
  return `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#f1f5f9;opacity:0;">${escapeHtml(text)}</div>`;
}

export async function sendPartnerOtpEmail(toEmail, code) {
  if (!process.env.EMAIL_PASS) {
    throw new Error('EMAIL_PASS is not configured on Vercel');
  }

  const safeCode = escapeHtml(code);
  const subject = 'Your PrintGet verification code';
  const html = `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#f1f5f9;font-family:sans-serif;">
    ${preheader(`Your PrintGet verification code is ${code}. It expires in 10 minutes.`)}
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;"><tr><td align="center">
    <table width="100%" style="max-width:480px;background:#fff;border-radius:16px;overflow:hidden;">
      <tr><td style="background:linear-gradient(135deg,#2563eb,#4f46e5);padding:32px 24px;text-align:center;color:#fff;">
        <h1 style="margin:0;font-size:22px;">Verify your email</h1>
      </td></tr>
      <tr><td style="padding:28px 24px;">
        <p style="color:#1e293b;font-size:15px;">Enter this code in the desktop app:</p>
        <p style="text-align:center;font-size:36px;font-weight:800;letter-spacing:8px;color:#2563eb;">${safeCode}</p>
        <p style="color:#64748b;font-size:13px;">Expires in 10 minutes.</p>
      </td></tr>
    </table></td></tr></table></body></html>`;

  await transporter.sendMail({
    from: `"PrintGet" <${FROM_EMAIL}>`,
    sender: FROM_EMAIL,
    replyTo: 'support@printget.in',
    to: toEmail,
    subject,
    text: `Your PrintGet verification code: ${code}\n\nExpires in 10 minutes.\n\n— PrintGet`,
    html,
    messageId: `<partner-otp.${Date.now()}@${FROM_DOMAIN}>`,
  });
}

export async function sendPartnerWelcomeEmail(toEmail, shopName, ownerName) {
  if (!process.env.EMAIL_PASS) {
    throw new Error('EMAIL_PASS is not configured on Vercel');
  }

  const safeOwner = escapeHtml(ownerName || 'there');
  const safeShop = escapeHtml(shopName || 'Your shop');
  const subject = 'Welcome to PrintGet Shop Network';
  const html = `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#f1f5f9;font-family:sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;"><tr><td align="center">
    <table width="100%" style="max-width:480px;background:#fff;border-radius:16px;overflow:hidden;">
      <tr><td style="background:linear-gradient(135deg,#0ea5e9,#3b82f6);padding:32px 24px;text-align:center;color:#fff;">
        <h1 style="margin:0;font-size:22px;">Welcome aboard!</h1>
      </td></tr>
      <tr><td style="padding:28px 24px;color:#1e293b;font-size:15px;line-height:1.6;">
        <p>Hi <strong>${safeOwner}</strong>,</p>
        <p><strong>${safeShop}</strong> is now on PrintGet. Open the desktop app to connect printers and start receiving orders.</p>
      </td></tr>
    </table></td></tr></table></body></html>`;

  await transporter.sendMail({
    from: `"PrintGet" <${FROM_EMAIL}>`,
    sender: FROM_EMAIL,
    replyTo: 'support@printget.in',
    to: toEmail,
    subject,
    text: `Welcome to PrintGet!\n\nHi ${ownerName || 'there'},\n\n${shopName || 'Your shop'} is ready.\n\n— PrintGet`,
    html,
    messageId: `<partner-welcome.${Date.now()}@${FROM_DOMAIN}>`,
  });
}

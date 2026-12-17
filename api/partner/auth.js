/**
 * Partner auth router (single serverless function).
 * Rewrites preserve legacy paths:
 *   /api/partner/auth/request-code
 *   /api/partner/auth/verify-code
 *   /api/partner/auth/complete-signup
 */

import {
  cors,
  normalizeEmail,
  isValidEmail,
  generateOtpCode,
  getSupabaseAdmin,
  storeOtp,
  sendPartnerOtpEmail,
  verifyStoredOtp,
  findOrCreateAuthUser,
  createSessionForEmail,
  checkNeedsOnboarding,
  sendPartnerWelcomeEmail,
} from '../lib/partnerAuthUtils.js';
import { enforceRateLimit } from '../lib/rateLimit.js';

async function handleRequestCode(req, res) {
  const email = normalizeEmail(req.body?.email);
  if (!isValidEmail(email)) {
    return res.status(400).json({ success: false, error: 'Invalid email address' });
  }

  const supabase = getSupabaseAdmin();
  const { data: existing } = await supabase
    .from('partner_otp')
    .select('created_at')
    .eq('email', email)
    .maybeSingle();

  if (existing?.created_at) {
    const ageMs = Date.now() - new Date(existing.created_at).getTime();
    if (ageMs < 60_000) {
      return res.status(429).json({
        success: false,
        error: 'Please wait a minute before requesting another code.',
      });
    }
  }

  const code = generateOtpCode();
  await sendPartnerOtpEmail(email, code);
  await storeOtp(supabase, email, code);

  return res.status(200).json({
    success: true,
    message: 'Verification code sent from hello@printget.in',
  });
}

async function handleVerifyCode(req, res) {
  const email = normalizeEmail(req.body?.email);
  const code = String(req.body?.code || '').replace(/\D/g, '').slice(0, 6);

  if (!isValidEmail(email)) {
    return res.status(400).json({ success: false, error: 'Invalid email address' });
  }
  if (code.length !== 6) {
    return res.status(400).json({ success: false, error: 'Enter the 6-digit code' });
  }

  const supabase = getSupabaseAdmin();
  const otpResult = await verifyStoredOtp(supabase, email, code);
  if (!otpResult.ok) {
    return res.status(401).json({ success: false, error: otpResult.error });
  }

  const user = await findOrCreateAuthUser(supabase, email);
  const sessionData = await createSessionForEmail(supabase, email);
  const needsOnboarding = await checkNeedsOnboarding(supabase, user.id);

  return res.status(200).json({
    success: true,
    access_token: sessionData.session.access_token,
    refresh_token: sessionData.session.refresh_token,
    user: { id: user.id, email: user.email || email },
    needsOnboarding,
  });
}

async function handleCompleteSignup(req, res) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    return res.status(401).json({ success: false, error: 'Missing authorization token' });
  }

  const supabase = getSupabaseAdmin();
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData?.user) {
    return res.status(401).json({ success: false, error: 'Invalid or expired session' });
  }

  const user = userData.user;
  const body = req.body || {};
  const shopName = String(body.shopName || '').trim().slice(0, 100);
  const ownerName = String(body.name || '').trim().slice(0, 80);

  const { data: shops } = await supabase
    .from('shops')
    .select('id, name')
    .eq('owner_id', user.id)
    .limit(1);

  const shopId = shops?.[0]?.id || null;
  const resolvedShopName = shops?.[0]?.name || shopName;

  if (user.email) {
    await sendPartnerWelcomeEmail(user.email, resolvedShopName, ownerName);
  }

  return res.status(200).json({
    success: true,
    shopId,
    message: 'Welcome email sent from hello@printget.in',
  });
}

export default async function handler(req, res) {
  if (cors(req, res)) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const action = String(req.query?.action || req.body?.action || 'request-code');

  if (action === 'request-code' || action === 'verify-code') {
    if (!enforceRateLimit(req, res, {
      scope: `partner-auth-${action}`,
      maxRequests: action === 'request-code' ? 10 : 20,
      windowMs: 10 * 60_000,
      message: 'Too many login attempts. Please wait a few minutes.',
    })) {
      return;
    }
    const emailKey = normalizeEmail(req.body?.email || '');
    if (emailKey && !enforceRateLimit(req, res, {
      scope: `partner-email-${action}`,
      key: `${action}:${emailKey}`,
      maxRequests: action === 'request-code' ? 5 : 10,
      windowMs: 15 * 60_000,
      message: 'Too many attempts for this email. Please wait before trying again.',
    })) {
      return;
    }
  }

  try {
    if (action === 'request-code') return await handleRequestCode(req, res);
    if (action === 'verify-code') return await handleVerifyCode(req, res);
    if (action === 'complete-signup') return await handleCompleteSignup(req, res);
    return res.status(400).json({ success: false, error: 'Unsupported auth action' });
  } catch (error) {
    console.error(`❌ partner/auth (${action}):`, error.message);
    return res.status(500).json({
      success: false,
      error: 'Partner auth request failed',
    });
  }
}

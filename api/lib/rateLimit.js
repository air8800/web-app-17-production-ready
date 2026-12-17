const buckets = new Map();
const MAX_BUCKETS = 5000;

export function getClientIp(req) {
  const xff = req.headers?.['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim().slice(0, 64);
  }
  const realIp = req.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim().slice(0, 64);
  }
  return String(req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

function sweepExpired(now) {
  if (buckets.size <= MAX_BUCKETS) return;
  for (const [k, entry] of buckets.entries()) {
    if (!entry || entry.resetAt <= now) {
      buckets.delete(k);
    }
  }
}

export function checkRateLimit(bucketKey, maxRequests, windowMs) {
  const now = Date.now();
  sweepExpired(now);

  const existing = buckets.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    buckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: Math.max(0, maxRequests - 1), retryAfterSeconds: 0 };
  }

  if (existing.count >= maxRequests) {
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSeconds: 0,
  };
}

export function enforceRateLimit(req, res, { scope, key, maxRequests, windowMs, message }) {
  const ip = getClientIp(req);
  const identifier = key ? `${scope}:${key}` : `${scope}:ip:${ip}`;
  const result = checkRateLimit(identifier, maxRequests, windowMs);
  if (!result.allowed) {
    res.setHeader('Retry-After', String(result.retryAfterSeconds));
    res.status(429).json({
      success: false,
      error: message || 'Too many requests. Please try again shortly.',
      retryAfterSeconds: result.retryAfterSeconds,
    });
    return false;
  }
  return true;
}

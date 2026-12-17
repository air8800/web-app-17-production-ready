import { mintWaPayLaunchToken } from './lib/checkoutSecurity.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const QUOTE_ID_REGEX = /^[a-zA-Z0-9_-]{1,40}$/;

/**
 * GET /api/wa-pay?jobId=<uuid>
 *
 * Read-only, WhatsApp link-preview safe launcher page.
 * Crawlers (WhatsApp/Telegram) read OG tags without executing client JS, so PhonePe
 * sessions are ONLY initiated once the user's real browser loads and invokes POST /api/phonepe-initiate.
 */
export default function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawJobId = Array.isArray(req.query?.jobId) ? req.query.jobId[0] : req.query?.jobId;
  const jobId = String(rawJobId || '').trim();
  if (!UUID_REGEX.test(jobId)) {
    return res.status(400).json({ error: 'Invalid or missing jobId' });
  }

  const APP_URL = (process.env.APP_URL || 'https://www.printget.in').replace(/\/$/, '');
  const rawPlatform = Array.isArray(req.query?.platform) ? req.query.platform[0] : req.query?.platform;
  const platform = rawPlatform === 'mobile' || rawPlatform === 'desktop' ? rawPlatform : null;
  const rawQuoteId = Array.isArray(req.query?.q) ? req.query.q[0] : req.query?.q;
  const quoteId = QUOTE_ID_REGEX.test(String(rawQuoteId || '').trim()) ? String(rawQuoteId).trim() : '';
  const launchToken = mintWaPayLaunchToken(jobId, quoteId);

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta property="og:title" content="Pay via PhonePe · PrintGet">
  <meta property="og:description" content="PrintGet · Verified Checkout">
  <meta property="og:image" content="${APP_URL}/og-image.png">
  <meta property="og:url" content="${APP_URL}">
  <meta property="og:type" content="website">
  <title>Opening Secure Payment — PrintGet</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; background: #f8fafc; margin: 0; padding: 24px; text-align: center; }
    .loader { border: 4px solid #dbeafe; border-top: 4px solid #2563eb; border-radius: 50%; width: 42px; height: 42px; animation: spin 0.9s linear infinite; margin-bottom: 18px; }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    h2 { color: #0f172a; font-size: 20px; margin: 0 0 8px; }
    p { color: #475569; font-size: 14px; max-width: 320px; margin: 0 0 20px; }
    .btn { background: #2563eb; color: #fff; padding: 12px 24px; border-radius: 10px; border: 0; font-size: 15px; font-weight: 700; cursor: pointer; display: none; text-decoration: none; }
    .err { color: #dc2626; font-size: 13px; margin-top: 12px; display: none; }
  </style>
</head>
<body>
  <div id="loader" class="loader"></div>
  <h2>Opening PhonePe / UPI...</h2>
  <p id="statusMsg">Connecting you to secure checkout. Please wait a moment.</p>
  <button id="payBtn" class="btn" type="button">Continue to Payment</button>
  <p id="errMsg" class="err"></p>

  <script>
    (function () {
      var jobId = ${JSON.stringify(jobId)};
      var quoteId = ${JSON.stringify(quoteId)};
      var launchToken = ${JSON.stringify(launchToken)};
      var platformOverride = ${JSON.stringify(platform)};
      var isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(navigator.userAgent || '');
      var platform = platformOverride || (isMobile ? 'mobile' : 'desktop');

      function startCheckout() {
        var btn = document.getElementById('payBtn');
        var err = document.getElementById('errMsg');
        var loader = document.getElementById('loader');
        err.style.display = 'none';
        loader.style.display = 'block';

        fetch('/api/phonepe-initiate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jobId: jobId,
            quoteId: quoteId || undefined,
            launchToken: launchToken,
            platform: platform
          })
        })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (res.ok && res.data && res.data.redirectUrl && /^https:\\/\\//i.test(res.data.redirectUrl)) {
            window.location.replace(res.data.redirectUrl);
            return;
          }
          loader.style.display = 'none';
          btn.style.display = 'inline-block';
          err.textContent = (res.data && res.data.error) || 'Could not start payment. Tap Retry.';
          err.style.display = 'block';
        })
        .catch(function () {
          loader.style.display = 'none';
          btn.style.display = 'inline-block';
          err.textContent = 'Network error. Please tap Continue to Payment.';
          err.style.display = 'block';
        });
      }

      document.getElementById('payBtn').addEventListener('click', startCheckout);
      startCheckout();
    })();
  </script>
</body>
</html>`);
}

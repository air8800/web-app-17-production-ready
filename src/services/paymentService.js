const isMobileDevice = () =>
  typeof navigator !== 'undefined' &&
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || '');

export const getCheckoutPlatform = () => (isMobileDevice() ? 'mobile' : 'desktop');

/**
 * Initiates a PhonePe Standard Checkout v2 payment session.
 * Returns { success, redirectUrl, merchantOrderId, checkoutMode }.
 */
export const initiatePhonePePayment = async ({ jobId, ecomOrderId, orderType, platform = getCheckoutPlatform() }) => {
  const response = await fetch('/api/phonepe-initiate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jobId, ecomOrderId, orderType, platform }),
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    throw new Error(`Payment server returned non-JSON response (HTTP ${response.status})`);
  }

  if (!response.ok || !data.success) {
    throw new Error(data.error || data.message || `Failed to initiate payment (HTTP ${response.status})`);
  }

  return data;
};

export const verifyPhonePePayment = async (merchantOrderId, { jobId, ecomOrderId } = {}) => {
  const params = new URLSearchParams({ orderId: merchantOrderId });
  if (jobId) params.set('jobId', jobId);
  if (ecomOrderId) params.set('ecomOrderId', ecomOrderId);

  const response = await fetch(`/api/phonepe-status?${params.toString()}`, { method: 'GET' });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Payment status check failed');
  }

  return data;
};

/** Immediate redirect — fastest path to PhonePe PayPage. */
export function openPhonePeCheckout({ redirectUrl }) {
  window.location.replace(redirectUrl);
}

export async function startPhonePeCheckoutForJob(jobId) {
  const platform = getCheckoutPlatform();
  const { redirectUrl, merchantOrderId } = await initiatePhonePePayment({ jobId, platform });
  localStorage.setItem(`pp_txn_${jobId}`, merchantOrderId);
  openPhonePeCheckout({ redirectUrl });
}

/**
 * After PhonePe redirect: server verifies status, amount, and jobId binding
 * and updates Supabase server-side (never trusting browser updates).
 */
export async function confirmPhonePeReturn(jobId, merchantOrderId) {
  const POLL_INTERVAL_MS = 1000;
  const MAX_ATTEMPTS = 20;
  let lastResult = null;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      lastResult = await verifyPhonePePayment(merchantOrderId, { jobId });
      if (lastResult.state !== 'PENDING') break;
    } catch {
      // Transient gateway/network failure — keep polling briefly
    }
    if (attempt < MAX_ATTEMPTS - 1) {
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    }
  }

  if (lastResult?.success && lastResult.state === 'COMPLETED') {
    return { ok: true };
  }

  return { ok: false, state: lastResult?.state || 'PENDING', message: lastResult?.message };
}

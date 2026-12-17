import crypto from 'crypto';
import { computePrintOrderCost, parseSelectedPageCount, roundCurrency } from './printPricing.js';

const LAUNCH_TOKEN_TTL_MS = 2 * 60 * 60 * 1000;

function getLaunchTokenSecret() {
  const raw =
    process.env.WA_PAY_LAUNCH_SECRET ||
    process.env.PARTNER_OTP_SECRET ||
    process.env.WEBHOOK_SECRET ||
    process.env.PHONEPE_CLIENT_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (raw) {
    return crypto.createHash('sha256').update(`pg-wapay-launch:${raw}`).digest();
  }
  return crypto.createHash('sha256').update('pg-dev-wapay-launch').digest();
}

export function mintWaPayLaunchToken(jobId, quoteId = '') {
  const exp = Date.now() + LAUNCH_TOKEN_TTL_MS;
  const payload = `${String(jobId || '')}|${String(quoteId || '')}|${exp}`;
  const sig = crypto.createHmac('sha256', getLaunchTokenSecret()).update(payload).digest('base64url');
  return `${exp}.${sig}`;
}

export function verifyWaPayLaunchToken(token, jobId, quoteId = '') {
  if (!token || typeof token !== 'string' || !jobId) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const exp = Number(parts[0]);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;

  const payload = `${String(jobId)}|${String(quoteId || '')}|${exp}`;
  const expectedSig = crypto.createHmac('sha256', getLaunchTokenSecret()).update(payload).digest('base64url');
  const bufA = Buffer.from(parts[1], 'utf8');
  const bufB = Buffer.from(expectedSig, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function normalizeHost(urlString) {
  const host = new URL(urlString).hostname.toLowerCase();
  return host.startsWith('www.') ? host.slice(4) : host;
}

export function isLocalOrigin(urlString) {
  try {
    const host = new URL(urlString).hostname.toLowerCase();
    return host === 'localhost' || host === '127.0.0.1';
  } catch {
    return false;
  }
}

export function isAllowedRequestOrigin(originHeader, appUrl) {
  if (!originHeader) return false;

  const allowedHosts = new Set(['printget.in']);
  if (process.env.VERCEL_URL) {
    allowedHosts.add(process.env.VERCEL_URL.toLowerCase().replace(/^www\./, ''));
  }
  try {
    if (appUrl) allowedHosts.add(normalizeHost(appUrl));
  } catch {
    /* ignore invalid APP_URL */
  }

  try {
    const host = normalizeHost(originHeader);
    return allowedHosts.has(host);
  } catch {
    return false;
  }
}

export function isTrustedCheckoutRequest(req, { appUrl, isProd, jobId = '', quoteId = '' }) {
  const origin = req.headers['origin'] || req.headers['referer'] || '';
  const secFetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  const launchToken = String(req.body?.launchToken || '');

  if (launchToken && jobId && verifyWaPayLaunchToken(launchToken, jobId, quoteId)) {
    return { ok: true, via: 'launchToken' };
  }

  if (origin) {
    const localAllowed = !isProd && isLocalOrigin(origin);
    if (localAllowed || isAllowedRequestOrigin(origin, appUrl)) {
      return { ok: true, via: 'origin' };
    }
    return { ok: false, reason: 'disallowed_origin' };
  }

  if (secFetchSite === 'same-origin') {
    return { ok: true, via: 'sec-fetch-site' };
  }

  return { ok: false, reason: 'missing_origin_and_token' };
}

export function parseRecipeObject(rawRecipe) {
  if (!rawRecipe) return {};
  if (typeof rawRecipe === 'object' && !Array.isArray(rawRecipe)) {
    return { ...rawRecipe };
  }
  if (typeof rawRecipe === 'string') {
    try {
      const parsed = JSON.parse(rawRecipe);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      /* ignore */
    }
  }
  return {};
}

export function serializeRecipeForTable(tableName, obj) {
  if (tableName === 'print_checkouts') {
    return JSON.stringify(obj || {});
  }
  return obj || {};
}

export function canonicalSelectedPages(val) {
  if (Array.isArray(val)) return JSON.stringify(val.map(Number));
  if (typeof val === 'string') return val.trim();
  return '';
}

export function buildFrozenCheckoutSnapshot(row, expectedCost) {
  return {
    file_url: String(row.file_url || ''),
    filename: String(row.filename || ''),
    copies: Math.max(1, parseInt(row.copies, 10) || 1),
    paper_size: String(row.paper_size || 'A4'),
    color_mode: String(row.color_mode || 'BW'),
    print_type: String(row.print_type || 'Single'),
    pages_per_sheet: Math.max(1, parseInt(row.pages_per_sheet, 10) || 1),
    order_identification: String(row.order_identification || 'ON_PAGE'),
    total_pages: Number(row.total_pages) || 0,
    selected_pages: canonicalSelectedPages(row.selected_pages),
    total_cost: roundCurrency(expectedCost),
    locked_at: new Date().toISOString(),
  };
}

export function parseQuoteIdFromUdf1(udf1 = '') {
  const m = String(udf1 || '').match(/\|q:([a-zA-Z0-9_-]{1,40})/);
  return m ? m[1] : '';
}

export function parseJobIdFromUdf1(udf1 = '') {
  const m = String(udf1 || '').match(/^jobId:([^|]+)/);
  return m ? m[1].trim() : '';
}

export function resolveLockedPaymentDetails({ row, merchantOrderId = '', udf1 = '', quoteId = '' }) {
  const recipe = parseRecipeObject(row?.recipe);
  const resolvedQuoteId =
    String(quoteId || '').trim() ||
    parseQuoteIdFromUdf1(udf1) ||
    recipe?.waTxns?.[merchantOrderId]?.quoteId ||
    '';

  const quoteSnapshot =
    resolvedQuoteId && recipe?.waQuotes && typeof recipe.waQuotes === 'object'
      ? recipe.waQuotes[resolvedQuoteId] || null
      : null;

  const txnRecord =
    merchantOrderId && recipe?.waTxns && typeof recipe.waTxns === 'object'
      ? recipe.waTxns[merchantOrderId] || null
      : null;

  const quoteRawCost = quoteSnapshot?.expectedCost ?? quoteSnapshot?.amount;
  const expectedCost =
    quoteRawCost != null
      ? Number(quoteRawCost)
      : (txnRecord?.amount != null ? Number(txnRecord.amount) : Number(row?.total_cost));

  return {
    quoteId: resolvedQuoteId,
    quoteSnapshot,
    txnRecord,
    expectedCost: Number.isFinite(expectedCost) ? roundCurrency(expectedCost) : 0,
  };
}

export async function verifyCheckoutIntegrityBeforePromote(supabase, checkoutRow, paidPaise) {
  const recipe = parseRecipeObject(checkoutRow?.recipe);
  const snap = recipe?._pgSnapshot;

  if (snap) {
    const mismatchField =
      (String(checkoutRow.file_url || '') !== snap.file_url && 'file_url') ||
      (Math.max(1, parseInt(checkoutRow.copies, 10) || 1) !== snap.copies && 'copies') ||
      (String(checkoutRow.paper_size || 'A4') !== snap.paper_size && 'paper_size') ||
      (String(checkoutRow.color_mode || 'BW') !== snap.color_mode && 'color_mode') ||
      (String(checkoutRow.print_type || 'Single') !== snap.print_type && 'print_type') ||
      (Math.max(1, parseInt(checkoutRow.pages_per_sheet, 10) || 1) !== snap.pages_per_sheet && 'pages_per_sheet') ||
      (String(checkoutRow.order_identification || 'ON_PAGE') !== snap.order_identification && 'order_identification') ||
      ((Number(checkoutRow.total_pages) || 0) !== (Number(snap.total_pages) || 0) && 'total_pages') ||
      (canonicalSelectedPages(checkoutRow.selected_pages) !== (snap.selected_pages || '') && 'selected_pages');

    if (mismatchField) {
      return {
        ok: false,
        reason: `Checkout tampered after initiation (${mismatchField} modified)`,
      };
    }
  }

  const pageCount = parseSelectedPageCount(checkoutRow.selected_pages, checkoutRow.total_pages);
  if (checkoutRow.shop_id && pageCount > 0) {
    const { data: configs } = await supabase
      .from('cost_configs')
      .select('*')
      .eq('shop_id', checkoutRow.shop_id)
      .eq('is_active', true);

    if (Array.isArray(configs) && configs.length > 0) {
      const computed = computePrintOrderCost(configs, {
        paperSize: checkoutRow.paper_size,
        colorMode: checkoutRow.color_mode,
        printType: checkoutRow.print_type,
        pagesPerSheet: checkoutRow.pages_per_sheet || 1,
        copies: checkoutRow.copies || 1,
        pages: pageCount,
        orderIdentification: checkoutRow.order_identification || 'ON_PAGE',
      });
      if (!computed.error && computed.cost > 0) {
        const expectedPaise = Math.round(Number(computed.cost) * 100);
        if (!Number.isFinite(paidPaise) || paidPaise < expectedPaise - 1) {
          return {
            ok: false,
            reason: `Paid amount (${paidPaise}) below server-computed price (${expectedPaise})`,
          };
        }
      }
    }
  }

  return { ok: true };
}

export function buildWaSettlementPatch(existing, { merchantOrderId, udf1, paidPaise, phonePeOrderId, pgMode }) {
  const details = resolveLockedPaymentDetails({ row: existing, merchantOrderId, udf1 });
  const expectedPaise = Math.round(Number(details.expectedCost) * 100);
  if (!Number.isFinite(paidPaise) || !Number.isFinite(expectedPaise) || expectedPaise <= 0 || paidPaise < expectedPaise - 1) {
    return {
      ok: false,
      paidPaise,
      expectedPaise,
      reason: 'Paid amount missing or below expected order amount',
    };
  }

  const nowIso = new Date().toISOString();
  const recipe = parseRecipeObject(existing?.recipe);
  const patch = {
    payment_status: 'paid',
    payment_method: 'PhonePe',
    phonepe_txn_id: phonePeOrderId || existing.phonepe_txn_id || null,
    updated_at: nowIso,
    ...(pgMode ? { pg_payment_mode: pgMode } : {}),
  };

  const snap = details.quoteSnapshot;
  const snapPages = Number(snap?.pages ?? snap?.totalPages ?? 0);
  const snapCost = Number(snap?.expectedCost ?? snap?.amount ?? details.expectedCost ?? 0);
  const snapCovered = Array.isArray(snap?.coveredFiles)
    ? snap.coveredFiles
    : (Array.isArray(snap?.bundledFiles) ? snap.bundledFiles : []);
  const existingCost = Number(existing?.total_cost || 0);
  const hasMoreCostThanQuote = snapCost > 0 && existingCost > snapCost + 0.01;
  const hasMorePagesThanQuote = snapPages > 0 && Number(existing.total_pages) > snapPages;

  if (snap && (snapCovered.length > 0 || hasMorePagesThanQuote || hasMoreCostThanQuote)) {
    const currentBundled = Array.isArray(recipe.bundledFiles) ? recipe.bundledFiles : [];
    const coveredIds = new Set(snapCovered.map((f) => f?.id).filter(Boolean).map(String));
    const coveredNames = new Set(snapCovered.map((f) => f?.fileName || f?.filename).filter(Boolean).map(String));
    const isFileCovered = (f) =>
      Boolean((f?.id && coveredIds.has(String(f.id))) || ((f?.fileName || f?.filename) && coveredNames.has(String(f.fileName || f.filename))));
    const leftoverFiles = currentBundled.filter((f) => !isFileCovered(f));

    if (leftoverFiles.length > 0 || hasMorePagesThanQuote || hasMoreCostThanQuote) {
      patch.total_cost = roundCurrency(snapCost);
      if (snapPages > 0) patch.total_pages = snapPages;
      if (snapCovered.length === 1 && (snapCovered[0]?.fileName || snapCovered[0]?.filename)) {
        patch.filename = snapCovered[0].fileName || snapCovered[0].filename;
      } else if (snapCovered.length > 1) {
        patch.filename = `${snapCovered.length}_Files_Merged.pdf`;
      }
      const nextRecipe = {
        ...recipe,
        ...(currentBundled.length > 0
          ? { bundledFiles: currentBundled.filter((f) => isFileCovered(f)) }
          : {}),
        splitRemainder: {
          sourceQuoteId: details.quoteId,
          coveredPages: snapPages,
          coveredCost: roundCurrency(snapCost),
          remainingAmount: roundCurrency(Math.max(0, existingCost - snapCost)),
          leftoverFiles,
          previousTotalCost: existingCost,
          previousTotalPages: Number(existing.total_pages) || 0,
          paidAt: nowIso,
        },
      };
      patch.recipe = nextRecipe;
    }
  }

  return { ok: true, patch, details };
}


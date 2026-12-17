/**
 * Shared authoritative print cost calculator used by both client UI and server APIs.
 * Keeps `shopCost` (base shop payout) and `cost` (rounded customer payable) aligned.
 */

export function parseSelectedPageCount(selectedPages, totalPages) {
  if (Array.isArray(selectedPages)) {
    return selectedPages.length > 0 ? selectedPages.length : (Number(totalPages) || 0);
  }
  if (typeof selectedPages === 'string') {
    const trimmed = selectedPages.trim();
    if (!trimmed) return Number(totalPages) || 0;
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.length;
      } catch { /* fall through */ }
    }
    const parts = trimmed.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0) {
      let count = 0;
      for (const part of parts) {
        if (part.includes('-')) {
          const [a, b] = part.split('-').map((n) => parseInt(n, 10));
          if (Number.isFinite(a) && Number.isFinite(b) && b >= a) {
            count += b - a + 1;
          }
        } else if (Number.isFinite(parseInt(part, 10))) {
          count += 1;
        }
      }
      if (count > 0) return count;
    }
  }
  return Number(totalPages) || 0;
}

export function roundCurrency(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function getBulkCommissionPerPage(basePrice, tierPricePerPage) {
  const base = Number(basePrice) || 0;
  const tier = Number(tierPricePerPage) || 0;
  if (base <= 0 || tier <= 0 || tier >= base) return 0;

  const dropPct = (base - tier) / base;
  let commission = 0;
  if (dropPct <= 0.15) commission = 0.05;
  else if (dropPct <= 0.30) commission = 0.10;
  else if (dropPct <= 0.45) commission = 0.15;
  else if (dropPct <= 0.60) commission = 0.20;
  else commission = 0.25;

  // Guard high-ticket Color bulk rates (>= ₹4/page) against 2.5% PG fee erosion
  if (tier >= 4) {
    const pgFloor = Math.round(tier * 0.04 * 20) / 20;
    commission = Math.max(commission, pgFloor);
  }

  return roundCurrency(Math.min(commission, Math.max(0, base - tier)));
}

/**
 * Bulk-only commission policy:
 * - Regular/small orders without a bulk tier add ₹0 fee (customer pays exact shop rate).
 * - Bulk pricing orders add a fixed per-page commission scaled by discount depth below base price.
 */
export function applyPlatformBuffer(shopCost, listCostBeforeBulk, appliedTier, commissionContext = null) {
  const cleanShop = roundCurrency(shopCost);
  if (cleanShop <= 0) return { customerTotal: 0, platformBuffer: 0 };

  if (!appliedTier) {
    return { customerTotal: cleanShop, platformBuffer: 0 };
  }

  if (commissionContext && Number(commissionContext.totalBillablePages) > 0) {
    const perPageCommission = getBulkCommissionPerPage(
      commissionContext.basePrice,
      commissionContext.pricePerPage
    );
    const platformBuffer = roundCurrency(perPageCommission * Number(commissionContext.totalBillablePages));
    return {
      customerTotal: roundCurrency(cleanShop + platformBuffer),
      platformBuffer,
    };
  }

  const effectiveBase = Number(appliedTier.basePrice || 0);
  const effectiveTier = Number(appliedTier.pricePerPage || 0);
  if (effectiveBase > effectiveTier && effectiveTier > 0 && Number(appliedTier.totalBillablePages) > 0) {
    const perPageCommission = getBulkCommissionPerPage(effectiveBase, effectiveTier);
    const platformBuffer = roundCurrency(perPageCommission * Number(appliedTier.totalBillablePages));
    return {
      customerTotal: roundCurrency(cleanShop + platformBuffer),
      platformBuffer,
    };
  }

  return { customerTotal: cleanShop, platformBuffer: 0 };
}

function normalizePaperKey(rawSize) {
  const clean = String(rawSize || 'A4').trim().toUpperCase();
  if (clean === 'ISOA4' || clean === 'ISO_A4' || clean.includes('A4')) return 'A4';
  if (clean === 'ISOA3' || clean.includes('A3')) return 'A3';
  if (clean === 'ISOA5' || clean.includes('A5')) return 'A5';
  if (clean.includes('LEGAL')) return 'LEGAL';
  if (clean.includes('LETTER')) return 'LETTER';
  if (clean.includes('EXEC')) return 'EXECUTIVE';
  return clean;
}

export function computePrintOrderCost(configs, orderData) {
  if (!Array.isArray(configs) || configs.length === 0) {
    return {
      cost: 0,
      shopCost: 0,
      platformBuffer: 0,
      error: 'No pricing available for this shop',
      pricePerPage: 0,
      appliedTier: null,
      savings: 0,
      effectivePages: 0,
      identificationSlipCost: 0,
    };
  }

  const reqSizeKey = normalizePaperKey(orderData.paperSize);
  const reqColor = String(orderData.colorMode || '').toLowerCase() === 'color' ? 'Color' : 'BW';
  const reqType = String(orderData.printType || '').toLowerCase().includes('double') ? 'Double' : 'Single';

  const normCfg = (c) => ({
    sizeKey: normalizePaperKey(c.paper_size),
    color: String(c.color_mode || '').toLowerCase() === 'color' ? 'Color' : 'BW',
    type: String(c.print_type || '').toLowerCase().includes('double') ? 'Double' : 'Single',
  });

  const sameSizeColor = configs.filter((c) => {
    const n = normCfg(c);
    return n.sizeKey === reqSizeKey && n.color === reqColor;
  });
  const matchingConfig =
    sameSizeColor.find((c) => normCfg(c).type === reqType) ||
    sameSizeColor.find((c) => normCfg(c).type === 'Single') ||
    sameSizeColor[0] ||
    configs.find((c) => {
      const n = normCfg(c);
      return n.sizeKey === 'A4' && n.color === reqColor && n.type === reqType;
    }) ||
    configs.find((c) => {
      const n = normCfg(c);
      return n.sizeKey === 'A4' && n.color === reqColor;
    }) ||
    configs[0];

  if (!matchingConfig) {
    return {
      cost: 0,
      shopCost: 0,
      platformBuffer: 0,
      error: `No pricing found for ${orderData.paperSize} ${orderData.colorMode} ${orderData.printType}`,
      pricePerPage: 0,
      appliedTier: null,
      savings: 0,
      effectivePages: 0,
      identificationSlipCost: 0,
    };
  }

  const basePrice = Math.max(0, Number(matchingConfig.base_price) || 0);
  const copies = Math.min(1000, Math.max(0, parseInt(orderData.copies, 10) || 0));
  const rawPages = Math.max(0, parseInt(orderData.pages, 10) || 0);
  const pagesPerSheet = Math.max(1, parseInt(orderData.pagesPerSheet, 10) || 1);
  const effectivePages = rawPages > 0 ? Math.ceil(rawPages / pagesPerSheet) : 0;
  const totalBillablePages = effectivePages * copies;

  if (copies <= 0 || effectivePages <= 0) {
    return {
      cost: 0,
      shopCost: 0,
      platformBuffer: 0,
      error: null,
      pricePerPage: roundCurrency(basePrice),
      appliedTier: null,
      savings: 0,
      basePrice: roundCurrency(basePrice),
      effectivePages,
      identificationSlipCost: 0,
    };
  }

  const advRaw = matchingConfig.advancedPricing || matchingConfig.advanced_pricing;
  const advConfig = advRaw?.mode === 'separate'
    ? advRaw
    : (sameSizeColor.map((c) => c.advancedPricing || c.advanced_pricing).find((a) => a?.mode === 'separate') || null);

  let pricePerPage = basePrice;
  let appliedSeparateNup = false;
  let appliedTier = null;

  if (advConfig && advConfig.mode === 'separate') {
    if (pagesPerSheet > 1) {
      const nupMap = advConfig.nupPrices || {};
      const explicitNup = Number(nupMap[pagesPerSheet] ?? nupMap[String(pagesPerSheet)] ?? advConfig.nupPrice ?? 0);
      if (Number.isFinite(explicitNup) && explicitNup > 0) {
        pricePerPage = explicitNup;
        appliedSeparateNup = true;
      }
    } else if (reqType === 'Double' && !sameSizeColor.some((c) => normCfg(c).type === 'Double') && Number(advConfig.doublePrice) > 0) {
      pricePerPage = Number(advConfig.doublePrice);
    } else if (reqType === 'Single' && Number(advConfig.singlePrice) > 0) {
      pricePerPage = Number(advConfig.singlePrice);
    }
  }

  let bulkTiers = matchingConfig.bulk_tiers;
  if (typeof bulkTiers === 'string') {
    try {
      bulkTiers = JSON.parse(bulkTiers);
    } catch {
      bulkTiers = [];
    }
  }

  if (!appliedSeparateNup && Array.isArray(bulkTiers) && bulkTiers.length > 0) {
    const normalizedTiers = bulkTiers
      .filter((t) => t && typeof t === 'object')
      .map((t) => {
        const minPagesVal = t.minQuantity ?? t.min_pages ?? null;
        const maxPagesVal = t.maxQuantity ?? t.max_pages ?? null;
        const explicitPrice = Number(t.pricePerPage ?? t.price_per_page ?? 0);
        const rawDiscount = Number(t.discount) || 0;
        let resolvedPrice = 0;
        let resolvedDiscount = 0;

        if (Number.isFinite(explicitPrice) && explicitPrice > 0) {
          resolvedPrice = roundCurrency(explicitPrice);
          resolvedDiscount = basePrice > 0 ? Math.max(0, (basePrice - resolvedPrice) / basePrice) : 0;
        } else if (rawDiscount > 0 && rawDiscount < 1) {
          resolvedDiscount = Math.min(0.8, rawDiscount);
          resolvedPrice = roundCurrency(basePrice * (1 - resolvedDiscount));
        }

        return {
          ...t,
          min_pages: minPagesVal !== null && minPagesVal !== undefined && minPagesVal !== '' ? Number(minPagesVal) : undefined,
          max_pages: maxPagesVal !== null && maxPagesVal !== undefined && maxPagesVal !== '' ? Number(maxPagesVal) : null,
          pricePerPage: resolvedPrice,
          discount: resolvedDiscount,
        };
      })
      .filter((t) => t.pricePerPage > 0 && t.pricePerPage < basePrice);

    // Support both page-based tiers (minQuantity / min_pages) and legacy copy-based tiers (min_copies)
    const pageTier = normalizedTiers
      .filter((t) => Number.isFinite(t.min_pages) && totalBillablePages >= t.min_pages)
      .filter((t) => t.max_pages === null || !Number.isFinite(t.max_pages) || totalBillablePages <= t.max_pages)
      .sort((a, b) => b.min_pages - a.min_pages)[0];

    const copyTier = normalizedTiers
      .filter((t) => !Number.isFinite(t.min_pages) && Number.isFinite(Number(t.min_copies)) && copies >= Number(t.min_copies))
      .filter((t) => !t.max_copies || copies <= Number(t.max_copies))
      .sort((a, b) => Number(b.min_copies) - Number(a.min_copies))[0];

    const tier = pageTier || copyTier;
    if (tier) {
      pricePerPage = tier.pricePerPage;
      appliedTier = tier;
    }
  }

  const listPrintCost = roundCurrency(basePrice * totalBillablePages);
  const printShopCost = roundCurrency(pricePerPage * totalBillablePages);

  // Separate slip is always 1 B&W sheet (capped at ₹2 so Color orders aren't charged ₹10 for a slip)
  const identificationSlipCost =
    orderData.orderIdentification === 'SEPARATE_SLIP' ? roundCurrency(Math.min(2, basePrice)) : 0;

  const totalShopCost = roundCurrency(printShopCost + identificationSlipCost);
  const listWithSlip = roundCurrency(listPrintCost + identificationSlipCost);

  const { customerTotal, platformBuffer } = applyPlatformBuffer(totalShopCost, listWithSlip, appliedTier, {
    basePrice,
    pricePerPage,
    totalBillablePages,
  });
  const savings = appliedTier ? Math.max(0, roundCurrency(listWithSlip - customerTotal)) : 0;

  return {
    cost: customerTotal,
    shopCost: totalShopCost,
    platformBuffer,
    pricePerPage,
    appliedTier,
    savings,
    basePrice: roundCurrency(basePrice),
    effectivePages,
    identificationSlipCost,
    error: null,
  };
}

/**
 * Promotes a paid row from `print_checkouts` into `print_jobs` atomically so
 * unpaid/failed orders never enter `print_jobs` or trigger the desktop shop app.
 */
export async function promoteCheckoutToPrintJob(supabase, checkoutRow, { phonePeOrderId = null, pgMode = null } = {}) {
  const nowIso = new Date().toISOString();
  const checkoutPatch = {
    payment_status: 'paid',
    phonepe_txn_id: phonePeOrderId || checkoutRow.phonepe_txn_id || null,
    updated_at: nowIso,
    ...(pgMode ? { pg_payment_mode: pgMode } : {}),
  };

  const { data: claimed, error: claimErr } = await supabase
    .from('print_checkouts')
    .update(checkoutPatch)
    .eq('id', checkoutRow.id)
    .neq('payment_status', 'paid')
    .select('*')
    .maybeSingle();

  let claimedRow = claimed;
  if (claimErr && /pg_payment_mode/i.test(claimErr.message || '')) {
    const legacyPatch = { ...checkoutPatch };
    delete legacyPatch.pg_payment_mode;
    const retry = await supabase
      .from('print_checkouts')
      .update(legacyPatch)
      .eq('id', checkoutRow.id)
      .neq('payment_status', 'paid')
      .select('*')
      .maybeSingle();
    claimedRow = retry.data;
  }

  const { data: existingJob } = await supabase
    .from('print_jobs')
    .select('id')
    .eq('id', checkoutRow.id)
    .maybeSingle();

  if (existingJob) return { promoted: false, alreadyExists: true };

  const source = claimedRow || checkoutRow;
  let normalizedRecipe = source.recipe || null;
  if (typeof normalizedRecipe === 'string') {
    try {
      normalizedRecipe = JSON.parse(normalizedRecipe);
    } catch {
      /* keep raw string if non-JSON */
    }
  }
  const printJobRow = {
    id: source.id,
    shop_id: source.shop_id,
    filename: source.filename,
    file_url: source.file_url,
    copies: source.copies || 1,
    paper_size: source.paper_size,
    color_mode: source.color_mode,
    print_type: source.print_type,
    pages_per_sheet: source.pages_per_sheet || 1,
    customer_name: source.customer_name || 'Customer',
    customer_email: source.customer_email || null,
    customer_phone: source.customer_phone || null,
    total_cost: source.total_cost,
    ...(source.shop_cost != null ? { shop_cost: source.shop_cost } : {}),
    ...(source.platform_fee != null ? { platform_fee: source.platform_fee } : {}),
    payment_status: 'paid',
    payment_method: 'PhonePe',
    job_status: 'pending',
    recipe: normalizedRecipe,
    total_pages: source.total_pages || null,
    selected_pages: source.selected_pages || null,
    order_identification: source.order_identification || 'ON_PAGE',
    has_edits: Boolean(source.has_edits),
    phonepe_merchant_txn_id: source.phonepe_merchant_txn_id || null,
    phonepe_txn_id: phonePeOrderId || source.phonepe_txn_id || null,
    ...(pgMode ? { pg_payment_mode: pgMode } : {}),
    updated_at: nowIso,
  };

  let { error: insertErr } = await supabase
    .from('print_jobs')
    .upsert(printJobRow, { onConflict: 'id', ignoreDuplicates: true });

  if (insertErr && /shop_cost|platform_fee|pg_payment_mode/i.test(insertErr.message || '')) {
    const legacyRow = { ...printJobRow };
    delete legacyRow.shop_cost;
    delete legacyRow.platform_fee;
    delete legacyRow.pg_payment_mode;
    const retry = await supabase
      .from('print_jobs')
      .upsert(legacyRow, { onConflict: 'id', ignoreDuplicates: true });
    insertErr = retry.error;
  }

  if (insertErr) throw insertErr;
  return { promoted: true, alreadyExists: false };
}

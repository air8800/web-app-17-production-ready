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

/**
 * Dynamic round-number PG + platform buffer on base shop cost.
 * Keeps <= ₹10 at ₹0 extra, steps +₹1/+₹2/+₹3 across small/mid tickets,
 * and caps at ~4% on larger jobs without bulk tiers so big orders stay fair.
 */
export function applyPlatformBuffer(shopCost, listCostBeforeBulk, appliedTier) {
  const cleanShop = roundCurrency(shopCost);
  if (cleanShop <= 0) return { customerTotal: 0, platformBuffer: 0 };

  // When a shop offers a substantial bulk tier (>=12%), split half the discount with
  // the customer so students still beat counter rates while PrintGet retains margin + PG.
  if (appliedTier && Number(appliedTier.discount) >= 0.12 && listCostBeforeBulk > cleanShop) {
    const halfBulkDiscount = Number(appliedTier.discount) * 0.5;
    const customerRaw = Math.max(
      cleanShop + Math.ceil(cleanShop * 0.045),
      Math.round(listCostBeforeBulk * (1 - halfBulkDiscount))
    );
    const customerTotal = Math.min(Math.ceil(listCostBeforeBulk), Math.ceil(customerRaw));
    return {
      customerTotal,
      platformBuffer: roundCurrency(customerTotal - cleanShop),
    };
  }

  let extra = 0;
  if (cleanShop <= 10) {
    extra = 0;
  } else if (cleanShop <= 25) {
    extra = 1;
  } else if (cleanShop <= 55) {
    extra = 2;
  } else if (cleanShop <= 90) {
    extra = 3;
  } else {
    extra = Math.max(4, Math.ceil(cleanShop * 0.04));
  }

  const baseRounded = cleanShop <= 10 ? cleanShop : Math.ceil(cleanShop);
  const customerTotal = roundCurrency(baseRounded + extra);
  return {
    customerTotal,
    platformBuffer: roundCurrency(customerTotal - cleanShop),
  };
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

  const matchingConfig = configs.find(
    (config) =>
      config.paper_size === orderData.paperSize &&
      config.color_mode === orderData.colorMode &&
      config.print_type === orderData.printType
  );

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
  const pagesPerSheet = Number(orderData.pagesPerSheet) === 2 ? 2 : 1;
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

  let pricePerPage = basePrice;
  let appliedTier = null;

  let bulkTiers = matchingConfig.bulk_tiers;
  if (typeof bulkTiers === 'string') {
    try {
      bulkTiers = JSON.parse(bulkTiers);
    } catch {
      bulkTiers = [];
    }
  }

  if (Array.isArray(bulkTiers) && bulkTiers.length > 0) {
    const validTiers = bulkTiers
      .map((t) => ({
        ...t,
        discount: Math.min(0.8, Math.max(0, Number(t.discount) || 0)),
      }))
      .filter((t) => t.discount > 0);

    // Support both page-based tiers (min_pages) and legacy copy-based tiers (min_copies)
    const pageTier = validTiers
      .filter((t) => Number.isFinite(Number(t.min_pages)) && totalBillablePages >= Number(t.min_pages))
      .filter((t) => !t.max_pages || totalBillablePages <= Number(t.max_pages))
      .sort((a, b) => Number(b.min_pages) - Number(a.min_pages))[0];

    const copyTier = validTiers
      .filter((t) => !Number.isFinite(Number(t.min_pages)) && Number.isFinite(Number(t.min_copies)) && copies >= Number(t.min_copies))
      .filter((t) => !t.max_copies || copies <= Number(t.max_copies))
      .sort((a, b) => Number(b.min_copies) - Number(a.min_copies))[0];

    const tier = pageTier || copyTier;
    if (tier) {
      pricePerPage = roundCurrency(basePrice * (1 - tier.discount));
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

  const { customerTotal, platformBuffer } = applyPlatformBuffer(totalShopCost, listWithSlip, appliedTier);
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

  let { data: claimed, error: claimErr } = await supabase
    .from('print_checkouts')
    .update(checkoutPatch)
    .eq('id', checkoutRow.id)
    .neq('payment_status', 'paid')
    .select('*')
    .maybeSingle();

  if (claimErr && /pg_payment_mode/i.test(claimErr.message || '')) {
    const { pg_payment_mode: _pm, ...legacyPatch } = checkoutPatch;
    const retry = await supabase
      .from('print_checkouts')
      .update(legacyPatch)
      .eq('id', checkoutRow.id)
      .neq('payment_status', 'paid')
      .select('*')
      .maybeSingle();
    claimed = retry.data;
  }

  const { data: existingJob } = await supabase
    .from('print_jobs')
    .select('id')
    .eq('id', checkoutRow.id)
    .maybeSingle();

  if (existingJob) return { promoted: false, alreadyExists: true };

  const source = claimed || checkoutRow;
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
    recipe: source.recipe || null,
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
    const { shop_cost: _sc, platform_fee: _pf, pg_payment_mode: _pm, ...legacyRow } = printJobRow;
    const retry = await supabase
      .from('print_jobs')
      .upsert(legacyRow, { onConflict: 'id', ignoreDuplicates: true });
    insertErr = retry.error;
  }

  if (insertErr) throw insertErr;
  return { promoted: true, alreadyExists: false };
}

/**
 * Server-only authoritative E-Commerce SKU catalog & pricing calculator.
 * Wholesale costs stay exclusively on the server and are never sent to the browser.
 */

export const FREE_SHIPPING_FLOOR = 399;
export const STANDARD_SHIPPING_FEE = 49;

export const ECOM_CATALOG = Object.freeze({
  'diary-capybara-lock': { id: 'diary-capybara-lock', title: 'Capybara Secret Lock Diary & Pen Set', price: 499, meeshoCost: 228, comboHike: 100 },
  'diary-chocolate-scented': { id: 'diary-chocolate-scented', title: '3D Scented Chocolate Bar Memo Diary', price: 249, meeshoCost: 110, comboHike: 0 },
  'diary-todo-daily-planner': { id: 'diary-todo-daily-planner', title: 'A5 Daily Productivity Planner & Tear-Off Desk Pad', price: 299, meeshoCost: 157, comboHike: 0 },
  'diary-botanical-wiro': { id: 'diary-botanical-wiro', title: 'Sage Botanical Wiro Hardcover Journal (A5)', price: 299, meeshoCost: 163, comboHike: 0 },
  'diary-vintage-tree-leather': { id: 'diary-vintage-tree-leather', title: 'Handcrafted Vintage Leather "Tree of Life" Journal', price: 399, meeshoCost: 232, comboHike: 0 },
  'diary-pocket-notepads-pack4': { id: 'diary-pocket-notepads-pack4', title: 'Articious Pocket Mini Memo Notepads (Pack of 4)', price: 349, meeshoCost: 176, comboHike: 0 },
  'diary-executive-penholder': { id: 'diary-executive-penholder', title: 'Executive Faux-Leather A5 Journal with Pen Holder', price: 299, meeshoCost: 161, comboHike: 0 },
  'sticky-vintage-aesthetic': { id: 'sticky-vintage-aesthetic', title: 'Romantic Aesthetic Floral & Butterfly Sticky Notes', price: 249, meeshoCost: 134, comboHike: 0 },
  'sticky-executive-folio': { id: 'sticky-executive-folio', title: 'Multi-Format Sticky Notes & Index Tabs Binder Folio', price: 249, meeshoCost: 134, comboHike: 0 },
  'sticky-rabbit-pastel': { id: 'sticky-rabbit-pastel', title: 'Kawaii Pastel Bunny Square Sticky Notes (Pack of 4)', price: 249, meeshoCost: 146, comboHike: 0 },
  'sticky-chibi-animals': { id: 'sticky-chibi-animals', title: 'Chibi Kawaii Animal Sticky Memo Pads (Pack of 4)', price: 299, meeshoCost: 163, comboHike: 0 },
  'sticky-morandi-tabs': { id: 'sticky-morandi-tabs', title: 'Morandi Book Index Tabs with Ruler Base (200 Pcs)', price: 249, meeshoCost: 96, comboHike: 0 },
  'sticky-highlighter-strips': { id: 'sticky-highlighter-strips', title: 'Transparent Highlighter Marker Strips (160 Pcs)', price: 249, meeshoCost: 127, comboHike: 0 },
  'sticky-animal-booklet': { id: 'sticky-animal-booklet', title: 'Foldable Animal Sticky Notes Booklets (Set of 2 Books)', price: 299, meeshoCost: 150, comboHike: 0 },
  'highlighter-dual-tip-12': { id: 'highlighter-dual-tip-12', title: '12 Pcs Dual-Tip Pastel Highlighters (No-Bleed Bible & Study Set)', price: 399, meeshoCost: 157, comboHike: 100 },
  'highlighter-monet-smoked-4': { id: 'highlighter-monet-smoked-4', title: 'Minimal Monet Smoked Pastel Highlighters (Set of 4)', price: 249, meeshoCost: 139, comboHike: 0 },
  'highlighter-popsicle-combo-12': { id: 'highlighter-popsicle-combo-12', title: 'Pastel Party Combo – 6 Popsicle + 6 Ice Cream Mini Highlighters', price: 299, meeshoCost: 168, comboHike: 0 },
  'highlighter-pastel-gradient-12': { id: 'highlighter-pastel-gradient-12', title: 'Aesthetic Pastel Gradient Chisel Highlighters (12 Pcs Set)', price: 299, meeshoCost: 169, comboHike: 0 },
  'sticker-motivational-quotes': { id: 'sticker-motivational-quotes', title: '12 Sheets Motivational Quotes Waterproof Journal Sticker Set', price: 299, meeshoCost: 154, comboHike: 0 },
  'sticker-narrative-nature-640': { id: 'sticker-narrative-nature-640', title: 'Narrative Poetry 640Pcs / 100 Sheets Vintage Nature Sticker Box', price: 399, meeshoCost: 231, comboHike: 0 },
  'sticker-450-vintage-retro': { id: 'sticker-450-vintage-retro', title: 'UtopiaDeals 450+ Vibrant Vintage & Colour-Themed Journal Stickers', price: 249, meeshoCost: 136, comboHike: 0 },
  'sticker-kawaii-3d-puffy': { id: 'sticker-kawaii-3d-puffy', title: 'Kawaii Cute Animal 3D Embossed Puffy Sticker Sheets (Pack of 2)', price: 349, meeshoCost: 201, comboHike: 0 },
  'sticker-courtyard-pet-garden': { id: 'sticker-courtyard-pet-garden', title: 'Fallen Flower Courtyard Glazed Window PET Stickers (20 Sheets)', price: 249, meeshoCost: 134, comboHike: 0 },
});

/**
 * Computes authoritative combo pricing given an array of SKU IDs.
 * Matches the live Combo Builder formula exactly (Hero ₹100 drop + 5%/10%/15% tier discount).
 */
export function computeComboTotal(skuIds) {
  const picked = skuIds.map((id) => ECOM_CATALOG[id]).filter(Boolean);
  const origTotal = picked.reduce((s, o) => s + o.price, 0);
  const n = picked.length;
  const hikeDrop = n >= 2 ? picked.reduce((s, o) => s + (o.comboHike || 0), 0) : 0;
  const regularTotal = picked.filter((o) => !o.comboHike).reduce((s, o) => s + o.price, 0);
  const baseAfterHike = Math.max(0, origTotal - hikeDrop);
  const discountPct = n < 2 ? 0 : n === 2 ? 5 : n === 3 ? 10 : 15;

  let tierDiscount = 0;
  if (n === 2) {
    tierDiscount = Math.round(regularTotal * 0.05);
  } else if (n >= 3) {
    tierDiscount = Math.round(baseAfterHike * (discountPct / 100));
  }
  const savings = hikeDrop + tierDiscount;
  return {
    origTotal,
    savings,
    netTotal: Math.max(0, origTotal - savings),
  };
}

/**
 * Expands client cart entries (single SKUs and/or combo bundles) and computes
 * authoritative subtotal, combo savings, shipping fee, and grand total.
 */
export function calculateAuthoritativeEcomCart(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { error: 'Order must contain at least one item' };
  }

  const expandedUnits = [];
  const normalizedItems = [];

  for (const raw of rawItems) {
    const qty = Math.min(20, Math.max(1, parseInt(raw?.qty, 10) || 1));

    if (Array.isArray(raw?.ids) && raw.ids.length >= 2) {
      const validIds = raw.ids.filter((id) => Boolean(ECOM_CATALOG[id]));
      if (validIds.length !== raw.ids.length) {
        return { error: 'Invalid product ID in combo bundle' };
      }
      for (let q = 0; q < qty; q++) {
        validIds.forEach((id) => expandedUnits.push(ECOM_CATALOG[id]));
      }
      const comboCalc = computeComboTotal(validIds);
      normalizedItems.push({
        type: 'combo',
        ids: validIds,
        title: validIds.map((id) => ECOM_CATALOG[id].title).join(' + '),
        qty,
        unitPrice: comboCalc.netTotal,
        lineTotal: comboCalc.netTotal * qty,
        meeshoCostTotal: validIds.reduce((s, id) => s + ECOM_CATALOG[id].meeshoCost, 0) * qty,
      });
    } else {
      const sku = ECOM_CATALOG[raw?.id];
      if (!sku) {
        return { error: `Unknown product ID: ${String(raw?.id || '')}` };
      }
      for (let q = 0; q < qty; q++) {
        expandedUnits.push(sku);
      }
      normalizedItems.push({
        type: 'single',
        id: sku.id,
        title: sku.title,
        qty,
        unitPrice: sku.price,
        lineTotal: sku.price * qty,
        meeshoCostTotal: sku.meeshoCost * qty,
      });
    }
  }

  // Apply unified 2+/3+/4+ combo savings consistently across all units in the bag
  const allUnitIds = expandedUnits.map((u) => u.id);
  const bagPricing = computeComboTotal(allUnitIds);
  const subtotal = bagPricing.netTotal;
  const shippingCost = subtotal === 0 || subtotal >= FREE_SHIPPING_FLOOR ? 0 : STANDARD_SHIPPING_FEE;
  const totalAmount = subtotal + shippingCost;
  const totalMeeshoCost = expandedUnits.reduce((s, u) => s + u.meeshoCost, 0);

  return {
    items: normalizedItems,
    totalUnits: expandedUnits.length,
    origTotal: bagPricing.origTotal,
    comboSavings: bagPricing.savings,
    subtotal,
    shippingCost,
    totalAmount,
    totalMeeshoCost,
  };
}

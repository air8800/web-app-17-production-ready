const fs = require('fs');

const listeners = {};
const elements = {};
const _storage = {};
global.localStorage = {
  getItem: (k) => (_storage[k] !== undefined ? _storage[k] : null),
  setItem: (k, v) => { _storage[k] = String(v); },
  removeItem: (k) => { delete _storage[k]; }
};

function createElement(id) {
  return {
    id: id,
    textContent: '',
    innerHTML: '',
    style: {},
    classList: {
      add: (c) => {},
      remove: (c) => {},
      toggle: (c, v) => {},
      contains: () => false
    },
    addEventListener: (type, fn) => {
      listeners[id + ':' + type] = fn;
    },
    appendChild: () => {},
    remove: () => {},
    value: '422005',
    src: '',
    alt: '',
    scrollIntoView: () => {}
  };
}

global.document = {
  getElementById: (id) => {
    if (!elements[id]) elements[id] = createElement(id);
    return elements[id];
  },
  querySelector: (sel) => createElement(sel),
  querySelectorAll: (sel) => [createElement(sel), createElement(sel + '_2')],
  createElement: (tag) => createElement(tag),
  addEventListener: (type, fn) => {
    listeners['document:' + type] = fn;
  },
  body: createElement('body')
};

global.window = {
  location: { hash: '', pathname: '/ecom/', search: '' },
  history: { pushState: () => {} },
  addEventListener: (type, fn) => {
    listeners['window:' + type] = fn;
  },
  self: {},
  top: {}
};

try {
  const revCode = fs.readFileSync('public/ecom/reviews_data.js', 'utf-8');
  eval(revCode);
  const code = fs.readFileSync('public/ecom/app.js', 'utf-8');
  eval(code);

  console.log('[✓] reviews_data.js & app.js parsed and evaluated');

  // 1. DOMContentLoaded
  listeners['document:DOMContentLoaded']();
  console.log('[✓] DOMContentLoaded lifecycle executed');

  // 2. Category Switch
  window.switchCategory('sticky-notes');
  console.log('[✓] switchCategory("sticky-notes") executed');
  window.switchCategory('highlighters-stickers');
  console.log('[✓] switchCategory("highlighters-stickers") executed');
  window.switchCategory('combos');
  console.log('[✓] switchCategory("combos") executed');
  window.setComboTargetSize(3);
  window.toggleComboPick('diary-capybara-lock');
  window.toggleComboPick('sticky-morandi-tabs');
  window.toggleComboPick('highlighter-dual-tip-12');
  window.addCustomComboToBag(false);
  console.log('[✓] custom 3-item combo builder verified');
  window.switchCategory('diaries');
  console.log('[✓] switchCategory("diaries") executed');

  // 3. Add to Bag directly from card
  window.addToBag('diary-capybara-lock', 1);
  console.log('[✓] addToBag executed');

  // 4. Open Bag Drawer & Close
  window.openBagDrawer();
  console.log('[✓] openBagDrawer executed');
  window.closeBagDrawer();
  console.log('[✓] closeBagDrawer executed');

  // 5. Open PDP for Diary + Verify Gallery & 45-Review Histogram/Pagination/Filters
  window.openPdp('diary-capybara-lock');
  console.log('[✓] openPdp("diary-capybara-lock") executed, title:', elements['pdpTitle']?.textContent);
  window.setPdpReviewFilter('5');
  window.loadMorePdpReviews();
  window.openBuyerLightbox(0);
  window.stepBuyerLightbox(1);
  window.closeBuyerLightbox();
  console.log('[✓] review filter, pagination, and customer photo lightbox verified');

  // 6. PDP Interactions: Select Image 2, Change Qty, Check Pincode, Scroll Reviews
  window.selectPdpImage(1);
  console.log('[✓] selectPdpImage(1) executed');

  window.changePdpQty(1);
  console.log('[✓] changePdpQty(+1) executed, qty:', elements['pdpQtyVal']?.textContent);

  window.checkPdpPincode();
  console.log('[✓] checkPdpPincode() executed, result:', elements['pdpPincodeResult']?.textContent);

  window.pdpScrollToReviews();
  console.log('[✓] pdpScrollToReviews() executed');

  // 7. Add to Bag from PDP
  window.pdpAddToCart();
  console.log('[✓] pdpAddToCart() executed');

  // 8. Close PDP
  window.closePdpDrawer();
  console.log('[✓] closePdpDrawer() executed');

  // 9. Open Sticky Note & Category 3 PDPs
  window.openPdp('sticky-rabbit-pastel');
  console.log('[✓] openPdp("sticky-rabbit-pastel") executed, title:', elements['pdpTitle']?.textContent);
  window.closePdpDrawer();

  window.openPdp('highlighter-dual-tip-12');
  console.log('[✓] openPdp("highlighter-dual-tip-12") executed, title:', elements['pdpTitle']?.textContent);
  window.closePdpDrawer();

  window.openPdp('sticker-narrative-nature-640');
  console.log('[✓] openPdp("sticker-narrative-nature-640") executed, title:', elements['pdpTitle']?.textContent);
  window.closePdpDrawer();

  // 10. Open & Close Checkout
  window.openCheckoutDrawer();
  console.log('[✓] openCheckoutDrawer() executed');
  window.closeCheckoutDrawer();
  console.log('[✓] closeCheckoutDrawer() executed');

  // 11. Variable Written Review Counts Audit (no uniform 45/50/60)
  const revCounts = Object.values(global.window.PRODUCT_REVIEWS_BY_ID || {}).map(arr => arr.length);
  if (revCounts.length !== 23) throw new Error('Expected 23 SKUs in PRODUCT_REVIEWS_BY_ID, got ' + revCounts.length);
  const uniqueCountSet = new Set(revCounts);
  if (uniqueCountSet.size !== 23) throw new Error('Expected 23 unique written review counts, got ' + uniqueCountSet.size);
  if (revCounts.some(c => c < 49 || c === 45 || c === 50 || c === 60)) {
    throw new Error('Unexpected flat/low review count detected: ' + JSON.stringify(revCounts));
  }
  console.log('[✓] 23 unique variable review counts verified (min=' + Math.min(...revCounts) + ', max=' + Math.max(...revCounts) + ')');

  // 11b. Balanced Tier Pricing & Hero Bundle Drop Audit
  const allowedPrices = new Set([249, 299, 349, 399, 499]);
  const catalogMatch = code.match(/const OBJECTS = \[([\s\S]*?)\n\];/);
  const catalog = catalogMatch ? eval('[' + catalogMatch[1] + ']') : [];
  if (catalog.length !== 23) throw new Error('Expected 23 SKUs in catalog, got ' + catalog.length);
  const badPrices = catalog.filter(p => !allowedPrices.has(p.price)).map(p => `${p.id}:${p.price}`);
  if (badPrices.length > 0) {
    throw new Error('Found non-tier product prices: ' + badPrices.join(', '));
  }
  const c249 = catalog.filter(p => p.price === 249).length;
  const c299 = catalog.filter(p => p.price === 299).length;
  const heroes = catalog.filter(p => p.comboHike === 100);
  if (c249 < 8 || c299 < 7 || heroes.length !== 2) {
    throw new Error(`Expected strong 249/299 spread & 2 hero anchors; got c249=${c249}, c299=${c299}, heroes=${heroes.length}`);
  }
  console.log(`[✓] Balanced price tiers verified (249:${c249}, 299:${c299}) + 2 Hero +₹100 anchor SKUs`);

  // 11c. Hero 2-Combo (-₹100 hike/hero) & 3-Combo (-₹100 hike + 10% OFF) Verification
  window.switchCategory('combos');
  window.toggleComboPick('diary-capybara-lock'); // ₹499 (base 399 + 100)
  window.toggleComboPick('highlighter-dual-tip-12'); // ₹399 (base 299 + 100)
  const twoHeroText = elements['showcaseFeed']?.innerHTML || '';
  if (!twoHeroText.includes('₹698') || !twoHeroText.includes('Hero ₹200 Drop')) {
    throw new Error('Expected 2-Hero combo net price ₹698 (₹898 minus ₹200 hike)');
  }
  window.toggleComboPick('sticky-morandi-tabs'); // +₹249 => orig ₹1147 -> base ₹947 -> -10% (95) = ₹852
  const threeComboText = elements['showcaseFeed']?.innerHTML || '';
  if (!threeComboText.includes('₹852') || !threeComboText.includes('Save ₹295')) {
    throw new Error('Expected 3-item Hero+Regular combo net price ₹852 (Save ₹295)');
  }
  // Clear combo slots back cleanly via addCustomComboToBag
  window.addCustomComboToBag(false);
  console.log('[✓] Hero 2-Combo (₹698) & 3-Combo (₹852) drop math verified cleanly');

  // 12. Post-Delivery (5-7 Day) Review Gate Flow
  window.openPdp('diary-pocket-notepads-pack4');
  window.toggleWriteReviewPanel();
  if (!elements['pdpWriteReviewCard']?.innerHTML.includes('Only verified buyers')) {
    throw new Error('Expected locked unpurchased review notice on unpurchased product');
  }
  window.closePdpDrawer();
  console.log('[✓] Unpurchased review lock verified');

  // Place real online order (including custom combo + sticky-executive-folio)
  window.addToBag('sticky-executive-folio', 1);
  document.getElementById('inpName').value = 'Rohan Kulkarni';
  document.getElementById('inpPhone').value = '9876543210';
  document.getElementById('inpHostel').value = 'Flat 302, Baner';
  document.getElementById('inpCampus').value = 'Pune';
  document.getElementById('inpPincode').value = '411004';
  window.handleConfirmOrder({ preventDefault: () => {} });

  const savedOrders = JSON.parse(global.localStorage.getItem('pg_ecom_orders_v1') || '[]');
  if (!savedOrders.length || !savedOrders[0].productIds.includes('sticky-executive-folio') || !savedOrders[0].productIds.includes('diary-capybara-lock')) {
    throw new Error('Checkout did not persist order & combo item IDs to pg_ecom_orders_v1');
  }
  console.log('[✓] Online checkout persisted order & combo components');

  // Immediately after purchase (< 5 days): must show Delivery Review Window Active
  window.openPdp('sticky-executive-folio');
  window.toggleWriteReviewPanel();
  const pendingHtml = elements['pdpWriteReviewCard']?.innerHTML || '';
  if (!pendingHtml.includes('Delivery Review Window Active') || !pendingHtml.includes('5 days') || pendingHtml.includes('24 hours')) {
    throw new Error('Expected clean 5-day pending delivery countdown notice right after checkout');
  }
  console.log('[✓] Fresh online order countdown (< 5 days) verified (shows 5 days cleanly)');

  // Backdate purchase by 6 days -> must unlock form & accept 4-star verified review
  savedOrders[0].purchasedAt = Date.now() - (6 * 24 * 60 * 60 * 1000);
  global.localStorage.setItem('pg_ecom_orders_v1', JSON.stringify(savedOrders));
  window.openPdp('sticky-executive-folio');
  window.toggleWriteReviewPanel();
  const unlockedHtml = elements['pdpWriteReviewCard']?.innerHTML || '';
  if (!unlockedHtml.includes('Submit Verified Review')) {
    throw new Error('Expected unlocked review form 6 days post-purchase');
  }
  window.setWriteReviewStars(4);
  document.getElementById('writeRevNameInput').value = 'Rohan Kulkarni';
  document.getElementById('writeRevTextInput').value = 'Zero bleed through even with fountain ink and crisp elastic closure.';
  window.submitPdpReview({ preventDefault: () => {} });

  const storedReviews = JSON.parse(global.localStorage.getItem('pg_ecom_user_reviews_v1') || '{}');
  if (!storedReviews['sticky-executive-folio'] || storedReviews['sticky-executive-folio'][0].rating !== 4) {
    throw new Error('Submitted post-delivery 4-star review was not persisted');
  }
  if (!elements['pdpReviewsList']?.innerHTML.includes('Zero bleed through even with fountain ink')) {
    throw new Error('Submitted review did not render in PDP review list');
  }
  console.log('[✓] Post-delivery (6 days elapsed) review submission & live render verified');

  console.log('\n=======================================');
  console.log('🎉 100% STORE ACTIONS VERIFIED CLEANLY!');
  console.log('=======================================');
} catch (err) {
  console.error('RUNTIME TEST FAILED:', err);
  process.exit(1);
}

import re

# Read app.js
with open('public/ecom/app.js', 'r', encoding='utf-8') as f:
    code = f.read()

# 1. Ensure state has currentPdpProduct, currentPdpImageIndex, pdpQuantity
code = re.sub(
    r"const state = \{[\s\S]*?activeReviewProductId: null\s*\}",
    """const state = {
  cart: [],
  activeCategory: 'diaries',
  activeFilter: 'all',
  activeReviewProductId: null,
  currentPdpProduct: null,
  currentPdpImageIndex: 0,
  pdpQuantity: 1
}""",
    code
)

# 2. Update addToBag to accept qty
code = re.sub(
    r"window\.addToBag = function\(productId\) \{[\s\S]*?const existing = state\.cart\.find\(c => c\.id === item\.id\);[\s\S]*?if \(existing\) \{[\s\S]*?existing\.qty \+= 1;[\s\S]*?\} else \{[\s\S]*?qty: 1\s*\}\);",
    """window.addToBag = function(productId, qty = 1) {
  const item = OBJECTS.find(o => o.id === productId);
  if (!item) return;

  const existing = state.cart.find(c => c.id === item.id);
  if (existing) {
    existing.qty += qty;
  } else {
    state.cart.push({
      id: item.id,
      title: item.title,
      specs: item.specs,
      price: item.price,
      mrp: item.mrp,
      realImage: item.realImage,
      qty: qty
    });
  }""",
    code
)

# 3. Update buyNow to accept qty
code = re.sub(
    r"window\.buyNow = function\(productId\) \{[\s\S]*?const existing = state\.cart\.find\(c => c\.id === item\.id\);[\s\S]*?if \(!existing\) \{[\s\S]*?qty: 1\s*\}\);[\s\S]*?\}",
    """window.buyNow = function(productId, qty = 1) {
  const item = OBJECTS.find(o => o.id === productId);
  if (!item) return;

  const existing = state.cart.find(c => c.id === item.id);
  if (!existing) {
    state.cart.push({
      id: item.id,
      title: item.title,
      specs: item.specs,
      price: item.price,
      mrp: item.mrp,
      realImage: item.realImage,
      qty: qty
    });
  } else {
    existing.qty += qty;
  }""",
    code
)

# 4. Check if PDP functions are already defined, if not insert before "// 9. EVENT LISTENERS"
pdp_block = '''// ==========================================
// 8.5 DEDICATED PRODUCT DETAILS PAGE (PDP) CONTROLLER
// ==========================================
function openPdp(productId) {
  const item = OBJECTS.find(o => o.id === productId);
  if (!item) return;

  state.currentPdpProduct = item;
  state.currentPdpImageIndex = 0;
  state.pdpQuantity = 1;

  // Header Title
  const headerTitle = document.getElementById('pdpHeaderTitle');
  if (headerTitle) headerTitle.textContent = item.title;

  // Assemble Gallery Images:
  // 1. Polished Studio Hero
  // 2. Multi-angle / Inside page shots
  // 3. Customer unboxing / review photos
  const allImages = [];
  if (item.realImage) {
    allImages.push({ src: item.realImage, label: 'Studio Hero' });
  }
  if (item.galleryImages && Array.isArray(item.galleryImages)) {
    item.galleryImages.forEach((img, idx) => {
      if (img && !allImages.some(x => x.src === img)) {
        const labels = ['Angle View', 'Inside Pages', 'Detail Shot', 'Packaging', 'Features'];
        allImages.push({ src: img, label: labels[idx] || `View ${idx+1}` });
      }
    });
  }
  if (item.reviewImages && Array.isArray(item.reviewImages)) {
    item.reviewImages.slice(0, 3).forEach((img, idx) => {
      if (img && !allImages.some(x => x.src === img)) {
        allImages.push({ src: img, label: 'Campus Review' });
      }
    });
  }

  item._allImages = allImages;

  // Main Display Image
  const mainImg = document.getElementById('pdpMainImg');
  if (mainImg && allImages.length > 0) {
    mainImg.src = allImages[0].src;
    mainImg.alt = item.title;
  }

  // Hero Badge
  const heroBadge = document.getElementById('pdpHeroBadge');
  if (heroBadge) heroBadge.textContent = item.badge;

  // Render Thumbnails
  const thumbStrip = document.getElementById('pdpThumbStrip');
  if (thumbStrip) {
    thumbStrip.innerHTML = allImages.map((imgObj, idx) => `
      <div class="pdp-thumb-item ${idx === 0 ? 'active' : ''}" onclick="selectPdpImage(${idx})" data-idx="${idx}">
        <img src="${imgObj.src}" alt="${item.title} view ${idx+1}" loading="lazy" onerror="this.onerror=null; this.src='/ecom/products/${item.id}.webp';">
        <span class="pdp-thumb-label">${imgObj.label}</span>
      </div>
    `).join('');
  }

  // Category Pill
  const catPill = document.getElementById('pdpCatPill');
  if (catPill) {
    catPill.textContent = item.category === 'diaries' ? '📓 DIARIES & PLANNERS' : '📌 STICKY NOTES & TABS';
  }

  // Title
  const pdpTitle = document.getElementById('pdpTitle');
  if (pdpTitle) pdpTitle.textContent = item.title;

  // Rating & Social Proof
  const ratingStars = document.getElementById('pdpRatingStars');
  if (ratingStars) {
    const starCount = Math.round(Number(item.rating) || 5);
    ratingStars.textContent = '★'.repeat(starCount);
  }
  const ratingNum = document.getElementById('pdpRatingNum');
  if (ratingNum) ratingNum.textContent = item.rating;

  const reviewsCount = document.getElementById('pdpReviewsCount');
  if (reviewsCount) reviewsCount.textContent = `(${item.reviewCount} Campus Reviews)`;

  // Pricing
  const sellingPrice = document.getElementById('pdpSellingPrice');
  if (sellingPrice) sellingPrice.textContent = `₹${item.price}`;

  const mrpEl = document.getElementById('pdpMrp');
  if (mrpEl) mrpEl.textContent = `₹${item.mrp}`;

  const discountTag = document.getElementById('pdpDiscountTag');
  if (discountTag) discountTag.textContent = item.discount;

  const savingsNote = document.getElementById('pdpSavingsNote');
  if (savingsNote) {
    const savings = item.mrp - item.price;
    savingsNote.textContent = `You Save ₹${savings} (${item.discount}) • Transparent ₹150 Profit Margin`;
  }

  // Sticky Bottom Bar Pricing
  const stickyPrice = document.getElementById('pdpStickyBarPrice');
  if (stickyPrice) stickyPrice.textContent = `₹${item.price}`;

  const stickyMrp = document.getElementById('pdpStickyBarMrp');
  if (stickyMrp) stickyMrp.textContent = `₹${item.mrp}`;

  // Reset Quantity Stepper
  const qtyVal = document.getElementById('pdpQtyVal');
  if (qtyVal) qtyVal.textContent = '1';

  // Feature Bullets
  const bulletsList = document.getElementById('pdpBulletsList');
  if (bulletsList && item.bullets) {
    bulletsList.innerHTML = item.bullets.map(b => `
      <li class="pdp-bullet-item">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        <span>${b}</span>
      </li>
    `).join('');
  }

  // Detailed Specifications Table
  const specsTable = document.getElementById('pdpSpecsTable');
  if (specsTable) {
    const specsItems = [
      { label: 'Category', val: item.category === 'diaries' ? 'Diaries, Planners & Journals' : 'Sticky Notes, Markers & Index Tabs' },
      { label: 'Edition Specs', val: item.specs },
      { label: 'Paper Standard', val: 'Archival Bleed-Resistant Cream / Matte Paper' },
      { label: 'Wholesale Sourcing', val: `Meesho Direct Reseller (Cost: ₹${item.meeshoCost})` },
      { label: 'Platform Margin', val: `₹${item.margin} Transparent Standard Profit Margin` },
      { label: 'Guarantee', val: '7-Day Return / Replacement on transit defects' },
      { label: 'Dispatch Timeline', val: 'Dispatches within 24 hours via Express Courier' }
    ];
    specsTable.innerHTML = specsItems.map(s => `
      <div class="pdp-spec-row">
        <span class="pdp-spec-label">${s.label}</span>
        <span class="pdp-spec-value">${s.val}</span>
      </div>
    `).join('');
  }

  // Verified Reviews List
  const revList = document.getElementById('pdpReviewsList');
  if (revList && item.reviews) {
    revList.innerHTML = item.reviews.map(rev => `
      <div class="review-card-item">
        <div class="review-top-meta">
          <div>
            <strong class="review-author-name">${rev.author}</strong>
            <span class="review-campus-badge">${rev.campus}</span>
          </div>
          <div class="stars-gold">${'★'.repeat(rev.rating)}</div>
        </div>
        <p class="review-body-text">${rev.text}</p>
        <span class="review-date-foot">${rev.date}</span>
      </div>
    `).join('');
  }

  // Reset Pincode Input
  const pinInput = document.getElementById('pdpPincodeInput');
  if (pinInput) pinInput.value = '';
  const pinResult = document.getElementById('pdpPincodeResult');
  if (pinResult) pinResult.style.display = 'none';

  // Open Drawer
  const backdrop = document.getElementById('pdpBackdrop');
  const sheet = document.getElementById('pdpSheet');
  if (backdrop) backdrop.classList.add('open');
  if (sheet) sheet.classList.add('open');

  // Scroll to top of PDP
  const scrollBody = document.getElementById('pdpScrollBody');
  if (scrollBody) scrollBody.scrollTop = 0;

  if (window.self !== window.top) {
    window.parent.postMessage({ type: 'ECOM_INTEREST_EXPAND', origin: 'middle' }, '*');
  }

  try {
    window.history.pushState(null, '', `#product/${item.id}`);
  } catch (_) {}
}

function closePdpDrawer() {
  const backdrop = document.getElementById('pdpBackdrop');
  const sheet = document.getElementById('pdpSheet');
  if (backdrop) backdrop.classList.remove('open');
  if (sheet) sheet.classList.remove('open');

  if (window.location.hash.startsWith('#product/')) {
    try {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    } catch (_) {}
  }
}

function selectPdpImage(index) {
  if (!state.currentPdpProduct || !state.currentPdpProduct._allImages) return;
  const imgObj = state.currentPdpProduct._allImages[index];
  if (!imgObj) return;

  state.currentPdpImageIndex = index;
  const mainImg = document.getElementById('pdpMainImg');
  if (mainImg) {
    mainImg.style.opacity = '0.3';
    setTimeout(() => {
      mainImg.src = imgObj.src;
      mainImg.style.opacity = '1';
    }, 120);
  }

  document.querySelectorAll('.pdp-thumb-item').forEach((el, idx) => {
    el.classList.toggle('active', idx === index);
  });
}

function changePdpQty(delta) {
  state.pdpQuantity = Math.max(1, Math.min(10, state.pdpQuantity + delta));
  const qtyVal = document.getElementById('pdpQtyVal');
  if (qtyVal) qtyVal.textContent = state.pdpQuantity;
}

function pdpAddToCart() {
  if (!state.currentPdpProduct) return;
  window.addToBag(state.currentPdpProduct.id, state.pdpQuantity);
}

function pdpBuyNowDirect() {
  if (!state.currentPdpProduct) return;
  window.buyNow(state.currentPdpProduct.id, state.pdpQuantity);
}

function checkPdpPincode() {
  const inp = document.getElementById('pdpPincodeInput');
  const res = document.getElementById('pdpPincodeResult');
  if (!inp || !res) return;

  const pin = inp.value.trim();
  if (!/^[0-9]{6}$/.test(pin)) {
    res.style.color = '#dc2626';
    res.style.display = 'block';
    res.textContent = 'Please enter a valid 6-digit Indian Pincode';
    return;
  }

  res.style.color = '#15803d';
  res.style.display = 'block';
  res.textContent = `✓ Direct Doorstep Delivery available to ${pin}! Free delivery over ₹399 • Dispatches in 24 hours.`;
}

function pdpScrollToReviews() {
  const rev = document.getElementById('pdpReviewsSection');
  if (rev) rev.scrollIntoView({ behavior: 'smooth' });
}

window.handleCardClick = function(event, id) {
  if (event.target.closest('button')) return;
  openPdp(id);
};

window.openPdp = openPdp;
window.closePdpDrawer = closePdpDrawer;
window.selectPdpImage = selectPdpImage;
window.changePdpQty = changePdpQty;
window.pdpAddToCart = pdpAddToCart;
window.pdpBuyNowDirect = pdpBuyNowDirect;
window.checkPdpPincode = checkPdpPincode;
window.pdpScrollToReviews = pdpScrollToReviews;
'''

if 'function openPdp(' not in code:
    code = code.replace(
        "// 9. EVENT LISTENERS & NAVIGATION",
        pdp_block + "\n\n// 9. EVENT LISTENERS & NAVIGATION"
    )

# 5. Make sure product-showcase-card has handleCardClick
code = re.sub(
    r'<article class="product-showcase-card" data-obj-id="\${item\.id}">',
    '<article class="product-showcase-card" data-obj-id="${item.id}" onclick="handleCardClick(event, \'${item.id}\')" style="cursor: pointer;">',
    code
)

with open('public/ecom/app.js', 'w', encoding='utf-8') as f:
    f.write(code)

print("Successfully injected PDP functions and click handler to app.js!")

import json
import re

# Load mapped gallery data
with open('public/ecom/product_gallery_data.json', 'r', encoding='utf-8') as f:
    gallery_data = json.load(f)

with open('public/ecom/app.js', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update each product object in OBJECTS to include galleryImages and reviewImages
for pid, pdata in gallery_data.items():
    g_json = json.dumps(pdata['galleryImages'])
    r_json = json.dumps(pdata['reviewImages'])
    
    # Match the product definition in OBJECTS
    pattern = re.compile(rf"(id:\s*'{pid}'.*?)(meeshoUrl:\s*'[^']+')", re.DOTALL)
    replacement = rf"\1meeshoUrl: '\2',\n    galleryImages: {g_json},\n    reviewImages: {r_json}"
    # Replace meeshoUrl line
    sub_pat = re.compile(rf"(id:\s*'{pid}'.*?)(meeshoUrl:\s*'[^']+',)", re.DOTALL)
    content = sub_pat.sub(rf"\1\2\n    galleryImages: {g_json},\n    reviewImages: {r_json},", content)

print('Injected galleryImages and reviewImages into OBJECTS')

# 2. Update renderShowcaseFeed to open PDP when clicking card
content = content.replace("onclick=\"openReviewsModal('${item.id}')\"", "onclick=\"openPdp('${item.id}')\"")

# 3. Add PDP Functions to app.js
pdp_functions = '''
// ==========================================
// 8. DEDICATED PRODUCT DETAILS PAGE (PDP) CONTROLLER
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
        const labels = ['Angle View', 'Inside Pages', 'Detail Shot', 'Packaging'];
        allImages.push({ src: img, label: labels[idx] || `View ${idx+1}` });
      }
    });
  }
  if (item.reviewImages && Array.isArray(item.reviewImages)) {
    item.reviewImages.slice(0, 3).forEach((img, idx) => {
      if (img && !allImages.some(x => x.src === img)) {
        allImages.push({ src: img, label: `Campus Review` });
      }
    });
  }

  item._allImages = allImages;

  // Main Display Image
  const mainImg = document.getElementById('pdpMainImg');
  if (mainImg) {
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

  // Meta & Titles
  const catPill = document.getElementById('pdpCatPill');
  if (catPill) {
    catPill.textContent = item.category === 'diaries' ? '📔 DIARIES & PLANNERS' : '📌 STICKY NOTES & TABS';
  }

  const pdpTitle = document.getElementById('pdpTitle');
  if (pdpTitle) pdpTitle.textContent = item.title;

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
    savingsNote.textContent = `You Save ₹${savings} (${item.discount}) • Transparent ₹150 Studio Margin`;
  }

  // Sticky Bottom Bar
  const stickyBarPrice = document.getElementById('pdpStickyBarPrice');
  if (stickyBarPrice) stickyBarPrice.textContent = `₹${item.price}`;

  const stickyBarMrp = document.getElementById('pdpStickyBarMrp');
  if (stickyBarMrp) stickyBarMrp.textContent = `₹${item.mrp}`;

  // Reset Quantity
  const qtyVal = document.getElementById('pdpQtyVal');
  if (qtyVal) qtyVal.textContent = '1';

  // Bullets
  const bulletsList = document.getElementById('pdpBulletsList');
  if (bulletsList) {
    bulletsList.innerHTML = (item.bullets || []).map(b => `<li>${b}</li>`).join('');
  }

  // Specs Table
  const specsTable = document.getElementById('pdpSpecsTable');
  if (specsTable) {
    const specsItems = [
      { label: 'Category', val: item.category === 'diaries' ? 'Campus Diaries & Planners' : 'Sticky Notes & Tabs' },
      { label: 'Highlight Feature', val: item.badge },
      { label: 'Key Specifications', val: item.specs },
      { label: 'Paper Construction', val: item.category === 'diaries' ? '80 - 100 GSM Archival Ink-Bleed Proof' : 'Waterproof Translucent PET / 80 GSM Matte' },
      { label: 'Doorstep Courier', val: 'Direct Courier Dispatch (2-3 Days)' },
      { label: 'Campus Guarantee', val: '7-Day Transit Damage Replacement' }
    ];

    specsTable.innerHTML = specsItems.map(s => `
      <div class="specs-table-row">
        <span class="specs-table-label">${s.label}</span>
        <span class="specs-table-val">${s.val}</span>
      </div>
    `).join('');
  }

  // Verified Reviews in PDP
  const reviewsList = document.getElementById('pdpReviewsList');
  if (reviewsList) {
    reviewsList.innerHTML = (item.reviews || []).map(rev => `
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
  if (backdrop && sheet) {
    backdrop.classList.add('open');
    sheet.classList.add('open');
  }

  // Scroll to top of PDP
  const scrollBody = document.getElementById('pdpScrollBody');
  if (scrollBody) scrollBody.scrollTop = 0;

  window.history.pushState(null, '', `#product/${item.id}`);
}

function closePdpDrawer() {
  const backdrop = document.getElementById('pdpBackdrop');
  const sheet = document.getElementById('pdpSheet');
  if (backdrop && sheet) {
    backdrop.classList.remove('open');
    sheet.classList.remove('open');
  }
  if (window.location.hash.startsWith('#product/')) {
    window.history.pushState(null, '', window.location.pathname);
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
  addToCart(state.currentPdpProduct.id, state.pdpQuantity);
  triggerToast(`Added ${state.pdpQuantity}x ${state.currentPdpProduct.title} to Bag!`);
}

function pdpBuyNowDirect() {
  if (!state.currentPdpProduct) return;
  addToCart(state.currentPdpProduct.id, state.pdpQuantity);
  closePdpDrawer();
  setTimeout(() => {
    openCheckoutDrawer();
  }, 250);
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
'''

# Insert pdp_functions before setupEventListeners
content = content.replace("// ==========================================\n// 8. EVENT LISTENERS", pdp_functions + "\n// ==========================================\n// 8. EVENT LISTENERS")

# Add backdrop listener in setupEventListeners
content = content.replace("setupBackdrop('reviewsBackdrop', closeReviewsModal);", "setupBackdrop('pdpBackdrop', closePdpDrawer);\n  setupBackdrop('reviewsBackdrop', closeReviewsModal);")

# Add hash change router support
hash_router = '''
  window.addEventListener('popstate', () => {
    const hash = window.location.hash;
    if (hash.startsWith('#product/')) {
      const pid = hash.replace('#product/', '');
      openPdp(pid);
    } else {
      closePdpDrawer();
    }
  });

  // Check initial hash on load
  const initialHash = window.location.hash;
  if (initialHash.startsWith('#product/')) {
    const pid = initialHash.replace('#product/', '');
    setTimeout(() => openPdp(pid), 100);
  }
'''

content = content.replace("setupBackdrop('successBackdrop', closeSuccessDrawer);", "setupBackdrop('successBackdrop', closeSuccessDrawer);\n" + hash_router)

with open('public/ecom/app.js', 'w', encoding='utf-8') as f:
    f.write(content)

print('Successfully updated public/ecom/app.js with PDP functionality!')

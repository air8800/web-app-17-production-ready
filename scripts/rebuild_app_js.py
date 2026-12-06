with open('public/ecom/app.js', 'r', encoding='utf-8') as f:
    raw = f.read()

# Extract exact OBJECTS array intact (from "// 2. THE COMPLETE PRODUCT CATALOGUE" to "// 3. STORE APP STATE")
start_idx = raw.index('// ==========================================\n// 2. THE COMPLETE PRODUCT CATALOGUE')
end_idx = raw.index('// ==========================================\n// 3. STORE APP STATE')
objects_block = raw[start_idx:end_idx]

section_1 = '''/**
 * PRINTGET — CURATED PAPER STUDIO & STATIONERY STORE
 * Quiet Luxury Editorial Aesthetics • Tactile Swipe & Multi-Angle PDP
 * Verified Campus Reviews • Smart Bundle Upsells • Instant Doorstep Dispatch
 */

// ==========================================
// 1. STUDIO VISUAL RENDERER
// ==========================================
function renderProductVisual(item) {
  return `
    <img
      src="${item.realImage}"
      alt="${item.title}"
      class="card-hero-photo"
      loading="lazy"
      decoding="async"
    />
  `;
}

'''

section_3_to_end = '''// ==========================================
// 3. STORE APP STATE & CATEGORY METADATA
// ==========================================
const FREE_SHIPPING_FLOOR = 399;

const CATEGORIES_META = {
  'diaries': {
    title: 'Diaries & Planners',
    heroKicker: 'CAMPUS PAPER ARCHIVE • 2026',
    heroTitle: 'Handpicked Diaries.<br><em>Curated for your daily flow.</em>',
    heroSubtitle: 'Studio-selected stationery: 3-digit secret locks, undated daily desk pads, tactile novelty notebooks, and stitch-bound vintage leather.',
    filters: [
      { id: 'all', label: 'All Diaries (7)' },
      { id: 'secret-lock', label: '🔒 Secret & Lock' },
      { id: 'daily-planner', label: '📋 Daily Planners' },
      { id: 'aesthetic', label: '🌿 Aesthetic Hardcover' },
      { id: 'vintage-executive', label: '💼 Vintage & Executive' }
    ]
  },
  'sticky-notes': {
    title: 'Sticky Notes & Tabs',
    heroKicker: 'ANNOTATION & INDEX LAB • 2026',
    heroTitle: 'Aesthetic Sticky Notes.<br><em>Zero-bleed book tabs & flags.</em>',
    heroSubtitle: 'Smart study annotation essentials: removable textbook highlighter strips, translucent Morandi index tabs, and kawaii pastel memo packs.',
    filters: [
      { id: 'all', label: 'All Notes (7)' },
      { id: 'index-tabs', label: '🏷️ Index & Book Tabs' },
      { id: 'highlighter-strips', label: '🖍️ Highlighter Strips' },
      { id: 'kawaii-pastel', label: '🐰 Kawaii & Pastel' },
      { id: 'executive-binder', label: '💼 Executive Binder' }
    ]
  }
};

function safePostToParent(msg) {
  try {
    if (typeof window !== 'undefined' && window.parent && window.self !== window.top) {
      window.parent.postMessage(msg, '*');
    }
  } catch (_) {}
}

function toHiResUrl(url) {
  if (!url) return '';
  return url.replace('_512.webp?width=512', '.webp').replace('?width=512', '');
}

const state = {
  cart: [],
  activeCategory: 'diaries',
  activeFilter: 'all',
  searchQuery: '',
  sortBy: 'featured',
  activeReviewProductId: null,
  currentPdpProduct: null,
  currentPdpImageIndex: 0,
  pdpQuantity: 1
};

// ==========================================
// 4. LIFECYCLE INITIALIZATION
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  renderCategoryMeta();
  renderFilterChips();
  renderShowcaseFeed();
  initEventListeners();
  refreshCartUI();
});

// ==========================================
// 5. CATEGORY, SEARCH, SORT & FEED RENDERING
// ==========================================
function renderCategoryMeta() {
  const meta = CATEGORIES_META[state.activeCategory];
  if (!meta) return;

  const kicker = document.getElementById('heroEditionTag');
  const title = document.getElementById('heroTitle');
  const subtitle = document.getElementById('heroSubtitle');

  if (kicker) kicker.textContent = meta.heroKicker;
  if (title) title.innerHTML = meta.heroTitle;
  if (subtitle) subtitle.textContent = meta.heroSubtitle;

  const diariesBtn = document.getElementById('catBtnDiaries');
  const stickyBtn = document.getElementById('catBtnSticky');

  if (diariesBtn) diariesBtn.classList.toggle('active', state.activeCategory === 'diaries');
  if (stickyBtn) stickyBtn.classList.toggle('active', state.activeCategory === 'sticky-notes');
}

function renderFilterChips() {
  const container = document.getElementById('filterChipsContainer');
  const meta = CATEGORIES_META[state.activeCategory];
  if (!container || !meta) return;

  container.innerHTML = meta.filters.map(f => `
    <button class="cat-chip-btn ${f.id === state.activeFilter ? 'active' : ''}" data-filter="${f.id}" onclick="setFilter('${f.id}')">
      ${f.label}
    </button>
  `).join('');
}

function setFilter(filterId) {
  state.activeFilter = filterId;
  renderFilterChips();
  renderShowcaseFeed();
  safePostToParent({ type: 'ECOM_INTEREST_EXPAND', origin: 'middle' });
}

function switchCategory(catId) {
  if (state.activeCategory === catId) return;
  state.activeCategory = catId;
  state.activeFilter = 'all';
  state.searchQuery = '';

  const searchInp = document.getElementById('catalogSearchInput');
  const clearBtn = document.getElementById('catalogSearchClear');
  if (searchInp) searchInp.value = '';
  if (clearBtn) clearBtn.style.display = 'none';

  renderCategoryMeta();
  renderFilterChips();
  renderShowcaseFeed();
  safePostToParent({ type: 'ECOM_INTEREST_EXPAND', origin: 'middle' });
}

function resetCatalogFilters() {
  state.activeFilter = 'all';
  state.searchQuery = '';
  state.sortBy = 'featured';
  const searchInp = document.getElementById('catalogSearchInput');
  const clearBtn = document.getElementById('catalogSearchClear');
  const sortSel = document.getElementById('sortSelect');
  if (searchInp) searchInp.value = '';
  if (clearBtn) clearBtn.style.display = 'none';
  if (sortSel) sortSel.value = 'featured';
  renderFilterChips();
  renderShowcaseFeed();
}

function renderShowcaseFeed() {
  const feed = document.getElementById('showcaseFeed');
  if (!feed) return;

  const q = (state.searchQuery || '').trim().toLowerCase();
  let items = q ? [...OBJECTS] : OBJECTS.filter(o => o.category === state.activeCategory);

  if (!q && state.activeFilter !== 'all') {
    items = items.filter(o => o.filterGroup === state.activeFilter);
  }

  if (q) {
    items = items.filter(o =>
      o.title.toLowerCase().includes(q) ||
      o.specs.toLowerCase().includes(q) ||
      o.badge.toLowerCase().includes(q) ||
      o.bullets.some(b => b.toLowerCase().includes(q))
    );
  }

  if (state.sortBy === 'price-asc') {
    items = [...items].sort((a, b) => a.price - b.price);
  } else if (state.sortBy === 'price-desc') {
    items = [...items].sort((a, b) => b.price - a.price);
  } else if (state.sortBy === 'rating') {
    items = [...items].sort((a, b) => Number(b.rating) - Number(a.rating) || b.reviewCount - a.reviewCount);
  }

  if (items.length === 0) {
    feed.innerHTML = `
      <div class="feed-empty-card">
        <p style="font-family: var(--font-serif); font-size: 1.4rem; margin-bottom: 6px;">No stationery matched your search</p>
        <p style="font-size: 0.78rem; color: var(--text-muted); margin-bottom: 16px;">Try searching for "lock", "planner", "Morandi", or reset filters.</p>
        <button class="btn-dark-cta" onclick="resetCatalogFilters()" style="padding: 10px 20px; font-size: 0.78rem;">Reset All Filters</button>
      </div>
    `;
    return;
  }

  feed.innerHTML = items.map(item => {
    const cleanGalCount = (item.galleryImages ? item.galleryImages.slice(1).length : 0);
    const revImgList = (item.reviewImages || []).slice(0, 2);
    const totalPhotos = 1 + cleanGalCount + (item.reviewImages ? item.reviewImages.length : 0);
    const leadReview = item.reviews && item.reviews[0];
    const shortUsps = item.specs.split('•').map(s => s.trim()).filter(Boolean).slice(0, 2);

    return `
      <article class="product-showcase-card" data-obj-id="${item.id}" onclick="handleCardClick(event, '${item.id}')">
        <!-- Full-Bleed 1:1 Studio Hero Image -->
        <div class="card-visual-frame" title="Tap for multi-angle gallery & buyer photos">
          <div class="product-badge-flag">${item.badge}</div>
          ${renderProductVisual(item)}
          <span class="card-photo-count-pill">
            <span>🖼</span>
            <span>${totalPhotos} Photos &rarr;</span>
          </span>
        </div>

        <!-- Clean Scannable Info Block -->
        <div class="card-info-block">
          <div class="card-meta-top">
            <span class="card-kicker-num">${item.category === 'diaries' ? 'Diary Studio' : 'Notes & Tabs'} &bull; ${item.num}</span>
            <span class="rating-stars-pill">
              <span class="star-ico">★</span>
              <span>${item.rating}</span>
              <span class="rev-cnt">(${item.reviewCount})</span>
            </span>
          </div>

          <h2 class="card-title-serif">${item.title}</h2>
          <p class="card-specs-line">${item.specs}</p>

          <!-- Compact Key Benefits -->
          <div class="card-usp-pills">
            ${shortUsps.map(u => `
              <span class="usp-mini-tag">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                <span>${u}</span>
              </span>
            `).join('')}
          </div>

          <!-- Buyer Photo + Quote Micro Proof -->
          ${leadReview ? `
            <div class="card-buyer-proof">
              ${revImgList.length > 0 ? `
                <div class="proof-thumbs">
                  ${revImgList.map(img => `<img src="${img}" alt="Buyer photo" class="proof-thumb-img" loading="lazy" onerror="this.style.display='none'">`).join('')}
                </div>
              ` : ''}
              <div class="proof-quote-col">
                <div class="proof-quote-text">&ldquo;${leadReview.text.substring(0, 72)}...&rdquo;</div>
                <div class="proof-author-meta">✓ ${leadReview.author} &bull; ${leadReview.campus.split(',')[0]}</div>
              </div>
            </div>
          ` : ''}

          <!-- Clean Price & Action Footer -->
          <div class="card-action-bar">
            <div class="card-price-stack">
              <div class="price-row-main">
                <span class="price-bold">₹${item.price}</span>
                <span class="mrp-muted">₹${item.mrp}</span>
              </div>
              <span class="discount-pill">Save ₹${item.mrp - item.price} (${item.discount})</span>
            </div>

            <div class="card-btn-cluster">
              <button type="button" class="btn-card-add-bag" onclick="handleQuickAdd(event, '${item.id}')" aria-label="Add ${item.title} to bag">
                + Bag
              </button>
              <button type="button" class="btn-card-buy-now" onclick="buyNow('${item.id}')" aria-label="Buy ${item.title} now">
                Buy ⚡
              </button>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function handleQuickAdd(event, productId) {
  if (event) event.stopPropagation();
  const btn = event && event.currentTarget;
  addToBag(productId, 1);
  if (btn) {
    const prev = btn.textContent;
    btn.textContent = 'Added ✓';
    btn.style.background = '#146C43';
    btn.style.color = '#FFFFFF';
    btn.style.borderColor = '#146C43';
    setTimeout(() => {
      btn.textContent = prev;
      btn.style.background = '';
      btn.style.color = '';
      btn.style.borderColor = '';
    }, 1000);
  }
}

// ==========================================
// 6. REVIEWS MODAL CONTROLLER
// ==========================================
function openReviewsModal(productId) {
  const item = OBJECTS.find(o => o.id === productId);
  if (!item) return;

  state.activeReviewProductId = productId;

  const meta = document.getElementById('reviewsProductMeta');
  const title = document.getElementById('reviewsProductTitle');
  const score = document.getElementById('summaryScoreNum');
  const count = document.getElementById('summaryCountLabel');
  const buyBtnPrice = document.getElementById('reviewsBuyPrice');
  const listContainer = document.getElementById('reviewsListContainer');

  if (meta) meta.textContent = `VERIFIED CAMPUS REVIEWS • ${item.badge}`;
  if (title) title.textContent = item.title;
  if (score) score.textContent = item.rating;
  if (count) count.textContent = `${item.reviewCount} Verified Campus Ratings`;
  if (buyBtnPrice) buyBtnPrice.textContent = `₹${item.price}`;

  if (listContainer) {
    listContainer.innerHTML = item.reviews.map(r => `
      <div class="review-item-card">
        <div class="review-header">
          <div class="reviewer-avatar">${r.author.charAt(0)}</div>
          <div class="reviewer-meta">
            <div class="reviewer-name-line">
              <strong>${r.author}</strong>
              <span class="verified-badge">✓ Verified Buyer</span>
            </div>
            <span class="reviewer-campus">${r.campus}</span>
          </div>
          <div class="review-stars">★★★★★</div>
        </div>
        <p class="review-body-text">${r.text}</p>
        <span class="review-date-tag">${r.date}</span>
      </div>
    `).join('');
  }

  const backdrop = document.getElementById('reviewsBackdrop');
  if (backdrop) backdrop.classList.add('open');

  safePostToParent({ type: 'ECOM_INTEREST_EXPAND', origin: 'middle' });
}

function closeReviewsModal() {
  const backdrop = document.getElementById('reviewsBackdrop');
  if (backdrop) backdrop.classList.remove('open');
}

function buyFromReviews() {
  if (!state.activeReviewProductId) return;
  const item = OBJECTS.find(o => o.id === state.activeReviewProductId);
  if (!item) return;

  closeReviewsModal();
  addToBag(item.id);
  openBagDrawer();
}

// ==========================================
// 7. CART / BAG OPERATIONS & UPSELLS
// ==========================================
function addToBag(productId, qty = 1) {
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
  }

  refreshCartUI();

  const headerCount = document.getElementById('bagCountPill');
  if (headerCount) {
    headerCount.classList.remove('bump');
    void headerCount.offsetWidth;
    headerCount.classList.add('bump');
    setTimeout(() => headerCount.classList.remove('bump'), 300);
  }

  triggerToast(`Added ${qty > 1 ? qty + 'x ' : ''}"${item.title}" to Bag`);
  safePostToParent({ type: 'ECOM_INTEREST_EXPAND', origin: 'bag' });
}

function buyNow(productId, qty = 1) {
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
  }

  refreshCartUI();
  closePdpDrawer();
  safePostToParent({ type: 'ECOM_INTEREST_EXPAND', origin: 'bag' });

  setTimeout(() => {
    openCheckoutDrawer();
  }, 150);
}

function updateQty(id, delta) {
  const item = state.cart.find(c => c.id === id);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    state.cart = state.cart.filter(c => c.id !== id);
  }
  refreshCartUI();
}

function refreshCartUI() {
  const count = state.cart.reduce((sum, i) => sum + i.qty, 0);
  const subtotal = state.cart.reduce((sum, i) => sum + (i.price * i.qty), 0);

  const isFreeShip = subtotal >= FREE_SHIPPING_FLOOR || subtotal === 0;
  const shippingCost = (subtotal === 0 || isFreeShip) ? 0 : 49;
  const grandTotal = subtotal + shippingCost;

  const headerCount = document.getElementById('bagCountPill');
  if (headerCount) headerCount.textContent = count;

  const pill = document.getElementById('floatingBagPill');
  const pillSummary = document.getElementById('pillSummaryText');
  const pillTotal = document.getElementById('pillTotalText');

  if (pill) {
    if (count > 0) {
      pill.classList.add('visible');
      if (pillSummary) pillSummary.textContent = `${count} Item${count === 1 ? '' : 's'}`;
      if (pillTotal) pillTotal.textContent = `₹${grandTotal}`;
    } else {
      pill.classList.remove('visible');
    }
  }

  const progressText = document.getElementById('shippingProgressText');
  const progressValue = document.getElementById('shippingStatusValue');
  const progressFill = document.getElementById('shippingProgressFill');

  if (progressText && progressValue && progressFill) {
    if (subtotal === 0) {
      progressText.textContent = `Free express shipping on orders ₹${FREE_SHIPPING_FLOOR}+`;
      progressValue.textContent = '₹0';
      progressFill.style.width = '0%';
    } else if (subtotal >= FREE_SHIPPING_FLOOR) {
      progressText.innerHTML = `<strong>🎉 Free Express Shipping Unlocked!</strong>`;
      progressValue.textContent = 'FREE';
      progressFill.style.width = '100%';
    } else {
      const remaining = FREE_SHIPPING_FLOOR - subtotal;
      const pct = Math.min(100, Math.round((subtotal / FREE_SHIPPING_FLOOR) * 100));
      progressText.textContent = `Add ₹${remaining} more for Free Express Shipping`;
      progressValue.textContent = `${pct}%`;
      progressFill.style.width = `${pct}%`;
    }
  }

  const list = document.getElementById('bagItemsList');
  if (list) {
    if (state.cart.length === 0) {
      list.innerHTML = `
        <div class="bag-empty-notice">
          <p style="font-family: var(--font-mono); font-size: 0.84rem; margin-bottom: 6px; font-weight: 700;">YOUR STUDIO BAG IS EMPTY</p>
          <span style="font-size: 0.76rem; color: var(--text-muted);">Tap any curated diary or sticky note pack to view multi-angle photos &amp; add it here.</span>
        </div>
      `;
    } else {
      list.innerHTML = state.cart.map(item => `
        <div class="bag-item-card">
          <div class="bag-thumb-box">
            <img src="${item.realImage}" alt="${item.title}" class="bag-thumb-img" loading="lazy">
          </div>
          <div class="bag-item-meta">
            <h4 class="bag-item-title">${item.title}</h4>
            <div class="bag-item-code">${item.specs}</div>
            <div class="bag-item-bottom">
              <span class="bag-item-price">₹${item.price * item.qty}</span>
              <div class="bag-stepper">
                <button class="stepper-btn" onclick="updateQty('${item.id}', -1)" aria-label="Decrease quantity">−</button>
                <span class="stepper-val">${item.qty}</span>
                <button class="stepper-btn" onclick="updateQty('${item.id}', 1)" aria-label="Increase quantity">+</button>
              </div>
            </div>
          </div>
        </div>
      `).join('');
    }
  }

  // Bag Upsell to cross Free Shipping Floor
  const upsellBox = document.getElementById('bagUpsellBox');
  if (upsellBox) {
    if (subtotal > 0 && subtotal < FREE_SHIPPING_FLOOR) {
      const inCartIds = new Set(state.cart.map(c => c.id));
      const candidate = OBJECTS.find(o => !inCartIds.has(o.id) && o.category === 'sticky-notes')
        || OBJECTS.find(o => !inCartIds.has(o.id));
      if (candidate) {
        upsellBox.style.display = 'block';
        upsellBox.innerHTML = `
          <div class="bundle-kicker">🚚 Unlock Free Express Delivery (Save ₹49 Shipping)</div>
          <div class="bundle-row">
            <img src="${candidate.realImage}" alt="${candidate.title}" class="bundle-thumb">
            <div class="bundle-info">
              <div class="bundle-name">${candidate.title}</div>
              <div class="bundle-sub">₹${candidate.price} &bull; Instant Free Shipping</div>
            </div>
            <button type="button" class="bundle-add-btn" onclick="addToBag('${candidate.id}', 1)">+ Add ₹${candidate.price}</button>
          </div>
        `;
      } else {
        upsellBox.style.display = 'none';
      }
    } else {
      upsellBox.style.display = 'none';
    }
  }

  const subtotalElem = document.getElementById('bagSubtotalValue');
  const shippingElem = document.getElementById('bagShippingValue');
  const totalElem = document.getElementById('bagTotalValue');
  const checkoutPayable = document.getElementById('checkoutPayableText');

  if (subtotalElem) subtotalElem.textContent = `₹${subtotal}`;
  if (shippingElem) {
    shippingElem.textContent = shippingCost === 0 ? 'FREE' : `₹${shippingCost}`;
    shippingElem.className = shippingCost === 0 ? 'free-shipping-green' : '';
  }
  if (totalElem) totalElem.textContent = `₹${grandTotal}`;
  if (checkoutPayable) checkoutPayable.textContent = `₹${grandTotal}`;
}

function openBagDrawer() {
  const backdrop = document.getElementById('bagBackdrop');
  if (backdrop) backdrop.classList.add('open');
}

function closeBagDrawer() {
  const backdrop = document.getElementById('bagBackdrop');
  if (backdrop) backdrop.classList.remove('open');
}

// ==========================================
// 8. CHECKOUT CONTROLLER
// ==========================================
function openCheckoutDrawer() {
  if (state.cart.length === 0) {
    triggerToast('Your bag is empty.');
    return;
  }
  closeBagDrawer();
  const backdrop = document.getElementById('checkoutBackdrop');
  if (backdrop) backdrop.classList.add('open');
}

function closeCheckoutDrawer() {
  const backdrop = document.getElementById('checkoutBackdrop');
  if (backdrop) backdrop.classList.remove('open');
}

function handleConfirmOrder(event) {
  event.preventDefault();

  const name = document.getElementById('inpName').value.trim();
  const phone = document.getElementById('inpPhone').value.trim();
  const hostel = document.getElementById('inpHostel').value.trim();
  const campus = document.getElementById('inpCampus').value.trim();
  const pincode = document.getElementById('inpPincode').value.trim();
  const payMethodRadio = document.querySelector('input[name="payMethod"]:checked');
  const payMethod = payMethodRadio ? payMethodRadio.value : 'UPI';

  closeCheckoutDrawer();

  const randomCode = 'PG-' + Math.floor(1000 + Math.random() * 9000);
  const receiptCode = document.getElementById('receiptCode');
  const receiptStudent = document.getElementById('receiptStudentEdition');
  const receiptDest = document.getElementById('receiptDest');
  const receiptPay = document.getElementById('receiptPayMethod');
  const successDesc = document.getElementById('successDesc');

  if (receiptCode) receiptCode.textContent = randomCode;
  if (receiptStudent) receiptStudent.textContent = name;
  if (receiptDest) receiptDest.textContent = `${hostel}, ${campus} (${pincode})`;
  if (receiptPay) receiptPay.textContent = payMethod === 'UPI' ? '⚡ UPI Verified' : '📦 Cash on Delivery (COD)';
  if (successDesc) {
    successDesc.innerHTML = `Thank you <strong>${name}</strong>. Your stationery order (<strong>#${randomCode}</strong>) has been scheduled for dispatch. Tracking details will be sent to WhatsApp <strong>${phone}</strong>.`;
  }

  const successBackdrop = document.getElementById('successBackdrop');
  if (successBackdrop) successBackdrop.classList.add('open');

  const totalAmount = state.cart.reduce((sum, i) => sum + (i.price * i.qty), 0);
  const itemsSnapshot = [...state.cart];

  try {
    fetch('/api/ecom-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderCode: randomCode,
        customer: { name, phone, hostel, campus, pincode },
        items: itemsSnapshot,
        totalAmount,
        paymentMethod: payMethod
      })
    }).catch(() => {});
  } catch (_) {}

  state.cart = [];
  refreshCartUI();
}

function closeSuccessDrawer() {
  const backdrop = document.getElementById('successBackdrop');
  if (backdrop) backdrop.classList.remove('open');
}

// ==========================================
// 8.5 DEDICATED PRODUCT DETAILS PAGE (PDP) CONTROLLER
// ==========================================
function openPdp(productId) {
  const item = OBJECTS.find(o => o.id === productId);
  if (!item) return;

  state.currentPdpProduct = item;
  state.currentPdpImageIndex = 0;
  state.pdpQuantity = 1;

  const headerTitle = document.getElementById('pdpHeaderTitle');
  if (headerTitle) headerTitle.textContent = item.title;

  // Assemble Curated High-Res Gallery:
  // 1. Studio Hero (1:1 editorial photograph)
  // 2. Clean secondary hi-res views (Inside Pages / Detail / Usage, skipping gal_0 duplicate)
  // 3. Real Verified Buyer Review Photos
  const allImages = [];
  if (item.realImage) {
    allImages.push({ src: item.realImage, label: 'Studio', isContain: false });
  }
  if (item.galleryImages && Array.isArray(item.galleryImages)) {
    const cleanSecondary = item.galleryImages.slice(1);
    const labels = ['Inside View', 'Detail', 'Lifestyle'];
    cleanSecondary.forEach((img, idx) => {
      const hiUrl = toHiResUrl(img);
      if (hiUrl && !allImages.some(x => x.src === hiUrl)) {
        allImages.push({ src: hiUrl, label: labels[idx] || `View ${idx + 2}`, isContain: true });
      }
    });
  }
  const buyerPhotos = [];
  if (item.reviewImages && Array.isArray(item.reviewImages)) {
    item.reviewImages.slice(0, 4).forEach((img, idx) => {
      const hiRev = toHiResUrl(img);
      if (hiRev && !allImages.some(x => x.src === hiRev)) {
        const galIndex = allImages.length;
        allImages.push({ src: hiRev, label: `Buyer #${idx + 1}`, isContain: true, isBuyerPhoto: true });
        buyerPhotos.push({ src: hiRev, galIndex });
      }
    });
  }

  item._allImages = allImages;

  const mainImg = document.getElementById('pdpMainImg');
  if (mainImg && allImages.length > 0) {
    mainImg.src = allImages[0].src;
    mainImg.alt = item.title;
    mainImg.classList.toggle('is-contain', !!allImages[0].isContain);
  }

  const counterEl = document.getElementById('pdpGalleryCounter');
  if (counterEl) counterEl.textContent = `1 / ${allImages.length}`;

  const heroBadge = document.getElementById('pdpHeroBadge');
  if (heroBadge) heroBadge.textContent = item.badge;

  const thumbStrip = document.getElementById('pdpThumbStrip');
  if (thumbStrip) {
    thumbStrip.innerHTML = allImages.map((imgObj, idx) => `
      <div class="pdp-thumb-item ${idx === 0 ? 'active' : ''}" onclick="selectPdpImage(${idx})" data-idx="${idx}">
        <img src="${imgObj.src}" alt="${item.title} view ${idx + 1}" loading="lazy" onerror="this.onerror=null; this.src='${item.realImage}';">
        <span class="pdp-thumb-label">${imgObj.label}</span>
      </div>
    `).join('');
  }

  const catPill = document.getElementById('pdpCatPill');
  if (catPill) {
    catPill.textContent = item.category === 'diaries' ? '📔 DIARIES & PLANNERS' : '📌 STICKY NOTES & TABS';
  }

  const pdpTitle = document.getElementById('pdpTitle');
  if (pdpTitle) pdpTitle.textContent = item.title;

  const ratingStars = document.getElementById('pdpRatingStars');
  if (ratingStars) {
    const starCount = Math.round(Number(item.rating) || 5);
    ratingStars.textContent = '★'.repeat(starCount);
  }
  const ratingNum = document.getElementById('pdpRatingNum');
  if (ratingNum) ratingNum.textContent = item.rating;

  const reviewsCount = document.getElementById('pdpReviewsCount');
  if (reviewsCount) reviewsCount.textContent = `(${item.reviewCount} Campus Reviews)`;

  const sellingPrice = document.getElementById('pdpSellingPrice');
  if (sellingPrice) sellingPrice.textContent = `₹${item.price}`;

  const mrpEl = document.getElementById('pdpMrp');
  if (mrpEl) mrpEl.textContent = `₹${item.mrp}`;

  const discountTag = document.getElementById('pdpDiscountTag');
  if (discountTag) discountTag.textContent = item.discount;

  const savingsNote = document.getElementById('pdpSavingsNote');
  if (savingsNote) {
    const savings = item.mrp - item.price;
    savingsNote.textContent = `Inclusive of all taxes • You Save ₹${savings} (${item.discount})`;
  }

  const stickyPrice = document.getElementById('pdpStickyBarPrice');
  if (stickyPrice) stickyPrice.textContent = `₹${item.price}`;

  const stickyMrp = document.getElementById('pdpStickyBarMrp');
  if (stickyMrp) stickyMrp.textContent = `₹${item.mrp}`;

  const qtyVal = document.getElementById('pdpQtyVal');
  if (qtyVal) qtyVal.textContent = '1';

  // Smart Bundle Companion (encourages unlocking ₹399 Free Express Delivery)
  const bundleCard = document.getElementById('pdpBundleCard');
  if (bundleCard) {
    if (item.price < FREE_SHIPPING_FLOOR) {
      const pairCat = item.category === 'diaries' ? 'sticky-notes' : 'diaries';
      const pairItem = OBJECTS.find(o => o.category === pairCat && o.id !== item.id);
      if (pairItem) {
        const pairTotal = item.price + pairItem.price;
        bundleCard.style.display = 'block';
        bundleCard.innerHTML = `
          <div class="bundle-kicker">✨ Smart Study Pair &bull; Unlocks Free Express Shipping</div>
          <div class="bundle-row">
            <img src="${pairItem.realImage}" alt="${pairItem.title}" class="bundle-thumb">
            <div class="bundle-info">
              <div class="bundle-name">Pair with ${pairItem.title}</div>
              <div class="bundle-sub">Combo ₹${pairTotal} &bull; Free Courier Saved (₹49)</div>
            </div>
            <button type="button" class="bundle-add-btn" onclick="addBundlePair('${item.id}', '${pairItem.id}')">+ Add Both</button>
          </div>
        `;
      } else {
        bundleCard.style.display = 'none';
      }
    } else {
      bundleCard.style.display = 'none';
    }
  }

  // Feature Bullets
  const bulletsList = document.getElementById('pdpBulletsList');
  if (bulletsList && item.bullets) {
    bulletsList.innerHTML = item.bullets.map(b => `
      <li class="pdp-bullet-item">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#146C43" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        <span>${b}</span>
      </li>
    `).join('');
  }

  // Clean Customer-Facing Specifications Table (Zero Wholesale Margin Leaks!)
  const specsTable = document.getElementById('pdpSpecsTable');
  if (specsTable) {
    const specsItems = [
      { label: 'Collection', val: item.category === 'diaries' ? 'Diaries, Planners & Journals' : 'Sticky Notes, Markers & Tabs' },
      { label: 'Key Specs', val: item.specs },
      { label: 'Paper & Finish', val: 'Archival Non-Bleed Paper (80–100 GSM)' },
      { label: 'Packaging', val: 'Crush-Proof Protective Kraft Dispatch Box' },
      { label: 'Dispatch Time', val: 'Ships within 24 Hours with Tracking' },
      { label: 'Warranty', val: '7-Day Damage Replacement Guarantee' }
    ];
    specsTable.innerHTML = specsItems.map(s => `
      <div class="pdp-spec-row">
        <span class="pdp-spec-label">${s.label}</span>
        <span class="pdp-spec-value">${s.val}</span>
      </div>
    `).join('');
  }

  // Buyer Photos Strip
  const buyerWrap = document.getElementById('pdpBuyerPhotosWrap');
  const buyerStrip = document.getElementById('pdpBuyerPhotosStrip');
  if (buyerWrap && buyerStrip) {
    if (buyerPhotos.length > 0) {
      buyerWrap.style.display = 'block';
      buyerStrip.innerHTML = buyerPhotos.map(bp => `
        <img src="${bp.src}" alt="Customer photo" class="buyer-photo-chip" loading="lazy"
          onclick="selectPdpImage(${bp.galIndex}, true)"
          onerror="this.style.display='none'">
      `).join('');
    } else {
      buyerWrap.style.display = 'none';
    }
  }

  // Verified Reviews List
  const revList = document.getElementById('pdpReviewsList');
  if (revList && item.reviews) {
    revList.innerHTML = item.reviews.map(rev => `
      <div class="review-card-item">
        <div class="review-top-meta">
          <div>
            <strong class="review-author-name">${rev.author}</strong>
            <span class="review-campus-badge">${rev.campus} &bull; ✓ Verified</span>
          </div>
          <div class="stars-gold">${'★'.repeat(rev.rating)}</div>
        </div>
        <p class="review-body-text">${rev.text}</p>
        <span class="review-date-foot">${rev.date}</span>
      </div>
    `).join('');
  }

  const pinInput = document.getElementById('pdpPincodeInput');
  if (pinInput) pinInput.value = '';
  const pinResult = document.getElementById('pdpPincodeResult');
  if (pinResult) pinResult.style.display = 'none';

  const backdrop = document.getElementById('pdpBackdrop');
  const sheet = document.getElementById('pdpSheet');
  if (backdrop) backdrop.classList.add('open');
  if (sheet) sheet.classList.add('open');

  const scrollBody = document.getElementById('pdpScrollBody');
  if (scrollBody) scrollBody.scrollTop = 0;

  safePostToParent({ type: 'ECOM_INTEREST_EXPAND', origin: 'middle' });

  try {
    window.history.pushState(null, '', `#product/${item.id}`);
  } catch (_) {}
}

function addBundlePair(primaryId, pairId) {
  addToBag(primaryId, state.pdpQuantity || 1);
  addToBag(pairId, 1);
  triggerToast('🎉 Combo added! Free Express Shipping Unlocked');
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

function selectPdpImage(index, scrollTop = false) {
  if (!state.currentPdpProduct || !state.currentPdpProduct._allImages) return;
  const list = state.currentPdpProduct._allImages;
  const imgObj = list[index];
  if (!imgObj) return;

  state.currentPdpImageIndex = index;
  const mainImg = document.getElementById('pdpMainImg');
  if (mainImg) {
    mainImg.style.opacity = '0.35';
    setTimeout(() => {
      mainImg.src = imgObj.src;
      mainImg.classList.toggle('is-contain', !!imgObj.isContain);
      mainImg.style.opacity = '1';
    }, 100);
  }

  const counterEl = document.getElementById('pdpGalleryCounter');
  if (counterEl) counterEl.textContent = `${index + 1} / ${list.length}`;

  document.querySelectorAll('.pdp-thumb-item').forEach((el, idx) => {
    el.classList.toggle('active', idx === index);
    if (idx === index && el.scrollIntoView) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  });

  if (scrollTop) {
    const scrollBody = document.getElementById('pdpScrollBody');
    if (scrollBody) scrollBody.scrollTop = 0;
  }
}

function stepPdpImage(delta) {
  if (!state.currentPdpProduct || !state.currentPdpProduct._allImages) return;
  const len = state.currentPdpProduct._allImages.length;
  if (len <= 1) return;
  const next = (state.currentPdpImageIndex + delta + len) % len;
  selectPdpImage(next);
}

function changePdpQty(delta) {
  state.pdpQuantity = Math.max(1, Math.min(10, state.pdpQuantity + delta));
  const qtyVal = document.getElementById('pdpQtyVal');
  if (qtyVal) qtyVal.textContent = state.pdpQuantity;
}

function pdpAddToCart() {
  if (!state.currentPdpProduct) return;
  addToBag(state.currentPdpProduct.id, state.pdpQuantity);
}

function pdpBuyNowDirect() {
  if (!state.currentPdpProduct) return;
  buyNow(state.currentPdpProduct.id, state.pdpQuantity);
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

  res.style.color = '#146C43';
  res.style.display = 'block';
  res.textContent = `✓ Deliverable to ${pin} • Est. arrival in 2–4 business days (Dispatches within 24h)`;
}

function pdpScrollToReviews() {
  const rev = document.getElementById('pdpReviewsSection');
  if (rev) rev.scrollIntoView({ behavior: 'smooth' });
}

function handleCardClick(event, id) {
  if (event.target.closest('button')) return;
  openPdp(id);
}

// ==========================================
// 9. EVENT LISTENERS & TOUCH GESTURES
// ==========================================
function initEventListeners() {
  const diariesBtn = document.getElementById('catBtnDiaries');
  const stickyBtn = document.getElementById('catBtnSticky');

  if (diariesBtn) diariesBtn.addEventListener('click', () => switchCategory('diaries'));
  if (stickyBtn) stickyBtn.addEventListener('click', () => switchCategory('sticky-notes'));

  const openBagBtn = document.getElementById('openBagBtn');
  if (openBagBtn) openBagBtn.addEventListener('click', openBagDrawer);

  // Live Search Input + Clear Button
  const searchInp = document.getElementById('catalogSearchInput');
  const clearBtn = document.getElementById('catalogSearchClear');
  if (searchInp) {
    searchInp.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      if (clearBtn) clearBtn.style.display = state.searchQuery ? 'flex' : 'none';
      renderShowcaseFeed();
    });
  }
  if (clearBtn && searchInp) {
    clearBtn.addEventListener('click', () => {
      searchInp.value = '';
      state.searchQuery = '';
      clearBtn.style.display = 'none';
      renderShowcaseFeed();
    });
  }

  // Sort Dropdown
  const sortSel = document.getElementById('sortSelect');
  if (sortSel) {
    sortSel.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderShowcaseFeed();
    });
  }

  // Horizontal Touch Swipe on PDP Gallery Image
  const galleryWrap = document.getElementById('pdpMainImageWrap');
  if (galleryWrap) {
    let touchStartX = 0;
    galleryWrap.addEventListener('touchstart', (e) => {
      touchStartX = e.touches[0].clientX;
    }, { passive: true });
    galleryWrap.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 40) {
        stepPdpImage(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  const embedBackBtn = document.getElementById('embedBackBtn');
  if (embedBackBtn) {
    embedBackBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      safePostToParent({ type: 'ECOM_CLOSE_TO_MINI' });
    });
  }

  window.addEventListener('message', (e) => {
    if (e.data?.type === 'ECOM_SET_FULL') {
      document.body.classList.toggle('is-full', !!e.data.isFull);
    }
  });

  const studioNav = document.querySelector('.studio-nav');
  if (studioNav) {
    let navTouchStartY = 0;
    studioNav.addEventListener('touchstart', (e) => {
      navTouchStartY = e.touches[0].clientY;
    }, { passive: true });

    studioNav.addEventListener('touchend', (e) => {
      if (!document.body.classList.contains('is-full')) return;
      const deltaY = e.changedTouches[0].clientY - navTouchStartY;
      if (deltaY > 45 && (window.scrollY || 0) <= 8) {
        safePostToParent({ type: 'ECOM_CLOSE_TO_MINI' });
      }
    }, { passive: true });
  }

  setupBackdrop('pdpBackdrop', closePdpDrawer);
  setupBackdrop('reviewsBackdrop', closeReviewsModal);
  setupBackdrop('bagBackdrop', closeBagDrawer);
  setupBackdrop('checkoutBackdrop', closeCheckoutDrawer);
  setupBackdrop('successBackdrop', closeSuccessDrawer);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closePdpDrawer();
      closeBagDrawer();
      closeCheckoutDrawer();
      closeReviewsModal();
      closeSuccessDrawer();
    }
  });

  window.addEventListener('popstate', () => {
    const hash = window.location.hash;
    if (hash.startsWith('#product/')) {
      const pid = hash.replace('#product/', '');
      openPdp(pid);
    } else {
      closePdpDrawer();
    }
  });

  const initialHash = window.location.hash;
  if (initialHash.startsWith('#product/')) {
    const pid = initialHash.replace('#product/', '');
    setTimeout(() => openPdp(pid), 100);
  }
}

function setupBackdrop(id, fn) {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('click', (e) => {
      if (e.target === el) fn();
    });
  }
}

// ==========================================
// 10. TOAST NOTIFICATIONS
// ==========================================
function triggerToast(message) {
  const hub = document.getElementById('toastHub');
  if (!hub) return;

  const pill = document.createElement('div');
  pill.className = 'toast-pill';
  pill.innerHTML = `
    <span>${message}</span>
    <span style="font-family: var(--font-mono); font-size: 0.72rem; color: #4ade80; font-weight: 700;">OK</span>
  `;

  hub.appendChild(pill);

  setTimeout(() => {
    pill.style.opacity = '0';
    pill.style.transform = 'translateY(10px)';
    pill.style.transition = 'all 0.25s ease';
    setTimeout(() => pill.remove(), 250);
  }, 2200);
}

// ==========================================
// GLOBAL EXPORTS FOR INLINE HTML EVENT HANDLERS
// ==========================================
window.switchCategory = switchCategory;
window.setFilter = setFilter;
window.resetCatalogFilters = resetCatalogFilters;
window.handleCardClick = handleCardClick;
window.handleQuickAdd = handleQuickAdd;
window.addBundlePair = addBundlePair;
window.openPdp = openPdp;
window.closePdpDrawer = closePdpDrawer;
window.selectPdpImage = selectPdpImage;
window.stepPdpImage = stepPdpImage;
window.changePdpQty = changePdpQty;
window.pdpAddToCart = pdpAddToCart;
window.pdpBuyNowDirect = pdpBuyNowDirect;
window.checkPdpPincode = checkPdpPincode;
window.pdpScrollToReviews = pdpScrollToReviews;
window.addToBag = addToBag;
window.buyNow = buyNow;
window.updateQty = updateQty;
window.openBagDrawer = openBagDrawer;
window.closeBagDrawer = closeBagDrawer;
window.openCheckoutDrawer = openCheckoutDrawer;
window.closeCheckoutDrawer = closeCheckoutDrawer;
window.openReviewsModal = openReviewsModal;
window.closeReviewsModal = closeReviewsModal;
window.buyFromReviews = buyFromReviews;
window.handleConfirmOrder = handleConfirmOrder;
window.closeSuccessDrawer = closeSuccessDrawer;
'''

new_code = section_1 + objects_block + section_3_to_end
with open('public/ecom/app.js', 'w', encoding='utf-8') as f:
    f.write(new_code)

print('Successfully rebuilt public/ecom/app.js cleanly!')

# PrintGet Stationery — E-Commerce Storefront Architecture, Live Catalog & Category Roadmap (`ECOM.md`)

> Master reference for the live PrintGet Stationery e-commerce module inside `web-app-17`.
> Updated to reflect the production **Meesho Reseller Stationery Storefront** embedded inside `StatusPage` (`EcomEmbed.jsx`), all 23 live products, the UI/UX & points-expansion rules, and the planned upcoming categories from project discussions.

---

## 1. Executive Summary & Business Model

- **Brand Identity:** Strictly **PrintGet** (official `/favicon.svg` + `Print` in `#111827` and `Get` in `#2563eb → #4f46e5` gradient matching `src/components/PrintGetLogo.jsx`), tagged **`STATIONERY`** in header (`BRAND: PrintGet — Curated Paper Studio`).
- **Storefront Placement:** Embedded directly inside the **Order Status Page** (`src/pages/StatusPage.jsx` → `<EcomEmbed />` at `/status/:jobId` and `/status/demo`), positioned right below the **Progress Timeline** card so printing customers browse curated stationery while waiting for their prints.
- **Target Audience:** Mobile-first (`390×844` primary viewport) students, professionals, creatives, and everyday buyers printing assignments, resumes, lab manuals, and reports.
- **Fulfillment & Pricing Model (Phase 1 Live — Zero Inventory):**
  - **Sourcing Partner:** Meesho Reseller white-label dropshipping (zero upfront inventory, customer invoice shows PrintGet selling price, no marketplace branding on package, COD & Prepaid UPI supported).
  - **Pricing Formula:** Clean psychological tiers spread across `₹249` (9 items) and `₹299` (8 items), plus `₹349` (2 items) and `₹399` (2 non-hero items). **Hero Bundle Anchor Strategy:** 2 flagship SKUs (`diary-capybara-lock` `₹499`, `highlighter-dual-tip-12` `₹399`) carry a `+₹100` standalone markup (`comboHike: 100`) that drops completely in a **2-Combo** (`₹698` for both, saving `₹200`), and stacks with `10% OFF` (3-Combo) or `15% OFF` (4+ Combo) on larger bundles.
  - **Shipping Rule:** Free Express Delivery at `₹399+` (`FREE_SHIPPING_FLOOR = 399`); `₹49` standard courier below `₹399` (with dynamic bag upsell banner prompting shoppers to unlock free shipping).
- **Phase 2 Personalization Roadmap:** Custom name monogramming, photo prints, and white-label blind-shipped custom products were intentionally parked from initial launch to avoid high POD base markups (`₹270+`) before building brand volume and cashflow.

---

## 2. Live Storefront Categories (23 Curated Products Active Now)

### Category 1: **Diaries & Planners** (`category: 'diaries'`) — *7 Items*
- **Hero Framing:** `CAMPUS PAPER ARCHIVE • 2026` — *"Handpicked Diaries. Curated for your daily flow."*
- **Sub-Filter Chips:** `All Diaries (7)` · `🔒 Secret & Lock` (`secret-lock`) · `📋 Daily Planners` (`daily-planner`) · `🌿 Aesthetic Hardcover` (`aesthetic`) · `💼 Vintage & Executive` (`vintage-executive`)

| # | ID | Title | Filter Group | Badge | Meesho Cost | PrintGet Price | MRP | Discount |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| 01 | `diary-capybara-lock` | Capybara Secret Lock Diary & Pen Set | `secret-lock` | `🔒 3-DIGIT PASS LOCK` | ₹228 | **₹499** *(₹399 in combo)* | ₹699 | 29% OFF |
| 02 | `diary-chocolate-scented` | 3D Scented Chocolate Bar Memo Diary | `aesthetic` | `🍫 REAL COCOA AROMA` | ₹110 | **₹249** | ₹499 | 50% OFF |
| 03 | `diary-todo-daily-planner` | A5 Daily Productivity Planner & Tear-Off Desk Pad | `daily-planner` | `⚡ DAILY TOP 3 FOCUS` | ₹157 | **₹299** | ₹549 | 46% OFF |
| 04 | `diary-botanical-wiro` | Sage Botanical Wiro Hardcover Journal (A5) | `aesthetic` | `🌿 350 GSM STIFF COVER` | ₹163 | **₹299** | ₹599 | 50% OFF |
| 05 | `diary-vintage-tree-leather` | Handcrafted Vintage Leather "Tree of Life" Journal | `vintage-executive` | `🗝️ HEIRLOOM CRAFT` | ₹232 | **₹399** | ₹749 | 47% OFF |
| 06 | `diary-pocket-notepads-pack4` | Articious Pocket Mini Memo Notepads (Pack of 4) | `daily-planner` | `📦 VALUE PACK OF 4` | ₹176 | **₹349** | ₹599 | 42% OFF |
| 07 | `diary-executive-penholder` | Executive Faux-Leather A5 Journal with Pen Holder | `vintage-executive` | `💼 EXECUTIVE FINISH` | ₹161 | **₹299** | ₹599 | 50% OFF |

---

### Category 2: **Sticky Notes & Tabs** (`category: 'sticky-notes'`) — *7 Items*
- **Hero Framing:** `ANNOTATION & INDEX LAB • 2026` — *"Aesthetic Sticky Notes. Zero-bleed book tabs & flags."*
- **Sub-Filter Chips:** `All Notes (7)` · `🏷️ Index & Book Tabs` (`index-tabs`) · `🖍️ Highlighter Strips` (`highlighter-strips`) · `🐰 Kawaii & Pastel` (`kawaii-pastel`) · `💼 Executive Binder` (`executive-binder`)

| # | ID | Title | Filter Group | Badge | Meesho Cost | PrintGet Price | MRP | Discount |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| 01 | `sticky-vintage-aesthetic` | Romantic Aesthetic Floral & Butterfly Sticky Notes | `aesthetic` | `🦋 VINTAGE BOTANICAL` | ₹134 | **₹249** | ₹499 | 50% OFF |
| 02 | `sticky-executive-folio` | Multi-Format Sticky Notes & Index Tabs Binder Folio | `executive-binder` | `💼 375-PIECE ALL-IN-ONE FOLIO` | ₹134 | **₹249** | ₹549 | 55% OFF |
| 03 | `sticky-rabbit-pastel` | Kawaii Pastel Bunny Square Sticky Notes (Pack of 4) | `kawaii-pastel` | `🐰 PACK OF 4 (320 SHEETS)` | ₹146 | **₹249** | ₹549 | 55% OFF |
| 04 | `sticky-chibi-animals` | Chibi Kawaii Animal Sticky Memo Pads (Pack of 4) | `kawaii-pastel` | `🐾 4 ANIMAL SHAPES` | ₹163 | **₹299** | ₹549 | 46% OFF |
| 05 | `sticky-morandi-tabs` | Morandi Book Index Tabs with Ruler Base (200 Pcs) | `index-tabs` | `🏷️ 200 TRANSLUCENT TABS` | ₹96 | **₹249** | ₹449 | 45% OFF |
| 06 | `sticky-highlighter-strips` | Transparent Highlighter Marker Strips (160 Pcs) | `highlighter-strips` | `🖍️ NO-BLEED TEXT HIGHLIGHT` | ₹127 | **₹249** | ₹499 | 50% OFF |
| 07 | `sticky-animal-booklet` | Foldable Animal Sticky Notes Booklets (Set of 2 Books) | `index-tabs` | `📖 SET OF 2 BOOKS (600 PCS)` | ₹150 | **₹299** | ₹599 | 50% OFF |

---

## 3. Planned Upcoming Categories (From Chat & Print-Ecosystem Roadmap)

These categories were explicitly discussed and shortlisted in our planning chats to expand PrintGet beyond Diaries and Sticky Notes while staying **100% print-, document-, and study-native** (strictly avoiding generic gadgets, chargers, vacuums, wallets, or apparel):

### Category 3: **Highlighters & Stickers** (`category: 'highlighters-stickers'`) — *9 Items Live (4 Highlighters + 5 Sticker Packs)*
- **Hero Framing:** `STUDY COLOR & DECAL ARCHIVE • 2026` — *"Pastel Highlighters & Decals. Zero-bleed ink & PET stickers."*
- **Sub-Filter Chips:** `All Sets (9)` · `🖍️ Pastel Highlighters` (`pastel-highlighters`) · `🍦 Novelty Sets` (`novelty-highlighters`) · `🌿 Vintage Boxes` (`vintage-journal-stickers`) · `🌸 PET & Quotes` (`quote-pet-stickers`) · `🧸 3D Puffy` (`kawaii-3d-stickers`)

| # | ID | Title | Filter Group | Badge | Meesho Cost | PrintGet Price | MRP | Discount |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| 01 | `highlighter-dual-tip-12` | 12 Pcs Dual-Tip Pastel Highlighters (No-Bleed Bible & Study Set) | `pastel-highlighters` | `🖍️ 12 DUAL-TIP PASTEL` | ₹157 | **₹399** *(₹299 in combo)* | ₹599 | 33% OFF |
| 02 | `highlighter-monet-smoked-4` | Minimal Monet Smoked Pastel Highlighters (Set of 4) | `pastel-highlighters` | `🎨 MONET SMOKED 4-SET` | ₹139 | **₹249** | ₹549 | 55% OFF |
| 03 | `highlighter-popsicle-combo-12` | Pastel Party Combo – 6 Popsicle + 6 Ice Cream Mini Highlighters | `novelty-highlighters` | `🍦 6+6 GIFT COMBO` | ₹168 | **₹299** | ₹599 | 50% OFF |
| 04 | `highlighter-pastel-gradient-12` | Aesthetic Pastel Gradient Chisel Highlighters (12 Pcs Set) | `pastel-highlighters` | `✨ 3x4 GRADIENT SLEEVES` | ₹169 | **₹299** | ₹599 | 50% OFF |
| 05 | `sticker-motivational-quotes` | 12 Sheets Motivational Quotes Waterproof Journal Sticker Set | `quote-pet-stickers` | `💬 WATERPROOF PET QUOTES` | ₹154 | **₹299** | ₹549 | 46% OFF |
| 06 | `sticker-narrative-nature-640` | Narrative Poetry 640Pcs / 100 Sheets Vintage Nature Sticker Box | `vintage-journal-stickers` | `🌿 640 PCS / 100 SHEETS` | ₹231 | **₹399** | ₹699 | 43% OFF |
| 07 | `sticker-450-vintage-retro` | UtopiaDeals 450+ Vibrant Vintage & Colour-Themed Journal Stickers | `vintage-journal-stickers` | `🌈 450+ RETRO DECALS` | ₹136 | **₹249** | ₹549 | 55% OFF |
| 08 | `sticker-kawaii-3d-puffy` | Kawaii Cute Animal 3D Embossed Puffy Sticker Sheets (Pack of 2) | `kawaii-3d-stickers` | `🧸 TACTILE 3D PUFFY (2 SHEETS)` | ₹201 | **₹349** | ₹649 | 46% OFF |
| 09 | `sticker-courtyard-pet-garden` | Fallen Flower Courtyard Glazed Window PET Stickers (20 Sheets) | `quote-pet-stickers` | `🌸 WATERPROOF PET (20 SHEETS)` | ₹134 | **₹249** | ₹529 | 53% OFF |

> [!IMPORTANT]
> **Image & Description Transparency Rule (Live Enforced):**
> - **Images:** **Zero Chinese or foreign-language lettering** in any hero, gallery, or buyer review photo.
> - **Description Copy:** Explicitly discloses that delivered physical packaging/barrels may carry original imported (Chinese/Asian) print branding.

### Additional Backlog Ideas (From Chat & Print-Ecosystem Roadmap)
These items remain documented for future expansion while staying **100% print-, document-, and study-native** (strictly avoiding generic gadgets, chargers, vacuums, wallets, or apparel):
- **Document Binding & Print Care:**
  - **Reusable Push-Clamp Paper Fastener (Staple-Free Dispenser):** Binds 2–40 printed sheets without tearing or punching holes *(Target Meesho cost: ~₹90–₹130 → PrintGet price: ₹240–₹280)*.
  - **Punchless Heavy-Duty Spring Lever Presentation Folder (A4):** Holds up to 60 printed report sheets cleanly in 5 seconds without punching *(Target Meesho cost: ~₹110 → PrintGet price: ₹260)*.
  - **Archival Waterproof Zip Sleeve & Magnetic Document Portfolio:** Heavy-duty frosted 0.4mm EVA zip sleeves and saddle-stitched A4 document folios.
- **Specialty Writing Tools:**
  - **Friction / Thermo-Erasable Gel Pen Set** & **Precision 0.5mm Ceramic Needle-Tip Gel Pens** *(non-bleed study pens, never generic ₹10 ballpoints)*.
- **Stickers & Personalized Desk Prints (Phase 2 Customization Roadmap):**
  - **Bespoke / Curated Waterproof Vinyl Sticker Packs** & optional **Personalized Editions (`✦ Personalize`)** funded once initial volume is established.

> **Editorial Positioning Guardrail:** Avoid generic gadgets (vacuums, power cables, metal wallets) and avoid labeling male/academic notebooks narrowly as *"Dear Diary"*; group all new stationery cleanly inside PrintGet's paper, binding, annotation, and writing ecosystem.

---

## 4. Embedded UX Architecture & Combo Rules (`StatusPage` ↔ `EcomEmbed`)

### 4.1. Dual-Mode Borderless Shelves & Full View Parity (`style.css` + `app.js`)
- **Inline Borderless Shelf Mode (`body.is-embedded:not(.is-full)` inside `StatusPage`):**
  - Zero outer rounded border, zero shadow box, and zero nested vertical scroll trap (`EcomEmbed` renders `bg-transparent` with `scrolling="no"` and syncs exact content height dynamically via `ResizeObserver` → `ECOM_EMBED_HEIGHT` `postMessage`).
  - Stacks **4 horizontal-scroll shelves** naturally below the Progress Timeline:
    1. **🎁 Make Your Own Combo (2+ Items • 5–15% OFF)** (`Combo Builder →`)
    2. **📔 Diaries & Planners** (`See all 7 →`)
    3. **📌 Sticky Notes & Tabs** (`See all 7 →`)
    4. **🖍️ Highlighters & Stickers** (`See all 9 →`)
- **Full Scale Mode (`is-full` & standalone `/ecom/`):**
  - Tapping `See all →`, `Combo Builder →`, `Full Store ↗`, any product card (for PDP), or `Bag` smoothly FLIP-expands into `100dvh` Full View with the exact editorial layout, 4-tab category grid (`2×2` on mobile `<= 560px`, `4-col` on desktop), search/sort toolbar, and vertical scrolling per category.
  - Hero trust strip keeps only `📄 80–100 GSM Non-Bleed` and `🔄 7-Day Replace` (`Real Buyer Photos` and `24h Dispatch` pills intentionally removed).
  - On collapse (`ECOM_SET_FULL` `isFull: false` via `Back` or pull-down handle), `app.js` closes open drawers, resets scroll to top, and recalculates seamless inline height.

### 4.2. Unlimited Custom Combo Builder Rules (`combos` Category — 1st Section)
- **Zero Item Cap & Auto-Growing Slots:** Shoppers can pick any number of items (`>= 2`) across shelves; `displaySlots = Math.max(2, picked.length + 1)` auto-appends `+ Add More` slots in a wrapping `repeat(auto-fill, minmax(76px, 1fr))` grid.
- **Flat Percentage Discount Tiers:**
  - `< 2` items: `0%` discount (prompts 1 more pick to unlock 5% OFF)
  - **Exactly `2` items:** **Flat `5% OFF`** (`Math.round(origTotal * 0.05)`)
  - **Exactly `3` items:** **Flat `10% OFF`** (`Math.round(origTotal * 0.10)`) + Free Express Delivery
  - **`4+` items (more than 3):** **Flat `15% OFF`** (`Math.round(origTotal * 0.15)`) across every item in the combo + Free Express Delivery
- **No Pre-Made Combo Cards:** `Make Your Combo` renders strictly the interactive Custom Combo Workbench and the 3 horizontal swipe picker rails (`Step 1 · Diaries & Planners`, `Step 2 · Sticky Notes & Tabs`, `Step 3 · Highlighters & Stickers`).

### 4.3. Build Guardrails for Future Sessions (Critical)
1. **CSS Grid + Horizontal Overflow Rails:** `.showcase-feed` MUST keep `grid-template-columns: minmax(0, 1fr)` and `min-width: 0; max-width: 100%` (alongside `grid-column: 1 / -1; min-width: 0; overflow: hidden;` on `.combo-workbench-card` & `.combo-rail-section`), otherwise horizontal `overflow-x: auto` rails blow out mobile grid track width.
2. **HTML Entities vs `.textContent`:** `heroSubtitle` and `heroKicker` are assigned via `.textContent` — always use plain `&`, never `&amp;`.
3. **Zero Foreign Characters / Watermarks in Images:** Visually inspect any new Meesho listing/buyer photo before adding; strip/exclude CJK packaging shots from image arrays while disclosing imported physical packaging in product bullets.
5. **Product vs Customer Photos Separation:** NEVER push customer review photos (`ratings_reviews/...`) into top PDP product carousels or main card thumbnails. Customer photos live exclusively inside Customer Reviews (`#pdpBuyerPhotosWrap`) and zoom via `#buyerLightboxBackdrop`.
6. **Realistic Ratings & Copy Rules:** Only 1–2 flagship SKUs sit at `4.7`/`4.8` (all others `4.2–4.6`). Zero fake college names (`IIT`/`SRCC`/`Campus`), zero `₹399+` doorstep banners, and zero `⚡` button emojis (use crisp inline SVG bag & arrow vectors).

---

## 5. Multi-Angle PDP, Gallery & Conversion Features
- **Interactive PDP Drawer (`#pdpBackdrop` / `#pdpSheet`):** Product-only touch gallery (`#pdpMainImageWrap` / `#pdpThumbStrip`), crisp SVG-icon CTA cluster (`Add to Bag` + `Buy Now →`, sticky bottom bar), `#pdpComboNudge` (`5–15% OFF`), 2×2 Quick-Scan Spec Matrix (`#pdpQuickMatrix`), clean specs table, and 6-digit Indian Pincode availability check.
- **High-Trust Reviews Engine (`reviews_data.js` + `#pdpReviewsSection`):** Variable organic written reviews scaled proportionally per item's total ratings (`49`–`268` unique counts per SKU, `3,007` written reviews total) with normal `✓ Verified Buyer` circle checkmarks (mix of verified and standard reviews), proportional `5★–1★` histogram breakdown (`#pdpReviewHistogram`), rating filters (`All`, `5★`, `4★`, `3★ & Below`), incremental pagination (`Show More Reviews`), isolated Customer Photos Lightbox (`#buyerLightboxBackdrop`), and a **Post-Delivery Verified Review Gate** (`#pdpWriteReviewCard`, `pg_ecom_orders_v1` / `pg_ecom_user_reviews_v1` in `localStorage`) that locks unpurchased items, shows an exact remaining-days delivery countdown right after online checkout, and unlocks 1–5★ rating & review submission 5 days post-purchase.
- **Slide-Up Bag & Checkout (`#bagBackdrop`, `#checkoutBackdrop`, `#successBackdrop`):** Combo savings progress bar (`2+ items for 5–15% OFF`), combo add-on upsell card (`#bagUpsellBox`), WhatsApp + address/pincode checkout form, UPI/COD dispatch via `api/ecom-order.js`, and `PG-XXXX` receipt drawer.

---

## 6. File Reference Map

| File | Purpose |
| :--- | :--- |
| [src/pages/StatusPage.jsx](file:///c:/Users/pro35/Downloads/web-app-17/web-app-17/src/pages/StatusPage.jsx) | Renders borderless `<EcomEmbed />` right below the print Progress Timeline |
| [src/components/EcomEmbed.jsx](file:///c:/Users/pro35/Downloads/web-app-17/web-app-17/src/components/EcomEmbed.jsx) | Dynamic-height seamless iframe wrapper (`ECOM_EMBED_HEIGHT`), `1.35s`/`0.65s` FLIP expand/collapse, pull-down minimize & Android back sync |
| [src/components/PrintGetLogo.jsx](file:///c:/Users/pro35/Downloads/web-app-17/web-app-17/src/components/PrintGetLogo.jsx) | Official PrintGet logo reference (`favicon.svg` + `#111827` / `#2563eb → #4f46e5` wordmark) |
| [public/ecom/index.html](file:///c:/Users/pro35/Downloads/web-app-17/web-app-17/public/ecom/index.html) | Storefront markup, 4-tab switcher, `#inlineShelvesShell`, high-conversion PDP, customer photo lightbox, Bag & Checkout drawers |
| [public/ecom/style.css](file:///c:/Users/pro35/Downloads/web-app-17/web-app-17/public/ecom/style.css) | Quiet-luxury tokens, borderless shelves, vector button styles, quick matrix, rating histogram, lightbox & mobile sheets |
| [public/ecom/app.js](file:///c:/Users/pro35/Downloads/web-app-17/web-app-17/public/ecom/app.js) | `CATEGORIES_META`, `OBJECTS` (`23` items: `7 + 7 + 9`), unlimited `5%/10%/15%` Combo Builder, `renderInlineShelves`, PDP/Reviews/Lightbox/Bag/Checkout |
| [public/ecom/reviews_data.js](file:///c:/Users/pro35/Downloads/web-app-17/web-app-17/public/ecom/reviews_data.js) | Variable organic Indian buyer reviews scaled proportionally per item (`49`–`268` reviews per SKU, `3,007` total) |
| [public/ecom/product_gallery_data.json](file:///c:/Users/pro35/Downloads/web-app-17/web-app-17/public/ecom/product_gallery_data.json) | Source high-resolution product gallery & buyer review photo URLs |
| `public/ecom/products/*.webp` | `23` clean studio `900×900`–`1000×1000` hero `.webp` images (`0` CJK characters, `0` watermarks) |
| [scripts/test_runtime.cjs](file:///c:/Users/pro35/Downloads/web-app-17/web-app-17/scripts/test_runtime.cjs) | Fast Node DOM mock verifying category switches, combo builder math, PDPs, Bag & Checkout |
| [api/ecom-order.js](file:///c:/Users/pro35/Downloads/web-app-17/web-app-17/api/ecom-order.js) | Vercel serverless endpoint for e-com order confirmation / POD & courier fallback |
| `ecom-prototype/` | Archived original pre-Meesho customizer prototype (reference for `INTENT_EXPAND_THRESHOLD` rules) |

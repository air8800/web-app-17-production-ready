# PrintGet — E-Commerce Storefront Architecture & Specifications (ECOM.md)

> Master reference for the PrintGet E-Commerce store module in `web-app-17`.
> Contains full design specifications, product hierarchy, UX rules, interactive mechanics, prototype file references, and React component integration plan.
> **Date**: November 2026

---

## 1. Executive Summary & Brand Identity

- **Brand Name**: Strictly **PRINTGET** (Never "PrintGet Studio", "/ STUDIO", or "PrintFlow").
- **Core Value Proposition**: Premium, unbranded everyday print goods and objects engineered for clean daily utility, with seamless **complimentary personalization** (laser monogramming, memory photos, or custom mantras).
- **Target Audience**: Universal (creatives, professionals, everyday buyers, students, gift-givers). Not framed as "study-only" or "campus-only".
- **Store Philosophy**: 
  - **Frictionless 1-Click Buy by Default**: Regular buyers can buy clean, standard editions in 1 click without any personalization steps or questionnaire barriers.
  - **Voluntary Personalization**: The personalization canvas opens **only** when the user explicitly clicks `✦ Personalize`.
  - **Cinematic Dual-State Transformation**: As users scroll through products, each product smoothly cross-fades from **Clean Standard** to **Customized Edition** with a slow, noticeable light sweep to demonstrate what personalization looks like.
  - **Mobile-First Luxury Lookbook**: Clean aesthetic, subtle cream background, crisp typography, zero unnecessary banners, no promotional distractions.

---

## 2. Imported Prototype Files in `web-app-17`

The standalone working prototype has been imported directly into `web-app-17` in two locations:

1. **`c:\Users\pro35\Downloads\web-app-17\web-app-17\ecom-prototype\`**
   - `index.html` — Full HTML5 structure with native bottom sheets (Personalization Canvas, Shopping Bag, Address Checkout, Order Confirmation).
   - `style.css` — High-converting mobile-first lookbook styling, 1.35s transition bezier, laser shimmer keyframes, drawer transitions.
   - `app.js` — Dual-state vector SVG generation engine, scroll transformation observer, reactive cart state, photo presets, modal controllers.

2. **`c:\Users\pro35\Downloads\web-app-17\web-app-17\public\ecom\`**
   - Available directly during Vite development server runs at `http://localhost:5173/ecom/index.html`.

3. **Origin Workspace Reference**:
   - `d:\desktop-app-legacy build windows 7,8\sample-prototype\` (Testable at `http://localhost:3333`).

---

## 3. UI/UX Architecture & Layout Rules

### 3.1. Minimalist Sticky Header
- **Wordmark**: `PRINTGET` (monospace font, bold, uppercase, letter-spacing 0.08em).
- **Right Action**: Persistent **Bag** trigger button with real-time numeric counter pill. Tapping opens the Shopping Bag drawer.

### 3.2. Creative Editorial Header (Tag + Tagline)
- Replaced all large explanatory paragraphs and status pills with a clean, luxury editorial headline:
  - **Mono Tag**: `PRINTGET ARCHIVE`
  - **Serif Tagline**: `Pure objects.` <br> `<em>Infinitely yours to define.</em>`
- Zero explanatory paragraphs, zero clutter.

### 3.3. Single-Screen Category Navigation Bar
- Pinned sticky navigation below header (`top: 56px`).
- **Strict Constraint**: Must fit 100% within a single screen width (down to 375px mobile displays) with **zero horizontal scrolling**.
- Grid: 3 pill-shaped buttons:
  1. **`Books & Pen`** (Active by default)
  2. **`Stickers & Poster`**
  3. **`Document Care`**

### 3.4. Cinematic Scroll Transformation Engine
- Each product card contains a 4:3.4 visual frame featuring two overlapping layers:
  - **Layer A (`layer-standard`)**: Clean Standard Edition (minimalist, clean paper/brass/acrylic without custom marks).
  - **Layer B (`layer-custom`)**: Customized Edition (laser-engraved monogram, photo memory print, or mantra).
- **Slow & Noticeable Transition**:
  - `transition: opacity 1.35s cubic-bezier(0.25, 1, 0.35, 1), transform 1.35s, filter 1.35s`
  - Accompanied by a 1.45s golden laser gleam sweep (`sweepGleam`).
- **Scroll Detection**: Automatically triggers when the card enters the active focal reading zone (16% to 78% viewport height).
- **Interactive Fallback**: Tapping/clicking the image frame manually toggles between Standard and Custom editions at any time.
- **Floating Status Badge**: Non-intrusive bottom-left badge:
  - Default: `Clean Standard` (slate dot).
  - Transformed: `✦ Engraved: [Name / Photo / Mantra]` (amber dot).
- **Clean Card**: No extra pills (e.g. `[OBJECT 01 / 02]` and category pills are removed from the image).

---

## 4. Product Catalog Specification

| Category | Order | ID | Title | Specs | Price | MRP | Visual Key | Default Custom State |
| :--- | :---: | :---: | :--- | :--- | :---: | :---: | :---: | :--- |
| **Books & Pen** | 1 | `obj-02` | **Translucent Note Film & Hardcover Book** | 100 Matte Trace Sheets • Tear-Resistant Micro-Adhesion | ₹249 | ₹399 | `sticky` | Hardcover book with red ribbon bookmark, custom Ex Libris name watermark |
| **Books & Pen** | 2 | `obj-01` | **Precision Needle-Tip Gel Pens** | 6-Color Set • 0.5mm Japanese Ceramic Tip • Bleed-Proof | ₹299 | ₹499 | `pens` | Laser-engraved monogram/tag along the pen barrel |
| **Stickers & Poster** | 1 | `obj-03` | **Bespoke Die-Cut Vinyl Stickers** | Precision Laser Kiss-Cut (A4) • Weather-Resistant Matte | ₹299 | ₹499 | `stickersheet` | Custom photo sticker badge + custom name tags |
| **Stickers & Poster** | 2 | `obj-04` | **Optical Acrylic Desk Poster & Display** | 3mm Cast Bevelled Board • Vintage Solid Brass Clamp | ₹349 | ₹549 | `clipboard` | Bevelled acrylic display clamping user's custom photo memory print |
| **Document Care** | 1 | `obj-05` | **Archival Waterproof Zip Sleeve** | 0.4mm Frosted Heavy EVA • Airtight Sealed Track • A4 Format | ₹249 | ₹399 | `sleeve` | Frosted waterproof sleeve with personalized memory card insert |
| **Document Care** | 2 | `obj-06` | **Magnetic Document Portfolio** | Saddle-Stitched Vegan Leather • Dual Concealed Magnetic Closure | ₹349 | ₹599 | `portfolio` | Vegan leather folder with custom gold-foil name embossing |

---

## 5. Dual-Action Buttons & Purchase Flows

Every product card features a Dual-Action Bar:

1. **`Add Clean Standard` (Button 1)**
   - Instant 1-click addition to bag.
   - Requires zero modals, text inputs, or configuration.
   - Pushes standard item (`isCustomized: false`) into cart, opens bag drawer, and updates bag count.

2. **`✦ Personalize` (Button 2)**
   - Opens the **Universal Personalization Canvas Sheet**.
   - Allows users to preview and configure custom engraving or photos.

---

## 6. Slide-Up Bottom Sheets (Native Modals)

### 6.1. Personalization Canvas Drawer (`#customizerBackdrop`)
- **Live Visual Hero**: Renders vector SVG of the active product updating in real-time as inputs change.
- **3 Tabbed Personalization Modes**:
  1. **Name & Tag**:
     - `NAME`: Customer name (e.g. "Riya Sharma").
     - `TAG / CITY`: City, initials, or note (e.g. "Mumbai").
  2. **Photo / Loved One**:
     - Native file upload button (reads photo as Base64 data URL).
     - Preset memory options: `Friends`, `Loved One`, `Pet`, `Memories`.
     - Caption input (e.g. "For My Best Friends • 2026").
  3. **Custom Quote / Mantra**:
     - Quote text input (e.g. "Focus on what matters, let go of the rest").
     - Author / Initials input (e.g. "Marcus Aurelius • RS").
- **CTA**: "Save & Add Custom Edition to Bag" (saves full snapshot into cart item).

### 6.2. Shopping Bag Drawer (`#bagBackdrop`)
- **Free Express Shipping Progress**:
  - Threshold: ₹399.
  - Interactive progress bar showing how much more to add for free shipping.
- **Cart Items List**:
  - Live SVG micro-thumbnail matching exact customized/standard configuration.
  - Title, customization specs summary, price.
  - Quantity stepper (`-` / `+`).
- **Breakdown Summary**:
  - Subtotal.
  - Direct Courier Delivery (Free above ₹399).
  - Total Payable.
- **CTA**: "Proceed to Checkout →".

### 6.3. Doorstep Delivery Address Checkout Drawer (`#checkoutBackdrop`)
- Minimalist input fields:
  - Full Name (autofilled from customization name if provided).
  - WhatsApp Mobile Number (10 digits, used for courier tracking).
  - Complete Address (Flat / House / Hostel / Office).
  - City / Locality.
  - 6-Digit Pincode.
- Instant UPI badge (GPay, PhonePe, Paytm).
- "Confirm & Pay with UPI" CTA.

### 6.4. Order Confirmation Drawer (`#successBackdrop`)
- Clean receipt card:
  - Order Code: `PG-XXXX`.
  - Customer Name.
  - Delivery Destination.
  - Estimated Courier Dispatch (Within 24 Hours).
  - Shipping: Express Tracked Delivery.
- "Continue Shopping" button.

---

## 7. React Migration Plan for `web-app-17`

When implementing this in the new chat session, follow this component structure:

### 7.1. Component Decomposition (`src/pages/` & `src/components/ecom/`)

```
src/
├── pages/
│   └── EcomPage.jsx                  # Main Storefront route component (/store or /shop)
├── components/
│   └── ecom/
│       ├── EcomHeader.jsx            # Sticky PRINTGET nav + Bag icon
│       ├── EcomEditorialHero.jsx     # PRINTGET ARCHIVE tag + "Pure objects" tagline
│       ├── CategoryTabsBar.jsx       # 3-button single-screen category switch
│       ├── ProductCard.jsx           # Editorial card with 4:3.4 stage & dual action bar
│       ├── ProductVisualStage.jsx    # Standard + Custom SVG layers with 1.35s transition
│       ├── SVGCatalogVisuals.jsx     # Pure vector renderers (Book, Pens, Stickers, Acrylic, Sleeve, Portfolio)
│       ├── PersonalizeModal.jsx      # Slide-up sheet with Name/Photo/Quote tabs & live preview
│       ├── BagDrawer.jsx             # Cart slide-up sheet with free shipping bar
│       ├── CheckoutDrawer.jsx        # Address and WhatsApp form
│       └── OrderSuccessModal.jsx     # Order confirmed receipt card
├── hooks/
│   ├── useScrollStageObserver.js     # IntersectionObserver for auto 1.35s scroll reveal
│   └── useEcomCart.js                # LocalStorage / Zustand cart state management
└── styles/
    └── ecom.css                      # Modular styles extracted from ecom-prototype/style.css
```

### 7.2. Route Registration (`App.jsx`)
In `src/App.jsx`:
```jsx
import EcomPage from './pages/EcomPage'

// Add Route:
<Route path="/store" element={<EcomPage />} />
// or replace/complement existing shop route:
<Route path="/shop" element={<EcomPage />} />
```

### 7.3. Existing Web-App-17 Integrations to Leverage
- **Payment Gateway**: Connect checkout flow to existing PhonePe integration (`src/pages/PaymentPage.jsx` / `api/`).
- **Database Tracking**: Push orders to Supabase `orders` or `ecom_orders` table with status tracking.
- **WhatsApp Notification**: Trigger order confirmation notification using the entered 10-digit number.
- **Analytics**: Vercel Web Analytics & Speed Insights already installed in `App.jsx`.

---

## 8. Summary of Commitments & Invariants

1. **Brand**: Always `PRINTGET` only.
2. **Category Tabs**: Always fit in a single screen row (no horizontal scrolling).
3. **Product Sequence**: In `Books & Pen`, the **Hardcover Book** is always at top (#1), **Needle-Tip Pens** is at bottom (#2).
4. **Transition**: Scroll transformation is slow (1.35s) and clearly noticeable.
5. **No Forced Personalization**: Standard checkout is always 1-click frictionless.


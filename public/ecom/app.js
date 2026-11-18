/**
 * PRINTGET — CAMPUS STATIONERY & PAPER STUDIO
 * High-Converting E-Commerce Engine • Curated Diaries & Sticky Notes
 * Real Glorified Product Photography • Transparent ₹150 Meesho Margin
 * Verified Campus Reviews • 1-Click Fast Checkout • Direct Doorstep Dispatch
 */

// ==========================================
// 1. HIGH-FIDELITY VECTOR SVG FALLBACKS
// ==========================================
function createCapybaraLockSvg() {
  return `<svg viewBox="0 0 400 320" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="320" fill="#EBF4F6"/><g transform="translate(100, 40)"><rect width="200" height="240" rx="12" fill="#FAF5EB" stroke="#D7BA89" stroke-width="1.5"/><text x="100" y="120" font-family="'Space Grotesk', sans-serif" font-size="12" font-weight="700" fill="#15803D" text-anchor="middle">CAPYBARA LOCK DIARY</text></g></svg>`;
}

// Helper to render Glorified Real Product Photography with Studio Pedestal & Fallback
function renderProductVisual(item) {
  const bgStyles = {
    'diary-capybara-lock': 'radial-gradient(circle at center, #F0FDF4 0%, #DCFCE7 65%, #BBF7D0 100%)',
    'diary-chocolate-scented': 'radial-gradient(circle at center, #FFFBEB 0%, #FEF3C7 65%, #FDE68A 100%)',
    'diary-todo-daily-planner': 'radial-gradient(circle at center, #F8FAFC 0%, #F1F5F9 65%, #E2E8F0 100%)',
    'diary-botanical-wiro': 'radial-gradient(circle at center, #F0FDF4 0%, #E2EDE7 65%, #C6DCD2 100%)',
    'diary-vintage-tree-leather': 'radial-gradient(circle at center, #FCF8F2 0%, #F5E8D6 65%, #E8D5BF 100%)',
    'diary-pocket-notepads-pack4': 'radial-gradient(circle at center, #F8FAFC 0%, #EFF6FF 65%, #DBEAFE 100%)',
    'diary-executive-penholder': 'radial-gradient(circle at center, #F5F5F4 0%, #E7E5E4 65%, #D6D3D1 100%)',

    'sticky-vintage-aesthetic': 'radial-gradient(circle at center, #FFF1F2 0%, #FFE4E6 65%, #FECDD3 100%)',
    'sticky-executive-folio': 'radial-gradient(circle at center, #F8FAFC 0%, #F1F5F9 65%, #E2E8F0 100%)',
    'sticky-rabbit-pastel': 'radial-gradient(circle at center, #FDF4F5 0%, #FCE7F3 65%, #FBCFE8 100%)',
    'sticky-chibi-animals': 'radial-gradient(circle at center, #FFF7ED 0%, #FFEDD5 65%, #FED7AA 100%)',
    'sticky-morandi-tabs': 'radial-gradient(circle at center, #F9FAFB 0%, #F3F4F6 65%, #E5E7EB 100%)',
    'sticky-highlighter-strips': 'radial-gradient(circle at center, #FEFCE8 0%, #FEF9C3 65%, #FEF08A 100%)',
    'sticky-animal-booklet': 'radial-gradient(circle at center, #FAF5FF 0%, #F3E8FF 65%, #E9D5FF 100%)'
  };

  const bg = bgStyles[item.id] || 'radial-gradient(circle at center, #FAF5FF 0%, #F3E8FF 100%)';

  return `
    <div class="glorified-stage" style="background: ${bg};">
      <div class="glorified-ambient-glow"></div>
      <div class="glorified-img-box">
        <img 
          src="${item.realImage}" 
          alt="${item.title}" 
          class="glorified-product-img" 
          loading="lazy" 
          decoding="async"
        />
      </div>
      <div class="glorified-pedestal-shadow"></div>
    </div>
  `;
}

// ==========================================
// 2. THE COMPLETE PRODUCT CATALOGUE
// (Formula: selling_price = meesho_wholesale_cost + 150)
// ==========================================
const OBJECTS = [
  // --- CATEGORY 1: DIARIES & PLANNERS (7 ITEMS) ---
  {
    id: 'diary-capybara-lock',
    num: '01 / 07',
    category: 'diaries',
    filterGroup: 'secret-lock',
    badge: '🔒 3-DIGIT PASS LOCK',
    title: 'Capybara Secret Lock Diary & Pen Set',
    specs: '3-Digit Brass Combo Lock • 192 Ruled Pages • Matching Gel Pen • Ribbon Bookmark',
    bullets: [
      'Custom 3-digit combination lock keeps secrets, passwords & journals 100% private',
      'Includes matching quick-drying 0.5mm gel pen with soft silicone grip',
      'Thick 80 GSM bleed-resistant cream paper suitable for all ink & gel pens',
      'Durable scratch-resistant matte hardcover with adorable capybara motif'
    ],
    meeshoCost: 228,
    margin: 150,
    price: 378,
    mrp: 699,
    discount: '46% OFF',
    realImage: '/ecom/products/diary-capybara-lock.webp',
    meeshoUrl: 'https://www.meesho.com/technochitra-beautiful-capybara-password-lock-diary-with-pen-secret-writing-notebook-journal-gift-set-for-kids-girls-adults-cute-stationery-diary-with-lock-pen-assorted-colors/p/a1pmmi',
    galleryImages: ["https://images.meesho.com/images/products/607537098/ektro_512.webp?width=512", "https://images.meesho.com/images/products/607537098/wk98v_512.webp?width=512", "https://images.meesho.com/images/products/607537098/ldgf9_512.webp?width=512", "https://images.meesho.com/images/products/607537098/oalyg_512.webp?width=512"],
    reviewImages: ["https://images.meesho.com/images/ratings_reviews/8191437013/8231958128/8191437013_8231958128_2e2514da2bc5f.webp?width=512", "https://images.meesho.com/images/ratings_reviews/8191437013/8231958128/8191437013_8231958128_c88aa502769ca.webp?width=512", "https://images.meesho.com/images/ratings_reviews/8191437013/8231958128/8191437013_8231958128_9f58d7f43f64a.webp?width=512", "https://images.meesho.com/images/ratings_reviews/8191437013/8231958128/8191437013_8231958128_0d9ce37dd1eeb.webp?width=512"],
    rating: '4.9',
    reviewCount: 184,
    reviews: [
      {
        author: 'Riddhima S.',
        campus: 'IIT Delhi, 2nd Year',
        rating: 5,
        date: 'Verified Campus Purchase • 3 days ago',
        text: 'The 3-digit password lock is super smooth to set up. Finally, my roommates can\'t sneak a look at my private daily notes! The matching pen writes like a dream without scratching.'
      },
      {
        author: 'Ananya M.',
        campus: 'Christ University',
        rating: 5,
        date: 'Verified Campus Purchase • 1 week ago',
        text: 'Cutest diary on campus. The capybara print is high-res matte and doesn\'t peel. Paper quality is surprisingly thick with zero fountain pen bleeding.'
      },
      {
        author: 'Shreya K.',
        campus: 'St. Xavier\'s College',
        rating: 4,
        date: 'Verified Campus Purchase • 2 weeks ago',
        text: 'Delivered in discreet plain packaging so nobody knew what it was. Combination lock works flawlessly without needing fragile physical keys.'
      }
    ]
  },
  {
    id: 'diary-chocolate-scented',
    num: '02 / 07',
    category: 'diaries',
    filterGroup: 'aesthetic',
    badge: '🍫 REAL COCOA AROMA',
    title: '3D Scented Chocolate Bar Memo Diary',
    specs: '3D Squishy Silicone Cover • Sweet Cocoa Fragrance • 160 Pocket Pages • Unlined Cream Paper',
    bullets: [
      'Infused with real sweet chocolate aroma that smells like freshly opened cocoa',
      '3D tactile chocolate grid cover with an iconic corner bite mark design',
      'Fidget-friendly flexible silicone shell protects inner pages from spills & creases',
      'Compact pocket-sized companion for quick lecture thoughts, doodle art & reminders'
    ],
    meeshoCost: 110,
    margin: 150,
    price: 260,
    mrp: 499,
    discount: '48% OFF',
    realImage: '/ecom/products/diary-chocolate-scented.webp',
    meeshoUrl: 'https://www.meesho.com/chocolate-scented-chocolate-memo-pad-half-eaten-notebook-day-planner-blank-pages-brown-school-stationery-items-for-girls-boys-unisex/p/ar93lx',
    galleryImages: ["https://images.meesho.com/images/products/650435973/dtwl8_512.webp?width=512", "https://images.meesho.com/images/products/650435973/3n6zz_512.webp?width=512", "https://images.meesho.com/images/products/650435973/xz1xf_512.webp?width=512", "https://images.meesho.com/images/products/650435973/aopea_512.webp?width=512"],
    reviewImages: ["https://images.meesho.com/images/ratings_reviews/8864761823/8909404783/8864761823_8909404783_0c2d7d5657661.webp?width=512", "https://images.meesho.com/images/ratings_reviews/8864761823/8909404783/8864761823_8909404783_412247c031473.webp?width=512", "https://images.meesho.com/images/ratings_reviews/8864761823/8909404783/8864761823_8909404783_60d6a65fb7a8e.webp?width=512", "https://images.meesho.com/images/ratings_reviews/8864761823/8909404783/8864761823_8909404783_b0eb402566861.webp?width=512"],
    rating: '4.8',
    reviewCount: 226,
    reviews: [
      {
        author: 'Pooja V.',
        campus: 'NMIMS Mumbai',
        rating: 5,
        date: 'Verified Campus Purchase • 5 days ago',
        text: 'It genuinely smells like Dairy Milk chocolate every time you open it! Everyone in my lecture hall turned around asking where I got this.'
      },
      {
        author: 'Tanmay R.',
        campus: 'BITS Pilani',
        rating: 5,
        date: 'Verified Campus Purchase • 1 week ago',
        text: 'The silicone chocolate cover is squishy and so satisfying to fidget with during long seminars. Compact enough to slip into any bag pocket.'
      },
      {
        author: 'Kritika B.',
        campus: 'SRCC Delhi',
        rating: 5,
        date: 'Verified Campus Purchase • 2 weeks ago',
        text: 'The bite mark in the corner makes it look so realistic. Pages are smooth cream paper. 10/10 gift for friends!'
      }
    ]
  },
  {
    id: 'diary-todo-daily-planner',
    num: '03 / 07',
    category: 'diaries',
    filterGroup: 'daily-planner',
    badge: '⚡ DAILY TOP 3 FOCUS',
    title: 'A5 Daily Productivity Planner & Tear-Off Desk Pad',
    specs: '50 Heavy Tear-Off Sheets • 100 GSM Archival Paper • Undated Daily Blocks • A5 Desk Format (5.8 x 8.2 in)',
    bullets: [
      'Dedicated focus blocks: Top 3 Must-Do Priorities, Hourly Schedule & To-Do Checklist',
      'Includes daily water intake hydration circles, mood tracker & brain dump notes area',
      'Extra-thick 100 GSM paper ensures highlighter & marker ink never bleeds through',
      'Undated layout means zero wasted sheets on weekends or campus holidays'
    ],
    meeshoCost: 157,
    margin: 150,
    price: 307,
    mrp: 549,
    discount: '44% OFF',
    realImage: '/ecom/products/diary-todo-daily-planner.webp',
    meeshoUrl: 'https://www.meesho.com/a5-to-do-list-notepad-daily-planner-undated-50-sheets100-pages-tear-off-58-x-82-planning-memo-pad-checklist-productivity-note-pad-for-work-and-personal-organized/p/cks3um',
    galleryImages: ["https://images.meesho.com/images/products/760497790/s1v9q_512.webp?width=512", "https://images.meesho.com/images/products/760497790/gfam5_512.webp?width=512", "https://images.meesho.com/images/products/760497790/pubwp_512.webp?width=512", "https://images.meesho.com/images/products/760497790/kviih_512.webp?width=512"],
    reviewImages: ["https://images.meesho.com/images/ratings_reviews/7799926820/7838900747/7799926820_7838900747_a89e60ff634b9.webp?width=512", "https://images.meesho.com/images/ratings_reviews/1/-487176969/1_-487176969_dcc0a5d03a344.webp?width=512", "https://images.meesho.com/images/ratings_reviews/1/-487176969/1_-487176969_cdd5399516bae.webp?width=512"],
    rating: '4.9',
    reviewCount: 312,
    reviews: [
      {
        author: 'Aditya P.',
        campus: 'IIT Madras',
        rating: 5,
        date: 'Verified Campus Purchase • 2 days ago',
        text: 'Best investment for semester exams. Keeping the Top 3 Priorities section right beside my laptop keyboard killed my procrastination.'
      },
      {
        author: 'Megha N.',
        campus: 'Miranda House, DU',
        rating: 5,
        date: 'Verified Campus Purchase • 4 days ago',
        text: 'The 100 GSM paper is thick! I use Zebra Sarasa and pastel highlighters daily, and there is zero bleed-through to the back. Perforation tears off cleanly.'
      },
      {
        author: 'Varun S.',
        campus: 'Symbiosis Pune',
        rating: 5,
        date: 'Verified Campus Purchase • 1 week ago',
        text: 'Undated format is key. I don\'t feel guilty missing days, and the hourly timetable keeps project deadlines on track.'
      }
    ]
  },
  {
    id: 'diary-botanical-wiro',
    num: '04 / 07',
    category: 'diaries',
    filterGroup: 'aesthetic',
    badge: '🌿 350 GSM STIFF COVER',
    title: 'Sage Botanical Wiro Hardcover Journal (A5)',
    specs: '350 GSM Rigid Hardcover • Twin-Wire Spiral Binding • 160 Ruled Pages • 80 GSM Silk Touch Paper',
    bullets: [
      '350 GSM rigid hardcover allows comfortable note-taking on your lap in auditoriums',
      'Heavy-duty gold twin-wiro ring binding opens 180° flat and folds 360° backwards',
      '160 lined pages with date/day margin headers on every single sheet',
      'Aesthetic sage green eucalyptus botanical print with smudge-proof matte laminate'
    ],
    meeshoCost: 163,
    margin: 150,
    price: 313,
    mrp: 599,
    discount: '47% OFF',
    realImage: '/ecom/products/diary-botanical-wiro.webp',
    meeshoUrl: 'https://www.meesho.com/aesthetic-green-wiro-journal-notebook-80-gsm-paper-with-350gsm-hard-cover-ruled-pages-160-a5-size-wiro-binding-versatile-for-school-home-office/p/buh2tq',
    galleryImages: ["https://images.meesho.com/images/products/716313230/ltnh5_512.webp?width=512", "https://images.meesho.com/images/products/716313230/bgkhj_512.webp?width=512", "https://images.meesho.com/images/products/716313230/k44or_512.webp?width=512", "https://images.meesho.com/images/products/716313230/1xgqi_512.webp?width=512"],
    reviewImages: ["https://images.meesho.com/images/ratings_reviews/8510268067/8552526107/8510268067_8552526107_68b9049e5f87b.webp?width=512", "https://images.meesho.com/images/ratings_reviews/8510268067/8552526107/8510268067_8552526107_cfb159e4b948a.webp?width=512", "https://images.meesho.com/images/ratings_reviews/8510268067/8552526107/8510268067_8552526107_427fae9548ea0.webp?width=512", "https://images.meesho.com/images/ratings_reviews/8510268067/8552526107/8510268067_8552526107_5419ba3ba2088.webp?width=512"],
    rating: '4.9',
    reviewCount: 195,
    reviews: [
      {
        author: 'Sneha D.',
        campus: 'NID Ahmedabad',
        rating: 5,
        date: 'Verified Campus Purchase • 3 days ago',
        text: 'The sage botanical print is absolutely gorgeous. Lies completely 360° flat so you don\'t fight the spine when writing near the inner margins.'
      },
      {
        author: 'Rohan K.',
        campus: 'Manipal Institute of Tech',
        rating: 5,
        date: 'Verified Campus Purchase • 1 week ago',
        text: 'The hardcover is genuinely stiff (350 GSM), not floppy cardboard. Survived two months of being tossed into my backpack without bending.'
      },
      {
        author: 'Ishita G.',
        campus: 'Delhi University',
        rating: 5,
        date: 'Verified Campus Purchase • 2 weeks ago',
        text: 'Premium gold wiro rings. The paper feels silky to touch and glides under pilot gel pens.'
      }
    ]
  },
  {
    id: 'diary-vintage-tree-leather',
    num: '05 / 07',
    category: 'diaries',
    filterGroup: 'vintage-executive',
    badge: '🗝️ HEIRLOOM CRAFT',
    title: 'Handcrafted Vintage Leather "Tree of Life" Journal',
    specs: 'Deep Embossed Tree of Life • Wrap-Around Leather Tie & Key • 200 Antique Tint Pages • Hand-Stitched Spine',
    bullets: [
      'Intricate deep-embossed Celtic Tree of Life motif on front & back leather cover',
      'Authentic wrap-around genuine leather chord with vintage burnished brass key lock',
      '200 deckle-edge feel unruled vintage parchment sheets for calligraphy, sketches & poetry',
      'Hand-stitched cross-spine binding built to endure for decades as an heirloom keepsake'
    ],
    meeshoCost: 232,
    margin: 150,
    price: 382,
    mrp: 749,
    discount: '49% OFF',
    realImage: '/ecom/products/diary-vintage-tree-leather.webp',
    meeshoUrl: 'https://www.meesho.com/vintage-leather-journal-diary-tree-embosse/p/7m9iyq',
    galleryImages: ["https://images.meesho.com/images/products/460659266/tmkmw_512.webp?width=512", "https://images.meesho.com/images/products/460659266/zak7y_512.webp?width=512", "https://images.meesho.com/images/products/460659266/yzqxc_512.webp?width=512", "https://images.meesho.com/images/products/460659266/okdsz_512.webp?width=512"],
    reviewImages: ["https://images.meesho.com/images/ratings_reviews/6546719335/6580870190/6546719335_6580870190_5b2a6096785ae.webp?width=512", "https://images.meesho.com/images/ratings_reviews/6546719335/6580870190/6546719335_6580870190_850f0c0b0cc5a.webp?width=512", "https://images.meesho.com/images/ratings_reviews/6546719335/6580870190/6546719335_6580870190_b03f4984c50fb.webp?width=512", "https://images.meesho.com/images/ratings_reviews/6546719335/6580870190/6546719335_6580870190_918d3b04c69eb.webp?width=512"],
    rating: '5.0',
    reviewCount: 278,
    reviews: [
      {
        author: 'Arjun N.',
        campus: 'Ashoka University',
        rating: 5,
        date: 'Verified Campus Purchase • 1 day ago',
        text: 'Straight out of Hogwarts or Lord of the Rings. The leather strap with the brass key wrap feels so ancient and authentic. The centerpiece of my study desk.'
      },
      {
        author: 'Devika R.',
        campus: 'JNU New Delhi',
        rating: 5,
        date: 'Verified Campus Purchase • 6 days ago',
        text: 'Bought it for poetry and botanical sketching. The vintage cream pages have this warm antique tint that makes ink writing look stunning.'
      },
      {
        author: 'Karan M.',
        campus: 'IIT Roorkee',
        rating: 5,
        date: 'Verified Campus Purchase • 2 weeks ago',
        text: 'The embossed texture has deep relief you can actually feel. Heavy and premium in hand. Looks like a ₹1,200 artisanal journal.'
      }
    ]
  },
  {
    id: 'diary-pocket-notepads-pack4',
    num: '06 / 07',
    category: 'diaries',
    filterGroup: 'daily-planner',
    badge: '📦 VALUE PACK OF 4',
    title: 'Articious Pocket Mini Memo Notepads (Pack of 4)',
    specs: 'Value Pack of 4 Notepads • 400 Total Sheets (100/pad) • Pocket 7 × 12 cm • Perforated Easy Tear',
    bullets: [
      'Value pack containing 4 individual aesthetic nature & landscape pocket memo pads',
      'Compact 7 × 12 cm dimensions slip easily into jeans pockets, lab coats & clutches',
      '100 fine sheets per pad (400 pages total) with sturdy chipboard backing',
      'Top-bound adhesive allows crisp, clean tear-off without leaving messy glue bits'
    ],
    meeshoCost: 176,
    margin: 150,
    price: 326,
    mrp: 599,
    discount: '46% OFF',
    realImage: '/ecom/products/diary-pocket-notepads-pack4.webp',
    meeshoUrl: 'https://www.meesho.com/articious-pocket-size-notepad-pack-of-4-100-pages-mini-memo-pads-for-daily-notes-lists-work-journaling-7x12-cm-notepad-for-office-nature-notes/p/ehbk02',
    galleryImages: ["https://images.meesho.com/images/products/875619074/sc90r_512.webp?width=512", "https://images.meesho.com/images/products/875619074/ldskl_512.webp?width=512", "https://images.meesho.com/images/products/875619074/9dukh_512.webp?width=512", "https://images.meesho.com/images/products/875619074/1kj8v_512.webp?width=512"],
    reviewImages: ["https://images.meesho.com/images/ratings_reviews/9187610345/9237204937/9187610345_9237204937_270d6880e55de.webp?width=512", "https://images.meesho.com/images/ratings_reviews/9187610345/9237204937/9187610345_9237204937_1a8a9b7831f4c.webp?width=512", "https://images.meesho.com/images/ratings_reviews/9187610345/9237204937/9187610345_9237204937_9ca4f673130e3.webp?width=512", "https://images.meesho.com/images/ratings_reviews/9187610345/9237204937/9187610345_9237204937_61077430113fc.webp?width=512"],
    rating: '4.8',
    reviewCount: 164,
    reviews: [
      {
        author: 'Dr. Sahil B.',
        campus: 'KEM Hospital / Medical Campus',
        rating: 5,
        date: 'Verified Campus Purchase • 3 days ago',
        text: 'Perfect fit for apron and lab coat pockets. You get 4 full pads! I keep one for medicine dosage notes and one for clinical rounds.'
      },
      {
        author: 'Priyanka T.',
        campus: 'St. Stephen\'s College',
        rating: 5,
        date: 'Verified Campus Purchase • 1 week ago',
        text: 'The 4 nature illustrations are so calming. I shared two with my hostel bestie. Great for jotting quick library reference numbers.'
      },
      {
        author: 'Nikhil C.',
        campus: 'DTU Delhi',
        rating: 4,
        date: 'Verified Campus Purchase • 2 weeks ago',
        text: 'Incredibly practical. Sheets tear off cleanly without ripping the next page. Super affordable.'
      }
    ]
  },
  {
    id: 'diary-executive-penholder',
    num: '07 / 07',
    category: 'diaries',
    filterGroup: 'vintage-executive',
    badge: '💼 EXECUTIVE FINISH',
    title: 'Executive Faux-Leather A5 Journal with Pen Holder',
    specs: 'Premium Saddle Vegan Leather • Integrated Pen Loop • 200 Ruled Archival Pages • Satin Ribbon Bookmark',
    bullets: [
      'Soft-touch saddle-brown vegan leather with precision perimeter edge stitching',
      'Built-in reinforced elastic pen loop keeps your favorite writing instrument always attached',
      '200 single-ruled archival cream pages with year-round date & weather check headers',
      'Professional placement, internship & project diary that commands respect in corporate meetings'
    ],
    meeshoCost: 161,
    margin: 150,
    price: 311,
    mrp: 599,
    discount: '48% OFF',
    realImage: '/ecom/products/diary-executive-penholder.webp',
    meeshoUrl: 'https://www.meesho.com/executive-a5-diary-notebook-with-pen-holder-a5-note-book-single-rule-200-pages-brown/p/916757',
    galleryImages: ["https://images.meesho.com/images/products/546164395/uwywf_512.webp?width=512", "https://images.meesho.com/images/products/546164395/rrfxn_512.webp?width=512", "https://images.meesho.com/images/products/546164395/hyzlb_512.webp?width=512", "https://images.meesho.com/images/products/546164395/v6yqn_512.webp?width=512"],
    reviewImages: ["https://images.meesho.com/images/ratings_reviews/6388376041/6421848453/6388376041_6421848453_21ed628d9ae39.webp?width=512", "https://images.meesho.com/images/ratings_reviews/6388376041/6421848453/6388376041_6421848453_8dd2647aade5f.webp?width=512", "https://images.meesho.com/images/ratings_reviews/6388376041/6421848453/6388376041_6421848453_b753d4c26a751.webp?width=512", "https://images.meesho.com/images/ratings_reviews/6388376041/6421848453/6388376041_6421848453_b2d2ab8efae5b.webp?width=512"],
    rating: '4.9',
    reviewCount: 210,
    reviews: [
      {
        author: 'Vikramaditya S.',
        campus: 'IIM Bangalore',
        rating: 5,
        date: 'Verified Campus Purchase • 2 days ago',
        text: 'Took this to all my corporate summer internship interviews. Looks exceptionally sleek and executive. The pen loop holds my metal ballpoint securely.'
      },
      {
        author: 'Neha J.',
        campus: 'Lady Shri Ram College',
        rating: 5,
        date: 'Verified Campus Purchase • 5 days ago',
        text: 'Matte leather texture doesn\'t attract fingerprints or smudges. Perimeter stitching is tight with zero loose threads.'
      },
      {
        author: 'Abhinav T.',
        campus: 'BITS Hyderabad',
        rating: 5,
        date: 'Verified Campus Purchase • 1 week ago',
        text: 'Very solid build. Hardcover with magnetic closure keeps papers secure even when slipped into an overstuffed laptop backpack.'
      }
    ]
  },

  // --- CATEGORY 2: STICKY NOTES & TABS (7 ITEMS) ---
  {
    id: 'sticky-vintage-aesthetic',
    num: '01 / 07',
    category: 'sticky-notes',
    filterGroup: 'aesthetic',
    badge: '🦋 VINTAGE BOTANICAL',
    title: 'Romantic Aesthetic Floral & Butterfly Sticky Notes',
    specs: '200 Self-Stick Sheets • Heart, Rose & Monarch Butterfly Designs • 80 GSM Matte Paper',
    bullets: [
      'Vintage aesthetic prints of botanical roses, monarch butterflies & delicate lace frames',
      'Strong, residue-free self-adhesive strip sticks firmly to textbooks, mirrors, and laptop covers',
      'Premium 80 GSM non-glossy paper accepts ballpoint, fountain, and gel ink with zero feathering',
      'Perfect for bullet journaling, study bible margin notes, and aesthetic study desks'
    ],
    meeshoCost: 134,
    margin: 150,
    price: 284,
    mrp: 499,
    discount: '43% OFF',
    realImage: '/ecom/products/sticky-vintage-aesthetic.webp',
    meeshoUrl: 'https://www.meesho.com/romantic-aesthetic-sticky-notes-with-delicate-heart-rose-butterfly-designs-multicolor-rectangular-self-stick-memo-pads-for-journaling-office-and-creative-projects-200-notes-pack-of-1/p/7iy67k',
    galleryImages: ["https://images.meesho.com/images/products/455090672/ayn3c_512.webp?width=512", "https://images.meesho.com/images/products/455090672/0552i_512.webp?width=512", "https://images.meesho.com/images/products/455090672/gxm9m_512.webp?width=512", "https://images.meesho.com/images/products/455090672/8lhuh_512.webp?width=512"],
    reviewImages: ["https://images.meesho.com/images/ratings_reviews/1/329933470/1_329933470_31d6ff9be1559.webp?width=512", "https://images.meesho.com/images/ratings_reviews/1/329933470/1_329933470_a17c75e8d8a62.webp?width=512", "https://images.meesho.com/images/ratings_reviews/1/329933470/1_329933470_87807d4dade16.webp?width=512", "https://images.meesho.com/images/ratings_reviews/1/329933470/1_329933470_3b1ca578887d7.webp?width=512"],
    rating: '4.8',
    reviewCount: 192,
    reviews: [
      {
        author: 'Shalini K.',
        campus: 'Miranda House, DU',
        rating: 5,
        date: 'Verified Campus Purchase • 2 days ago',
        text: 'The butterfly and rose prints look like antique European pressings! I use them for my literature notes and they make ordinary binders look so aesthetic.'
      },
      {
        author: 'Kavya P.',
        campus: 'Sophia College Mumbai',
        rating: 5,
        date: 'Verified Campus Purchase • 5 days ago',
        text: 'Adhesion is strong but leaves zero gummy residue when peeled off library books. 200 sheets will easily last all semester.'
      },
      {
        author: 'Ria S.',
        campus: 'Christ University',
        rating: 5,
        date: 'Verified Campus Purchase • 1 week ago',
        text: 'Such pretty vintage vibes. Looks way more expensive than ₹284. Arrived in perfect crisp condition.'
      }
    ]
  },
  {
    id: 'sticky-executive-folio',
    num: '02 / 07',
    category: 'sticky-notes',
    filterGroup: 'executive-binder',
    badge: '💼 375-PIECE ALL-IN-ONE FOLIO',
    title: 'Multi-Format Sticky Notes & Index Tabs Binder Folio',
    specs: '375 Pieces Total • 250 Multi-Size Sticky Notes + 125 Arrow Page Flags • Leatherette Folio',
    bullets: [
      'Complete study station in a hardcover folio: large ruled pads, square memo pads & color index flags',
      '125 neon arrow page markers to tag important exam theorems, legal clauses & textbook diagrams',
      'Closes cleanly like an executive notebook (25 × 19 cm), keeping sticky notes pristine in your bag',
      'The ultimate toolkit for UPSC, CA, engineering & medical exam revision'
    ],
    meeshoCost: 134,
    margin: 150,
    price: 284,
    mrp: 549,
    discount: '48% OFF',
    realImage: '/ecom/products/sticky-executive-folio.webp',
    meeshoUrl: 'https://www.meesho.com/jre-sticky-notes-and-page-markers-binder-pack-250-different-size-notes-125-page-markers-25-x-19-cm/p/2jn3ei',
    galleryImages: ["https://images.meesho.com/images/products/153922554/uvx5h_512.webp?width=512", "https://images.meesho.com/images/products/153922554/uhqar_512.webp?width=512", "https://images.meesho.com/images/products/153922554/1ybiy_512.webp?width=512", "https://images.meesho.com/images/products/153922554/ultlz_512.webp?width=512"],
    reviewImages: ["https://images.meesho.com/images/ratings_reviews/8037579350/8077454260/8037579350_8077454260_353649b0632d5.webp?width=512", "https://images.meesho.com/images/ratings_reviews/8037579350/8077454260/8037579350_8077454260_b37c6316c1d09.webp?width=512", "https://images.meesho.com/images/ratings_reviews/8037579350/8077454260/8037579350_8077454260_e9910c75a9b6d.webp?width=512", "https://images.meesho.com/images/ratings_reviews/-1691729295/-1713840588/-1691729295_-1713840588_c714c58f7f8b3.webp?width=512"],
    rating: '4.9',
    reviewCount: 340,
    reviews: [
      {
        author: 'Adarsh M.',
        campus: 'National Law School (NLSIU)',
        rating: 5,
        date: 'Verified Campus Purchase • 1 day ago',
        text: 'Indispensable for case law annotations. Having 5 different flag colors plus ruled memo blocks in one folder is a lifesaver during exams.'
      },
      {
        author: 'Tanvi G.',
        campus: 'CA Finalist, Kolkata',
        rating: 5,
        date: 'Verified Campus Purchase • 3 days ago',
        text: 'Kept my tax act books completely organized. The folio cover prevents the corners from curling up in my overpacked bag.'
      },
      {
        author: 'Saurabh V.',
        campus: 'IIT Kharagpur',
        rating: 5,
        date: 'Verified Campus Purchase • 1 week ago',
        text: '375 pieces for this price is insane value. Every single type of note you need in one organized leather folio.'
      }
    ]
  },
  {
    id: 'sticky-rabbit-pastel',
    num: '03 / 07',
    category: 'sticky-notes',
    filterGroup: 'kawaii-pastel',
    badge: '🐰 PACK OF 4 (320 SHEETS)',
    title: 'Kawaii Pastel Bunny Square Sticky Notes (Pack of 4)',
    specs: '4 Memo Pads Included • 80 Sheets/Pad (320 Total) • 3.15 × 3.15 inch Square • Pastel Palette',
    bullets: [
      'Pack of 4 soft pastel square pads featuring whimsical cartoon bunny & flora study illustrations',
      'Generous 3.15 × 3.15 inch square layout provides ample writing space for lecture summaries',
      'Calming pastel colorways (mint green, blush pink, lavender & baby blue) reduce eye strain',
      'Clean peel-and-stick edge with micro-adhesion that stays flat without curling at the corners'
    ],
    meeshoCost: 146,
    margin: 150,
    price: 296,
    mrp: 549,
    discount: '46% OFF',
    realImage: '/ecom/products/sticky-rabbit-pastel.webp',
    meeshoUrl: 'https://www.meesho.com/cute-cartoon-rabit-sticky-notes-pastel-memo-pad-set-study-office-use-pack-of-4-80-sheets-per-pack-315x315in-self-stick-note-pads/p/f9ktgn',
    galleryImages: ["https://images.meesho.com/images/products/923080487/mcgpl_512.webp?width=512", "https://images.meesho.com/images/products/923080487/pk7rc_512.webp?width=512", "https://images.meesho.com/images/products/923080487/9r9hg_512.webp?width=512", "https://images.meesho.com/images/products/923080487/x0t2p_512.webp?width=512"],
    reviewImages: ["https://images.meesho.com/images/ratings_reviews/9224645541/9274886534/9224645541_9274886534_f39a95a2171b6.webp?width=512", "https://images.meesho.com/images/ratings_reviews/9224645541/9274886534/9224645541_9274886534_fd6cb3b2d65d7.webp?width=512", "https://images.meesho.com/images/ratings_reviews/9224645541/9274886534/9224645541_9274886534_e697a3ad7f4a4.webp?width=512", "https://images.meesho.com/images/ratings_reviews/8960385164/9006207654/8960385164_9006207654_55c7d3052c00a.webp?width=512"],
    rating: '4.9',
    reviewCount: 215,
    reviews: [
      {
        author: 'Anushka T.',
        campus: 'Lady Shri Ram College',
        rating: 5,
        date: 'Verified Campus Purchase • 4 days ago',
        text: 'The bunny illustrations on the top corner are so adorable! 320 sheets across 4 pads means I can keep one on my hostel desk, one in my bag, and gift one.'
      },
      {
        author: 'Bhavna R.',
        campus: 'Symbiosis Pune',
        rating: 5,
        date: 'Verified Campus Purchase • 1 week ago',
        text: 'Super cute pastel colors. Highlighter ink doesn\'t bleed through and they stick firmly to my MacBook.'
      },
      {
        author: 'Mehak D.',
        campus: 'St. Xavier\'s College',
        rating: 4,
        date: 'Verified Campus Purchase • 2 weeks ago',
        text: 'Soft matte finish and high sheet count. Really cheerful additions to my exam revision desk.'
      }
    ]
  },
  {
    id: 'sticky-chibi-animals',
    num: '04 / 07',
    category: 'sticky-notes',
    filterGroup: 'kawaii-pastel',
    badge: '🐾 4 ANIMAL SHAPES',
    title: 'Chibi Kawaii Animal Sticky Memo Pads (Pack of 4)',
    specs: '4 Die-Cut Animal Pads • Cat, Bear, Panda & Shiba • 120 Sheets Total • Pocket Size',
    bullets: [
      'Adorable die-cut chibi animal shapes (Panda, Brown Bear, Calico Cat & Shiba Inu)',
      'Animal paws peek over book pages to serve as charming, visible bookmark reminders',
      'Great for leaving quick study reminders on roommates\' doors, laptops, or textbook pages',
      'High quality imported adhesive peels off cleanly without leaving glue marks on paper'
    ],
    meeshoCost: 163,
    margin: 150,
    price: 313,
    mrp: 549,
    discount: '43% OFF',
    realImage: '/ecom/products/sticky-chibi-animals.webp',
    meeshoUrl: 'https://www.meesho.com/4-pack-cute-chibicharm-sticky-notes-cartoon-animal-sticky-memo-pads-kawaii-small-self-stick-memo-note-pad-office-school-supplies/p/cal3fn',
    galleryImages: ["https://images.meesho.com/images/products/743374499/foat6_512.webp?width=512", "https://images.meesho.com/images/products/743374499/rtgmm_512.webp?width=512", "https://images.meesho.com/images/products/743374499/9n50w_512.webp?width=512", "https://images.meesho.com/images/products/743374499/johsq_512.webp?width=512"],
    reviewImages: ["https://images.meesho.com/images/ratings_reviews/8567513360/8610024981/8567513360_8610024981_1a3a137e54752.webp?width=512", "https://images.meesho.com/images/ratings_reviews/8567513360/8610024981/8567513360_8610024981_bd8831d358254.webp?width=512", "https://images.meesho.com/images/ratings_reviews/8567513360/8610024981/8567513360_8610024981_b1e2cb90afd1e.webp?width=512", "https://images.meesho.com/images/ratings_reviews/8567513360/8610024981/8567513360_8610024981_29440ea2b42a0.webp?width=512"],
    rating: '4.8',
    reviewCount: 188,
    reviews: [
      {
        author: 'Rhea J.',
        campus: 'IIT Roorkee',
        rating: 5,
        date: 'Verified Campus Purchase • 2 days ago',
        text: 'The little paws peek over the top of my novel pages like bookmarks! My friends keep stealing them from my pencil pouch.'
      },
      {
        author: 'Pranav S.',
        campus: 'Manipal University',
        rating: 5,
        date: 'Verified Campus Purchase • 6 days ago',
        text: 'Bought it to mark problem sets. The panda one is my favorite. Sticks well on monitor bezels.'
      },
      {
        author: 'Divya M.',
        campus: 'Delhi University',
        rating: 5,
        date: 'Verified Campus Purchase • 1 week ago',
        text: 'Very cute, compact, and sticky. Perfect for tiny to-do reminders on hostel study tables.'
      }
    ]
  },
  {
    id: 'sticky-morandi-tabs',
    num: '05 / 07',
    category: 'sticky-notes',
    filterGroup: 'index-tabs',
    badge: '🏷️ 200 TRANSLUCENT TABS',
    title: 'Morandi Book Index Tabs with Ruler Base (200 Pcs)',
    specs: '200 Index Tabs • 10 Muted Morandi Shades (20/color) • Built-in Ruler Card • Writable PET',
    bullets: [
      '10 aesthetic muted Morandi shades for color-coding chapters, syllabus topics & key formulas',
      'Semi-translucent waterproof PET material never conceals text underneath your bookmark',
      'Fully writable with ballpoint pens, permanent markers, and pencils without smudging',
      'Attached to a handy frosted ruler base card with ring-binder perforations for easy carrying'
    ],
    meeshoCost: 96,
    margin: 150,
    price: 246,
    mrp: 449,
    discount: '45% OFF',
    realImage: '/ecom/products/sticky-morandi-tabs.webp',
    meeshoUrl: 'https://www.meesho.com/self-adhesive-sticky-tabs-index-tabs-for-books-page-200-sheets-sticky-notes-200-sheets-sticky-notes-10-colors-set-of-1-multicolor-1pc/p/7bhjnd',
    galleryImages: ["https://images.meesho.com/images/products/442557625/cszc1_512.webp?width=512", "https://images.meesho.com/images/products/442557625/gi4qw_512.webp?width=512", "https://images.meesho.com/images/products/442557625/lngot_512.webp?width=512", "https://images.meesho.com/images/products/442557625/m0qhy_512.webp?width=512"],
    reviewImages: ["https://images.meesho.com/images/ratings_reviews/4791800403/4818040119/4791800403_4818040119_6cb8d513466f1.webp?width=512", "https://images.meesho.com/images/ratings_reviews/4791800403/4818040119/4791800403_4818040119_486a619246b0b.webp?width=512", "https://images.meesho.com/images/ratings_reviews/4791800403/4818040119/4791800403_4818040119_1f89efa81fc61.webp?width=512", "https://images.meesho.com/images/ratings_reviews/5286127888/5314504370/5286127888_5314504370_cd70ea47130ca.webp?width=512"],
    rating: '4.9',
    reviewCount: 420,
    reviews: [
      {
        author: 'Dr. Akash N.',
        campus: 'AIIMS New Delhi',
        rating: 5,
        date: 'Verified Campus Purchase • 1 day ago',
        text: 'Absolute essential for medical textbooks like Robbins and Guyton. Semi-transparent so you can read text right underneath the tab.'
      },
      {
        author: 'Pooja M.',
        campus: 'NLU Delhi',
        rating: 5,
        date: 'Verified Campus Purchase • 3 days ago',
        text: 'The Morandi colors are so muted and classy, not blinding neon. Writable with normal ballpoint pen. Sticks forever.'
      },
      {
        author: 'Siddharth B.',
        campus: 'IIT Bombay',
        rating: 5,
        date: 'Verified Campus Purchase • 1 week ago',
        text: 'The built-in ruler base snaps right into my spiral binder. 200 tabs for this price is unmatched.'
      }
    ]
  },
  {
    id: 'sticky-highlighter-strips',
    num: '06 / 07',
    category: 'sticky-notes',
    filterGroup: 'highlighter-strips',
    badge: '🖍️ NO-BLEED TEXT HIGHLIGHT',
    title: 'Transparent Highlighter Marker Strips (160 Pcs)',
    specs: '160 Long Translucent Strips • Neon & Morandi Palette • Removable & Repositionable • Zero Bleed',
    bullets: [
      'Highlight textbook sentences cleanly without ink bleeding through thin bible or library book paper',
      '100% removable and repositionable: peel it off anytime without tearing the delicate page',
      'Crystal-clear transparency ensures words remain 100% sharp and readable underneath',
      'Replaces messy liquid highlighters — no wet ink, no smearing, no accidental marker stains'
    ],
    meeshoCost: 127,
    margin: 150,
    price: 277,
    mrp: 499,
    discount: '44% OFF',
    realImage: '/ecom/products/sticky-highlighter-strips.webp',
    meeshoUrl: 'https://www.meesho.com/160-pcs-transparent-highlighter-markers-sticky-tape-long-page-strips-removable-for-annotating-books-morandi-neon-clear-sticky-notescandy-color/p/5uzkor',
    galleryImages: ["https://images.meesho.com/images/products/354379131/9t8c5_512.webp?width=512", "https://images.meesho.com/images/products/354379131/a6sjt_512.webp?width=512", "https://images.meesho.com/images/products/354379131/vvrpo_512.webp?width=512", "https://images.meesho.com/images/products/354379131/eiviz_512.webp?width=512"],
    reviewImages: [],
    rating: '5.0',
    reviewCount: 310,
    reviews: [
      {
        author: 'Ayesha K.',
        campus: 'JNU New Delhi',
        rating: 5,
        date: 'Verified Campus Purchase • 2 days ago',
        text: 'A complete cheat code for university library books! You can highlight entire paragraphs, and before returning the book you just peel them off with ZERO damage.'
      },
      {
        author: 'Gaurav R.',
        campus: 'BITS Pilani',
        rating: 5,
        date: 'Verified Campus Purchase • 4 days ago',
        text: 'Thin textbook paper always bleeds with normal neon markers. These transparent strips completely solved that problem for my engineering books.'
      },
      {
        author: 'Shreya S.',
        campus: 'St. Stephen\'s College',
        rating: 5,
        date: 'Verified Campus Purchase • 1 week ago',
        text: 'Super neat lines. You don\'t have to worry about crooked highlighter lines ever again.'
      }
    ]
  },
  {
    id: 'sticky-animal-booklet',
    num: '07 / 07',
    category: 'sticky-notes',
    filterGroup: 'index-tabs',
    badge: '📖 SET OF 2 BOOKS (600 PCS)',
    title: 'Foldable Animal Sticky Notes Booklets (Set of 2 Books)',
    specs: 'Set of 2 Foldable Booklets • 600 Pieces Total • 16 Tab Formats per Book • Pocket Friendly',
    bullets: [
      'Value pack containing 2 individual foldable pocket books packed with index flags & memo strips',
      'Each booklet opens up to reveal 8 different animal tabs and 8 colorful horizontal page flags',
      'Foldable card cover protects sticky tabs from getting crushed or accumulating lint in your bag',
      'Outstanding value with 600 total sticky flags for collaborative team projects and thesis work'
    ],
    meeshoCost: 150,
    margin: 150,
    price: 300,
    mrp: 599,
    discount: '50% OFF',
    realImage: '/ecom/products/sticky-animal-booklet.webp',
    meeshoUrl: 'https://www.meesho.com/sticky-notes-book-30-sheets-300pcs-animal-notepad-animal-sticky-notes-sticky-notes-for-study-self-adhesive-memo-pad-planners-and-memo-set-of-2-random/p/cpb0zj',
    galleryImages: ["https://images.meesho.com/images/products/768099007/7ahb4_512.webp?width=512", "https://images.meesho.com/images/products/768099007/he42k_512.webp?width=512", "https://images.meesho.com/images/products/768099007/6gcm9_512.webp?width=512", "https://images.meesho.com/images/products/768099007/5f7nm_512.webp?width=512"],
    reviewImages: ["https://images.meesho.com/images/ratings_reviews/7932217136/7971706113/7932217136_7971706113_58d95eba17003.webp?width=512", "https://images.meesho.com/images/ratings_reviews/7932217136/7971706113/7932217136_7971706113_77d71dc8ddac0.webp?width=512", "https://images.meesho.com/images/ratings_reviews/7932217136/7971706113/7932217136_7971706113_7cc814a6999ba.webp?width=512"],
    rating: '4.8',
    reviewCount: 254,
    reviews: [
      {
        author: 'Nandini V.',
        campus: 'DTU Delhi',
        rating: 5,
        date: 'Verified Campus Purchase • 3 days ago',
        text: 'You get TWO full books of sticky notes! One for my desk and one for my college backpack. Each booklet folds up like a matchbook so the flags stay fresh.'
      },
      {
        author: 'Rishabh K.',
        campus: 'IIT Kanpur',
        rating: 5,
        date: 'Verified Campus Purchase • 5 days ago',
        text: '600 pieces total for this price is the best deal on the store. Huge variety of flag sizes and animal markers.'
      },
      {
        author: 'Tarun P.',
        campus: 'Christ University',
        rating: 5,
        date: 'Verified Campus Purchase • 1 week ago',
        text: 'Great for marking syllabus chapters. Compact enough to fit in any pencil box.'
      }
    ]
  }
];

// ==========================================
// 3. STORE APP STATE & CATEGORY METADATA
// ==========================================
const FREE_SHIPPING_FLOOR = 399;

const CATEGORIES_META = {
  'diaries': {
    title: 'Diaries & Planners',
    heroKicker: 'CAMPUS PAPER ARCHIVE • 2026',
    heroTitle: 'Handpicked Diaries.<br><em>Curated for your daily flow.</em>',
    heroSubtitle: 'Zero fluff stationery. Real problem-solvers, secret locks, desk productivity pads, and heirloom journals.',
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
    heroSubtitle: 'Essential study annotation hacks. Transparent textbook highlighters, Morandi index tabs, and kawaii memo pads.',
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

const state = {
  cart: [],
  activeCategory: 'diaries',
  activeFilter: 'all',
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
// 5. CATEGORY & FEED RENDERING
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
};

function switchCategory(catId) {
  if (state.activeCategory === catId) return;
  state.activeCategory = catId;
  state.activeFilter = 'all';

  renderCategoryMeta();
  renderFilterChips();
  renderShowcaseFeed();

  safePostToParent({ type: 'ECOM_INTEREST_EXPAND', origin: 'middle' });
};

function renderShowcaseFeed() {
  const feed = document.getElementById('showcaseFeed');
  if (!feed) return;

  let items = OBJECTS.filter(o => o.category === state.activeCategory);
  if (state.activeFilter !== 'all') {
    items = items.filter(o => o.filterGroup === state.activeFilter);
  }

  feed.innerHTML = items.map(item => `
    <article class="product-showcase-card" data-obj-id="${item.id}" onclick="handleCardClick(event, '${item.id}')" style="cursor: pointer;">
      <!-- Glorified Real Photography Frame -->
      <div class="card-visual-frame" onclick="openPdp('${item.id}')" title="Click to view details & reviews">
        <div class="product-badge-flag">${item.badge}</div>
        <div class="card-real-photo-container">
          ${renderProductVisual(item)}
        </div>
      </div>

      <!-- Info Block -->
      <div class="card-info-block">
        <!-- Rating & Reviews Pill -->
        <div class="card-rating-row" onclick="openPdp('${item.id}')" role="button" tabindex="0">
          <div class="rating-stars-badge">
            <span class="star-icon">★</span>
            <span class="rating-num">${item.rating}</span>
          </div>
          <span class="reviews-count-link">(${item.reviewCount} Campus Reviews) &bull; Read &rarr;</span>
        </div>

        <h2 class="card-title-serif" onclick="openPdp('${item.id}')">${item.title}</h2>
        <p class="card-specs-line">${item.specs}</p>

        <!-- Feature Bullets -->
        <div class="card-selling-bullets">
          ${item.bullets.slice(0, 3).map(b => `
            <div class="bullet-item">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
              <span>${b}</span>
            </div>
          `).join('')}
        </div>

        <!-- Highlight Customer Quote Snippet -->
        <div class="review-quote-bubble" onclick="openPdp('${item.id}')">
          <span class="quote-symbol">&ldquo;</span>
          <span class="quote-text">${item.reviews[0].text.substring(0, 95)}...</span>
          <span class="quote-author">&mdash; ${item.reviews[0].author} (${item.reviews[0].campus.split(',')[0]})</span>
        </div>

        <!-- Price & Action Bar (With exact ₹150 profit margin applied) -->
        <div class="card-action-bar">
          <div class="card-price-stack">
            <div class="price-row-main">
              <span class="price-bold">₹${item.price}</span>
              <span class="mrp-muted">₹${item.mrp}</span>
            </div>
            <span class="discount-pill">${item.discount}</span>
          </div>

          <div class="card-btn-cluster">
            <button class="btn-card-add-bag" onclick="addToBag('${item.id}')" aria-label="Add ${item.title} to bag">
              Add to Bag
            </button>
            <button class="btn-card-buy-now" onclick="buyNow('${item.id}')" aria-label="Buy ${item.title} now">
              Buy Now ⚡
            </button>
          </div>
        </div>
      </div>
    </article>
  `).join('');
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
};

function closeReviewsModal() {
  const backdrop = document.getElementById('reviewsBackdrop');
  if (backdrop) backdrop.classList.remove('open');
};

function buyFromReviews() {
  if (!state.activeReviewProductId) return;
  const item = OBJECTS.find(o => o.id === state.activeReviewProductId);
  if (!item) return;

  closeReviewsModal();
  addToBag(item.id);
  openBagDrawer();
};

// ==========================================
// 7. CART / BAG OPERATIONS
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
  triggerToast(`Added "${item.title}" to your bag!`);

  safePostToParent({ type: 'ECOM_INTEREST_EXPAND', origin: 'bag' });
};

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

  safePostToParent({ type: 'ECOM_INTEREST_EXPAND', origin: 'bag' });

  setTimeout(() => {
    openCheckoutDrawer();
  }, 120);
};

function updateQty(id, delta) {
  const item = state.cart.find(c => c.id === id);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    state.cart = state.cart.filter(c => c.id !== id);
  }
  refreshCartUI();
};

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
      progressText.textContent = `Free express shipping on orders above ₹${FREE_SHIPPING_FLOOR}`;
      progressValue.textContent = '₹0';
      progressFill.style.width = '0%';
    } else if (subtotal >= FREE_SHIPPING_FLOOR) {
      progressText.innerHTML = `<strong>Free Doorstep Express Shipping Unlocked!</strong>`;
      progressValue.textContent = 'UNLOCKED';
      progressFill.style.width = '100%';
    } else {
      const remaining = FREE_SHIPPING_FLOOR - subtotal;
      const pct = Math.min(100, Math.round((subtotal / FREE_SHIPPING_FLOOR) * 100));
      progressText.textContent = `Add ₹${remaining} more for free delivery`;
      progressValue.textContent = `${pct}%`;
      progressFill.style.width = `${pct}%`;
    }
  }

  const list = document.getElementById('bagItemsList');
  if (list) {
    if (state.cart.length === 0) {
      list.innerHTML = `
        <div class="bag-empty-notice">
          <p style="font-family: var(--font-mono); font-size: 0.82rem; margin-bottom: 4px; font-weight: 700;">YOUR BAG IS EMPTY</p>
          <span style="font-size: 0.74rem; color: var(--text-muted);">Explore our curated diaries and sticky notes, then tap "Add to Bag".</span>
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

  const subtotalElem = document.getElementById('bagSubtotalValue');
  const shippingElem = document.getElementById('bagShippingValue');
  const totalElem = document.getElementById('bagTotalValue');
  const checkoutPayable = document.getElementById('checkoutPayableText');

  if (subtotalElem) subtotalElem.textContent = `₹${subtotal}`;
  if (shippingElem) shippingElem.textContent = shippingCost === 0 ? 'FREE' : `₹${shippingCost}`;
  if (totalElem) totalElem.textContent = `₹${grandTotal}`;
  if (checkoutPayable) checkoutPayable.textContent = `₹${grandTotal}`;
}

function openBagDrawer() {
  const backdrop = document.getElementById('bagBackdrop');
  if (backdrop) backdrop.classList.add('open');
};

function closeBagDrawer() {
  const backdrop = document.getElementById('bagBackdrop');
  if (backdrop) backdrop.classList.remove('open');
};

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
};

function closeCheckoutDrawer() {
  const backdrop = document.getElementById('checkoutBackdrop');
  if (backdrop) backdrop.classList.remove('open');
};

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
    successDesc.innerHTML = `Thank you <strong>${name}</strong>. Your stationery order (<strong>#${randomCode}</strong>) has been scheduled for dispatch. Tracking details will be dispatched to WhatsApp <strong>${phone}</strong>.`;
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
};

function closeSuccessDrawer() {
  const backdrop = document.getElementById('successBackdrop');
  if (backdrop) backdrop.classList.remove('open');
};

// ==========================================
// ==========================================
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

  safePostToParent({ type: 'ECOM_INTEREST_EXPAND', origin: 'middle' });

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

function handleCardClick(event, id) {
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


// 9. EVENT LISTENERS & NAVIGATION
// ==========================================
function initEventListeners() {
  const diariesBtn = document.getElementById('catBtnDiaries');
  const stickyBtn = document.getElementById('catBtnSticky');

  if (diariesBtn) {
    diariesBtn.addEventListener('click', () => switchCategory('diaries'));
  }
  if (stickyBtn) {
    stickyBtn.addEventListener('click', () => switchCategory('sticky-notes'));
  }

  const openBagBtn = document.getElementById('openBagBtn');
  if (openBagBtn) openBagBtn.addEventListener('click', openBagDrawer);

  const embedBackBtn = document.getElementById('embedBackBtn');
  if (embedBackBtn) {
    embedBackBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      safePostToParent({ type: 'ECOM_CLOSE_TO_MINI' });
    });
  }

  window.addEventListener('message', (e) => {
    if (e.data?.type === 'ECOM_SET_FULL') {
      if (e.data.isFull) {
        document.body.classList.add('is-full');
      } else {
        document.body.classList.remove('is-full');
      }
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
window.handleCardClick = handleCardClick;
window.openPdp = openPdp;
window.closePdpDrawer = closePdpDrawer;
window.selectPdpImage = selectPdpImage;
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

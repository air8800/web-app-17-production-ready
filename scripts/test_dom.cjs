// Quick node verification of app.js functions and logic
const fs = require('fs');

const code = fs.readFileSync('public/ecom/app.js', 'utf-8');

// Check that openPdp, closePdpDrawer, addToBag, buyNow, etc. are properly structured
const checks = [
  'window.openPdp = openPdp',
  'window.closePdpDrawer = closePdpDrawer',
  'window.selectPdpImage = selectPdpImage',
  'window.changePdpQty = changePdpQty',
  'window.pdpAddToCart = pdpAddToCart',
  'window.pdpBuyNowDirect = pdpBuyNowDirect',
  'window.checkPdpPincode = checkPdpPincode',
  'window.pdpScrollToReviews = pdpScrollToReviews',
  'window.handleCardClick = function',
  'window.switchCategory = function',
  'window.setFilter = function'
];

let allPassed = true;
checks.forEach(check => {
  if (code.includes(check)) {
    console.log(`[PASS] Found ${check}`);
  } else {
    console.error(`[FAIL] Missing ${check}`);
    allPassed = false;
  }
});

if (allPassed) {
  console.log('\nAll JS functions verified successfully in app.js!');
} else {
  process.exit(1);
}

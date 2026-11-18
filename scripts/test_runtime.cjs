const fs = require('fs');

const listeners = {};
const elements = {};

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
  const code = fs.readFileSync('public/ecom/app.js', 'utf-8');
  eval(code);

  console.log('[✓] app.js parsed and evaluated');

  // 1. DOMContentLoaded
  listeners['document:DOMContentLoaded']();
  console.log('[✓] DOMContentLoaded lifecycle executed');

  // 2. Category Switch
  window.switchCategory('sticky-notes');
  console.log('[✓] switchCategory("sticky-notes") executed');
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

  // 5. Open PDP for Diary
  window.openPdp('diary-capybara-lock');
  console.log('[✓] openPdp("diary-capybara-lock") executed, title:', elements['pdpTitle']?.textContent);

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

  // 9. Open Sticky Note PDP
  window.openPdp('sticky-rabbit-pastel');
  console.log('[✓] openPdp("sticky-rabbit-pastel") executed, title:', elements['pdpTitle']?.textContent);

  // 10. Open Checkout
  window.openCheckoutDrawer();
  console.log('[✓] openCheckoutDrawer() executed');
  window.closeCheckoutDrawer();
  console.log('[✓] closeCheckoutDrawer() executed');

  console.log('\n=======================================');
  console.log('🎉 100% STORE ACTIONS VERIFIED CLEANLY!');
  console.log('=======================================');
} catch (err) {
  console.error('RUNTIME TEST FAILED:', err);
  process.exit(1);
}

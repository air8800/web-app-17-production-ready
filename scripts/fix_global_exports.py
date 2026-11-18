import re

with open('public/ecom/app.js', 'r', encoding='utf-8') as f:
    code = f.read()

fns = [
    'switchCategory',
    'setFilter',
    'handleCardClick',
    'openPdp',
    'closePdpDrawer',
    'selectPdpImage',
    'changePdpQty',
    'pdpAddToCart',
    'pdpBuyNowDirect',
    'checkPdpPincode',
    'pdpScrollToReviews',
    'addToBag',
    'buyNow',
    'updateQty',
    'openBagDrawer',
    'closeBagDrawer',
    'openCheckoutDrawer',
    'closeCheckoutDrawer',
    'openReviewsModal',
    'closeReviewsModal',
    'buyFromReviews',
    'handleConfirmOrder',
    'closeSuccessDrawer'
]

# 1. Remove "window.fn = fn;" if inside function body (indented by 2 spaces right after function line)
for fn in fns:
    code = re.sub(rf"(function\s+{fn}\s*\(.*?\)\s*\{{\s*)\n\s*window\.{fn}\s*=\s*{fn};", r"\1", code)

# 2. Remove any previous export blocks at the end
code = re.sub(r"// ==========================================\n// GLOBAL EXPORTS.*", "", code, flags=re.DOTALL)

# 3. Create explicit global export block
export_block = '''
// ==========================================
// GLOBAL EXPORTS FOR INLINE HTML EVENT HANDLERS
// ==========================================
''' + "\n".join([f"window.{fn} = {fn};" for fn in fns]) + "\n"

code = code.strip() + "\n\n" + export_block

with open('public/ecom/app.js', 'w', encoding='utf-8') as f:
    f.write(code)

print("Exported all 23 functions to window at module scope!")

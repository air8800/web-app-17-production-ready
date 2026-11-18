import re

with open('public/ecom/app.js', 'r', encoding='utf-8') as f:
    code = f.read()

# Pattern: window.NAME = function(ARGS) {
# Replace with:
# function NAME(ARGS) {
# and add window.NAME = NAME; after or inside

fns = [
    'setFilter',
    'switchCategory',
    'openReviewsModal',
    'closeReviewsModal',
    'buyFromReviews',
    'addToBag',
    'buyNow',
    'updateQty',
    'openBagDrawer',
    'closeBagDrawer',
    'openCheckoutDrawer',
    'closeCheckoutDrawer',
    'handleConfirmOrder',
    'closeSuccessDrawer',
    'handleCardClick'
]

for fn in fns:
    # Match window.fn = function(...)
    pattern = rf"window\.{fn}\s*=\s*function\s*\((.*?)\)\s*\{{"
    replacement = rf"function {fn}(\1) {{\n  window.{fn} = {fn};"
    code = re.sub(pattern, replacement, code)
    # Also add top-level assignment window.fn = fn
    if f"window.{fn} = {fn}" not in code:
        code += f"\nwindow.{fn} = {fn};"

with open('public/ecom/app.js', 'w', encoding='utf-8') as f:
    f.write(code)

print("Converted all window.func = function to hoisted function declarations!")

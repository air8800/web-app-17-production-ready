import re

with open('public/ecom/app.js', 'r', encoding='utf-8') as f:
    content = f.read()

products = [
    'diary-capybara-lock',
    'diary-chocolate-scented',
    'diary-todo-daily-planner',
    'diary-botanical-wiro',
    'diary-vintage-tree-leather',
    'diary-pocket-notepads-pack4',
    'diary-executive-penholder',
    'sticky-vintage-aesthetic',
    'sticky-executive-folio',
    'sticky-rabbit-pastel',
    'sticky-chibi-animals',
    'sticky-morandi-tabs',
    'sticky-highlighter-strips',
    'sticky-animal-booklet'
]

for pid in products:
    # Match block for this product
    pattern = re.compile(rf"(id:\s*'{pid}'.*?realImage:\s*)'https://images\.meesho\.com/[^']+'", re.DOTALL)
    content = pattern.sub(rf"\1'/ecom/products/{pid}.webp'", content)

with open('public/ecom/app.js', 'w', encoding='utf-8') as f:
    f.write(content)

print('Updated all 14 product realImage paths in public/ecom/app.js')

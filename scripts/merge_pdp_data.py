import json
import re

out_dir = 'C:/Users/pro35/.gemini/antigravity/brain/95825b02-22cb-4289-bd2d-52dfc9e86afe/browser_sandbox/outputs'

catalog_ids = [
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

# Load lists
with open(f'{out_dir}/step_25.json', 'r', encoding='utf-8') as f:
    batch1 = json.load(f)['value'] # 4 items

with open(f'{out_dir}/step_27.json', 'r', encoding='utf-8') as f:
    prod2_reviews = json.load(f)['value'].get('reviewSrcs', [])

with open(f'{out_dir}/step_29.json', 'r', encoding='utf-8') as f:
    batch2 = json.load(f)['value'] # 4 items

with open(f'{out_dir}/step_31.json', 'r', encoding='utf-8') as f:
    prod8_reviews = json.load(f)['value'].get('reviewSrcs', [])

with open(f'{out_dir}/step_33.json', 'r', encoding='utf-8') as f:
    batch3 = json.load(f)['value'] # 3 items

with open(f'{out_dir}/step_35.json', 'r', encoding='utf-8') as f:
    batch4 = json.load(f)['value'] # 3 items

# Patch reviews
if len(batch1) > 1 and prod2_reviews:
    batch1[1]['reviewImages'] = prod2_reviews

if len(batch2) > 3 and prod8_reviews:
    batch2[3]['reviewImages'] = prod8_reviews

all_extracted = batch1 + batch2 + batch3 + batch4
print(f'Total extracted items: {len(all_extracted)}')

def clean_url(u):
    if not u: return ''
    # Replace .avif with .webp and set width=512 for fast high-res loading
    u = u.replace('.avif', '.webp')
    u = re.sub(r'\?width=\d+', '?width=512', u)
    if '?width=' not in u:
        u += '?width=512'
    return u

mapped_data = {}
for i, target_id in enumerate(catalog_ids):
    item = all_extracted[i]
    gallery = [clean_url(u) for u in item.get('galleryImages', []) if u]
    reviews = [clean_url(u) for u in item.get('reviewImages', []) if u]
    # Unique
    gallery = list(dict.fromkeys(gallery))
    reviews = list(dict.fromkeys(reviews))
    mapped_data[target_id] = {
        'id': target_id,
        'name': item.get('name', ''),
        'galleryImages': gallery,
        'reviewImages': reviews[:4] # top 4 customer unboxing photos
    }
    print(f'{target_id}: {len(gallery)} gallery shots, {len(reviews)} review photos')

with open('public/ecom/product_gallery_data.json', 'w', encoding='utf-8') as f:
    json.dump(mapped_data, f, indent=2)

print('Saved public/ecom/product_gallery_data.json')

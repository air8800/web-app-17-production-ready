import re

with open('public/ecom/app.js', 'r', encoding='utf-8') as f:
    code = f.read()

# Add safePostToParent helper at top of Section 3
helper = '''
function safePostToParent(msg) {
  try {
    if (typeof window !== 'undefined' && window.parent && window.self !== window.top) {
      window.parent.postMessage(msg, '*');
    }
  } catch (_) {}
}
'''

if 'function safePostToParent' not in code:
    code = code.replace("const state = {", helper + "\nconst state = {")

# Replace pattern:
# if (window.self !== window.top) {
#   window.parent.postMessage(MSG, '*');
# }
# with:
# safePostToParent(MSG);
code = re.sub(
    r"if\s*\(\s*window\.self\s*!==\s*window\.top\s*\)\s*\{\s*window\.parent\.postMessage\(\s*(\{.*?\})\s*,\s*'\*'\s*\);\s*\}",
    r"safePostToParent(\1);",
    code
)

with open('public/ecom/app.js', 'w', encoding='utf-8') as f:
    f.write(code)

print("Applied safePostToParent across app.js!")

with open('public/ecom/index.html', 'r', encoding='utf-8') as f:
    c = f.read()

c = c.replace('id="catBtnDiaries"', 'id="catBtnDiaries" onclick="switchCategory(\'diaries\')"')
c = c.replace('id="catBtnSticky"', 'id="catBtnSticky" onclick="switchCategory(\'sticky-notes\')"')

with open('public/ecom/index.html', 'w', encoding='utf-8') as f:
    f.write(c)

print('Updated category buttons with onclick!')

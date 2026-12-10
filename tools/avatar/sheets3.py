from PIL import Image, ImageDraw
import os
os.chdir('/app/test_reports/proto3')
P2 = '/app/test_reports/proto2/'


def sheet(rows, out, cell=(300, 732)):
    W = max(len(r) for r in rows) * cell[0]
    H = len(rows) * (cell[1] + 30)
    s = Image.new('RGB', (W, H), '#F0EEE9')
    d = ImageDraw.Draw(s)
    for ri, r in enumerate(rows):
        for ci, (f, lab) in enumerate(r):
            im = Image.open(f).convert('RGB')
            im.thumbnail(cell)
            s.paste(im, (ci * cell[0], ri * (cell[1] + 30) + 30))
            d.text((ci * cell[0] + 8, ri * (cell[1] + 30) + 8), lab, fill='#1A1A1A')
    s.save(out, quality=85)


rows = []
for g in 'fm':
    for c in ['blanc', 'noir']:
        r = [(P2 + f'v2-{g}-{c}-front.jpg', f'v2 {g} {c} face'), (f'v3-{g}-{c}-front.jpg', f'v3 {g} {c} face')]
        r += [(P2 + f'v2-{g}-blanc-34.jpg', f'v2 {g} blanc 3/4')] if c == 'blanc' else [(P2 + f'v2-{g}-noir-back.jpg', f'v2 {g} noir dos')]
        r += [(f'v3-{g}-{c}-34.jpg', f'v3 {g} {c} 3/4')]
        rows.append(r)
sheet(rows, 'v2-vs-v3-comparison.jpg')
sheet([[(f'v3-{g}-face-{f}.jpg', f'{g} {f}') for f in ['ovale', 'anguleux', 'rond', 'allonge']] + ([(f'v3-m-face-beard-{b}.jpg', b) for b in ['courte', 'pleine', 'bouc']] if g == 'm' else []) for g in 'fm'], 'v3-faces-sheet.jpg', cell=(300, 380))
sheet([[(P2 + 'v2-f-face.jpg', 'v2 femme'), ('v3-f-face-ovale.jpg', 'v3 femme'), (P2 + 'v2-m-face.jpg', 'v2 homme'), ('v3-m-face-ovale.jpg', 'v3 homme')]], 'v2-vs-v3-faces.jpg', cell=(300, 380))
sheet([[(f'v3-{g}-noir-front.jpg', f'{g} repos face'), (f'v3-{g}-rest-side.jpg', f'{g} repos profil'), (f'v3-{g}-walk-1.jpg', f'{g} défilé'), (f'v3-{g}-walk-2.jpg', f'{g} défilé 2'), (f'v3-{g}-runway-end.jpg', f'{g} fin défilé')] for g in 'fm'], 'v3-rest-walk-sheet.jpg')
sheet([[(f'v3-{g}-{c}-{v}.jpg', f'{g} {c} {v}') for g in 'fm' for v in ['front', 'back', '34']] for c in ['noir', 'blanc']], 'v3-outfits-sheet.jpg')

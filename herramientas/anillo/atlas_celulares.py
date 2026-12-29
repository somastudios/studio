"""Junta las pantallas de los celulares en una sola imagen para la página.

    python atlas_celulares.py <carpeta de celulares.cjs> <public/web>"""
import json
import os
import sys

from PIL import Image

DE, A = sys.argv[1:3]
L = json.load(open(os.path.join(DE, 'lista.json')))
COL = 8
FIL = -(-len(L) // COL)
IM = [Image.open(os.path.join(DE, x['ruta'].replace('/', '-') + '.png')).convert('RGB') for x in L]
alto = max(i.height for i in IM)
for nombre, w, q in (('celulares', 480, 84), ('celulares-c', 256, 82)):
    k = w / IM[0].width
    h = round(alto * k)
    o = Image.new('RGB', (COL * w, FIL * h))
    for i, im in enumerate(IM):
        t = im.resize((w, round(im.height * k)), Image.LANCZOS)
        o.paste(t, ((i % COL) * w, (i // COL) * h))
        L[i]['rect'] = [(i % COL) / COL, (i // COL) / FIL, 1 / COL, t.height / (FIL * h)]
    f = os.path.join(A, nombre + '.webp')
    o.save(f, quality=q, method=6)
    print(nombre, o.size, os.path.getsize(f) // 1024, 'KB')
for x in L:
    x['rect'] = [round(v, 6) for v in x['rect']]
json.dump(L, open(os.path.join(A, 'celulares.json'), 'w'), separators=(',', ':'), ensure_ascii=False)

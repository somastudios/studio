"""Junta las 59 pantallas en una sola imagen y prepara las nubes para la página.

    python atlas.py <carpeta de pantallas --paradas> <nubes.png> <public/web>"""
import json
import os
import sys

from PIL import Image

from orden import orden

DE, NUBES, A = sys.argv[1:4]
L = orden(DE)
COL, FIL = 16, 4
for nombre, w, h, q in (('pantallas', 256, 444, 86), ('pantallas-c', 128, 222, 84)):
    o = Image.new('RGB', (COL * w, FIL * h))
    for i, x in enumerate(L):
        im = Image.open(os.path.join(DE, x['ruta'].replace('/', '-') + '.png')).convert('RGB').resize((w, h), Image.LANCZOS)
        o.paste(im, ((i % COL) * w, (i // COL) * h))
    f = os.path.join(A, nombre + '.webp')
    o.save(f, quality=q, method=6)
    print(nombre, o.size, os.path.getsize(f) // 1024, 'KB')
json.dump([dict(ruta=x['ruta'], color=x['color']) for x in L], open(os.path.join(A, 'pantallas.json'), 'w'), separators=(',', ':'))
n = Image.open(NUBES).convert('L')
for nombre, w, q in (('nubes', 4096, 74), ('nubes-c', 2048, 72), ('nubes-t', 1536, 60)):
    f = os.path.join(A, nombre + '.webp')
    n.resize((w, w // 2), Image.LANCZOS).save(f, quality=q, method=6)
    print(nombre, w, os.path.getsize(f) // 1024, 'KB')

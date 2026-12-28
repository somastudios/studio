"""Junta las pantallas en una sola textura: python atlas.py <carpeta de pantallas> <carpeta de salida>"""
import json, os, sys
from PIL import Image

DE, A = sys.argv[1:3]
L = json.load(open(os.path.join(DE, 'lista.json')))
W, H, AN, AL, MARGEN = 4096, 2048, (400, 250), (250, 434), 4
o = Image.new('RGB', (W, H))
def pega(s, x, y, w, h):
    im = Image.open(os.path.join(DE, s['ruta'].replace('/', '-') + '.png')).convert('RGB').resize((w, h), Image.LANCZOS)
    # la orilla se repite hacia afuera: de lejos la textura no se mezcla con la de junto
    o.paste(im.resize((w + 2 * MARGEN, h + 2 * MARGEN)), (x, y))
    o.paste(im, (x + MARGEN, y + MARGEN))
    s['r'] = [round((x + MARGEN) / W, 6), round((y + MARGEN) / H, 6), round(w / W, 6), round(h / H, 6)]


# las altas por renglones; las anchas primero llenan lo que sobró del último y luego siguen abajo
x = y = 0
w, h = AL
for s in [s for s in L if s['forma'] == 'v']:
    if x + w + MARGEN * 2 > W:
        x, y = 0, y + h + MARGEN * 2
    pega(s, x, y, w, h)
    x += w + MARGEN * 2
fin = y + h + MARGEN * 2
w, h = AN
for s in [s for s in L if s['forma'] == 'h']:
    if x + w + MARGEN * 2 > W:
        x, y = 0, fin
        fin = y + h + MARGEN * 2
    pega(s, x, y, w, h)
    x += w + MARGEN * 2
y = fin
print('alto usado', y, 'de', H)
o.save(os.path.join(A, 'pantallas.webp'), quality=84, method=6)
o.resize((W // 2, H // 2), Image.LANCZOS).save(os.path.join(A, 'pantallas-c.webp'), quality=80, method=6)
json.dump(L, open(os.path.join(A, 'pantallas.json'), 'w'), separators=(',', ':'))
print(*(f"{f} {os.path.getsize(os.path.join(A, f)) // 1024} KB" for f in ('pantallas.webp', 'pantallas-c.webp', 'pantallas.json')))

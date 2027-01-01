"""Del render a recorte de periódico: puntos a 45 grados y tijera alrededor. recorta.py entrada.png salida [celda] [margen]"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fotos import puntos

ent, sal = sys.argv[1], sys.argv[2]
celda = float(sys.argv[3]) if len(sys.argv) > 3 else 17
margen = int(sys.argv[4]) if len(sys.argv) > 4 else 26
im = Image.open(ent).convert('RGBA')
a = im.getchannel('A')
x0, y0, x1, y1 = a.point(lambda v: 255 if v > 30 else 0).getbbox()
q = margen + 30
im = im.crop((x0 - q, y0 - q, x1 + q, y1 + q))
a = im.getchannel('A')
g = np.asarray(im.convert('L').filter(ImageFilter.UnsharpMask(7, 150, 2)), np.float32) / 255
m = np.asarray(a, np.float32) / 255
d = m > 0.5
lo, hi = np.percentile(g[d], 2), np.percentile(g[d], 97)
g = np.clip((g - lo) / (hi - lo), 0, 1) ** 0.82
# lo que no es la cosa sale blanco, con la sombra de la foto original apenas insinuada
som = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(22)), np.float32) / 255
g = g * m + (1 - som * 0.34) * (1 - m)
p = puntos(0.03 + g * 0.95, celda, 45, 0.55)
# la tijera: un contorno de tramos rectos, con margen
W, H = im.size
gordo = a.point(lambda v: 255 if v > 60 else 0).filter(ImageFilter.GaussianBlur(margen * 0.75)).point(lambda v: 255 if v > 38 else 0)
G = np.asarray(gordo) > 0
cx, cy = W / 2, H / 2
ys, xs = np.nonzero(G)
pts = []
r = np.random.default_rng(3)
# recorre el contorno por ángulos desde adentro: sirve porque el bulto es casi convexo
n = 46
for i in range(n):
    t = 2 * np.pi * (i + r.uniform(-0.25, 0.25)) / n
    R = np.arange(0, max(W, H))
    px = np.clip((cx + R * np.cos(t)).astype(int), 0, W - 1)
    py = np.clip((cy + R * np.sin(t)).astype(int), 0, H - 1)
    v = np.nonzero(G[py, px])[0]
    k = v.max() if len(v) else 10
    pts.append((cx + k * np.cos(t) + r.uniform(-4, 4), cy + k * np.sin(t) + r.uniform(-4, 4)))
t = Image.new('L', (W * 2, H * 2), 0)
ImageDraw.Draw(t).polygon([(x * 2, y * 2) for x, y in pts], fill=255)
t = t.resize((W, H), Image.LANCZOS)
Image.fromarray((p * 255).astype(np.uint8)).save(sal + '.png')
T = np.asarray(t, np.float32) / 255
Image.fromarray((np.dstack([T, T, np.zeros_like(T)]) * 255).astype(np.uint8)).save(sal + '-m.png')
print(W, H)

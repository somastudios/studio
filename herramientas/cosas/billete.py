"""El billete de cien del Banco de la Esquina: parado, como los de ahora, y con el señor en medio."""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import math

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

D = (AQUI_R + '3d/deco/')
K, W, H = 2, 560, 1190
im = Image.new('RGB', (W * K, H * K), (246, 196, 172))
d = ImageDraw.Draw(im)
B, V, C, G, M = (206, 48, 44), (120, 26, 52), (252, 236, 208), (44, 17, 42), (232, 166, 54)
L = lambda p, c, g=2: d.line([(x * K, y * K) for x, y in p], fill=c, width=round(g * K), joint='curve')
E = lambda x, y, a, b, c: d.ellipse(((x - a) * K, (y - b) * K, (x + a) * K, (y + b) * K), fill=c)
P = lambda p, c: d.polygon([(x * K, y * K) for x, y in p], fill=c)
letra = lambda n, t: ImageFont.truetype(D + n + '.ttf', t * K)
T = lambda x, y, t, f, c: d.text((x * K, y * K), t, font=f, fill=c, anchor='mm')
for i in range(46):  # las ondas que no deja copiar nadie
    L([(x, 20 + i * 26 + 15 * math.sin(x / 38 + i * 0.55) + 7 * math.sin(x / 13 - i)) for x in range(0, W + 8, 6)], (234, 142, 122) if i % 2 else (240, 168, 146), 2.2)
cx, cy = W / 2, 690
for k in range(40):
    a = k * math.pi / 20
    L([(cx + (236 + 14 * math.sin(9 * (a + t))) * math.cos(a + t) * (0.72 + 0.28 * t), cy + (276 + 14 * math.sin(9 * (a + t))) * math.sin(a + t) * (0.72 + 0.28 * t)) for t in np.linspace(0, 1, 14)], (214, 84, 74), 1.6)
E(cx, cy, 204, 242, V); E(cx, cy, 192, 230, C)
for i in range(30):
    y = cy - 226 + i * 15.6; a = 190 * math.sqrt(max(0, 1 - ((y - cy) / 230) ** 2)); L([(cx - a, y), (cx + a, y)], (240, 206, 176), 2.4)
m = Image.new('L', im.size, 0); ImageDraw.Draw(m).ellipse(((cx - 192) * K, (cy - 230) * K, (cx + 192) * K, (cy + 230) * K), fill=255)
base = im.copy()
P([(cx - 190, cy + 240), (cx - 150, cy + 132), (cx - 50, cy + 92), (cx + 50, cy + 92), (cx + 150, cy + 132), (cx + 190, cy + 240)], (34, 104, 88))
P([(cx - 56, cy + 96), (cx, cy + 124), (cx - 50, cy + 150)], B); P([(cx + 56, cy + 96), (cx, cy + 124), (cx + 50, cy + 150)], B)
E(cx, cy + 12, 108, 112, (250, 226, 190)); E(cx - 84, cy + 46, 20, 16, (236, 138, 122)); E(cx + 84, cy + 46, 20, 16, (236, 138, 122))
for s in (-1, 1):
    E(cx + s * 44, cy + 4, 36, 36, G); E(cx + s * 44, cy + 4, 28, 28, C); E(cx + s * 44 + 5, cy + 7, 12, 13, G)
    P([(cx + s * 104 * t, cy + 46 + 10 * math.sin(t * math.pi) - 30 * t ** 2.4) for t in np.linspace(0, 1, 18)] + [(cx + s * 104 * t, cy + 46 + 50 * math.sin(t * math.pi) ** 0.8 * (1 - 0.35 * t) - 30 * t ** 2.4 + 10 * (1 - t)) for t in np.linspace(1, 0, 18)], G)
P([(cx - 196, cy - 58)] + [(cx + 196 * t, cy - 58 - 26 * (1 - t * t) + 6) for t in np.linspace(-1, 1, 20)] + [(cx + 196 * t, cy - 52 + 16 * (1 - t * t)) for t in np.linspace(1, -1, 20)], G)
P([(cx - 104, cy - 62), (cx - 92, cy - 168), (cx - 40, cy - 186), (cx, cy - 172), (cx + 40, cy - 186), (cx + 92, cy - 168), (cx + 104, cy - 62)], G); P([(cx - 104, cy - 70), (cx - 100, cy - 100), (cx + 100, cy - 100), (cx + 104, cy - 70)], B)
im = Image.composite(im, base, m); d = ImageDraw.Draw(im)
f = letra('abril-fatface', 176); T(cx + 4, 1052 + 5, '100', f, V); T(cx, 1052, '100', f, B)
f = letra('abril-fatface', 150); T(cx + 4, 170 + 4, '100', f, V); T(cx, 170, '100', f, B)
T(cx, 300, 'BANCO DE LA ESQUINA', letra('old-standard-tt', 38), V); T(cx, 350, 'cien pesos, y ya no hay más', letra('homemade-apple', 25), V)
for a, g, c in ((12, 12, V), (30, 3, V)): d.rectangle((a * K, a * K, (W - a) * K, (H - a) * K), outline=c, width=g * K)
im = im.resize((W, H), Image.LANCZOS); r = np.random.default_rng(3)
a = np.asarray(im, float) * (1 + 0.035 * np.asarray(Image.fromarray(r.normal(size=(H // 2, W // 2)).astype(np.float32)).resize((W, H)))[..., None])
Image.fromarray(a.clip(0, 255).astype(np.uint8)).convert('RGBA').save(D + 'billete.png'); print('billete')

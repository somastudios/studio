"""Alista las fotos del mostrador para la página: el papel queda del amarillo de la casa (la foto pone la sombra),
y sale aparte el pedazo de escena que se ve cuando ya se cortó.

    python mostrador_hojas.py <carpeta con mostrador/ y mostrador-alto/> public/web"""
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

DE, A = sys.argv[1:3]
lin = lambda x: np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
srgb = lambda x: np.where(x <= 0.0031308, x * 12.92, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - 0.055)
AMARILLO = lin(np.array([255, 198, 41], 'f4') / 255)
peso = lambda f: f'{os.path.getsize(f) // 1024} KB'
sale = {}
for carpeta, n in (('mostrador', 'mostrador'), ('mostrador-alto', 'mostrador-c')):
    d = os.path.join(DE, carpeta)
    if not os.path.exists(d + '/set.json'): continue
    foto = lin(np.asarray(Image.open(d + '/foto.png').convert('RGB')).astype('f4') / 255)
    m = np.asarray(Image.open(d + '/tinte.png').convert('L')).astype('f4') / 255
    m = np.clip((m - 0.02) / 0.96, 0, 1)
    q = json.load(open(d + '/set.json'))
    H, W = m.shape
    # de qué color era el papel en cada punto, hasta en la orilla
    dentro = (m > 0.985).astype('f4')
    borra = lambda x, s: gaussian_filter(x, s)
    peso_ = borra(dentro, 4) + 1e-5
    era = np.stack([borra(foto[..., i] * dentro, 4) / peso_ for i in range(3)], -1)
    luz = (era @ np.array([0.2126, 0.7152, 0.0722], 'f4'))
    # la sombra, sin el grano del render, y un poco más suave de lo que salió
    luz = np.clip((luz / np.percentile(luz[dentro > 0], 92)) ** 0.8, 0, 1.06)
    nuevo = AMARILLO * luz[..., None]
    queda = np.clip(foto + m[..., None] * (nuevo - era), 0, 1)
    im = Image.fromarray((np.clip(srgb(queda), 0, 1) * 255).round().astype('u1'))
    f = os.path.join(A, n + '.webp')
    im.save(f, quality=84, method=6)
    s = os.path.join(A, n + '-sin.webp')
    Image.open(d + '/sin.png').convert('RGB').save(s, quality=82, method=6)
    r = Image.open(d + '/sin.png').size
    sx, sy = round(q['sin'][0] * W), round(q['sin'][1] * H)
    sale[n] = {'w': W, 'h': H, 'papel': [round(v * (W if i % 2 == 0 else H), 1) for i, v in enumerate(q['planos']['ticket'][:8])], 'sin': [sx, sy, *r], **{k: q[k] for k in ('arriba', 'led', 'cosas')}}
    print(n, im.size, peso(f), '· sin', peso(s))
print(json.dumps(sale))

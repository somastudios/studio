"""De los renders de boton.py a las imágenes que usa la página.

    python boton_hojas.py <carpeta de renders> <carpeta de salida>

- Los cuatro cuerpos (blanco y negro, arriba y hundido), con la sombra rebajada.
- La luz de la canica: la diferencia entre la foto con canica y la foto sin ella, ya como transparencia,
  en una tira de once cuadros que van del riel al centro.
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import binary_fill_holes, gaussian_filter

de, a = sys.argv[1], sys.argv[2]
RIEL, CANICA, LADO = 0.242, 0.06, 0.96  # las mismas medidas de boton.py
os.makedirs(a, exist_ok=True)
abre = lambda n: np.asarray(Image.open(os.path.join(de, n)).convert('RGBA'), np.float32) / 255


def guarda(x, n, q, qa=90, k=1):
    f = os.path.join(a, n + '.webp')
    im = Image.fromarray((np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA')
    if k != 1: im = im.resize((round(im.width * k / 11) * 11, round(im.height * k)), Image.LANCZOS)
    im.save(f, quality=q, alpha_quality=qa, method=6)
    print(n, x.shape[1], 'x', x.shape[0], round(os.path.getsize(f) / 1024, 1), 'KB')


# la silueta sale del blanco: donde no hay porcelana, lo que hay es sombra
for blanco, negro, n in (('cb.png', 'cn.png', ''), ('hb.png', 'hn.png', '-hundido')):
    b = abre(blanco)
    pieza = np.clip(b[..., :3].mean(-1) / 0.3, 0, 1) * (b[..., 3] > 0)
    pieza = np.maximum(pieza, binary_fill_holes(pieza > 0.5))  # el riel es negro, pero también es pieza
    for x, t, s in ((b, 'blanco', 0.62), (abre(negro), 'negro', 0.42)):
        x = x.copy()
        # la sombra se acaba antes de llegar a la orilla de la imagen, para que no se le vea el cuadro
        hh, ww = pieza.shape
        iy, ix = np.mgrid[:hh, :ww]
        q = np.clip(np.minimum.reduce([ix / 52, (ww - 1 - ix) / 52, iy / 30, (hh - 1 - iy) / 52]), 0, 1)
        x[..., 3] *= np.maximum(pieza, s * q * q * (3 - 2 * q))
        guarda(x, t + n, 86)

for l, t in (('lb', 'blanco'), ('ln', 'negro')):
    sin = abre(f'{l}.-1.png')[..., :3]
    h, w = sin.shape[:2]
    yy, xx = np.mgrid[:h, :w]
    r = np.hypot(xx - (w - 1) / 2, yy - (h - 1) / 2) / (w / 2)
    orilla = np.clip((0.98 - r) / 0.2, 0, 1)
    tira = np.zeros((h, w * 11, 4), np.float32)
    for i in range(11):
        con = abre(f'{l}.{i}.png')[..., :3]
        d = con - sin
        # la transparencia más chica que, puesta encima de la foto sin canica, da la foto con canica
        al = np.where(d > 0, d / np.maximum(1 - sin, 1e-3), -d / np.maximum(sin, 1e-3)).max(-1).clip(0, 1)
        col = np.where(al[..., None] > 0.004, (con - sin * (1 - al[..., None])) / np.maximum(al[..., None], 1e-3), 0).clip(0, 1)
        # de lo que cambió importa nada más lo que se pintó de azul: lo demás es ruido del render
        al = gaussian_filter(al * np.clip(((d.max(-1) - d.min(-1)) - 0.05) / 0.09, 0, 1), 1.1)
        # la canica va entera, y alrededor deja su resplandor
        dy = (yy - ((h - 1) / 2 - RIEL * (1 - i / 10) * h / LADO)) / h * LADO
        dx = (xx - (w - 1) / 2) / w * LADO
        lejos = np.hypot(dx, dy)
        bola = np.clip((CANICA - lejos) * h / LADO + 0.5, 0, 1)
        halo = 0.42 * np.exp(-(np.maximum(lejos - CANICA, 0) / 0.05) ** 2 * 0.9) + (0.2 * np.exp(-(np.hypot(dx, dy) / 0.15) ** 2) if i > 5 else 0)
        azul = np.array([0.05, 0.3, 1.0], np.float32)
        a0 = al + halo * (1 - al)
        c0 = (col * al[..., None] + azul * (halo * (1 - al))[..., None]) / np.maximum(a0, 1e-3)[..., None]
        a1 = bola + a0 * (1 - bola)
        c1 = (con * bola[..., None] + c0 * (a0 * (1 - bola))[..., None]) / np.maximum(a1, 1e-3)[..., None]
        a1 = np.where(a1 < 0.012, 0, a1) * orilla
        tira[:, i * w:(i + 1) * w] = np.dstack([np.where(a1[..., None] > 0, c1, azul).clip(0, 1), a1])
    guarda(tira, 'luz-' + t, 62, 60, 0.8)

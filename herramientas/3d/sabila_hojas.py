"""Alista la sábila y la sombra de la palma para «Cómo se paga».

    python sabila_hojas.py <carpeta de los renders> src/web/pago"""
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

DE, A = sys.argv[1:3]


def guarda(im, nombre, **q):
    f = os.path.join(A, nombre + '.webp')
    im.save(f, method=6, **q)
    print(nombre, im.size, os.path.getsize(f) // 1024, 'KB')


# la sábila: su sombra en el papel va lisa y a la mitad, que no le gane a la planta
q = np.asarray(Image.open(DE + '/sabila/sabila.png').convert('RGBA')).astype('f4').copy()
piso = q[..., :3].max(-1) < 14
a = np.clip((gaussian_filter(q[..., 3], 5) - 3) * 0.5, 0, 255)
q[..., 3] = np.where(piso, a, q[..., 3])
q[piso] = np.stack([np.full(piso.sum(), v) for v in (20, 26, 70)] + [q[..., 3][piso]], 1)
# y se desvanece antes de llegar a la orilla de la foto
H, W = piso.shape
y, x = np.mgrid[0:H, 0:W]
orilla = np.clip(np.minimum(np.minimum(x, W - 1 - x) / (W * 0.10), (H - 1 - y) / (H * 0.10)), 0, 1)
q[..., 3] = np.where(piso, q[..., 3] * orilla * orilla * (3 - 2 * orilla), q[..., 3])
im = Image.fromarray(q.round().astype('u1'))
guarda(im.resize((im.width * 560 // im.width, im.height * 560 // im.width), Image.LANCZOS), 'sabila', quality=88, alpha_quality=88)

# la palma: solo su sombra, azulosa, como la que echa el sol en un papel blanco
s = np.asarray(Image.open(DE + '/sombra/sombra.png').convert('L').resize((800, 800), Image.LANCZOS)).astype('f4')
k = np.clip(1 - s / np.percentile(s, 95), 0, 1)
k = gaussian_filter(k, 1.6)
y, x = np.mgrid[0:800, 0:800] / 799
k *= np.clip(x * 5, 0, 1) * np.clip((1 - y) * 4, 0, 1) * np.clip(y * 5, 0, 1)  # sin orillas
sale = np.zeros((800, 800, 4), 'f4')
sale[..., :3] = (34, 42, 92)
sale[..., 3] = k * 255 * 0.30
guarda(Image.fromarray(sale.round().astype('u1')), 'palma', quality=70, alpha_quality=70)

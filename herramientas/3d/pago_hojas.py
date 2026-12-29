"""Los recibos y la llave, sin fondo y del tamaño en que se ven:  python pago_hojas.py <carpeta de los renders> src/web/pago"""
import os
import sys

import numpy as np
from PIL import Image

DE, A = sys.argv[1:3]
os.makedirs(A, exist_ok=True)
for n in ('mes', 'llave'):
    f = os.path.join(A, n + '.webp')
    a = np.asarray(Image.open(os.path.join(DE, 'pago-' + n, 'foto.png')).convert('RGBA')).astype('f4') / 255
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype('f4')
    # la sombra se tiene que acabar antes que la imagen: si no, se le ve el cuadrito sobre el papel
    orilla = np.clip(np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) / (0.11 * w), 0, 1)
    orilla = orilla * orilla * (3 - 2 * orilla)
    al = a[..., 3]
    sombra = np.clip((0.985 - al) / 0.03, 0, 1)  # lo que no es objeto
    al = al * (1 - sombra) + np.clip((al - 0.022) / 0.978, 0, 1) * orilla * sombra
    a = np.dstack([a[..., :3], al])
    Image.fromarray((np.clip(a, 0, 1) * 255).round().astype('u1'), 'RGBA').save(f, quality=84, alpha_quality=90, method=6)
    print(n, os.path.getsize(f) // 1024, 'KB')

"""La estampa como hoja para Blender: su color, su relieve en 16 bits y su orilla rasgada. Y la misma, en blanco, para la página."""
import os
AQUI_R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + os.sep
import sys

sys.path[:0] = [(AQUI_R + 'manana')]
import cv2
import numpy as np

import estampa as E

D = AQUI_R
S = 0.62
c, H = cv2.imread(D + 'manana/color-2.png'), np.load(D + 'manana/alto-2.npy').astype(np.float32)
h, w = H.shape
m = round(w * 0.055)
W2, H2 = w + 2 * m, h + 2 * m + round(w * 0.02)
alto, tono = E.papel(H2, W2, 2, sem=8)
n = E.nube(H2, W2, 16, 61) * 9 + E.nube(H2, W2, 55, 62) * 12 + E.nube(H2, W2, 5, 63) * 4 + alto * 4
yy, xx = np.mgrid[0:H2, 0:W2].astype(np.float32)
al = np.clip((np.minimum(np.minimum(xx, W2 - 1 - xx), np.minimum(yy, H2 - 1 - yy)) - 26 - n) / 5 + 0.5, 0, 1)
marco = np.zeros((H2, W2), np.float32)
marco[m:m + h, m:m + w] = 1
chica = lambda a: cv2.resize(a, None, fx=S, fy=S, interpolation=cv2.INTER_AREA)
for nombre in ('manana', 'blanca'):
    o = (E.PAPEL[None, None] * tono[..., None]).clip(0, 1)[..., ::-1] * 255
    R = 0.20 * alto
    if nombre == 'manana':
        o[m:m + h, m:m + w] = c
        R[m:m + h, m:m + w] = H
    R = R - 0.5 * cv2.GaussianBlur(marco, (0, 0), 3)
    cv2.imwrite(D + f'3d/deco/{nombre}.png', chica(np.dstack([o.clip(0, 255), al * 255]).astype(np.uint8)))
    cv2.imwrite(D + f'3d/deco/{nombre}-alto.png', (chica((R - R.min()) / (R.max() - R.min())) * 65535).astype(np.uint16))
print('hojas listas')

"""Revela la pared y le pone la hoja limpia, sin trama: encima se imprime en vivo. pared2d.py <alta|ancha> <ancho final>"""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import json
import sys

sys.path[:0] = [AQUI_R, (AQUI_R + 'manana')]
import cv2
import numpy as np

import estampa as E
import revelado as R

D = AQUI_R
m, W = sys.argv[1], int(sys.argv[2])
X = R.revela(R.crece(R.lee(D + f'3d/sale/pared-{m}.exr'), W), 0, foco=None, vin=0.75).astype(np.float32)
H = X.shape[0]
r = json.load(open(D + f'3d/sale/pared-{m}.json'))
x0, y0, x1, y1 = r[0] * W, r[1] * H, r[2] * W, r[3] * H
pw = x1 - x0
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
# la luz del foco, que cae de arriba
luz = (1.02 - 0.15 * np.clip((yy - y0) / (y1 - y0), -0.2, 1.2) - 0.05 * np.abs((xx - (x0 + x1) / 2) / pw))[..., None] * np.array((1.0, 0.965, 0.895), np.float32)
di = lambda e, a=0.0: np.minimum(np.minimum(xx - (x0 - e * pw), (x1 + e * pw) - xx), np.minimum(yy - (y0 - e * pw), (y1 + (e + a) * pw) - yy))
B, AB = 0.1262, 0.020  # lo que se ve adentro del marco; la hoja trae más margen abajo
dentro = np.clip(di(B, AB) + 0.5, 0, 1)[..., None]
resp = np.array((0.845, 0.775, 0.665), np.float32) * luz * (1 + 0.02 * E.nube(H, W, 1.4, 3))[..., None]
b = cv2.imread(D + '3d/deco/blanca.png', -1).astype(np.float32) / 255
sw, sh = round(pw * 4440 / 4000), round((y1 - y0) * 6920 / 6400)
b = cv2.resize(b, (sw, sh), interpolation=cv2.INTER_AREA)
sx, sy = round(x0 - pw * 0.055), round(y0 - pw * 0.055)
al, ho = np.zeros((H, W), np.float32), np.zeros((H, W, 3), np.float32)
al[sy:sy + sh, sx:sx + sw] = b[..., 3]
ho[sy:sy + sh, sx:sx + sw] = b[..., 2::-1]
so = cv2.GaussianBlur(al, (0, 0), pw * 0.010)
so = cv2.warpAffine(so, np.float32([[1, 0, -pw * 0.006], [0, 1, pw * 0.012]]), (W, H))
c = resp * (1 - 0.34 * so)[..., None]
c = c * (1 - al[..., None]) + ho * luz * al[..., None]
# la plancha marca su cuadro, y el marco le echa sombra a la hoja
e = np.abs(di(0.0))
c *= (1 - 0.10 * np.exp(-(e / (pw * 0.0016)) ** 2))[..., None]
s = np.minimum(np.minimum(xx - (x0 - B * pw) + pw * 0.004, (x1 + B * pw) - xx + pw * 0.012), np.minimum(yy - (y0 - B * pw) - pw * 0.004, (y1 + (B + AB) * pw) - yy + pw * 0.02))
c *= (1 - 0.46 * np.exp(-np.clip(s, 0, None) / (pw * 0.022)))[..., None] * np.array((1, 0.97, 0.98), np.float32)
X = X * (1 - dentro) + c * dentro
o = (X.clip(0, 1) * 255).round().astype(np.uint8)
cv2.imwrite(D + f'manana/web/i/pared-{m}.webp', o[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 80])
print(m, o.shape)

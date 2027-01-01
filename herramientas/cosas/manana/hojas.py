"""Las dos hojas para enseñar: la estampa entera, y entera con lupa."""
import os
AQUI_R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + os.sep
import cv2
import numpy as np
D = AQUI_R
e = cv2.imread(D + 'manana/estampa-2.png')
W1, H, w2 = 2000, 3200, 1500
A = cv2.resize(e, (W1, H), interpolation=cv2.INTER_AREA)
cv2.imwrite(D + 'entrega/manana-estampa.png', A, [cv2.IMWRITE_PNG_COMPRESSION, 9])
h = (H - 80) // 3
o = np.full((H + 160, W1 + w2 + 200, 3), (228, 239, 244), np.uint8)
o[80:80 + H, 80:80 + W1] = A
for k, (x, y, w) in enumerate(((1660, 1400, 1500), (2780, 4380, 1160), (100, 2540, 1500))):
    hh = round(w * h / w2)
    o[80 + k * (h + 40):80 + k * (h + 40) + h, 120 + W1:120 + W1 + w2] = cv2.resize(e[y:y + hh, x:x + w], (w2, h), interpolation=cv2.INTER_AREA)
cv2.imwrite(D + 'entrega/manana-con-lupa.jpg', o, [cv2.IMWRITE_JPEG_QUALITY, 93])
cv2.imwrite(D + 'manana/v1.png', cv2.resize(e[2300:2900, 900:3500], (1733, 400), interpolation=cv2.INTER_AREA))

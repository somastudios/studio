"""Guarda las dos planchas y el prensado a buen tamaño, para no volver a dibujar cada vez. capas.py <ss>"""
import sys
import cv2
import numpy as np
import cuadro as Q

ss = int(sys.argv[1])
L = Q.compon(ss)
r, n = Q.tintas(L)
v = Q.Capa(ss)
for p in Q.viento():
    u = np.linspace(0, 1, len(p))
    v.linea(p, np.interp(u, (0, 0.25, 0.8, 1), (2, 15, 14, 6)))
for k, a in (('rojo', r), ('negro', n), ('viento', v.f()), ('hilo', L['hilo']), ('sol', L['sol'])):
    cv2.imwrite(f'pl-{k}-{ss}.png', (a * 255).round().astype(np.uint8))
print('planchas', r.shape)

"""El gato que contesta al dedo: dormido (en bucle), lo esconde, y se le vuelven a salir. dedo3d.py <escala> <muestras> <salida> f1,f2,…
0-61 duerme · 62-101 abre el ojo y mete los tres · 102-149 se vuelve a dormir y se le salen"""
import json
import math
import os
import sys

R = os.path.dirname(os.path.abspath(__file__)) + os.sep
os.environ.setdefault('SOMA_3D', R + 'dedo')
g3 = {'__name__': 'ratero', '__file__': R + 'ratero3d.py'}
exec(compile(open(R + 'ratero3d.py').read(), R + 'ratero3d.py', 'exec'), g3)
import numpy as np

import ratero_tiempo as RT

K, rs, gol = RT.K, RT.resorte, RT.golpes
S, GATO, BIL = g3['S'], g3['GATO'], g3['BIL']
N0, N1, N2 = 62, 40, 48
# alta, como un celular: se ve el mismo ancho, pero más tienda para arriba y para abajo
S.H = round(S.W * 2160 / 1080)
S.s.render.resolution_y = round(S.s.render.resolution_x * 2160 / 1080)
g3['CA'].data.sensor_fit = 'HORIZONTAL'
ARRIBA, ABAJO = 0.335, 0.745  # el pedazo que se mueve


def reloj():
    n = N0 + N1 + N2
    f = np.arange(n)
    a, b = f - N0, f - N0 - N1
    w = 2 * math.pi * np.where(f < N0, f / N0, (f - N0) / (N1 + N2))
    T = {}
    quieto = lambda x, hz=4, z=0.5: rs(np.concatenate([x[:N0]] * 3 + [x[N0:]]), hz, z)[2 * N0:]  # el sueño empata consigo mismo, y lo demás sale de ahí
    duerme = np.where(f < N0, 1.0, np.where(a < N1, K(a, (0, 1), (3, 0.1)), K(b, (20, 0.1), (40, 1))))
    T['aire'] = np.sin(w) * duerme
    T['ojo'] = np.where(a < 2, 0, np.where(a < 4, 1, np.where(b < 9, 2, np.where(b < 12, 1, 0)))) * (f >= N0)
    T['pupila'] = quieto(K(f, (N0, (0.0, 0.0)), (N0 + 6, (0.02, -0.03)), (N0 + 13, (0.15, -0.14)), (N0 + 27, (0.18, -0.12)), (N0 + 32, (0.0, -0.02)), (n - 30, (0, 0))), 7, 0.7)
    T['orejas'] = np.c_[quieto(K(f, (N0, 0), (N0 + 3, -14, RT.fre), (N0 + 40, -10), (N0 + 56, 0)), 5, 0.35), quieto(K(f, (20, 0), (21, 15), (23, 0), (25, 10), (27, 0), (N0, 0), (N0 + 2, 22, RT.fre), (N0 + 40, 12), (N0 + 56, 0)), 6, 0.35)]
    T['cabg'] = quieto(K(f, (N0, 0), (N0 + 4, -5, RT.fre), (N0 + 9, -2), (N0 + 12, 2, RT.ace), (N0 + 18, -3), (N0 + 24, 1.5), (N0 + 32, -3.5), (N0 + 48, -3.0), (N0 + 58, 1.2), (N0 + 66, 0)), 4, 0.45)
    me = 0.32 * np.sin(w) * duerme + K(f, (N0, 0), (N0 + 3, 0.8), (N0 + 10, -0.9), (N0 + 17, 0.8), (N0 + 25, -0.7), (N0 + 33, 0.5), (N0 + 46, 0.2), (N0 + 62, 0))
    T['cola'] = np.stack([quieto(me, 4.2 - 0.55 * k, 0.42) for k in range(5)], 1)
    px = K(a, (3, 4.0), (7, 3.5), (10, 5.1, RT.ace), (13, 5.95, RT.lin), (16, 6.1, RT.fre), (19, 5.5), (22, 7.1, RT.ace), (25, 7.55, RT.fre), (30, 6.7), (52, 6.6), (62, 4.15), (68, 3.9), (76, 4.0))
    pz = K(a, (3, -2.62), (7, -2.25), (9, -2.2), (12, -1.3, RT.lin), (15, -0.28, RT.fre), (19, -1.45), (22, -1.35), (25, -0.22, RT.fre), (30, -0.50), (52, -0.55), (62, -2.5, RT.ace), (68, -2.66), (76, -2.62))
    an = K(a, (3, -90), (7, -120), (10, -38, RT.ace), (15, 46, RT.fre), (19, -24), (22, -6), (25, 40, RT.fre), (30, 18), (52, 16), (62, -82, RT.ace), (68, -94), (76, -90))
    co = K(a, (3, 0.05), (7, -0.2), (11, 0.3), (19, 0.16), (25, 0.26), (52, 0.24), (62, 0.05))
    T['mano'] = np.c_[quieto(px, 7, 0.62), quieto(pz, 7, 0.60), quieto(an, 5, 0.42), quieto(co, 5, 0.5)]
    T['lejos'] = K(a, (2, 0), (6, 2.0), (30, 2.0), (54, 1.5), (62, 0))
    T['eriza'] = quieto(K(a, (0, 0), (3, 0.5, RT.fre), (14, 0.1), (20, 0)), 6, 0.5)
    B = np.zeros((n, 3, 4))
    for k, (l, g0, c, s) in enumerate(((1.95, -5, 11.5, 64), (1.84, 9, 12.5, 71), (1.60, 21, 22.5, 78))):
        B[:, k, 0] = K(a, (c, l), (c + 2, l * 0.72, RT.lin), (c + 5, 0, RT.fre), (s, 0), (s + 4, l * 1.10, RT.ace), (s + 7, l))
        B[:, k, 1] = gol(a, (c + 2, 0.30), largo=1.7)
        B[:, k, 2] = quieto(g0 + 9 * ((a > c) & (a < c + 4)) + 8 * ((a > s + 1) & (a < s + 5)), 2.6, 0.22)
        B[:, k, 3] = quieto(0.10 + 0.10 * np.sin(w + k * 1.9) * duerme + gol(a, (c, 0.9), (s + 4, 1.2), largo=2), 3.0, 0.22)
    T['bil'] = B
    return T


T = reloj()


def cuadro(f):
    for o in g3['SET_C']:
        o.hide_render = True
    for o in g3['SET_A']:
        o.hide_render = g3['FIJOS'][o.name]
    for o in BIL:
        o.hide_render = True
    g3['Z'].ve(False)
    g3['camara'](g3['CA'])
    g3['mira'](g3['CA'], 0, 0.02, 1, 277.5)
    g3['gato'](T, f, f // 2, RT.brazo(*T['mano'][f]), T['lejos'][f])
    for k in range(3):
        fu, ar, gi, cu = (float(v) for v in T['bil'][f, k])
        if fu > 0.02:
            g3['pon_malla'](BIL[k], g3['colgado'](k, g3['XS'][k], min(fu, 2.96), ar, gi, cu))
    return dict(toma='E', i=f, holo=[0.3 + 0.01 * float(T['bil'][f, k, 2]) + 0.2 * float(T['bil'][f, k, 3]) for k in range(3)])


if __name__ == '__main__':
    A = g3['ARG']
    os.makedirs(S.dir, exist_ok=True)
    for f in map(int, A[4].split(',')):
        r = os.path.join(S.dir, f'{A[3]}-{f:03d}')
        if os.environ.get('SIGUE') and os.path.exists(r + '.json'):
            continue
        d = cuadro(f)
        if not os.environ.get('ENTERO'):
            d['recorte'] = ARRIBA
        S._render(r + '.exr', int(A[2]), None if os.environ.get('ENTERO') else [0, round(S.H * ARRIBA), S.W, round(S.H * ABAJO)])
        json.dump(d, open(r + '.json', 'w'), default=float)
    print('cuadros listos', flush=True)

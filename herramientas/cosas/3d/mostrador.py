"""El mostrador del señor: el mismo lugar, la misma luz y la misma cámara para cada cosa, y la palabra que cuelga enfrente."""
import math
import os
import sys
import time

import bpy
import numpy as np
from mathutils import Vector

import base
import cursiva
from muneco import TINTAS, vacio
from npc import Gente
from papel import lineal, malla

BORDE = -1.62  # la orilla del mostrador
FRENTE = BORDE - 0.17  # donde cuelga la palabra
rad = math.radians


class Mostrador:
    def __init__(s, nombre, modo, escala, muestras, salida, alto=1350, lente=116, mira=1.25, clave=1900):
        base.ESCALA = escala
        s.modo, s.mu, s.sal = modo, muestras, salida
        s.S = S = base.Set(nombre, 1080, alto, muestras, fondo=(0.34, 0.12, 0.24), luz_fondo=0.24, look='AgX - Punchy')
        S.s.cycles.seed = 4
        S.dir = os.environ['SOMA_3D']
        s.G, s.r, s.col = Gente(S, 9), np.random.default_rng(3), S.s.collection
        s.T = {k: lineal(*q) for k, q in TINTAS.items()}
        mad = S.mat('mad', lineal(34, 104, 88), rug=0.38, relieve=(2.4, 0.10, (0.25, 5, 5)))
        S.caja('barra', (60, 9, 0.42), (0, BORDE + 4.44, -0.21), mad, radio=0.07)
        fr = S.mat('frente', lineal(26, 80, 68), rug=0.6, relieve=(3, 0.10, (5, 5, 0.25)))
        for k in range(34):
            S.caja('tabla', (1.16, 0.3, 7), (-20 + k * 1.2, BORDE + 0.42, -3.95), fr, radio=0.05, pasos=3)
        malla('pared', np.array([[(-40, 6.2, 24), (40, 6.2, 24)], [(-40, 6.2, -24), (40, 6.2, -24)]], float), S.mat('muro', lineal(92, 30, 74), rug=0.95, relieve=(2.4, 0.16)), s.col)
        S.luz('key', (-8, -22, 15), (0, 0, 0.3), 3.2, clave, lineal(255, 224, 190), abre=44)
        S.luz('relleno', (10, -22, 4), (0, 0, 0), 8, 560, lineal(226, 170, 232))
        S.camara((-0.6, -44, 9.8), (0.0, 0, mira), lente)
        s.lugar = set(bpy.data.objects)

    def tubo(s, pts, R0, mat, nombre, lados=14, hilos=1, vuelta=0.55):
        """Un cable por muchos puntos. Con hilos=2 o 3 queda torcido, como estambre."""
        P = np.array(pts, float)
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        t = np.linspace(0, d[-1], int(d[-1] / 0.045))
        P = np.c_[[np.interp(t, d, P[:, k]) for k in range(3)]].T
        for _ in range(3):
            P[1:-1] = P[1:-1] * 0.5 + (P[:-2] + P[2:]) * 0.25
        T = np.gradient(P, axis=0)
        T /= np.linalg.norm(T, axis=1)[:, None]
        u = np.cross(T, np.array((0.02, 1, 0.03)))
        u /= np.linalg.norm(u, axis=1)[:, None]
        w = np.cross(T, u)
        a = np.linspace(0, 2 * np.pi, lados + 1)
        sal = []
        for h in range(hilos):
            g = t / vuelta * 2 * np.pi + h * 2 * np.pi / hilos
            C = P if hilos == 1 else P + R0 * 0.52 * (u * np.cos(g)[:, None] + w * np.sin(g)[:, None])
            r = R0 if hilos == 1 else R0 * 0.62
            sal.append(malla(nombre, C[:, None] + r * (u[:, None] * np.cos(a)[None, :, None] + w[:, None] * np.sin(a)[None, :, None]), mat, s.col))
        return sal

    def cuelga(s, t, x, z, ax, ay):
        """La palabra, lista para que algo la escriba de derecha a izquierda. Regresa sus puntos, lo suelto y el ancho."""
        p, suelto, w = cursiva.palabra(t)
        x0 = x - w * ax / 2
        p = p * (ax, ay) + (x0, z)
        fin = np.array([(q[0], FRENTE - 0.055 * (1 + math.sin(i * 0.035)) * 0.5, q[1]) for i, q in enumerate(p[::-1])])
        return fin, [(q, x0 + a * ax, z + b * ay) for q, a, b in suelto], w * ax

    def curva(s, C, n=10):
        C = np.array(C, float)
        return np.c_[cursiva.suave(C[:, :2], n), cursiva.suave(np.c_[C[:, 2], C[:, 2]], n)[:, 0]]

    def corre(s, escena, cuadros, grupo=None):
        for o in bpy.data.objects:
            o.pass_index = 0 if o in s.lugar else 1
        i = s.S.s.render.image_settings
        if s.modo == 'capas':
            vl = s.S.s.view_layers[0]
            vl.use_pass_diffuse_color = vl.use_pass_normal = vl.use_pass_z = vl.use_pass_object_index = vl.use_pass_emit = True
        for f in cuadros:
            t0 = time.time()
            escena(f)
            n = os.path.join(s.S.dir, f'{s.sal}-{f:03d}')
            if s.modo == 'capas':
                i.media_type = 'MULTI_LAYER_IMAGE'
                i.file_format, i.color_depth, i.exr_codec = 'OPEN_EXR_MULTILAYER', '16', 'DWAB'
                s.S._render(n + '.exr', s.mu)
                i.media_type = 'IMAGE'
                i.file_format, i.color_depth = 'PNG', '8'
                bpy.data.images['Render Result'].save_render(n + '.png', scene=s.S.s)
            else:
                s.S._render(n + '.png', s.mu)
            print('cuadro', f, round(time.time() - t0, 1), 's', flush=True)

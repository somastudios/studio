"""Recortes en capas de papel: lo que comparten el letrero, la lata y las demás cosas de la tienda.
`globals().update(capas.arma(S, G, r, T_, AQUI))` deja a la mano tinta, pieza, letras, ovalo, linea, suaviza e infla."""
import math
import os

import bpy
import numpy as np
from mathutils import Vector


def arma(S, G, r, T_, AQUI):
    col = S.s.collection
    rad = math.radians
    PAP = {}


    def tinta(t, clara=0.3, hoja='i1'):
        k = (t, clara, hoja)
        if k not in PAP:
            PAP[k] = G.pap(hoja, (r.uniform(0, 0.5), r.uniform(0.05, 0.5), r.uniform(0.55, 1.0), r.uniform(0.6, 0.95)), tono=1.0, color=T_[t], clara=clara)
        return PAP[k]


    def suaviza(p, n=7, cerrada=True):
        """Pasa por los puntos, redondeando."""
        p = np.array(p, float)
        m = len(p)
        s = []
        for i in range(m if cerrada else m - 1):
            a, b, c, d = (p[(i + k) % m] if cerrada else p[min(max(i + k, 0), m - 1)] for k in (-1, 0, 1, 2))
            for t in np.linspace(0, 1, n, endpoint=False):
                s.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        return np.array(s)


    def infla(p, d, chueco=0.5):
        """La orilla de papel que le queda de fuera a cada recorte."""
        p = np.array(p, float)
        a = np.roll(p, 1, 0), np.roll(p, -1, 0)
        t = a[1] - a[0]
        n = np.c_[t[:, 1], -t[:, 0]] / (np.linalg.norm(t, axis=1)[:, None] + 1e-9)
        area = np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1])
        return p + n * (1 if area > 0 else -1) * (d * (1 + chueco * r.uniform(-1, 1, len(p))))[:, None]


    def pieza(pts, t, y, orilla=0.07, grueso=0.07, clara=0.3, hoja='i1', nombre='pz'):
        """Un recorte de color con su orilla blanca atrás. `y`: qué tan adelante va (negativo, hacia uno)."""
        pts = np.array(pts, float)
        if orilla:
            b = infla(pts, orilla)
            G.hoja([tuple(v) for v in b], nombre + '-b', tinta('PAPEL', 0.9), grueso * 0.7, (0, y + grueso * 0.5, 0))
        return G.hoja([tuple(v) for v in pts], nombre, tinta(t, clara, hoja) if isinstance(t, str) else t, grueso, (0, y, 0))


    ovalo = lambda cx, cz, a, b, n=26, g=0: [(cx + a * math.cos(v) * math.cos(g) - b * math.sin(v) * math.sin(g), cz + a * math.cos(v) * math.sin(g) + b * math.sin(v) * math.cos(g)) for v in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    linea = lambda p, g: [tuple(q) for q in np.r_[infla_l(p, g / 2), infla_l(p, -g / 2)[::-1]]]


    def infla_l(p, d):
        p = np.array(p, float)
        t = np.gradient(p, axis=0)
        n = np.c_[-t[:, 1], t[:, 0]] / (np.linalg.norm(t, axis=1)[:, None] + 1e-9)
        w = np.sin(np.linspace(0.18, math.pi - 0.18, len(p)))[:, None] ** 0.5
        return p + n * d * w


    FU = bpy.data.fonts.load(os.path.join(AQUI, 'deco', 'shrikhand.ttf'))


    def letras(t, ancho, cx, cz, y, frente, lado='CIRUELA', orilla=0.10, grueso=0.34, alto=None, brillo=None, fuente=None, giro=0):
        """Letras gordas de rotulista: cara de color, costado oscuro y su orilla."""
        sal = []
        for que, off, ey, gr, m in (('orilla', orilla, y + grueso * 0.55, 0.05, tinta('PAPEL', 0.95)), ('costado', 0.0, y + grueso * 0.10, grueso * 0.5, tinta(lado, 0.2)), ('cara', -0.012, y - grueso * 0.44, 0.045, tinta(frente, 0.35, 'c1')), ('luz', -0.085, y - grueso * 0.53, 0.012, brillo), ('dentro', -0.135, y - grueso * 0.53 - 0.022, 0.012, brillo and tinta(frente, 0.35, 'c1'))):
            if m is None:
                continue
            cu = bpy.data.curves.new(t + que, 'FONT')
            cu.body, cu.font, cu.align_x, cu.align_y, cu.size = t, fuente or FU, 'CENTER', 'CENTER', 1
            cu.resolution_u = 6
            o = bpy.data.objects.new(t + que, cu)
            col.objects.link(o)
            bpy.context.view_layer.update()
            k = ancho / o.dimensions.x if alto is None else alto / o.dimensions.y
            cu.size, cu.offset, cu.extrude, cu.bevel_depth, cu.bevel_resolution = k, off, gr, 0.02 if que not in ('luz', 'dentro') else 0, 2
            cu.materials.append(m)
            bpy.context.view_layer.update()
            c = sum((Vector(v) for v in o.bound_box), Vector()) / 8
            o.location, o.rotation_euler = (cx - c.x, ey, cz - c.y), (rad(90), rad(giro), 0)
            sal.append(o)
        return sal
    return dict(tinta=tinta, suaviza=suaviza, infla=infla, pieza=pieza, ovalo=ovalo, linea=linea, infla_l=infla_l, letras=letras, FU=FU)

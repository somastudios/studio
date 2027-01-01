"""«Domingos»: la lata de galletas que abres y trae hilos. galletas3d.py <fotos|capas> <escala> <muestras> <salida> f1,f2,…"""
import math
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('SOMA_3D', os.path.join(AQUI, 'sale'))
sys.path.insert(0, os.path.join(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'), '..', '3d'))
sys.path.insert(0, AQUI)
sys.path.insert(0, os.path.join(AQUI, '..'))
import bpy
import numpy as np
from mathutils import Vector

from mostrador import BORDE, FRENTE, Mostrador, rad
from muneco import en, revol, vacio
from papel import lineal, malla

M = Mostrador('galletas', sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), sys.argv[4], mira=0.95)
S, G, r, col = M.S, M.G, M.r, M.col
DECO = os.path.join(AQUI, 'deco')
lam = S.mat('lamina', lineal(226, 168, 70), metal=0.85, rug=0.28)
lit = S.textura(S.mat('litografia', (1, 1, 1), rug=0.30), os.path.join(DECO, 'lado.png'))
tap = S.textura(S.mat('tapa', (1, 1, 1), rug=0.30), os.path.join(DECO, 'tapa.png'))
for m in (lit, tap):
    m.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 0.35
esfera = lambda p, q, m, g=(0, 0, 0), s=32: (bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=p, rotation=tuple(map(rad, g)), segments=s, ring_count=s // 2, scale=q), bpy.context.object.data.materials.append(m), bpy.context.object)[2]

# ── la lata ──
RL, HL = 2.05, 1.62
LX, LY = 2.05, 0.55
LATA = vacio('lata', None, (LX, LY, 0))
with en(LATA):
    revol('lado', [(RL, HL), (RL, 0.0)], lit, col, pasos=96)
    revol('filo', [(RL + 0.005, HL - 0.05), (RL + 0.055, HL - 0.02), (RL + 0.055, HL + 0.03), (RL, HL + 0.05), (RL - 0.05, HL + 0.02), (RL - 0.05, 0.06), (0.001, 0.05)], lam, col, pasos=96)
    revol('pie', [(RL + 0.005, 0.10), (RL + 0.05, 0.05), (RL + 0.04, 0.0), (RL - 0.1, 0.0)], lam, col, pasos=96)
    # lo que trae
    made = S.mat('carrete', lineal(214, 164, 104), rug=0.55, relieve=(4, 0.1, (6, 6, 0.6)))
    hil = {k: S.mat('hilo-' + k, lineal(*c), rug=0.75, relieve=(60, 0.5, (0.1, 0.1, 3))) for k, c in (('r', (206, 50, 30)), ('m', (240, 178, 60)), ('c', (250, 236, 206)), ('s', (140, 172, 142)), ('o', (240, 142, 122)))}
    for x, y, z, k, g in ((-1.15, -0.72, 0.62, 'm', 4), (-0.30, -1.15, 0.50, 's', -5), (1.22, -0.55, 0.60, 'o', 7), (0.55, 0.9, 0.95, 'c', 3), (-0.9, 0.7, 0.95, 'r', -8)):
        v = vacio('car', None, (x, y, z))
        with en(v):
            revol('madera', [(0.001, 1.30), (0.42, 1.30), (0.46, 1.26), (0.46, 1.16), (0.40, 1.10), (0.16, 1.08), (0.16, 0.14), (0.40, 0.12), (0.46, 0.06), (0.46, 0), (0.001, 0)], made, col, pasos=40)
            z_ = np.linspace(0.14, 1.08, 40)
            revol('enrollado', [(0.16, 0.13)] + [(0.37 + 0.022 * (i % 2) + 0.03 * math.sin(q * 3), q) for i, q in enumerate(z_)] + [(0.16, 1.09)], hil[k], col, pasos=40)
        v.rotation_euler = (rad(g), rad(-g * 0.8), 0)
    # el alfiletero de jitomate
    AL = vacio('jitomate', None, (0.42, -0.62, 1.72))
    with en(AL):
        ro = S.mat('jitomate', lineal(198, 36, 26), rug=0.85, relieve=(30, 0.12))
        a = np.linspace(0, 2 * np.pi, 73)[None]
        t = np.linspace(0.001, math.pi, 30)[:, None]
        ga = 1 - 0.13 * np.abs(np.cos(a * 3)) ** 6 * np.sin(t)
        malla('jitomate', np.dstack([0.74 * np.sin(t) * ga * np.cos(a), 0.74 * np.sin(t) * ga * np.sin(a), 0.56 * np.cos(t) * np.ones_like(a) - 0.10 * np.exp(-(t / 0.35) ** 2)]), ro, col)
        for k in range(6):
            g = k * math.pi / 3 + 0.3
            G.tubo([(0, 0, 0.50), (0.24 * math.cos(g), 0.24 * math.sin(g), 0.56), (0.50 * math.cos(g), 0.50 * math.sin(g), 0.44)], 0.045, S.mat('hoja', lineal(34, 104, 72), rug=0.8), 8)
        for k, (g, e, c) in enumerate(((0.4, 0.5, 'm'), (1.5, 0.7, 'c'), (-1.2, 0.55, 'o'), (-2.0, 0.75, 'm'), (-0.5, 0.85, 'c'), (2.6, 0.6, 'o'), (-1.6, 1.05, 'c'))):
            d = Vector((math.cos(g) * math.sin(e), math.sin(g) * math.sin(e), math.cos(e)))
            G.tubo([d * 0.5, d * 0.75, d * 1.02], 0.011, lam, 6)
            esfera(tuple(d * 1.04), (0.062,) * 3, hil[c], s=16)
    # las tijeras, clavadas
    TI = vacio('tijeras', None, (-0.10, 0.10, 1.35))
    with en(TI):
        ng = S.mat('mango', lineal(60, 24, 56), rug=0.3)
        for s in (-1, 1):
            bpy.ops.mesh.primitive_torus_add(major_radius=0.27, minor_radius=0.072, location=(s * 0.30, 0, 1.05), rotation=(rad(90), 0, 0))
            o = bpy.context.object
            o.scale = (0.9, 1.25, 1)
            o.data.materials.append(ng)
            G.tubo([(s * 0.20, 0, 0.74), (s * 0.06, 0, 0.42), (-s * 0.06, 0, 0.0)], 0.07, lam, 10)
    TI.rotation_euler = (rad(-10), rad(-13), rad(12))

# ── la tapa, recargada ──
TA = vacio('tapa-e', None, (-2.25, 0.42, 2.16))
with en(TA):
    RT = 2.12
    a = np.linspace(0, 2 * np.pi, 97)[None]
    pf = np.array([(0.001, 0), (RT * 0.60, 0.0), (RT * 0.905, 0.0), (RT * 0.925, -0.035), (RT * 0.95, -0.02), (RT * 0.985, 0.0), (RT, 0.04)])
    rr, hh = pf[:, :1], pf[:, 1:]
    o = malla('tapa', np.dstack([rr * np.sin(a), hh * np.ones_like(a), rr * np.cos(a)]), tap, col)
    for l in o.data.loops:
        p = o.data.vertices[l.vertex_index].co
        o.data.uv_layers[0].data[l.index].uv = (p.x / (2 * RT) * 0.998 + 0.5, p.z / (2 * RT) * 0.998 + 0.5)
    pf = np.array([(RT, 0.04), (RT + 0.015, 0.09), (RT + 0.015, 0.40), (RT - 0.03, 0.42), (RT - 0.05, 0.10), (0.001, 0.08)])
    rr, hh = pf[:, :1], pf[:, 1:]
    malla('canto', np.dstack([rr * np.sin(a), hh * np.ones_like(a), rr * np.cos(a)]), lam, col)
TA.rotation_euler = (rad(-15), 0, rad(7))

# ── el hilo sale del carrete, baja y escribe ──
es = S.mat('estambre', lineal(244, 184, 62), rug=0.85, relieve=(50, 0.35))
es.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = 0.4
fin, suelto, w = M.cuelga('Domingos', 0.06, -2.72, 0.945, 0.97)
C = [(LX + 1.22 - 0.1, LY - 0.55 - 0.40, 1.15), (LX + 1.45, LY - 1.20, 1.58), (LX + 1.52, LY - 1.52, 1.66), (LX + 1.62, LY - 1.72, 1.05), (LX + 1.75, LY - 1.78, 0.22), (LX + 2.0, LY - 1.76, 0.075), (4.35, -1.38, 0.08), (4.66, -1.68, -0.06), (4.74, FRENTE - 0.02, -0.55), (4.78, FRENTE, -1.35), (fin[0][0] + 0.52, FRENTE, fin[0][2] + 0.62), (fin[0][0] + 0.16, FRENTE, fin[0][2] + 0.13)]
M.tubo(np.r_[M.curva(C), fin], 0.088, es, 'hilo', hilos=3, vuelta=0.42)
# la aguja, en la punta de la D
q = Vector(fin[-1])
ag = S.mat('aguja', lineal(236, 232, 226), metal=1.0, rug=0.16)
AG = vacio('aguja', None, tuple(q + Vector((0, -0.06, 0))))
with en(AG):
    revol('aguja', [(0.001, -1.55), (0.020, -1.2), (0.045, -0.4), (0.058, 0.0), (0.060, 0.26), (0.035, 0.34), (0.001, 0.36)], ag, col, pasos=20, ovalo=1.0)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.085, minor_radius=0.030, location=(0, 0, 0.40), rotation=(rad(90), 0, 0))
    bpy.context.object.scale = (0.7, 1.9, 1)
    bpy.context.object.data.materials.append(ag)
AG.rotation_euler = (0, rad(13), 0)
AG.location = q + Vector((-0.20, -0.06, -0.52))
# el punto de la i es un botón
bo = S.mat('boton', lineal(206, 50, 30), rug=0.25)
for _, x, z in suelto:
    v = vacio('boton', None, (x, FRENTE + 0.02, z + 0.08))
    with en(v):
        a = np.linspace(0, 2 * np.pi, 49)[None]
        pf = np.array([(0.001, -0.02), (0.15, -0.02), (0.18, -0.07), (0.235, -0.07), (0.255, -0.02), (0.24, 0.05)])
        malla('boton', np.dstack([pf[:, :1] * np.cos(a), pf[:, 1:] * np.ones_like(a), pf[:, :1] * np.sin(a)]), bo, col)
        for i, k in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
            esfera((i * 0.055, -0.022, k * 0.055), (0.026, 0.01, 0.026), S.mat('hoyo', lineal(60, 10, 14), rug=1), s=12)


def escena(f):
    w = 2 * math.pi * f / 48
    TI.rotation_euler[1] = rad(-13 + 1.2 * math.sin(w))
    AG.rotation_euler[1] = rad(13 + 3.5 * math.sin(w))


M.corre(escena, map(int, sys.argv[5].split(',')))

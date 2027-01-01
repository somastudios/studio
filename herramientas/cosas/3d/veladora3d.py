"""«Paciencia»: la veladora de Santa Paciencia. El cable del teléfono se sale de la etiqueta, baja del mostrador y escribe la palabra. veladora3d.py <fotos|capas> <escala> <muestras> <salida> f1,f2,…
0-47 la flama (se repite) · 100-: le soplan, se apaga y se vuelve a prender sola."""
import math
import os
import sys
import time

AQUI = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('SOMA_3D', os.path.join(AQUI, 'sale'))
sys.path.insert(0, os.path.join(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'), '..', '3d'))
sys.path.insert(0, AQUI)
sys.path.insert(0, os.path.join(AQUI, '..'))
import bpy
import numpy as np
from mathutils import Vector

import base
import cursiva
from muneco import TINTAS, en, revol, vacio
from npc import Gente
from papel import lineal, malla

MODO, MU, SAL = sys.argv[1], int(sys.argv[3]), sys.argv[4]
base.ESCALA = float(sys.argv[2])
ALTO = int(os.environ.get('ALTO', 1350))
S = base.Set('veladora', 1080, ALTO, MU, fondo=(0.34, 0.12, 0.24), luz_fondo=0.20, look='AgX - Punchy')
S.s.cycles.seed = 4
S.s.cycles.transmission_bounces = 8
S.s.cycles.transparent_max_bounces = 12
S.dir = os.environ['SOMA_3D']
G = Gente(S, 9)
r = np.random.default_rng(3)
col, rad = S.s.collection, math.radians
T_ = {k: lineal(*q) for k, q in TINTAS.items()}
DECO = os.path.join(AQUI, 'deco')
BORDE = -1.62
R, HV = 1.62, 6.15  # el vaso
CY = 0.25

# ── el vaso, la cera y la flama ──
vid = bpy.data.materials.new('vidrio')
b = vid.node_tree.nodes['Principled BSDF']
b.inputs['Base Color'].default_value = (1, 0.97, 0.95, 1)
b.inputs['Roughness'].default_value, b.inputs['IOR'].default_value, b.inputs['Transmission Weight'].default_value = 0.03, 1.45, 1.0
nt = vid.node_tree  # el vidrio deja pasar la luz de su propia flama
mx, tr, lp = nt.nodes.new('ShaderNodeMixShader'), nt.nodes.new('ShaderNodeBsdfTransparent'), nt.nodes.new('ShaderNodeLightPath')
tr.inputs['Color'].default_value = (1, 0.96, 0.92, 1)
nt.links.new(lp.outputs['Is Shadow Ray'], mx.inputs[0])
nt.links.new(b.outputs[0], mx.inputs[1])
nt.links.new(tr.outputs[0], mx.inputs[2])
nt.links.new(mx.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
V = vacio('veladora', None, (0, CY, 0))
with en(V):
    revol('vaso', [(0.001, 0), (R * 0.90, 0), (R * 0.97, 0.05), (R, 0.16), (R, HV - 0.08), (R - 0.02, HV), (R - 0.07, HV + 0.02), (R - 0.11, HV - 0.04), (R - 0.12, 0.34), (R - 0.20, 0.24), (0.001, 0.22)], vid, col, pasos=96)
    cera = S.mat('cera', lineal(206, 44, 30), rug=0.42)
    c_ = cera.node_tree.nodes['Principled BSDF']
    c_.inputs['Subsurface Weight'].default_value, c_.inputs['Subsurface Scale'].default_value = 0.85, 0.6
    c_.inputs['Subsurface Radius'].default_value = (1.0, 0.28, 0.12)
    ZC = 4.52
    revol('cera', [(0.001, 0.26), (R - 0.22, 0.28), (R - 0.14, 0.40), (R - 0.135, ZC + 0.10), (R - 0.22, ZC + 0.02), (0.8, ZC - 0.03), (0.3, ZC - 0.10), (0.001, ZC - 0.12)], cera, col, pasos=96)
    G.tubo([(0, 0, ZC - 0.14), (0.02, 0, ZC + 0.05), (0.05, -0.02, ZC + 0.24)], 0.032, S.mat('pabilo', lineal(36, 20, 18), rug=1), 8)
import bmesh
for o in [x for x in V.children_recursive if x.type == 'MESH']:  # todas las caras para afuera, o el vidrio se ve hueco
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
FL = vacio('flama', None, (0.05, CY - 0.02, 4.78))
mf = bpy.data.materials.new('flama')
nt = mf.node_tree
e, sale = nt.nodes.new('ShaderNodeEmission'), nt.nodes['Material Output']
tc, sep, ra = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeSeparateXYZ'), nt.nodes.new('ShaderNodeValToRGB')
nt.links.new(tc.outputs['Generated'], sep.inputs[0])
nt.links.new(sep.outputs['Z'], ra.inputs[0])
ra.color_ramp.elements[0].color, ra.color_ramp.elements[0].position = (1.0, 0.22, 0.03, 1), 0.02
ra.color_ramp.elements[1].color, ra.color_ramp.elements[1].position = (1.0, 0.36, 0.06, 1), 1.0
k = ra.color_ramp.elements.new(0.34)
k.color = (1.0, 0.80, 0.36, 1)
nt.links.new(ra.outputs[0], e.inputs['Color'])
e.inputs['Strength'].default_value = 26
nt.links.new(e.outputs[0], sale.inputs['Surface'])
with en(FL):
    FO = revol('flama', [(0.001, -0.02), (0.09, 0.02), (0.165, 0.14), (0.185, 0.28), (0.15, 0.46), (0.09, 0.66), (0.035, 0.86), (0.001, 0.98)], mf, col, pasos=32)
    FO.visible_shadow = False
LU = bpy.data.lights.new('luz-flama', 'POINT')
LU.energy, LU.color, LU.shadow_soft_size = 1700, lineal(255, 158, 62), 0.16
LUO = bpy.data.objects.new('luz-flama', LU)
col.objects.link(LUO)
LUO.location = (0.05, CY - 0.05, 5.25)

# ── la etiqueta, pegada por fuera ──
pa = S.textura(S.mat('etiqueta', (1, 1, 1), rug=0.72, relieve=(18, 0.05)), os.path.join(DECO, 'santa.png'))
hE, z0 = 4.22, 0.44
ang = hE * 1400 / 2000 / (R + 0.02)
a, v = np.meshgrid(np.linspace(-ang / 2, ang / 2, 60), np.linspace(0, 1, 30))
GIRO = -0.10
rr = R + 0.022
ETI = malla('etiqueta', np.dstack([rr * np.sin(a + GIRO), CY - rr * np.cos(a + GIRO), z0 + hE * (1 - v)]), pa, col)

# ── el cable: sale del teléfono, baja y escribe ──
cab = S.mat('cable', lineal(200, 34, 22), rug=0.26)
cab.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 0.6
AX, AY, Z0 = 1.02, 1.02, -3.05
p, sueltos, w_ = cursiva.palabra('Paciencia')
p = p * (AX, AY) + (-w_ * AX / 2 - 0.10, Z0)
Y_ = BORDE - 0.17
aa = GIRO + (0.5 + (900 - 700) / 1400 - 0.5) * ang
px_, pz_ = rr * math.sin(aa), z0 + hE * (1 - 940 / 2000)
C = [(px_, CY - rr * math.cos(aa) - 0.02, pz_)]
C += [(px_ + 0.10, CY - rr * math.cos(aa) - 0.18, pz_ - 0.12), (1.42, -1.06, 1.35), (1.86, -0.92, 0.42), (2.38, -0.78, 0.09), (3.1, -0.60, 0.085), (4.0, -0.82, 0.085), (4.42, -1.25, 0.10), (4.55, -1.66, -0.06), (4.62, -1.82, -0.55), (4.66, -1.80, -1.3)]
fin = [tuple(q) for q in p[::-1]]
C += [(fin[0][0] + 0.42, Y_, fin[0][1] + 0.55), (fin[0][0] + 0.16, Y_, fin[0][1] + 0.12)]


def tubo(pts, R0, mat, nombre, lados=14):
    """Un cable por muchos puntos, sin que se tuerza."""
    P = np.array(pts, float)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    n = int(d[-1] / 0.045)
    t = np.linspace(0, d[-1], n)
    P = np.c_[[np.interp(t, d, P[:, k]) for k in range(3)]].T
    for _ in range(3):
        P[1:-1] = P[1:-1] * 0.5 + (P[:-2] + P[2:]) * 0.25
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None]
    u = np.cross(T, np.array((0.02, 1, 0.03)))
    u /= np.linalg.norm(u, axis=1)[:, None]
    w = np.cross(T, u)
    a = np.linspace(0, 2 * np.pi, lados + 1)
    M = P[:, None] + R0 * (u[:, None] * np.cos(a)[None, :, None] + w[:, None] * np.sin(a)[None, :, None])
    return malla(nombre, M, mat, col)


X3 = [tuple(q) for q in cursiva.suave(np.array(C)[:, :2], 10)]
Zs = cursiva.suave(np.c_[np.array(C)[:, 2], np.array(C)[:, 2]], 10)[:, 0]
parte1 = np.c_[np.array(X3), Zs]
# al cruzarse, lo que pasa después va un poquito adelante
n_ = len(fin)
parte2 = np.array([(q[0], Y_ - 0.055 * (1 + math.sin(i * 0.035)) * 0.5, q[1]) for i, q in enumerate(fin)])
CAB = tubo(np.r_[parte1, parte2], 0.088, cab, 'cable')
chin = S.mat('chinche', lineal(232, 166, 54), metal=0.9, rug=0.24)
for q, x, y in sueltos:  # los puntos de las «íes»: dos chinches
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.17, location=(x * AX - w_ * AX / 2 - 0.10, Y_ + 0.10, Z0 + y * AY + 0.06), segments=32, ring_count=18, scale=(1, 0.5, 1))
    bpy.context.object.data.materials.append(chin)
    bpy.context.object.name = 'punto'

# ── el mismo mostrador ──
mad = S.mat('mad', lineal(34, 104, 88), rug=0.38, relieve=(2.4, 0.10, (0.25, 5, 5)))
S.caja('barra', (60, 9, 0.42), (0, BORDE + 4.44, -0.21), mad, radio=0.07)
fr = S.mat('frente', lineal(26, 80, 68), rug=0.6, relieve=(3, 0.10, (5, 5, 0.25)))
for k in range(34):
    S.caja('tabla', (1.16, 0.3, 7), (-20 + k * 1.2, BORDE + 0.42, -3.95), fr, radio=0.05, pasos=3)
malla('pared', np.array([[(-40, 6.2, 24), (40, 6.2, 24)], [(-40, 6.2, -24), (40, 6.2, -24)]], float), S.mat('muro', lineal(92, 30, 74), rug=0.95, relieve=(2.4, 0.16)), col)
S.luz('key', (-8, -22, 15), (0, 0, 0.0), 3.4, 1700, lineal(255, 222, 190), abre=44)
S.luz('relleno', (10, -22, 4), (0, 0, 0), 8, 420, lineal(226, 170, 232))
S.camara((-0.6, -44, 9.4), (0.0, 0, 1.25), float(os.environ.get('LENTE', 116)))
for o in bpy.data.objects:
    o.pass_index = 0
for o in [CAB, ETI, FO] + [x for x in V.children_recursive] + [o for o in bpy.data.objects if o.name.startswith('punto')]:
    o.pass_index = 1


def escena(f):
    w = 2 * math.pi * f / 48
    viva = 1.0
    if f >= 100:  # le soplan: se acuesta, se apaga… y se vuelve a prender
        g = f - 100
        viva = max(0.0, 1 - g / 4) if g < 20 else min(1.0, 0.25 * (g - 20)) * (1 + 0.5 * math.exp(-(g - 20) / 3))
    sop = math.exp(-((f - 102) / 2.2) ** 2) if f >= 100 else 0
    FL.scale = ((1 + 0.06 * math.sin(w * 4)) * max(viva, 0.001), (1 + 0.05 * math.sin(w * 3)) * max(viva, 0.001), (1 + 0.10 * math.sin(w * 3 + 0.6)) * max(viva, 0.001))
    FL.rotation_euler = (0, rad(4 * math.sin(w * 2) + 62 * sop), 0)
    FO.hide_render = viva < 0.03
    LU.energy = 1700 * viva * (1 + 0.10 * math.sin(w * 5) + 0.06 * math.sin(w * 8 + 1))


i = S.s.render.image_settings
if MODO == 'capas':
    vl = S.s.view_layers[0]
    vl.use_pass_diffuse_color = vl.use_pass_normal = vl.use_pass_z = vl.use_pass_object_index = vl.use_pass_emit = True
for f in map(int, sys.argv[5].split(',')):
    t0 = time.time()
    escena(f)
    n = os.path.join(S.dir, f'{SAL}-{f:03d}')
    if MODO == 'capas':
        i.media_type = 'MULTI_LAYER_IMAGE'
        i.file_format, i.color_depth, i.exr_codec = 'OPEN_EXR_MULTILAYER', '16', 'DWAB'
        S._render(n + '.exr', MU)
        i.media_type = 'IMAGE'
        i.file_format, i.color_depth = 'PNG', '8'
        bpy.data.images['Render Result'].save_render(n + '.png', scene=S.s)
    else:
        S._render(n + '.png', MU)
    print('cuadro', f, round(time.time() - t0, 1), 's', flush=True)

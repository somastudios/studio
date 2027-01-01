"""«Sueño»: cinco almohadas y el gato. El único que duerme en esta tienda. siesta3d.py <fotos|capas> <escala> <muestras> <salida> f1,f2,… [alto]"""
import math
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('SOMA_3D', os.path.join(AQUI, 'sale'))
sys.path.insert(0, os.path.join(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'), '..', '3d'))
sys.path.insert(0, AQUI)
import bpy
import numpy as np
from mathutils import Matrix, Vector

import base
from muneco import TINTAS, en, vacio
from npc import Gente
from papel import campo, lineal, malla

MODO, MU, SAL = sys.argv[1], int(sys.argv[3]), sys.argv[4]
base.ESCALA = float(sys.argv[2])
ALTO = int(sys.argv[6]) if len(sys.argv) > 6 else 1350
S = base.Set('siesta', 1080, ALTO, MU, fondo=(0.52, 0.30, 0.66), luz_fondo=0.42, look='AgX - Medium High Contrast')
S.s.cycles.seed = 2
S.dir = os.environ['SOMA_3D']
G = Gente(S, 3)
r = np.random.default_rng(7)
col, rad = S.s.collection, math.radians
T_ = {k: lineal(*q) for k, q in TINTAS.items()}

# ── la tela ──
cuti = S.textura(S.mat('cuti', (1, 1, 1), rug=0.92, relieve=(46, 0.10)), os.path.join(AQUI, 'deco', 'cuti.png'))
b = cuti.node_tree.nodes['Principled BSDF']
b.inputs['Sheen Weight'].default_value, b.inputs['Sheen Roughness'].default_value = 0.35, 0.5
cordon = S.mat('cordon', lineal(184, 30, 16), rug=0.8, relieve=(40, 0.3))
LET, x = {}, 0.0
PAL = 'Sueno'
K = 2.30
ante = None
for i, ch in enumerate(PAL):
    D = np.load(os.path.join(AQUI, 'tela', ch + '.npz'))
    V, C, X0, orl = D['v'], D['c'], D['plano'], D['orillas']
    g = rad((-2.5, 1.5, -1.0, 1.0, 2.5)[i])
    cx, z0 = (V[:, 0].min() + V[:, 0].max()) / 2, V[:, 2].min()
    W = (V - (cx, 0, z0)) * K
    W = W @ np.array(Matrix.Rotation(g, 3, 'Y')).T
    W[:, 2] -= W[:, 2].min() - 0.0
    if ante is not None:  # se juntan hasta tocarse, a la altura que sea
        dist = []
        for z in np.arange(0.1, 2.7, 0.1):
            a, c = ante[np.abs(ante[:, 2] - z) < 0.07], W[np.abs(W[:, 2] - z) < 0.07]
            if len(a) and len(c):
                dist.append(c[:, 0].min() - a[:, 0].max())
        W[:, 0] -= min(dist) + 0.10
    ante = W
    LET[ch] = [W, C, X0, orl, i]
izq, der = min(v[0][:, 0].min() for v in LET.values()), max(v[0][:, 0].max() for v in LET.values())
OBJ = {}
for ch, (W, C, X0, orl, i) in LET.items():
    W[:, 0] -= (izq + der) / 2
    me = bpy.data.meshes.new(ch)
    me.from_pydata(W.tolist(), [], C.tolist())
    uv = me.uv_layers.new()
    idx = np.zeros(len(me.loops), int)
    me.loops.foreach_get('vertex_index', idx)
    uv.data.foreach_set('uv', (np.c_[X0[idx, 0], X0[idx, 2]] / 1.62 + (i * 0.37, 0)).astype(np.float32).ravel())
    me.polygons.foreach_set('use_smooth', [True] * len(C))
    me.materials.append(cuti)
    o = bpy.data.objects.new('alm-' + ch, me)
    col.objects.link(o)
    m = o.modifiers.new('s', 'SUBSURF')
    m.levels = m.render_levels = 1
    k = 0
    L = [o]
    for n in orl:  # el vivo: el cordón rojo de la costura
        p = W[k:k + n][::3]
        p = np.r_[p, p[:1]]
        t, _ = G.tubo([tuple(q) for q in p], 0.040, cordon, 8)
        L.append(t)
        k += n
    OBJ[ch] = L
print('ancho', round(der - izq, 2), 'alto', round(max(v[0][:, 2].max() for v in LET.values()), 2), flush=True)

# ── el gato ──
WN = LET['n'][0]
XN, ZN = (WN[:, 0].min() + WN[:, 0].max()) / 2 + 0.10, WN[:, 2].max()
GK = 0.90


def elipse(c, q, giro=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=c, rotation=tuple(map(rad, giro)), segments=40, ring_count=24, scale=q)
    return bpy.context.object


def capsula(a, c, r0, r1, n=9):
    a, c = Vector(a), Vector(c)
    return [elipse(a.lerp(c, t), (r0 + (r1 - r0) * t,) * 3) for t in np.linspace(0, 1, n)]


def funde(objs, nombre, voxel=0.032, suave=26):
    """Junta las bolas en un solo cuerpo."""
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    m = o.modifiers.new('r', 'REMESH')
    m.mode, m.voxel_size, m.use_smooth_shade = 'VOXEL', voxel, True
    m = o.modifiers.new('s', 'SMOOTH')
    m.factor, m.iterations = 0.5, suave
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    o = bpy.data.objects.new(nombre, me)
    col.objects.link(o)
    return o


NARIZ = np.array((-1.40, -0.62, 0.10))
cuerpo = [elipse((0.14, 0.0, 0.43), (1.10, 0.50, 0.475)), elipse((0.78, -0.04, 0.42), (0.55, 0.52, 0.49)), elipse((-0.46, -0.02, 0.385), (0.62, 0.485, 0.435)), elipse((-0.92, -0.12, 0.30), (0.36, 0.34, 0.31))]
cuerpo += [elipse((-1.24, -0.24, 0.24), (0.43, 0.38, 0.34), (0, -10, 0)), elipse((-1.33, -0.52, 0.12), (0.20, 0.15, 0.125)), elipse((-1.02, -0.45, 0.14), (0.16, 0.12, 0.13)), elipse((-1.50, -0.42, 0.16), (0.15, 0.12, 0.13))]
cuerpo += capsula((-0.72, -0.34, 0.24), (-0.76, -0.60, -0.10), 0.16, 0.135) + capsula((-0.76, -0.60, -0.10), (-0.80, -0.66, -0.62), 0.135, 0.15)
cuerpo += capsula((-1.0, -0.30, 0.02), (-1.62, -0.44, -0.05), 0.14, 0.145) + capsula((0.98, -0.44, 0.16), (0.44, -0.60, 0.05), 0.20, 0.15)
for s, x in ((-1, -1.50), (1, -1.02)):  # orejas
    for t in np.linspace(0, 1, 10):
        cuerpo.append(elipse((x + s * 0.05 * t, -0.20 + 0.02 * t, 0.44 + 0.30 * t), (0.150 * (1 - t) + 0.014, 0.065 * (1 - t) + 0.012, 0.05), (0, s * 8, 0)))
CUE = funde(cuerpo, 'gato')
t = np.linspace(0, 1, 46)
cola = np.array([(1.20, 0.10, 0.34), (1.52, -0.10, 0.20), (1.62, -0.42, -0.26), (1.52, -0.52, -0.86), (1.50, -0.52, -1.30), (1.72, -0.54, -1.56)])
T = np.linspace(0, 1, len(cola))
cu = np.c_[[np.interp(t, T, cola[:, k]) for k in range(3)]].T
for _ in range(14):
    cu[1:-1] = cu[1:-1] * 0.5 + (cu[:-2] + cu[2:]) * 0.25
COLA = funde([elipse(tuple(p), (0.125 - 0.035 * q,) * 3) for p, q in zip(cu, t)], 'cola', 0.03, 4)
negro = S.mat('gato', lineal(26, 12, 22), rug=0.7)
pelo = bpy.data.materials.new('pelo')
nt = pelo.node_tree
h = nt.nodes.new('ShaderNodeBsdfHairPrincipled')
h.model, h.parametrization = 'CHIANG', 'MELANIN'
for n, v in (('Melanin', 0.90), ('Melanin Redness', 0.55), ('Roughness', 0.34), ('Radial Roughness', 0.42), ('Random Color', 0.25), ('Random Roughness', 0.2)):
    h.inputs[n].default_value = v
nt.links.new(h.outputs[0], nt.nodes['Material Output'].inputs['Surface'])


def peina(o, N, largo, grueso=0.0068, desde=None):
    """Le pone pelo: nace en la piel y se peina de la nariz a la cola."""
    me = o.data
    me.calc_loop_triangles()
    tri = np.zeros(len(me.loop_triangles) * 3, int)
    me.loop_triangles.foreach_get('vertices', tri)
    tri = tri.reshape(-1, 3)
    v = np.zeros(len(me.vertices) * 3)
    me.vertices.foreach_get('co', v)
    v = v.reshape(-1, 3)
    nv = np.zeros(len(me.vertices) * 3)
    me.vertices.foreach_get('normal', nv)
    nv = nv.reshape(-1, 3)
    a = np.linalg.norm(np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]]), axis=1)
    f = r.choice(len(tri), N, p=a / a.sum())
    w = r.dirichlet((1, 1, 1), N)
    p = (v[tri[f]] * w[..., None]).sum(1)
    n = (nv[tri[f]] * w[..., None]).sum(1)
    n /= np.linalg.norm(n, axis=1)[:, None]
    flu = desde(p) if desde else p - NARIZ
    flu = flu / (np.linalg.norm(flu, axis=1)[:, None] + 1e-6)
    flu = flu - n * (flu * n).sum(1)[:, None]
    flu /= np.linalg.norm(flu, axis=1)[:, None] + 1e-6
    me_ = np.sin(p[:, 0] * 7 + p[:, 2] * 5)[:, None] * 0.10 * np.cross(n, flu)  # mechones
    L = largo(p) * r.uniform(0.7, 1.15, N)
    ru = r.normal(size=(N, 3)) * 0.13
    P = np.zeros((N, 5, 3))
    P[:, 0] = p - n * 0.01
    for k in range(1, 5):
        q = k / 4
        d = n * (0.62 - 0.52 * q) + flu * (0.52 + 0.45 * q) + ru * q + me_ + np.array((0, 0, -0.14)) * q
        P[:, k] = P[:, k - 1] + d / np.linalg.norm(d, axis=1)[:, None] * (L / 4)[:, None]
    hc = bpy.data.hair_curves.new('pelo')
    hc.add_curves([5] * N)
    hc.attributes['position'].data.foreach_set('vector', P.astype(np.float32).ravel())
    ra = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT')
    ra.data.foreach_set('value', np.tile(np.array([1, 0.9, 0.7, 0.42, 0.08]) * grueso, N).astype(np.float32))
    hc.materials.append(pelo)
    q = bpy.data.objects.new('pelo-' + o.name, hc)
    col.objects.link(q)
    return q


cabeza = lambda p: np.linalg.norm(p - np.array((-1.26, -0.34, 0.22)), axis=1)
largo = lambda p: np.where(cabeza(p) < 0.55, 0.055 + 0.05 * np.clip(cabeza(p) / 0.55, 0, 1), 0.125) * np.where(p[:, 2] < -0.05, 0.62, 1)
for o in (CUE, COLA):
    o.data.materials.clear()
    o.data.materials.append(negro)
P1 = peina(CUE, int(os.environ.get('PELOS', 90000)), largo)
P2 = peina(COLA, int(os.environ.get('PELOS', 90000)) // 5, lambda p: np.full(len(p), 0.12), desde=lambda p: np.c_[np.full(len(p), 0.15), np.zeros(len(p)), np.full(len(p), -1.0)])
rosa = S.mat('nariz', lineal(214, 120, 112), rug=0.45)
EXT = [elipse((-1.345, -0.685, 0.155), (0.040, 0.022, 0.028))]
EXT[0].data.materials.append(rosa)
big = S.mat('bigote', lineal(250, 236, 214), rug=0.4)
for s in (-1, 1):
    for k in range(4):
        a = Vector((-1.345 + s * 0.11, -0.64, 0.10 - 0.012 * k))
        q, _ = G.tubo([a, a + Vector((s * 0.22, -0.10, 0.03 - 0.045 * k)), a + Vector((s * 0.48, -0.12, -0.03 - 0.085 * k))], 0.0042, big, 5)
        EXT.append(q)
# los ojos cerrados: una rayita
parp = S.mat('parpado', lineal(120, 74, 66), rug=0.5)
for s in (-1, 1):
    c = Vector((-1.285 + s * 0.175, -0.605, 0.285))
    q, _ = G.tubo([c + Vector((-0.075, 0.02, 0.018)), c + Vector((0, -0.012, -0.022)), c + Vector((0.075, 0.02, 0.018))], 0.011, parp, 8)
    EXT.append(q)
# y un ojo que se abre cuando suena el celular
iris = S.brilla('iris', lineal(255, 190, 40), 0.9)
c = Vector((-1.285 + 0.175, -0.600, 0.285))
OJO = [elipse(tuple(c), (0.088, 0.034, 0.070), (0, 6, 0)), elipse(tuple(c + Vector((-0.004, -0.030, 0.0))), (0.017, 0.012, 0.056)), elipse(tuple(c + Vector((-0.028, -0.040, 0.026))), (0.013, 0.007, 0.013))]
for o, m in zip(OJO, (iris, S.mat('pupila', (0.004, 0.002, 0.003), rug=0.15), S.brilla('chispa', (1, 1, 1), 3))):
    o.data.materials.append(m)
CERR = EXT[-1]
GATO = vacio('gato-e', None, (XN, 0.02, ZN - 0.10))
GATO.scale = (GK,) * 3
for o in [CUE, COLA, P1, P2] + EXT + OJO:
    o.parent = GATO

# ── el lugar ──
muro = S.mat('muro', lineal(232, 142, 92), rug=0.95, relieve=(3.2, 0.14))
pin = S.mat('pintura', T_['BOTELLA'], rug=0.42, relieve=(2.4, 0.10, (0.25, 5, 5)))
S.caja('pared', (60, 0.4, 40), (0, 3.0, 0), muro, radio=0.0, pasos=1) if False else malla('pared', np.array([[(-30, 2.6, 20), (30, 2.6, 20)], [(-30, 2.6, -20), (30, 2.6, -20)]], float), muro, col)
S.caja('repisa', (40, 4.2, 0.42), (0, 0.75, -0.22), pin, radio=0.06, pasos=4)
# la ventana por donde entra el sol
ven = S.mat('ventana', (0.02, 0.01, 0.01), rug=1)
VE = vacio('ventana')
with en(VE):
    for x, z, w, h_ in ((-36.2, 0, 60, 90), (36.2, 0, 60, 90), (0, 35.6, 20, 60), (0, -35.6, 20, 60), (0, 0.0, 0.42, 14), (0, 0.9, 16, 0.42)):
        bpy.ops.mesh.primitive_plane_add(size=1, location=(x, 0, z), rotation=(rad(90), 0, 0), scale=(w, h_, 1))
        bpy.context.object.scale = (w, h_, 1)
        bpy.context.object.data.materials.append(ven)
D_ = Vector((0.44, 0.80, -0.42)).normalized()
VE.location = Vector((0.1, 0, 4.2)) - D_ * 30
VE.rotation_euler = D_.to_track_quat('Y', 'Z').to_euler()
for o in VE.children_recursive:
    o.visible_camera = False
so = bpy.data.lights.new('sol', 'SUN')
so.energy, so.angle, so.color = 6.2, rad(0.75), lineal(255, 214, 150)
o = bpy.data.objects.new('sol', so)
o.rotation_euler = D_.to_track_quat('-Z', 'Y').to_euler()
col.objects.link(o)
S.luz('cielo', (-12, -22, 14), (0, 0, 2.4), 14, 2600, lineal(214, 150, 226))
CAM = os.environ.get('CAM', 'todo')
if CAM == 'todo':
    S.camara((-1.6, -44, 8.6), (0.0, 0, 4.9), 75)
else:  # de cerquita, con el gato
    S.camara((XN - 3.0, -30, 6.0), (XN - 0.75, 0, 2.55), 118, enfoque=(XN, -0.8, 3), f=4)

for o in bpy.data.objects:
    o.pass_index = 0
for ch, L in OBJ.items():
    for o in L:
        o.pass_index = 1
for o in [CUE, COLA, P1, P2] + EXT + OJO:
    o.pass_index = 2


def escena(f):
    w = 2 * math.pi * f / 48
    for i, (ch, L) in enumerate(OBJ.items()):  # respiran
        b_ = math.sin(w - 0.35 * i)
        for o in L:
            o.scale = (1 + 0.004 * b_, 1 + 0.05 * b_, 1 + 0.010 * b_)
    b_ = math.sin(w - 1.05)
    GATO.location.z = ZN - 0.10 + 0.028 * b_
    GATO.scale = (GK, GK * (1 + 0.02 * b_), GK * (1 + 0.022 * b_))
    ab = max(0.0, min(1.0, (f - 100) / 2)) if f < 124 else max(0.0, 1 - (f - 124) / 3)  # 100: suena y abre un ojo
    for k, o in enumerate(OJO):
        o.hide_render = ab < 0.2
        o.scale.z = 1  # se abre por arriba y por abajo
    OJO[0].scale = (1, 1, max(0.15, ab))
    OJO[1].scale = (1, 1, max(0.15, ab))
    CERR.hide_render = ab >= 0.2


if MODO == 'capas':
    vl = S.s.view_layers[0]
    vl.use_pass_diffuse_color = vl.use_pass_normal = vl.use_pass_z = vl.use_pass_object_index = vl.use_pass_emit = True
    i = S.s.render.image_settings
    i.media_type = 'MULTI_LAYER_IMAGE'
    i.file_format, i.color_depth, i.exr_codec = 'OPEN_EXR_MULTILAYER', '16', 'DWAB'
import time
for f in map(int, sys.argv[5].split(',')):
    t0 = time.time()
    escena(f)
    S._render(os.path.join(S.dir, f'{SAL}-{f:03d}.' + ('exr' if MODO == 'capas' else 'png')), MU)
    if MODO == 'capas':  # la misma foto, ya con su color, para no adivinarlo después
        i.media_type = 'IMAGE'
        i.file_format, i.color_depth = 'PNG', '8'
        bpy.data.images['Render Result'].save_render(os.path.join(S.dir, f'{SAL}-{f:03d}.png'), scene=S.s)
        i.media_type = 'MULTI_LAYER_IMAGE'
        i.file_format, i.color_depth, i.exr_codec = 'OPEN_EXR_MULTILAYER', '16', 'DWAB'
    print('cuadro', f, round(time.time() - t0, 1), 's', flush=True)

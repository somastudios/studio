"""El celular del señor: funda de peltre, guantes y zapatos. celular3d.py <cuerpo|fondo|foto> <escala> <muestras> [pantalla.png]
12 cuadros: 0-5 esperando (golpea el piso con el pie), 6-11 sonando."""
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
from npc import Gente, H
from papel import campo, lineal, malla, papel

QUE = sys.argv[1]
base.ESCALA = float(sys.argv[2])
MU = int(sys.argv[3])
ANCHO, ALTO = (1240, 1920) if QUE == 'cuerpo' else (1080, 1920) if QUE == 'foto' else (3700, 3000)
S = base.Set('celular', ANCHO, ALTO, MU, fondo=(0.34, 0.12, 0.24), luz_fondo=0.34, look='AgX - Medium High Contrast')
S.s.cycles.seed = 4
S.dir = os.environ['SOMA_3D']
G = Gente(S, 9)
r = np.random.default_rng(3)
col = S.s.collection
rad = math.radians
T_ = {k: lineal(*q) for k, q in TINTAS.items()}


def redondo(w, h, R, n=9):
    p = []
    for cx, cz, g in ((w / 2 - R, h / 2 - R, 0), (-w / 2 + R, h / 2 - R, 90), (-w / 2 + R, -h / 2 + R, 180), (w / 2 - R, -h / 2 + R, 270)):
        p += [(cx + R * math.cos(rad(g + t)), cz + R * math.sin(rad(g + t))) for t in np.linspace(0, 90, n)]
    return p


PW, PH, Z0 = 3.0, 3.0 * 844 / 390, 0.98
CZ = Z0 + 0.20 + PH / 2
TODO = vacio('todo')
pel = S.textura(S.mat('peltre', (1, 1, 1), rug=0.25), os.path.join(AQUI, 'deco', 'peltre.png'))
lat = S.mat('laton', lineal(232, 166, 54), rug=0.35, relieve=(20, 0.05))
vid = S.mat('vidrio', lineal(30, 10, 28), rug=0.12)
guante = S.mat('guante', lineal(255, 248, 234), rug=0.75, relieve=(9, 0.10))
hule = S.mat('hule', lineal(52, 20, 50), rug=0.45)
rojo = S.mat('zap', T_['BERM'], rug=0.28)
suela = S.mat('suela', T_['PAPEL'], rug=0.7)


def placa(w, h, R, grueso, y, m, bisel=0.05):
    o = G.hoja(redondo(w, h, R), 'placa', m, grueso, (0, y, CZ))
    b = o.modifiers.new('b', 'BEVEL')
    b.width, b.segments, b.limit_method = bisel, 3, 'ANGLE'
    return o


with en(TODO):
    placa(PW + 0.66, PH + 0.66, 0.72, 0.56, 0.06, pel, 0.14)
    placa(PW + 0.38, PH + 0.38, 0.60, 0.50, -0.04, lat, 0.04)
    placa(PW + 0.28, PH + 0.28, 0.55, 0.50, -0.07, vid, 0.03)
    for s, z, h in ((1, CZ + 1.35, 0.95), (-1, CZ + 1.75, 0.55), (-1, CZ + 0.98, 0.55)):
        S.caja('boton', (0.12, 0.20, h), (s * (PW / 2 + 0.36), 0.02, z), lat, radio=0.05, pasos=3)
    for s in (-1, 1):  # los remaches de la funda
        for z in (CZ - PH / 2 - 0.02, CZ + PH / 2 + 0.02):
            pass
    # el cargador, con su cinta
    S.caja('clavija', (0.42, 0.20, 0.30), (0, 0.0, Z0 - 0.24), suela, radio=0.06, pasos=3)
    G.tubo([(0, 0, Z0 - 0.38), (0.02, 0.05, 0.42), (0.30, 0.30, 0.10), (1.1, 0.35, 0.07), (1.9, 0.9, 0.07), (2.35, 2.4, 0.07), (2.45, 5.2, 0.07)], 0.052, suela, 10)
    S.caja('cinta-c', (0.30, 0.16, 0.16), (1.5, 0.58, 0.08), S.mat('cin', lineal(236, 206, 130), rug=0.5), radio=0.03, pasos=2, giro=(0, 0, 32))


def zapato(s):
    """Zapatote redondo, con suela, lengüeta y agujetas."""
    v = vacio('zapato', None, (s * 0.72, 0.10, 0.0))
    with en(v):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(s * 0.10, -0.42, 0.30), segments=40, ring_count=20, scale=(0.37, 0.50, 0.28))
        bpy.context.object.data.materials.append(rojo)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(s * 0.02, 0.06, 0.36), segments=40, ring_count=20, scale=(0.27, 0.34, 0.30))
        bpy.context.object.data.materials.append(rojo)
        bpy.ops.object.select_all(action='DESELECT')
        for x, y, a, b in ((s * 0.10, -0.42, 0.42, 0.54), (s * 0.02, 0.06, 0.31, 0.38)):
            bpy.ops.mesh.primitive_cylinder_add(radius=1, depth=0.14, location=(x, y, 0.07), vertices=40)
            o = bpy.context.object
            o.scale = (a, b, 1)
            o.data.materials.append(suela)
            q = o.modifiers.new('b', 'BEVEL')
            q.width, q.segments = 0.05, 3
        bpy.ops.mesh.primitive_torus_add(major_radius=0.17, minor_radius=0.055, location=(0, 0.06, 0.62))
        bpy.context.object.data.materials.append(suela)
        for i in range(3):
            G.tubo([(s * 0.05 - 0.15, -0.16 - i * 0.14, 0.565 - i * 0.045), (s * 0.05, -0.20 - i * 0.14, 0.60 - i * 0.045), (s * 0.05 + 0.15, -0.16 - i * 0.14, 0.565 - i * 0.045)], 0.030, suela, 8)
        for q in (-1, 1):
            G.tubo([(s * 0.05, -0.20, 0.62), (s * 0.05 + q * 0.16, -0.30, 0.74), (s * 0.05 + q * 0.26, -0.24, 0.62), (s * 0.05, -0.20, 0.61)], 0.024, suela, 8)
    return v


def mano(s, abierta):
    """Guante de caricatura: cuatro dedos y su puño."""
    v = vacio('mano')
    with en(v):
        for p, e in (((0, 0, 0.26), (0.26, 0.17, 0.27)),):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=p, segments=32, ring_count=16, scale=e)
            bpy.context.object.data.materials.append(guante)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.155, minor_radius=0.075, location=(0, 0, 0.02))
        bpy.context.object.data.materials.append(guante)
        for i, a in enumerate((-24, 0, 24) if abierta else (-12, 0, 12)):
            d = Vector((math.sin(rad(a)), 0, math.cos(rad(a))))
            L = 0.34 if abierta else 0.16
            b = Vector((math.sin(rad(a)) * 0.16, -0.02, 0.40))
            G.tubo([b, b + d * L * 0.5, b + d * L], 0.098, guante, 14)
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.098, location=b + d * L, segments=18, ring_count=10)
            bpy.context.object.data.materials.append(guante)
        b = Vector((-s * 0.18, -0.03, 0.18))
        d = Vector((-s * 0.85, 0, 0.5)).normalized()
        G.tubo([b, b + d * 0.14, b + d * 0.27], 0.092, guante, 14)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.092, location=b + d * 0.27, segments=18, ring_count=10)
        bpy.context.object.data.materials.append(guante)
        for i in (-1, 0, 1):  # las tres rayitas del guante
            G.tubo([(i * 0.075, -0.165, 0.16), (i * 0.085, -0.178, 0.26), (i * 0.090, -0.160, 0.35)], 0.012, hule, 6)
    return v


PIE = {s: zapato(s) for s in (-1, 1)}
MA = {(s, a): mano(s, a) for s in (-1, 1) for a in (False, True)}
LARGO = {}


def liga(n, pts, R=0.095):
    """Brazos y piernas de hule: cada cuadro se vuelven a trazar."""
    if n in LARGO:
        bpy.data.objects.remove(LARGO[n], do_unlink=True)
    LARGO[n], _ = G.tubo(pts, R, hule, 14)
    LARGO[n].pass_index = 7


def pose(f):
    suena, g = f >= 6, f % 6
    w = 2 * math.pi * g / 6
    for s in (-1, 1):
        sube = 0
        if s == 1 and not suena:
            sube = (0, 0.5, 1, 1, 0.35, 0)[g]
        if suena:
            sube = 0.9 if (g % 2 == 0) == (s > 0) else 0
        PIE[s].rotation_euler = (rad(-20 * sube), 0, rad(s * 15))
        PIE[s].location = (s * 0.74, 0.16, 0.30 * sube if suena else 0.0)
        liga(f'pierna{s}', [(s * 0.62, 0.05, Z0 + 0.05), (s * (0.66 + 0.10 * sube), 0.0, 0.84), (s * 0.74, 0.16, 0.60 + (0.30 * sube if suena else 0.02))], 0.105)
        for a in (False, True):
            m = MA[(s, a)]
            for o in m.children_recursive:
                o.hide_render = a != (suena or s < 0)
        H0 = Vector((s * (PW / 2 + 0.30), 0.04, CZ - 0.55))
        if suena:  # brazos al aire
            t = math.sin(w + (0 if s > 0 else 2.4))
            M1, M2 = Vector((s * 2.42, -0.10, CZ - 0.70 + 0.1 * t)), Vector((s * (2.30 + 0.22 * t), -0.30, CZ + 1.05))
            g_ = s * 10 + 20 * t
        elif s > 0:  # en la cintura
            M1, M2 = Vector((s * 2.52, 0.0, CZ - 1.15)), Vector((s * 1.98, -0.38, CZ - 2.18))
            g_ = -132
        else:  # «¿ya?»
            t = math.sin(w)
            M1, M2 = Vector((s * 2.40, -0.1, CZ - 1.25)), Vector((s * (2.36 + 0.05 * t), -0.42, CZ - 0.10 + 0.05 * t))
            g_ = s * 16 + 7 * t
        liga(f'brazo{s}', [H0, H0.lerp(M1, 0.55) + Vector((0, 0, 0.05)), M1, M1.lerp(M2, 0.55) + Vector((s * 0.10, 0, 0)), M2])
        m = MA[(s, suena or s < 0)]
        m.location, m.rotation_euler = M2, (rad(8), rad(g_), 0)


if QUE == 'foto':  # con algo en la pantalla
    m = bpy.data.materials.new('pantalla')
    nt = m.node_tree
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(sys.argv[4])
    b = nt.nodes['Principled BSDF']
    nt.links.new(t.outputs[0], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value, b.inputs['Base Color'].default_value = 1.0, (0, 0, 0, 1)
    G.hoja(redondo(PW, PH, 0.40), 'pantalla', m, 0.02, (0, -0.335, CZ))
for o in bpy.data.objects:
    o.pass_index = 7
# la barra y la pared
if QUE != 'cuerpo':
    mad = S.mat('mad', lineal(34, 104, 88), rug=0.38, relieve=(2.4, 0.10, (0.25, 5, 5)))
    S.caja('barra', (60, 9, 0.5), (0, 2.6, -0.25), mad, radio=0.08)
    # una taza, y ya
    def rev(n, perfil, m, x, y, z=0, k=1):
        from muneco import revol
        o = revol(n, perfil, m, col)
        o.location, o.scale = (x, y, z), (k, k, k)
        return o
    rev('taza', [(0.02, 0.0), (0.46, 0.0), (0.52, 0.06), (0.56, 0.95), (0.60, 1.0), (0.55, 1.02), (0.50, 0.95), (0.48, 0.80), (0.001, 0.80)], pel, -5.6, 0.2, k=1.05)
    rev('cafe', [(0.001, 0.83), (0.50, 0.83)], S.mat('cafe', lineal(58, 22, 18), rug=0.15), -5.6, 0.2, k=1.05)
    G.tubo([(-6.17, 0.1, 0.86), (-6.53, 0.0, 0.80), (-6.57, 0.0, 0.42), (-6.17, 0.1, 0.28)], 0.085, pel, 14)
    malla('pared', np.array([[(-40, 5.2, 24), (40, 5.2, 24)], [(-40, 5.2, -24), (40, 5.2, -24)]], float), S.mat('muro', lineal(92, 30, 74), rug=0.95, relieve=(2.4, 0.16)), col)
S.luz('key', (-8, -24, 17), (0, 0, 3.8), 3.2, 3000, lineal(255, 226, 186), abre=70)
S.luz('relleno', (10, -22, 4), (0, 0, 3.5), 8, 760, lineal(226, 170, 232))
S.luz('filo', (8, 3.0, 11), (0, 0, 4.5), 1.4, 1500, lineal(255, 206, 130))
S.luz('filo2', (-8, 3.0, 8), (0, 0, 4.0), 1.4, 1100, lineal(255, 150, 130))
S.camara((0, -60, 4.15), (0, 0, 4.15), 216 * 1920 / max(ANCHO, ALTO))
S.s.render.film_transparent = QUE == 'cuerpo'
i = S.s.render.image_settings
i.media_type = 'IMAGE'
i.file_format, i.color_mode, i.color_depth = 'PNG', 'RGBA', '8'
if QUE == 'fondo':
    pose(0)
    pisa = {o for v in PIE.values() for o in v.children_recursive} | {LARGO['pierna1'], LARGO['pierna-1']}
    for o in bpy.data.objects:
        if o.pass_index == 7 and o.type == 'MESH':
            o.visible_camera = False
            o.visible_shadow = o in pisa
    S._render(os.path.join(S.dir, 'cel-fondo.png'), MU)
elif QUE == 'foto':
    pose(int(sys.argv[5]) if len(sys.argv) > 5 else 0)
    S._render(os.path.join(S.dir, 'cel-foto.png'), MU)
else:
    for f in map(int, sys.argv[4].split(',')):
        pose(f)
        S._render(os.path.join(S.dir, f'cel-{f}.png'), MU)
a = S.px((-PW / 2, -0.33, CZ + PH / 2)); b = S.px((PW / 2, -0.33, CZ - PH / 2))
print('pantalla', [round(v / S.k, 1) for v in (*a, *b)], flush=True)

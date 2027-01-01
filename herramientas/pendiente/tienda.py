"""Adentro del negocio, siempre desde el mismo lugar. tienda.py <atorado|fluye> [escala] [muestras] [salida]"""
import math
import os
import random
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('SOMA_3D', os.path.join(AQUI, 'sale'))
sys.path.insert(0, os.path.join(AQUI, '..', '3d'))
sys.path.insert(0, AQUI)
import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image

import base
from cosas import utileria
from npc import AZUL, Gente, H, senor
from papel import GALLETA, HOJAS, campo, imagen, lineal, malla, mascara, papel, planeta

YA = sys.argv[1] == 'fluye'
base.ESCALA = float(sys.argv[2]) if len(sys.argv) > 2 else 0.35
MU = int(sys.argv[3]) if len(sys.argv) > 3 else 14
SALE = sys.argv[4] if len(sys.argv) > 4 else 'tienda-' + sys.argv[1]
S = base.Set('tienda', 1170, 2532, MU, fondo=(0.42, 0.05, 0.035) if not YA else (0.46, 0.52, 0.66), luz_fondo=0.30 if not YA else 0.42, look='AgX - Medium High Contrast')
S.s.cycles.transparent_max_bounces = 24
G = Gente(S, 5)
r = np.random.default_rng(8)
c = utileria(S, random.Random(4))
col = S.s.collection
AMA, VERDE, ROJO = lineal(246, 186, 60), lineal(24, 138, 96), lineal(207, 36, 26)
BY, BZ = -1.9, 0.0  # el mostrador: por dónde va su frente y a qué altura queda su tapa

# ── el cuarto ──
muro = papel('muro', H('i2'), (0, 0.1, 1.0, 1.0), pasa=0, tono=0.80 if not YA else 1.05, gasta=0.4, detras=0, arruga=0.4, clara=0.0 if not YA else 0.55, **({'color': lineal(222, 96, 72)} if not YA else {'color': lineal(236, 232, 222)}))
u, v = np.meshgrid(np.linspace(0, 1, 20), np.linspace(0, 1, 30))
malla('muro', np.dstack([-8 + u * 16, np.full_like(u, 4.2) + 0.06 * campo(30, 20, r), 21 - v * 25]), muro, col)
mad = S.mat('mad', lineal(122, 76, 46) if not YA else lineal(206, 160, 112), rug=0.5, relieve=(3, 0.12, (0.4, 6, 6)))
S.caja('barra', (20, 3.0, 0.45), (0, BY + 0.2, BZ - 0.22), mad, radio=0.08)
S.caja('frente', (20, 2.4, 6), (0, BY + 0.25, BZ - 3.4), papel('frente', H('p1' if not YA else 'i4'), (0, 0.02, 1.0, 0.44), pasa=0, tono=0.86 if not YA else 1.05, gasta=0.5, detras=0, **({} if not YA else {'color': lineal(238, 226, 200)})), radio=0.03)
S.caja('suelo', (30, 20, 0.2), (0, -9, -6.1), S.mat('suelo', lineal(70, 34, 28) if not YA else lineal(198, 176, 150), rug=0.45), radio=0.01)
for i in range(3):
    z = 4.1 + i * 2.55
    S.caja(f'rep{i}', (15.6, 1.1, 0.18), (0, 3.55, z), mad, radio=0.03)
    x = -7.2
    while x < 7.2:
        t = r.uniform()
        w = r.uniform(0.5, 1.15)
        if not YA and t < 0.42:
            x += w
            continue
        tin = [AMA, ROJO, VERDE, lineal(240, 232, 214), lineal(38, 52, 92)][int(r.integers(0, 5))]
        m = S.mat('co', tin, rug=0.55) if YA else G.pap(['i1', 'i3', 'c1', 'i4'][int(r.integers(0, 4))], (0.1, 0.2, 0.3, 0.34), tono=0.82)
        h = r.uniform(0.7, 1.7)
        g = 0 if YA else r.uniform(-9, 9)
        if t > 0.8:
            S.cilindro('bote', w * 0.42, h * 0.8, (x + w / 2, 3.35, z + 0.09), m, pasos=28)
        else:
            S.caja('ca', (w * 0.92, 0.8, h), (x + w / 2, 3.4, z + 0.10 + h / 2), m, radio=0.05, pasos=2, giro=(0, g, 0))
        x += w + (0.10 if YA else r.uniform(0.1, 0.6))

# el reloj
S.cilindro('aro', 1.28, 0.28, (-4.55, 3.15, 13.2), S.mat('aro', (0.03, 0.03, 0.03), rug=0.3) if not YA else S.mat('aro', ROJO, rug=0.3), bisel=0.07, giro=(90, 0, 0))
me = S.mat('car', (1, 1, 1), rug=0.6)
S.textura(me, os.path.join(HOJAS, 'reloj-tarde.png' if YA else 'reloj-noche.png'))
a = np.linspace(0, 2 * np.pi, 49)[None]
rr = np.linspace(0.001, 1.12, 6)[:, None]
o = malla('caratula', np.dstack([-4.55 + np.sin(a) * rr, np.full_like(a * rr, 2.86), 13.2 + np.cos(a) * rr]), me, col)
uv = o.data.uv_layers[0]
for l in o.data.loops:
    p = o.data.vertices[l.vertex_index].co
    uv.data[l.index].uv = ((p.x + 4.55) / 2.24 / 1.02 + 0.5, (p.z - 13.2) / 2.24 / 1.02 + 0.5)


def calca(nombre, x, y, z, w, giro=(0, 0, 0), brillo=0.0):
    im = Image.open(os.path.join(HOJAS, nombre + '.png'))
    h = w * im.height / im.width
    m = bpy.data.materials.new(nombre)
    nt = m.node_tree
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = imagen(os.path.join(HOJAS, nombre + '.png'))
    b = nt.nodes['Principled BSDF']
    nt.links.new(t.outputs[0], b.inputs['Base Color'])
    nt.links.new(t.outputs[1], b.inputs['Alpha'])
    if brillo:
        nt.links.new(t.outputs[0], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = brillo
    b.inputs['Roughness'].default_value = 0.8
    u, v = np.meshgrid(np.linspace(-w / 2, w / 2, 8), np.linspace(h / 2, -h / 2, 5))
    R = np.array(Matrix.Rotation(math.radians(giro[1]), 3, 'Y') @ Matrix.Rotation(math.radians(giro[2]), 3, 'Z'))
    return malla(nombre, np.dstack([u, 0.05 * np.sin(u * 2), v]) @ R.T + np.array([x, y, z]), m, col)


def celular(x, y, z, k=1.0, giro=6, pantalla='pantalla-caja.png', prendido=1.1):
    S.caja('cel', (2.0 * k, 0.22 * k, 4.25 * k), (x, y, z + 2.1 * k), S.mat('cel', (0.02, 0.02, 0.025), metal=0.6, rug=0.3), radio=0.10 * k, giro=(-9, 0, giro))
    o = bpy.data.objects[[q.name for q in bpy.data.objects if q.name.startswith('cel')][-1]]
    bpy.ops.mesh.primitive_plane_add(size=1)
    p = bpy.context.object
    p.scale, p.rotation_euler = (1.86 * k, 4.05 * k, 1), (math.radians(81), 0, math.radians(giro))
    g = math.radians(giro)
    p.location = o.location + Vector((0.125 * k * math.sin(g), -0.125 * k * math.cos(g), -0.019 * k))
    m = bpy.data.materials.new('pan')
    t = m.node_tree.nodes.new('ShaderNodeTexImage')
    t.image = imagen(os.path.join(HOJAS, pantalla))
    b = m.node_tree.nodes['Principled BSDF']
    m.node_tree.links.new(t.outputs[0], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value, b.inputs['Base Color'].default_value = prendido, (0, 0, 0, 1)
    p.data.materials.append(m)


# ── la gente ──
def cara(x, y, z, R, ya, mira=(0, 0), ceja=None, labios=None, k=1.0):
    fy = y - R * 0.97
    for s in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.128 * k, location=(x + s * 0.29 * k + mira[0], fy + 0.02, z + 0.08 + mira[1]), segments=24, ring_count=12, scale=(1, 0.6, 1.12))
        bpy.context.object.data.materials.append(G.chin)
        a = (s * (-18 if ceja == 'enojo' else 20)) if not ya else s * 13
        G.hoja([(-0.18 * k, 0.035), (0.18 * k, 0.045), (0.16 * k, -0.04), (-0.17 * k, -0.035)], 'ceja', G.negro, 0.05, (x + s * 0.30 * k + mira[0], fy - 0.03, z + ((0.34 if ceja != 'enojo' else 0.30) + (0.09 if ya else 0)) * k + 0.05 + mira[1]), (0, a, 0))
    t = np.linspace(-1, 1, 11)
    c1, c2 = (0.05, 0.12) if not ya else (-0.05, -0.20)
    pts = [(0.19 * q, c1 * (1 - q * q)) for q in t] + [(0.19 * q, c2 * (1 - q * q)) for q in t[::-1]]
    G.hoja([(px * k, pz * k) for px, pz in pts], 'boca', S.mat('boca', labios or (0.02, 0.016, 0.016), rug=0.5), 0.05, (x + mira[0], fy - 0.01, z - 0.34 * k + mira[1]))


def melena(x, y, z, R, mat, largo=1.5, n=54, adelante=0.55):
    """Tiritas de papel que caen desde la raya."""
    for i in range(n):
        az = math.radians(-205 + 410 * i / (n - 1)) if False else math.radians(-180 - 62 + (360 + 124 - 2 * 62 * 0) * i / (n - 1))
        az = math.radians(47 + 266 * i / (n - 1))  # de un lado de la cara al otro, por atrás
        d = np.array([math.sin(az), -math.cos(az)])
        w = 0.20 * r.uniform(0.8, 1.2)
        t = np.linspace(0, 1, 12)[:, None]
        s = np.array([[-0.5, 0, 0.5]])
        el = np.clip(t * 1.9, 0, 1) * math.radians(96)
        rad = R * 1.05 * np.sin(el) + 0.05
        zz = z + R * 1.10 * np.cos(el) - np.clip(t - 0.52, 0, 1) * largo * 2.0 * r.uniform(0.9, 1.08)
        rad = rad + np.clip(t - 0.8, 0, 1) * r.uniform(-0.5, 1.0)
        nx, ny = -d[1], d[0]
        P = np.dstack([x + d[0] * rad + nx * s * w, y + d[1] * rad + ny * s * w, zz * np.ones_like(s)])
        malla('pelo', P, mat, col)


def clienta(x, y, z, ya):
    """De pie, enfrente del mostrador, con su bolsa del mandado. Antes: brazos cruzados."""
    tela = G.pap('c1', (0.0, 0.1, 0.8, 0.6), tono=0.66 if not ya else 1.0, **({} if not ya else {'color': VERDE}))
    sac = G.pap('i1', (0.2, 0.3, 0.7, 0.6), tono=0.9 if not ya else 1.0, **({} if not ya else {'color': ROJO}))
    piel = G.pap('c1', (0.02, 0.10, 0.60, 0.40), tono=1.10, clara=0.72)
    for s in (-1, 1):
        G.tubo([(x + s * 0.34, y, z + 1.5), (x + s * 0.36, y, z + 0.2)], 0.17, piel)
        S.caja('zap', (0.42, 0.72, 0.28), (x + s * 0.38, y - 0.12, z + 0.14), S.mat('zap', (0.03, 0.02, 0.02) if not ya else ROJO, rug=0.3), radio=0.10)
    G.torso(x, y, z + 1.2, 3.1, 1.34, 0.50, tela, lados=12)
    G.torso(x, y, z + 2.95, 1.42, 0.70, 0.60, sac, lados=10)
    hz = z + 5.25
    G.tubo([(x, y + 0.10, z + 4.15), (x, y - 0.06, z + 4.60), (x, y - 0.10, z + 4.85)], 0.40, piel)  # el cuello: si no, el pelo de atrás le hace barba
    G.bola((x, y, hz), 0.84, G.pap('c2', (0.0, 0.08, 1.0, 0.46), tono=1.12, arruga=0.25, clara=0.42), 0.5 if not ya else 0.14, giro=-7 if not ya else 5)
    melena(x, y + 0.04, hz, 0.86, G.pap('c1', (0.1, 0.2, 0.9, 0.4), tono=0.13))
    cara(x, y, hz - 0.05, 0.84, ya, mira=(0.0, 0.0), ceja='enojo', labios=ROJO, k=0.95)
    for s in (-1, 1):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.17, minor_radius=0.03, location=(x + s * 0.80, y - 0.30, hz - 0.52), rotation=(math.radians(90), 0, 0))
        bpy.context.object.data.materials.append(S.mat('oro', (0.83, 0.56, 0.18), metal=1, rug=0.25))
    if not ya:
        G.tubo([(x - 0.58, y, z + 4.05), (x - 1.10, y - 0.30, z + 3.20), (x - 0.45, y - 0.92, z + 3.05), (x + 0.42, y - 0.96, z + 3.22)], 0.19, sac)
        G.tubo([(x + 0.58, y, z + 4.05), (x + 1.12, y - 0.24, z + 3.15), (x + 0.45, y - 0.86, z + 2.82), (x - 0.42, y - 0.90, z + 2.95)], 0.19, sac)
        G.mano((x + 0.52, y - 1.04, z + 3.24), piel, 0.74)
    else:
        _, p = G.tubo([(x - 0.58, y, z + 4.05), (x - 1.35, y - 0.3, z + 3.9), (x - 1.72, y - 0.5, z + 4.9)], 0.19, sac)
        G.mano((p.x, p.y, p.z + 0.2), piel, 0.78)
        _, p = G.tubo([(x + 0.58, y, z + 4.05), (x + 1.16, y - 0.2, z + 3.1), (x + 1.28, y - 0.4, z + 2.3)], 0.19, sac)
        G.mano((p.x, p.y, p.z - 0.1), piel, 0.78)
        S.caja('bolsa', (1.5, 0.55, 1.5), (p.x + 0.06, p.y - 0.05, p.z - 1.15), G.pap('i3', (0.2, 0.3, 0.5, 0.5), tono=1.15), radio=0.05)
        S.cilindro('pt', 0.33, 0.06, (p.x + 0.06, p.y - 0.33, p.z - 1.15), S.mat('pt', AZUL, rug=0.5), bisel=0.01, giro=(90, 0, 0))


def estrella(x, y, z):
    """La niña que sí tuvo quien la fuera a ver."""
    oro = G.pap('i2', (0.2, 0.4, 0.7, 0.8), tono=1.06, color=lineal(255, 200, 40))
    piel = G.pap('c1', (0.02, 0.10, 0.60, 0.40), tono=1.10, clara=0.72)
    for s in (-1, 1):
        G.tubo([(x + s * 0.24, y, z + 1.2), (x + s * 0.26, y, z + 0.2)], 0.14, S.mat('media', lineal(246, 240, 228), rug=0.8))
        S.caja('zap', (0.34, 0.58, 0.24), (x + s * 0.28, y - 0.10, z + 0.12), S.mat('zapr', ROJO, rug=0.3), radio=0.08)
    pts = [((1.62 if i % 2 == 0 else 0.84) * math.sin(i * math.pi / 5), (1.62 if i % 2 == 0 else 0.84) * math.cos(i * math.pi / 5)) for i in range(10)]
    G.hoja(pts, 'est', oro, 0.24, (x, y, z + 2.35), (0, 4, 0))
    G.bola((x, y - 0.28, z + 2.42), 0.62, piel, 0.12)
    cara(x, y - 0.28, z + 2.42, 0.62, True, k=0.74)


PZ = -6.0  # el piso
senor(G, 1.35 if not YA else 0.9, 1.15, -0.55, 2, YA)
clienta(-3.05, -5.3, PZ, YA)
if YA:
    estrella(3.5, -5.6, PZ)

# ── lo que estorba: todo hecho bolas ──
mb = [G.pap(h, (0.0, 0.1, 0.9, 0.55), tono=t, arruga=0.3) for h, t in (('i1', 1.0), ('c2', 0.95), ('i4', 1.05), ('p1', 1.0))]
if not YA:
    puestas = []  # cada bola cae y se asienta sobre las que ya estaban
    for i in range(46):
        R = r.uniform(0.30, 0.62)
        if i < 17:
            x, y, piso = r.normal(4.3, 0.85), r.uniform(-2.7, -1.2), BZ
        elif i < 23:
            x, y, piso = r.normal(-5.95, 0.22), r.uniform(-2.0, -0.9), BZ
        else:
            x, y, piso = r.normal(3.0, 1.55), r.uniform(-7.0, -4.2), PZ
        z = piso + R * 0.86
        for (a, b, d, q, p0) in puestas:
            t = (R + q) * 0.84
            e = math.hypot(x - a, y - b)
            if p0 == piso and e < t:
                z = max(z, d + math.sqrt(t * t - e * e))
        puestas.append((x, y, z, R, piso))
        G.bola((x, y, z), R, mb[i % 4], 1.0, n=34, giro=r.uniform(0, 90))
    c.pila(-1.9, BY - 0.35, 4, 0.66); c.pila(-1.15, BY - 0.6, 2, 0.66); c.moneda(-0.55, BY - 0.9, 0, 0.64, (0, 0, 30), True, True); c.moneda(-2.5, BY - 0.95, 0, 0.64, (0, 0, 80), True, True)
    c.calculadora(0.15, BY - 0.55, -7, 0.46, '-300', 64)
    celular(-3.95, BY + 0.4, BZ, 0.78, 10, 'pantalla-mensajes.png', 1.5)
    for n, x, z, w, g in (('globo-2', -2.75, 4.35, 4.1, -5), ('globo-1', -3.95, 5.75, 2.2, 7), ('globo-3', -1.9, 6.95, 2.1, -8), ('globo-4', -3.65, 8.25, 3.1, 5)):
        calca(n, x, -1.6, z, w, (0, g, 0))
    S.foco('foquito', (0.9, -1.5, 8.9), 3300, lineal(255, 184, 104), 0.28)
    S.cilindro('cabl', 0.03, 9, (0.9, -0.6, 9.9), G.negro, bisel=0.002, pasos=8)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.36, location=(0.9, -0.6, 9.45), segments=32, ring_count=16)
    bpy.context.object.data.materials.append(S.brilla('bulbo', lineal(255, 206, 130), 14))
    S.luz('pasillo', (-6, -19, 9), (-0.6, -3, -1.5), 5, 4300, lineal(255, 150, 112))
    S.luz('su-cara', (-3.6, -15, -2.6), (-3.05, -6, -0.9), 2.6, 100, lineal(255, 196, 156), abre=60)
    S.luz('reloj', (-3, -8, 15), (-4.5, 3, 13), 2, 420, lineal(255, 176, 130), abre=50)
else:
    for i in range(3):
        c.pila(-2.45 + i * 0.74, BY - 0.55, 6, 0.64)
    c.calculadora(0.15, BY - 0.55, -7, 0.46, '0', 64)
    celular(3.55, BY + 0.1, BZ, 1.0, -9)
    celular(-3.95, BY + 0.4, BZ, 0.78, 10, 'pantalla-mensajes-ya.png', 1.0)
    calca('globo-ya', -2.45, -1.6, 4.55, 5.0, (0, -3, 0))
    for i in range(7):
        S.caja('hojas', (1.5, 1.1, 0.07), (-6.2, BY - 0.1, BZ + 0.04 + i * 0.075), G.pap(['i1', 'i3', 'c1'][i % 3], (0, 0.1, 0.5, 0.4), tono=1.08), radio=0.01, pasos=1, giro=(0, 0, r.uniform(-4, 4)))
    planeta(S, 1.25, (0.6, 0.2, 11.3), 0.75, (0.35, 0.3, 1.0), azul=(4, 40, 215), orilla=(120, 180, 255))
    S.cilindro('cabl', 0.03, 9, (0.6, 0.2, 12.5), G.negro, bisel=0.002, pasos=8)
    S.foco('planeta-luz', (0.6, -1.4, 10.6), 620, lineal(150, 195, 255), 0.9)
    S.luz('ventana', (-9, -13, 15), (0, -1, 1), 4, 4300, (1, 0.95, 0.86))
    S.luz('relleno', (9, -16, 6), (0, -3, 0), 10, 1500, (0.86, 0.92, 1))
TODO = ((0.0, -36, 5.6), (0.0, 0, 3.75), 51.5)
S.dir = os.environ['SOMA_3D']
if SALE.startswith('@'):
    from camino import corre, sale, suave
    q = 'ya' if YA else 'no'
    cx = 0.92 if YA else 1.37
    CARA = ((cx, -8.53, 2.81), (cx, 1.07, 2.97), 50)
    tx = -2.5 if YA else -3.05  # la respuesta es más larga que las preguntas
    tel = ((tx, -18.0, 4.3), (tx, -1.5, 3.9), 50)
    corre(S, {f'k-{q}-todo': TODO, f'k-{q}-mensajes': tel, f'k-{q}-caja': ((-0.42, -10.7, 4.5), (-0.42, -2.3, 0.95), 50), f'k-{q}-gente': ((-3.05, -16.2, -1.5), (-3.05, -5.3, -1.75), 50),
              f'k-{q}-hora': ((-4.3, -11.2, 12.4), (-4.3, 3.1, 12.9), 50), 'abre': (CARA, TODO, 8, suave), 'cierra': (TODO, CARA, 7, suave)}, SALE[1:])
else:
    S.camara(*TODO)
    S.foto(SALE)

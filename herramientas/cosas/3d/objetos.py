"""Los objetos que no lo dejan irse: cada uno con su carácter. Medidas: 1 son 10 cm."""
import math
import os

import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image

from muneco import TINTAS, en, revol, vacio
from papel import lineal, malla

AQUI = os.path.dirname(os.path.abspath(__file__))
DECO = os.path.join(AQUI, 'deco')
T_ = {k: lineal(*q) for k, q in TINTAS.items()}
rad = math.radians


def imagen_mat(S, n, alfa=True, rug=0.85):
    m = bpy.data.materials.get('deco-' + n)
    if m:
        return m
    m = bpy.data.materials.new('deco-' + n)
    nt = m.node_tree
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(os.path.join(DECO, n + '.png'))
    b = nt.nodes['Principled BSDF']
    nt.links.new(t.outputs[0], b.inputs['Base Color'])
    if alfa:
        nt.links.new(t.outputs[1], b.inputs['Alpha'])
    b.inputs['Roughness'].default_value = rug
    return m


def lamina(S, n, w, pos=(0, 0, 0), giro=(0, 0, 0), h=None, centro=False, alfa=True, onda=0.05):
    """Un recorte plano. `pos` es abajo al centro, o el centro."""
    im = Image.open(os.path.join(DECO, n + '.png'))
    h = h or w * im.height / im.width
    u, v = np.meshgrid(np.linspace(-w / 2, w / 2, 9), np.linspace(h, 0, 6) - (h / 2 if centro else 0))
    R = np.array(Matrix.Rotation(rad(giro[2]), 3, 'Z') @ Matrix.Rotation(rad(giro[1]), 3, 'Y') @ Matrix.Rotation(rad(giro[0]), 3, 'X'))
    return malla(n, np.dstack([u, onda * np.sin(u * 2.2), v]) @ R.T + np.array(pos), imagen_mat(S, n, alfa), S.s.collection)


def plato(S, G, x, y, z, R):
    """El reloj: un plato de peltre con tenedor y cuchillo. Regresa las dos manecillas."""
    a = np.linspace(0, 2 * np.pi, 65)[None]
    pf = np.array([(0.001, 0), (0.30, 0), (0.57, 0), (0.64, 0.05), (0.72, 0.15), (0.90, 0.20), (0.985, 0.215), (1.0, 0.19), (0.99, 0.15), (0.80, 0.10)])
    rr, h = pf[:, :1] * R, pf[:, 1:] * R
    o = malla('plato', np.dstack([np.sin(a) * rr, -h * np.ones_like(a), np.cos(a) * rr]), S.textura(S.mat('plato', (1, 1, 1), rug=0.28), os.path.join(DECO, 'plato.png')), S.s.collection)
    for l in o.data.loops:
        p = o.data.vertices[l.vertex_index].co
        o.data.uv_layers[0].data[l.index].uv = (p.x / (2 * R) * 0.995 + 0.5, p.z / (2 * R) * 0.995 + 0.5)
    o.location = (x, y, z)
    M = []
    L = R * 0.66
    ten = [(-0.030, -0.16), (-0.042, 0.10), (-0.026, 0.52), (-0.115, 0.66), (-0.120, 1.0), (-0.084, 1.0), (-0.080, 0.74), (-0.048, 0.72), (-0.046, 1.0), (-0.012, 1.0), (-0.012, 0.72), (0.012, 0.72), (0.012, 1.0), (0.046, 1.0), (0.048, 0.72), (0.080, 0.74), (0.084, 1.0), (0.120, 1.0), (0.115, 0.66), (0.026, 0.52), (0.042, 0.10), (0.030, -0.16)]
    L2 = R * 0.86
    cuch = [(-0.030, -0.14), (-0.044, 0.34), (-0.030, 0.38), (-0.052, 0.42), (-0.052, 0.92), (-0.030, 1.0), (0.030, 0.93), (0.052, 0.74), (0.050, 0.42), (0.030, 0.38), (0.044, 0.34), (0.030, -0.14)]
    for n, pts, l, dy in (('tenedor', ten, L, 0.10), ('cuchillo', cuch, L2, 0.16)):
        v = vacio(n, None, (x, y - dy, z))
        with en(v):
            G.hoja([(px * l * 1.35, pz * l) for px, pz in pts], n, S.mat('cubierto', lineal(58, 30, 58), metal=0.55, rug=0.34), 0.045)
        M.append(v)
    S.cilindro('eje', 0.085, 0.06, (x, y - 0.18, z), S.mat('eje', T_['BERM'], rug=0.3), bisel=0.02, giro=(90, 0, 0), pasos=24)
    return M


def caja_chueca(S, G):
    """La caja que no cuadra: de cartón, ladeada, con la lengua de fuera. Regresa (todo, banderín, cajón)."""
    todo = vacio('caja')
    CH = Matrix(((1, 0, 0.20, 0), (0, 1, 0, 0), (0.07, 0, 1, 0), (0, 0, 0, 1)))  # lo chueco
    am = G.pap('i3', (0.1, 0.1, 0.5, 0.5), tono=1.0, color=T_['MOSTAZA'], clara=0.3)
    vi = G.pap('c2', (0.1, 0.5, 0.4, 0.8), tono=1.0, color=T_['VINO'], clara=0.2)
    be = S.mat('be', T_['BERM'], rug=0.5, relieve=(6, 0.06))
    cr = S.mat('cr', T_['PAPEL'], rug=0.6, relieve=(6, 0.06))
    with en(todo) as q:
        S.caja('base', (1.86, 1.25, 0.16), (0, 0, 0.08), vi, radio=0.05, pasos=2)
        S.caja('cuerpo', (1.66, 1.10, 0.96), (0, 0.04, 0.64), am, radio=0.09, pasos=3)
        S.caja('hombro', (1.58, 0.72, 0.50), (0, 0.22, 1.36), am, radio=0.09, pasos=3)
        S.caja('ventana', (1.50, 0.46, 0.50), (0, 0.24, 1.84), vi, radio=0.07, pasos=3)
        S.caja('copete', (1.10, 0.40, 0.14), (0, 0.24, 2.14), be, radio=0.05, pasos=2)
        S.caja('filo', (1.70, 0.06, 0.07), (0, -0.53, 1.10), cr, radio=0.02, pasos=2)
        for i in range(4):
            for j in range(2):
                S.cilindro('tecla', 0.135, 0.13, (-0.57 + i * 0.38, -0.20 - j * 0.20, 1.14 + (0.34 - j * 0.20)), be if (i + j) % 4 == 0 else cr, bisel=0.03, giro=(40, 0, 0), pasos=20)
        lamina(S, 'caja', 0.92, (0, -0.525, 0.70), centro=True, alfa=False, onda=0)
        S.cilindro('mani', 0.05, 0.42, (0.83, 0.1, 0.92), vi, bisel=0.01, giro=(0, 90, 0), pasos=14)
        S.caja('brazo-m', (0.07, 0.09, 0.62), (1.23, 0.1, 1.18), vi, radio=0.03, pasos=2)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.13, location=(1.23, 0.1, 1.54), segments=20, ring_count=10)
        bpy.context.object.data.materials.append(be)
    for o in q.son:
        if o.parent == todo:
            o.matrix_parent_inverse = CH
    ban = vacio('banderin', todo)
    with en(ban) as b:
        lamina(S, 'menos300', 1.16, (0, 0.05, 2.30), alfa=False, onda=0)
        for s in (-1, 1):
            S.cilindro('varilla', 0.022, 0.7, (s * 0.34, 0.10, 1.75), vi, bisel=0.005, pasos=8)
    for o in b.son:
        o.matrix_parent_inverse = CH
    caj = vacio('cajon', todo)
    with en(caj) as k:
        S.caja('cajon', (1.42, 0.95, 0.06), (0, -0.20, 0.22), vi, radio=0.02, pasos=1)
        S.caja('cajon-f', (1.50, 0.08, 0.34), (0, -0.66, 0.32), vi, radio=0.04, pasos=2)
        for s in (-1, 1):
            S.caja('cajon-l', (0.06, 0.95, 0.28), (s * 0.70, -0.20, 0.34), vi, radio=0.02, pasos=1)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.095, location=(0, -0.74, 0.34), segments=20, ring_count=10)
        bpy.context.object.data.materials.append(cr)
    for o in k.son:
        o.matrix_parent_inverse = CH
    return todo, ban, caj, q.son + b.son + k.son


def patas(S, G, x=0.34, alto=0.46):
    """Las patitas del teléfono, con sus zapatos rojos."""
    me = S.mat('media', T_['PAPEL'], rug=0.8)
    for s in (-1, 1):
        G.tubo([(s * x, 0.04, alto), (s * x, 0.02, alto * 0.5), (s * x, 0.0, 0.10)], 0.085, me, 10)
        S.caja('zapato', (0.30, 0.50, 0.20), (s * (x + 0.02), -0.10, 0.11), S.mat('zapato', T_['BERM'], rug=0.25) if s < 0 else bpy.data.materials['zapato'], radio=0.085, pasos=4, giro=(0, 0, s * 14))


def dona(S, G, P):
    """La que llega a las once: en bata y con tubos."""
    bata = G.pap('c1', (0.0, 0.1, 0.8, 0.6), tono=1.0, color=T_['ROSA'], clara=0.35)
    sola = G.pap('i1', (0.2, 0.3, 0.7, 0.6), tono=1.0, color=lineal(122, 34, 70), clara=0.2)
    piel = G.pap('c1', (0.02, 0.10, 0.60, 0.40), tono=1.10, clara=0.72)
    ciru = G.pap('neg', (0.0, 0.1, 0.9, 0.5), tono=1.0, color=(0.32, 0.09, 0.26))
    G.torso(0, 0, 1.2, 3.1, 1.36, 0.60, bata, lados=14)
    G.torso(0, 0, 2.95, 1.42, 0.80, 0.62, bata, lados=12)
    # las solapas y el cinto
    for s in (-1, 1):
        G.hoja([(0, 1.05), (s * 0.34, 1.34), (s * 0.44, 1.18), (s * 0.05, -0.10)][::s], 'solapa', sola, 0.07, (0, -0.66, 3.02), (7, 0, 0))
    a = np.linspace(0, 2 * np.pi, 40)[None]
    z = np.linspace(0, 1, 3)[:, None]
    malla('cinto', np.dstack([np.cos(a) * 1.02 * np.ones_like(z), np.sin(a) * 0.76 * np.ones_like(z), 2.86 - z * 0.24 * np.ones_like(a)]), sola, S.s.collection)
    hz = 5.25
    G.tubo([(0, 0.10, 4.15), (0, -0.06, 4.60), (0, -0.10, 4.85)], 0.40, piel)
    G.bola((0, 0, hz), 0.84, G.pap('c2', (0.0, 0.08, 1.0, 0.46), tono=1.12, arruga=0.25, clara=0.42), 0.42, giro=-7)
    P['cara'](0, 0, hz - 0.05, 0.84, False, mira=(0.0, 0.0), ceja='enojo', labios=T_['BERM'], k=0.95)
    b = np.linspace(0, 2 * np.pi, 16, endpoint=False)
    for s in (-1, 1):
        G.hoja([(0.16 * math.cos(v), 0.125 * math.sin(v)) for v in b], 'cachete', G.pap('c1', (0.3, 0.3, 0.5, 0.45), tono=1.0, color=T_['ROSA'], clara=0.6), 0.05, (s * 0.53, -0.66, hz - 0.30), (4, 0, s * 33))
    # el pelo recogido y sus tubos de periódico
    G.bola((0, 0.16, hz + 0.16), 0.90, ciru, 0.25)
    tb = [G.pap(h, c, tono=1.0, color=T_[t], clara=0.25) for h, c, t in (('i2', (0.1, 0.1, 0.4, 0.3), 'MOSTAZA'), ('i4', (0.4, 0.4, 0.7, 0.6), 'SALVIA'))]
    for i, (x, y, z, g) in enumerate(((0, -0.50, 0.86, 0), (-0.56, -0.40, 0.72, 34), (0.56, -0.40, 0.72, -34), (0, -0.05, 1.10, 0), (-0.62, 0.02, 0.86, 40), (0.62, 0.02, 0.86, -40), (-0.90, -0.18, 0.28, 78), (0.90, -0.18, 0.28, -78), (-0.94, 0.02, -0.22, 88), (0.94, 0.02, -0.22, -88))):
        c, sg = math.cos(rad(-g)), math.sin(rad(-g))
        p = Vector((x, y, hz + z))
        d = Vector((c, 0, sg)) * 0.30
        G.tubo([p - d, p, p + d], 0.205, tb[i % 2], 16)
        for s in (-1, 1):  # el centro, oscuro: se ve que es un rollo
            bpy.ops.mesh.primitive_cylinder_add(radius=0.125, depth=0.03, location=p + d * s * 1.0, rotation=(0, math.radians(90 + g), 0), vertices=18)
            bpy.context.object.data.materials.append(G.negro)
    for s in (-1, 1):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.17, minor_radius=0.03, location=(s * 0.80, -0.34, hz - 0.58), rotation=(rad(90), 0, 0))
        bpy.context.object.data.materials.append(S.mat('oro', (0.83, 0.56, 0.18), metal=1, rug=0.25))
    G.tubo([(-0.58, 0, 4.05), (-1.10, -0.30, 3.20), (-0.45, -0.92, 3.05), (0.42, -0.96, 3.22)], 0.22, bata)
    G.tubo([(0.58, 0, 4.05), (1.12, -0.24, 3.15), (0.45, -0.86, 2.82), (-0.42, -0.90, 2.95)], 0.22, bata)
    G.mano((0.52, -1.04, 3.24), piel, 0.74)


def casita(S, G):
    """El llavero: su casa."""
    G.hoja([(-0.15, -0.16), (0.15, -0.16), (0.15, 0.04), (0.22, 0.04), (0, 0.24), (-0.22, 0.04), (-0.15, 0.04)], 'casita', S.mat('casita', T_['BERM'], rug=0.4), 0.07, (0.0, -0.05, -0.62))
    S.caja('puerta', (0.09, 0.03, 0.14), (0, -0.10, -0.70), S.mat('puertita', T_['PAPEL'], rug=0.6), radio=0.01, pasos=1)

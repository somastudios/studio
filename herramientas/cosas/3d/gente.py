"""Lo que se usa en la tienda y en la calle: calcas, celulares, la clienta y la niña de estrella."""
import math
import os

import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image

from npc import AZUL
from papel import imagen, lineal, malla

AQUI = os.path.dirname(os.path.abspath(__file__))
AMA, VERDE, ROJO = lineal(246, 186, 60), lineal(24, 138, 96), lineal(207, 36, 26)


def saca(S, G, r, YA=False):
    """Las mismas piezas para cualquier set. Regresa un diccionario con cada una por su nombre."""
    col = S.s.collection

    def calca(nombre, x, y, z, w, giro=(0, 0, 0), brillo=0.0):
        im = Image.open(os.path.join(AQUI, nombre + '.png'))
        h = w * im.height / im.width
        m = bpy.data.materials.new(nombre)
        nt = m.node_tree
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = imagen(os.path.join(AQUI, nombre + '.png'))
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
        t.image = imagen(os.path.join(AQUI, pantalla))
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


    def clienta(x, y, z, ya, ropa=None):
        """De pie, enfrente del mostrador, con su bolsa del mandado. Antes: brazos cruzados."""
        tela = G.pap('c1', (0.0, 0.1, 0.8, 0.6), tono=0.66 if not ya else 1.0, **({} if not ya else {'color': VERDE}))
        sac = G.pap('i1', (0.2, 0.3, 0.7, 0.6), tono=0.9 if not ya else 1.0, **({} if not ya else {'color': ROJO}))
        if ropa:
            tela, sac = G.pap('c1', (0.0, 0.1, 0.8, 0.6), tono=1.0, color=ropa[0]), G.pap('i1', (0.2, 0.3, 0.7, 0.6), tono=1.0, color=ropa[1])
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

    return dict(calca=calca, celular=celular, cara=cara, melena=melena, clienta=clienta, estrella=estrella)

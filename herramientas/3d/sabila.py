"""Lo que decora «Cómo se paga»: una sábila con su listón rojo, de las que se cuelgan en el negocio para que no falte el
dinero, y la sombra de una palma sobre el papel.

    SOMA_3D=<salida> python sabila.py [--borrador] [--solo=sabila|sombra]"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from base import Set, azar
from cosas import utileria
from mathutils import Matrix, Vector

SOLO = next((a.split('=')[1] for a in sys.argv if a.startswith('--solo=')), '')


def malla(S, nombre, P, mat, cierra=False, uv=True):
    """Una superficie de una rejilla de puntos (filas a lo largo, columnas alrededor)."""
    n, m = P.shape[:2]
    c = m if cierra else m - 1
    caras = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(c)]
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(P.reshape(-1, 3).tolist(), [], caras)
    me.shade_smooth()
    if uv:
        q = me.uv_layers.new()
        for p in me.polygons:
            for li, vi in zip(p.loop_indices, p.vertices):
                q.data[li].uv = ((vi % m) / (m - (0 if cierra else 1)), (vi // m) / (n - 1))
    return S._pon(nombre, me, mat)


if SOLO in ('', 'sabila'):
    S = Set('sabila', 900, 1500, 64, fondo=(0.95, 0.96, 1.0), luz_fondo=0.55)
    S.s.view_settings.view_transform = 'Khronos PBR Neutral'
    S.s.view_settings.look = 'None'
    S.s.render.film_transparent = True
    S.s.render.image_settings.color_mode = 'RGBA'
    r = azar(5)
    c = utileria(S, r)

    # ── La penca: verde ceniza, con pecas claras, más clara en la orilla y la punta tostada ──
    mat = S.mat('penca', (0.10, 0.23, 0.085), rug=0.42, Subsurface_Weight=0.16, Subsurface_Radius=(0.05, 0.10, 0.03), Coat_Weight=0.10, Coat_Roughness=0.35)
    nt = mat.node_tree
    b = nt.nodes['Principled BSDF']
    N = lambda t: nt.nodes.new(t)
    uv, sep, co, vo, ru = N('ShaderNodeUVMap'), N('ShaderNodeSeparateXYZ'), N('ShaderNodeTexCoord'), N('ShaderNodeTexVoronoi'), N('ShaderNodeTexNoise')
    nt.links.new(uv.outputs[0], sep.inputs[0])
    vo.inputs['Scale'].default_value = 8.5
    ru.inputs['Scale'].default_value, ru.inputs['Detail'].default_value = 1.7, 3
    est = N('ShaderNodeMapping')
    est.inputs['Scale'].default_value = (1.7, 1.7, 0.62)
    nt.links.new(co.outputs['Object'], est.inputs[0])
    nt.links.new(est.outputs[0], vo.inputs['Vector'])
    nt.links.new(co.outputs['Object'], ru.inputs['Vector'])

    def rampa(x, *ps):
        q = N('ShaderNodeValToRGB')
        e = q.color_ramp.elements
        while len(e) < len(ps):
            e.new(0.5)
        for i, (p, col) in enumerate(ps):
            e[i].position, e[i].color = p, (*col, 1)
        nt.links.new(x, q.inputs[0])
        return q.outputs[0]

    def mez(f, a, b_):
        q = N('ShaderNodeMix')
        q.data_type = 'RGBA'
        nt.links.new(f, q.inputs[0])
        for i, v in ((6, a), (7, b_)):
            if isinstance(v, tuple):
                q.inputs[i].default_value = (*v, 1)
            else:
                nt.links.new(v, q.inputs[i])
        return q.outputs[2]

    base_ = rampa(ru.outputs[0], (0.30, (0.060, 0.165, 0.060)), (0.70, (0.150, 0.300, 0.105)))
    base_ = mez(rampa(vo.outputs['Distance'], (0.10, (0.75,) * 3), (0.24, (0, 0, 0))), base_, (0.42, 0.56, 0.36))
    base_ = mez(rampa(sep.outputs[1], (0.84, (0, 0, 0)), (1.0, (0.85,) * 3)), base_, (0.46, 0.17, 0.045))
    nt.links.new(base_, b.inputs['Base Color'])
    espina = S.mat('espina', (0.62, 0.66, 0.40), rug=0.5)

    def penca(giro, abre, L, W, curva):
        """Sale del centro hacia abajo; `abre` es qué tanto se separa del eje y `curva` qué tanto se dobla hacia afuera."""
        nu, nv = 44, 22
        u = np.linspace(0, 1, nu)
        a = np.radians(abre + curva * u ** 1.6)
        paso = L / (nu - 1)
        x, z = np.concatenate([[0], np.cumsum(np.sin(a[:-1]) * paso)]), -np.concatenate([[0], np.cumsum(np.cos(a[:-1]) * paso)])
        w = W * (1 - u) ** 0.72 * (0.86 + 0.42 * u) + 0.004
        t = W * 0.40 * (1 - u) ** 0.80 + 0.003
        th = np.linspace(0, 2 * np.pi, nv, endpoint=False)
        P = np.zeros((nu, nv, 3))
        for i in range(nu):
            cs, sn = np.cos(th), np.sin(th)
            lado = w[i] * np.sign(cs) * np.abs(cs) ** 0.86
            gordo = np.where(sn < 0, sn * t[i], 0.12 * sn * t[i] + 0.42 * t[i] * (np.abs(cs) ** 2 - 0.35))  # por dentro es acanalada
            nx, nz = -math.cos(a[i]), -math.sin(a[i])
            P[i] = np.stack([x[i] + 0.10 + nx * gordo, lado, z[i] + nz * gordo], 1)
        R = Matrix.Rotation(math.radians(giro), 3, 'Z')
        P = P @ np.array(R).T
        o = malla(S, 'penca', P, mat, cierra=True)
        # sus dientitos, en las dos orillas
        vs, fs = [], []
        s = 0.22
        while s < L * 0.95:
            i = min(nu - 2, int(s / L * (nu - 1)))
            for j, l in ((0, 1), (nv // 2, -1)):
                p, q = P[i, j], P[i + 1, j]
                d = (q - p) / np.linalg.norm(q - p)
                fuera = np.array(R) @ np.array([0, l, 0])
                k = 0.052 * (1 - 0.6 * i / nu) * r.uniform(0.8, 1.2)
                nn = np.cross(d, fuera)
                base0 = p - fuera * 0.012
                n0 = len(vs)
                vs += [tuple(base0 + d * k * 0.55), tuple(base0 - d * k * 0.55), tuple(base0 + nn * k * 0.30), tuple(base0 - nn * k * 0.30), tuple(base0 + fuera * k * 1.15 + d * k * 0.75)]
                fs += [(n0, n0 + 2, n0 + 4), (n0 + 2, n0 + 1, n0 + 4), (n0 + 1, n0 + 3, n0 + 4), (n0 + 3, n0, n0 + 4)]
            s += r.uniform(0.13, 0.19)
        me = bpy.data.meshes.new('dientes')
        me.from_pydata(vs, [], fs)
        me.shade_smooth()
        S._pon('dientes', me, espina)

    n = 25
    for i in range(n):
        k = i / (n - 1)  # las de afuera, más abiertas y más viejas
        penca(i * 137.5 + r.uniform(-8, 8), 60 - 54 * k + r.uniform(-4, 4), (1.70 + 0.75 * math.sin(math.pi * min(1, k * 1.15 + 0.12))) * r.uniform(0.92, 1.08), 0.30 - 0.11 * k, 14 - 26 * (1 - k) + r.uniform(-5, 5))
    S.torno('tronco', [(0.0001, 0.34), (0.11, 0.32), (0.15, 0.16), (0.21, 0.02), (0.24, -0.12), (0.0001, -0.2)], S.mat('tronco', (0.42, 0.33, 0.20), rug=0.8, relieve=(9, 0.4)))

    # ── El listón: satín rojo, con su moño ──
    raso = S.mat('raso', (0.62, 0.008, 0.018), rug=0.30, Sheen_Weight=0.5, Sheen_Roughness=0.3, Anisotropic=0.5, relieve=(38, 0.05, (1, 1, 0.08)))

    def tira(nombre, C, W, nv=11, riza=0.0, sem=0.0):
        """Una tira: por dónde va el centro y hacia dónde queda lo ancho en cada punto."""
        C, W = np.asarray(C, 'f8'), np.asarray(W, 'f8')
        t = np.gradient(C, axis=0)
        fuera = np.cross(t, W)
        fuera /= np.maximum(1e-6, np.linalg.norm(fuera, axis=1))[:, None]
        v = np.linspace(-1, 1, nv)
        s = np.linspace(0, 1, len(C))
        P = C[:, None] + W[:, None] * v[None, :, None] + fuera[:, None] * (riza * np.sin(v[None] * 5 + s[:, None] * 3 + sem) * (0.25 + np.abs(s - 0.5)[:, None]))[..., None]
        o = malla(S, nombre, P, raso)
        g = o.modifiers.new('g', 'SOLIDIFY')
        g.thickness = 0.010
        return o

    t = np.linspace(0, 1, 60)
    zn = 0.36  # el nudo
    F = -0.18
    # el listón del que cuelga sube derecho y se sale del cuadro
    tira('cuelga', np.stack([0.03 * np.sin(t * 5), 0 * t + F * 0.4, zn + t * 5.2], 1), np.stack([0.155 + 0 * t, 0.05 * np.sin(t * 6), 0 * t], 1), riza=0.012)
    for l in (-1, 1):
        g = np.sin(np.pi * t)
        lazo = np.stack([l * (0.86 * g ** 0.82), F - 0.30 * np.sin(2 * np.pi * t) * (0.4 + g) * 0.8 - 0.06, zn + 0.20 * g - 0.10 * t * l * 0], 1)
        ancho = 0.075 + 0.215 * g ** 1.1
        tira('lazo', lazo, np.stack([-l * 0.10 * g * ancho * 3, 0.16 * ancho, ancho], 1), riza=0.040, sem=l)
        # las puntas caen al frente, con una vuelta suave y cortadas en diagonal
        k = t
        punta = np.stack([l * (0.10 + 0.34 * k + 0.09 * np.sin(k * 6.2 + l)), F - 0.22 - 1.02 * np.sin(k * 1.9) ** 0.9 - 0.05 * np.sin(k * 7), zn - 0.02 - 1.55 * k * (1 - 0.06 * l)], 1)
        an = 0.07 + 0.095 * np.minimum(1, k * 5)
        tira('punta', punta, np.stack([an, 0.55 * an * np.sin(k * 5 + l), l * 0.22 * an + an * 0.55 * np.clip((k - 0.93) / 0.07, 0, 1)], 1), riza=0.016, sem=l * 2)
    S.torno('nudo', [(0.0001, -0.13), (0.09, -0.125), (0.125, -0.06), (0.13, 0.0), (0.125, 0.06), (0.09, 0.125), (0.0001, 0.13)], raso, (0, F - 0.07, zn), 40)
    c.alambre('amarre', [(0.17 * math.cos(q), 0.17 * math.sin(q) - 0.0, 0.20 + 0.012 * q) for q in np.linspace(0, 12.5, 80)], 0.028, raso)

    # el papel de atrás recibe la sombra
    pared = S.caja('pared', (30, 0.05, 30), (0, 0.95, 0), S.mat('papel', (0.93, 0.94, 0.98), rug=0.8), radio=0)
    pared.is_shadow_catcher = True
    S.camara((0, -22, -0.2), (0, 0, -0.2), 85)
    S.encaja([(-1.75, 0, 1.75), (1.75, 0, -2.45)], (0.06, 0.18, 0.94, 0.94))
    S.luz('ventana', (-5.5, -7.5, 6.5), (0, 0, -0.4), 3.6, 1250, (1, 0.965, 0.91))
    S.luz('contra', (4.6, 1.0, 3.0), (0, 0, -0.4), 1.6, 160, (0.86, 0.93, 1), alto=3)
    S.foto('sabila')
    S.guarda(ancla=[round(v / d, 4) for v, d in zip(S.px((0, 0, zn)), (S.W, S.H))])

if SOLO in ('', 'sombra'):
    # la sombra de una palma: hojas de areca entre el sol y el papel, cada una a su distancia
    S = Set('sombra', 1400, 1400, 64, fondo=(0, 0, 0), luz_fondo=0)
    S.s.view_settings.view_transform = 'Raw'
    S.s.view_settings.look = 'None'
    r = azar(3)
    m = S.mat('hoja', (0.05, 0.1, 0.04), rug=0.6)

    def hojita(p, d, L, W, z):
        u = np.linspace(0, 1, 14)
        n = Vector((-d.y, d.x, 0))
        P = np.zeros((14, 3, 3))
        for i, k in enumerate(u):
            q = p + d * L * k + Vector((0.10 * L * k * k, -0.16 * L * k * k, 0))
            w = W * (math.sin(math.pi * min(1, k * 0.94 + 0.05)) ** 0.75)
            for j, l in enumerate((-1, 0, 1)):
                P[i, j] = tuple(q + n * w * l + Vector((0, 0, z)))
        malla(S, 'h', P, m, uv=False)

    def palma(x, y, ang, L, z, k=1.0):
        a = math.radians(ang)
        p = Vector((x, y, 0))
        n = 30
        for i in range(n):
            t = i / (n - 1)
            b = a - 0.95 * t ** 1.5
            d = Vector((math.cos(b), math.sin(b), 0))
            q = p + d * (L / n)
            P = np.array([[tuple(p + Vector((-d.y, d.x, 0)) * 0.028 * l * (1.2 - t) + Vector((0, 0, z))) for l in (-1, 1)], [tuple(q + Vector((-d.y, d.x, 0)) * 0.028 * l * (1.2 - t) + Vector((0, 0, z))) for l in (-1, 1)]])
            malla(S, 'v', P, m, uv=False)
            if t > 0.10:
                l_ = (0.55 + 1.05 * math.sin(math.pi * (0.12 + 0.80 * t))) * k
                for l in (-1, 1):
                    g = b + l * math.radians(58 - 26 * t + r.uniform(-4, 4))
                    hojita(q, Vector((math.cos(g), math.sin(g), 0)), l_ * r.uniform(0.92, 1.08), 0.062 * k * r.uniform(0.9, 1.15), z)
            p = q

    palma(5.6, 1.2, 168, 8.2, 0.9, 1.25)
    palma(5.8, 4.4, 198, 7.4, 1.5, 1.3)
    palma(5.4, -2.2, 140, 6.4, 2.3, 1.35)
    S.caja('papel', (30, 30, 0.02), (0, 0, -0.01), S.mat('papel', (0.9, 0.9, 0.9), rug=1.0, Specular_IOR_Level=0.0), radio=0)
    S.camara((0, 0, 40), (0, 0, 0), 50)
    S.cam.data.type, S.cam.data.ortho_scale = 'ORTHO', 10
    d = bpy.data.lights.new('sol', 'SUN')
    d.energy, d.angle = 3.0, math.radians(5.2)
    o = bpy.data.objects.new('sol', d)
    S.s.collection.objects.link(o)
    o.location = (0, 0, 20)
    S._mira(o, (-0.9, -1.4, 17.5))
    for q in S.s.objects:
        if q.type == 'MESH' and q.name[0] in 'hv' and q.name != 'papel':
            q.visible_camera = False
    S.foto('sombra')
    S.guarda()

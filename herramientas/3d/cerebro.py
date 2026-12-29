"""El cerebro hecho de un solo cable, y ese mismo cable ya enrollado en el aro de Soma.

    SOMA_3D=<carpeta> python cerebro.py <cerebro_curva.npz> [--borrador] [--solo=cerebro|aro]

El cable se dibuja solo en la página sin guardar ni un cuadro: además de la foto sale un mapa que dice, en cada punto,
en qué parte del cable cae (rojo), qué tan al centro del cable (verde) y qué tan cerca (azul). La página nada más
enseña lo que ya nació. Por eso el cerebro va en dos fotos: la de atrás es lo que se ve mientras falta lo de adelante.
"""
import math
import os
import sys

import bpy
import numpy as np

import base
from cerebro_curva import curva, empareja, suaviza

COLOR = (1.0, 0.13, 0.125)
SOLO = next((a.split('=')[1] for a in sys.argv if a.startswith('--solo=')), '')
GIRO = math.radians(34)  # de frente, tirando a la izquierda: hacia donde está la frase


def cable(S, nombre, p, r, mat, de, a, lados=18):
    """Un cable a lo largo de `p`; `de` y `a`: qué parte del total es, para saber cuándo nace."""
    p = np.asarray(p, 'f8')
    n, t = len(p), np.gradient(p, axis=0)
    t /= np.linalg.norm(t, axis=1)[:, None]
    u = np.zeros_like(p)
    q = np.cross(t[0], [0.31, 0.2, 0.93])
    for i in range(n):  # la sección se va cargando sin torcerse
        q = q - t[i] * (q @ t[i])
        q /= np.linalg.norm(q)
        u[i] = q
    w = np.cross(t, u)
    g = np.linspace(0, 2 * np.pi, lados, endpoint=False)
    v = p[:, None] + r * (np.cos(g)[None, :, None] * u[:, None] + np.sin(g)[None, :, None] * w[:, None])
    i, j = np.meshgrid(np.arange(n - 1), np.arange(lados), indexing='ij')
    k = (j + 1) % lados
    f = np.stack([i * lados + j, i * lados + k, (i + 1) * lados + k, (i + 1) * lados + j], -1).reshape(-1, 4)
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(v.reshape(-1, 3).tolist(), [], f.tolist())
    me.shade_smooth()
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    at = me.attributes.new('nace', 'FLOAT', 'POINT')
    at.data.foreach_set('value', np.repeat(de + (a - de) * s / s[-1], lados).astype('f4'))
    return S._pon(nombre, me, mat)


def largo(p):
    return np.linalg.norm(np.diff(p, axis=0), axis=1).sum()


def goma(S, nombre, color, rug=0.3):
    """Silicón: brilla suave y la luz se le mete tantito."""
    return S.mat(nombre, color, rug=rug, Coat_Weight=0.35, Coat_Roughness=0.16, Subsurface_Weight=0.22, Subsurface_Radius=(0.10, 0.035, 0.03), Subsurface_Scale=0.5)


def datos(S, nombre, cerca, lejos):
    """El mapa: nacimiento, centro del cable y cercanía. Un solo rayo por punto, sin suavizar: son datos, no una foto."""
    m = bpy.data.materials.new('datos')
    nt = m.node_tree
    nt.nodes.clear()
    N = lambda t: nt.nodes.new(t)
    at, junto, em, sale, geo, pt, cam, rango = N('ShaderNodeAttribute'), N('ShaderNodeCombineColor'), N('ShaderNodeEmission'), N('ShaderNodeOutputMaterial'), N('ShaderNodeNewGeometry'), N('ShaderNodeVectorMath'), N('ShaderNodeCameraData'), N('ShaderNodeMapRange')
    at.attribute_name = 'nace'
    pt.operation = 'DOT_PRODUCT'
    rango.inputs['From Min'].default_value, rango.inputs['From Max'].default_value = lejos, cerca
    nt.links.new(geo.outputs['Normal'], pt.inputs[0])
    nt.links.new(geo.outputs['Incoming'], pt.inputs[1])
    nt.links.new(cam.outputs['View Z Depth'], rango.inputs['Value'])
    nt.links.new(at.outputs['Fac'], junto.inputs[0])
    nt.links.new(pt.outputs['Value'], junto.inputs[1])
    nt.links.new(rango.outputs['Result'], junto.inputs[2])
    nt.links.new(junto.outputs[0], em.inputs[0])
    nt.links.new(em.outputs[0], sale.inputs[0])
    s, c = S.s, S.s.cycles
    antes = {o: list(o.data.materials) for o in s.objects if o.type == 'MESH'}
    for o in antes:
        for i in range(len(o.data.materials)):
            o.data.materials[i] = m
    q = (s.view_settings.view_transform, s.view_settings.look, c.use_denoising, c.pixel_filter_type, c.filter_width, c.use_adaptive_sampling)
    s.view_settings.look = 'None'
    s.view_settings.view_transform = 'Raw'
    c.use_denoising, c.pixel_filter_type, c.filter_width, c.use_adaptive_sampling = False, 'BOX', 0.01, False
    S._render(os.path.join(S.dir, nombre + '.png'), 1)
    s.view_settings.view_transform, s.view_settings.look, c.use_denoising, c.pixel_filter_type, c.filter_width, c.use_adaptive_sampling = q
    for o, ms in antes.items():
        for i, x in enumerate(ms):
            o.data.materials[i] = x


def luces(S):
    S.luz('grande', (-3.4, -3.8, 4.4), (0, 0, 0.1), 3.0, 520, (1, 0.97, 0.94))
    S.luz('frente', (1.6, -6.0, 0.8), (0, 0, 0), 3.4, 120, (1, 0.93, 0.92))
    S.luz('orilla', (3.8, 2.4, 2.2), (0, 0, 0), 1.6, 330, (0.78, 0.88, 1), alto=3.4)
    S.luz('orilla2', (-3.6, 3.2, 0.2), (0, 0, 0), 1.0, 130, (1, 0.62, 0.72), alto=2.6)


def limpio(S):
    """Los colores salen como son, sin apagarse: van sobre el azul de la página."""
    S.s.view_settings.view_transform = 'Khronos PBR Neutral'
    S.s.view_settings.look = 'None'


if SOLO in ('', 'cerebro'):
    q = np.load(next(a for a in sys.argv[1:] if a.endswith('.npz')))
    G = float(q['grueso'])
    S = base.Set('cerebro', 1300, 1560, 96, fondo=(0.03, 0.12, 1.0), luz_fondo=0.42)
    limpio(S)
    S.s.render.film_transparent = True
    S.s.render.image_settings.color_mode = 'RGBA'
    S.s.cycles.max_bounces = 8
    frente, lado = np.array([-math.cos(GIRO), -math.sin(GIRO), 0]), np.array([math.sin(GIRO), -math.cos(GIRO), 0])
    pon = lambda p: p[:, :1] * frente + p[:, 1:2] * lado + p[:, 2:3] * np.array([0, 0, 1.0])

    def abre(p, junto):  # el aro se corta por abajo, donde no se ve
        i = int(np.argmin(np.linalg.norm(p - junto, axis=1)))
        return empareja(np.concatenate([p[i:], p[:i]]), 0.03)

    izq, der = abre(q['izq'], np.array([-0.1, 0.12, -0.36])), abre(q['der'], np.array([-0.1, -0.12, -0.36]))
    # el tallo sube desde abajo, y con ese mismo cable se enrolla el cerebelo
    chico, vueltas = [], 5.0
    for t in np.linspace(0, 1, 420):
        s = -1 + 2 * t
        r = math.sqrt(max(0.05, 1 - (s * 0.93) ** 2))
        g = t * vueltas * 2 * math.pi + 0.6
        chico.append((-0.60 + 0.34 * r * math.cos(g), 0.47 * r * math.sin(g), -0.50 + 0.235 * s))
    chico = np.array(chico)
    tallo = np.array([(-0.30, 0.0, z) for z in np.linspace(-4.2, -0.95, 90)])
    k = np.clip((-0.72 - tallo[:, 2]) / 0.95, 0, 1)  # una curva suave, y ya abajo va derecho: la página lo alarga
    tallo[:, 0] += 0.085 * np.sin(k * math.pi) ** 2
    une = lambda a, b, f=0.5: curva(a[-1], (a[-1] - a[-2]) / np.linalg.norm(a[-1] - a[-2]) * f, b[0], (b[1] - b[0]) / np.linalg.norm(b[1] - b[0]) * f)
    atras = suaviza(empareja(np.concatenate([tallo, une(tallo, chico, 1.1), chico, une(chico, der), der]), 0.03), 6)
    delante = suaviza(empareja(np.concatenate([der[-3:], une(der, izq), izq]), 0.03), 6)
    LA, LD = largo(atras), largo(delante)
    m = goma(S, 'goma', COLOR)
    r = G / 2 * 1.05
    cable(S, 'atras', pon(atras), r, m, 0, LA / (LA + LD))
    ob = cable(S, 'delante', pon(delante), r, m, LA / (LA + LD), 1)
    S.camara((0, -9.4, 3.5), (0, 0, -0.06), 85)
    S.encaja([tuple(v) for v in pon(np.concatenate([izq, der]))[::9]], (0.085, 0.055, 0.915, 0.72))
    luces(S)
    cerca, lejos = 8.6, 11.4
    S.foto('frente')
    datos(S, 'frente-d', cerca, lejos)
    ob.hide_render = True
    S.foto('fondo', max(24, S.muestras // 2))
    datos(S, 'fondo-d', cerca, lejos)
    S.guarda(nace=[LA / (LA + LD)], largo=LA + LD)

if SOLO in ('', 'aro'):
    # El mismo cable, enrollado plano como lo guarda alguien ordenado. Visto desde arriba es el aro de Soma: por
    # fuera mide 1; el punto lo pone la página, porque llega brincando.
    GR, VUELTAS = 0.076, 4
    S = base.Set('aro', 1300, 1300, 96, fondo=(0.03, 0.12, 1.0), luz_fondo=0.42)
    limpio(S)
    S.s.render.film_transparent = True
    S.s.render.image_settings.color_mode = 'RGBA'
    t = np.linspace(0, 1, 1500)
    az = np.random.default_rng(4)
    # sale de abajo a la izquierda (de donde se fue el otro) y va cerrando el círculo
    g = -math.pi * 0.5 - t * VUELTAS * 2 * math.pi
    r = 1 - GR / 2 - t * VUELTAS * GR * 1.012
    tiembla = sum(a * np.sin(g * w + f) for a, w, f in ((0.0022, 0.73, 0.4), (0.0016, 1.37, 2.1), (0.0010, 2.9, 4.4)))
    vuelta = np.stack([(r + tiembla) * np.cos(g), (r + tiembla) * np.sin(g), np.full_like(t, GR / 2)], 1)
    p = empareja(vuelta, 0.012)
    m = goma(S, 'goma', COLOR)
    ob = cable(S, 'aro', p, GR / 2, m, 0, 1, 20)
    # las puntas van redondeadas
    for nombre, q, d in (('cabo0', p[0], p[1]), ('cabo1', p[-1], p[-2])):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=GR / 2, location=q)
        o = bpy.context.object
        o.data.materials.append(m)
        o.data.shade_smooth()
        at = o.data.attributes.new('nace', 'FLOAT', 'POINT')
        at.data.foreach_set('value', np.full(len(o.data.vertices), 0.0 if nombre == 'cabo0' else 1.0, 'f4'))
    piso = S.caja('piso', (12, 12, 0.02), (0, 0, -0.01), S.mat('piso', (0.006, 0.065, 1.0), rug=0.6), radio=0)
    piso.is_shadow_catcher = True
    S.camara((0, 0, 9), (0, 0, 0), 85)
    S.encaja([(math.cos(a), math.sin(a), 0) for a in np.linspace(0, 6.28, 40)], (0.06, 0.06, 0.94, 0.94))
    S.luz('grande', (-2.8, 3.0, 4.6), (0, 0, 0), 2.2, 560, (1, 0.97, 0.94))
    S.luz('frente', (0.6, -0.8, 7.6), (0, 0, 0), 2.4, 110, (1, 0.93, 0.92))
    S.luz('orilla', (3.8, -2.8, 1.6), (0, 0, 0), 1.6, 150, (0.78, 0.88, 1), alto=3)
    S.foto('aro')
    piso.hide_render = True
    datos(S, 'aro-d', 8.8, 9.1)
    # por dónde pasa la punta, para que la bolita vaya jalando: de 0 a 1 en la foto
    S.guarda(ruta=[[round(v / d, 4) for v, d in zip(S.px(tuple(q)), (S.W, S.H))] for q in p[:: len(p) // 220]] + [[round(v / d, 4) for v, d in zip(S.px(tuple(p[-1])), (S.W, S.H))]])

if SOLO in ('', 'punto'):
    # El punto de Soma: una bola blanca bien pulida, que cae en medio del aro
    S = base.Set('punto', 900, 900, 128, fondo=(0.06, 0.16, 1.0), luz_fondo=0.36)
    limpio(S)
    S.s.render.film_transparent = True
    S.s.render.image_settings.color_mode = 'RGBA'
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=0.5, location=(0, 0, 0.5))
    o = bpy.context.object
    o.data.shade_smooth()
    o.data.materials.append(S.mat('blanco', (0.93, 0.94, 0.97), rug=0.16, Coat_Weight=0.6, Coat_Roughness=0.04))
    piso = S.caja('piso', (12, 12, 0.02), (0, 0, -0.01), S.mat('piso', (0.006, 0.065, 1.0), rug=0.6), radio=0)
    piso.is_shadow_catcher = True
    S.camara((0, 0, 9), (0, 0, 0.5), 85)
    S.encaja([(0.5 * math.cos(a), 0.5 * math.sin(a), 0.5) for a in np.linspace(0, 6.28, 40)], (0.27, 0.27, 0.73, 0.73))
    S.luz('grande', (-2.2, 2.4, 5.4), (0, 0, 0.4), 3.4, 700, (1, 0.985, 0.97))
    S.luz('frente', (0.4, -0.6, 7.6), (0, 0, 0), 2.0, 130, (1, 0.98, 0.97))
    S.luz('orilla', (3.8, -2.8, 1.6), (0, 0, 0.4), 1.6, 120, (0.78, 0.88, 1), alto=3)
    S.foto('punto')
    S.guarda()

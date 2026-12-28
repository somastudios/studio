"""El taller de la web de Soma: formas, materiales gastados, luz de órbita y render transparente.

Todo se modela con cuentas, sin abrir Blender. Medidas en metros. El sol entra por la izquierda, duro
y blanco como en las fotos de una misión, y desde abajo rebota el azul del planeta.

Cada cosa suelta es una raíz (un objeto o un grupo): esas son las que vuelan y regresan a su lugar.
"""
import json
import math
import os
import random
import time

import bpy  # primero: trae a bmesh y a mathutils
import bmesh
import numpy as np
from mathutils import Euler, Matrix, Quaternion, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(AQUI))
SALIDA = os.environ.get('SOMA_WEB3D', '/tmp/soma-web3d')
TEX = os.path.join(SALIDA, 'texturas')
AZUL = (0.028, 0.19, 1.0)  # el punto de Soma

s = None  # la escena


def nueva(ancho=1440, alto=1440, muestras=48, look='AgX - Medium High Contrast', rebote=1.0):
    global s
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.preferences.addon_enable(module='cycles')
    os.makedirs(SALIDA, exist_ok=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    c = s.cycles
    c.device = 'CPU'
    c.samples = muestras
    c.use_adaptive_sampling = True
    c.adaptive_threshold = 0.025
    c.use_denoising = True
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 5, 2, 3, 5, 8
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 5
    s.render.film_transparent = True
    s.render.use_persistent_data = True
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = ancho, alto, 100
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = look
    # el cielo no se ve: solo alumbra. Abajo, el planeta; arriba, casi nada
    w = bpy.data.worlds.new('orbita')
    s.world = w
    nt = w.node_tree
    bg = nt.nodes['Background']
    geo, sep, ram = nt.nodes.new('ShaderNodeNewGeometry'), nt.nodes.new('ShaderNodeSeparateXYZ'), nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(geo.outputs['Incoming'], sep.inputs[0])
    mp = nt.nodes.new('ShaderNodeMapRange')
    mp.inputs['From Min'].default_value, mp.inputs['From Max'].default_value = -1, 1
    nt.links.new(sep.outputs['Z'], mp.inputs['Value'])
    nt.links.new(mp.outputs['Result'], ram.inputs[0])
    e = ram.color_ramp.elements
    # Incoming apunta hacia quien mira: +z es el rayo que baja al planeta
    e[0].position, e[0].color = 0.42, (0.006, 0.009, 0.018, 1)
    e[1].position, e[1].color = 0.86, (0.10, 0.27, 0.62, 1)
    luz = nt.nodes.new('ShaderNodeLightPath')
    fr, ru, cl = nt.nodes.new('ShaderNodeTexGradient'), nt.nodes.new('ShaderNodeTexNoise'), nt.nodes.new('ShaderNodeValToRGB')
    nt.nodes.remove(fr)
    ru.inputs['Scale'].default_value, ru.inputs['Detail'].default_value = 1.7, 2
    nt.links.new(geo.outputs['Incoming'], ru.inputs['Vector'])
    q = cl.color_ramp.elements
    q[0].position, q[0].color = 0.44, (0, 0, 0, 1)
    q[1].position, q[1].color = 0.66, (1.5, 1.28, 1.0, 1)
    nt.links.new(ru.outputs[0], cl.inputs[0])
    suma, solo = nt.nodes.new('ShaderNodeMix'), nt.nodes.new('ShaderNodeMix')
    suma.data_type = solo.data_type = 'RGBA'
    suma.blend_type, suma.inputs[0].default_value = 'ADD', 1.0
    nt.links.new(ram.outputs[0], suma.inputs[6])
    nt.links.new(cl.outputs[0], suma.inputs[7])
    nt.links.new(luz.outputs['Is Glossy Ray'], solo.inputs[0])
    nt.links.new(ram.outputs[0], solo.inputs[6])
    nt.links.new(suma.outputs[2], solo.inputs[7])
    nt.links.new(solo.outputs[2], bg.inputs[0])
    bg.inputs[1].default_value = 0.85 * rebote
    return s


# ───────────────────────── Materiales ─────────────────────────

MATS = {}


def _coord(nt, suelto):
    """Las texturas se agarran de la posición original: aunque la pieza vuele, su mancha va con ella."""
    at = nt.nodes.new('ShaderNodeAttribute')
    at.attribute_name = 'rest'
    if not suelto:
        return at.outputs['Vector']
    info, mul, suma = nt.nodes.new('ShaderNodeObjectInfo'), nt.nodes.new('ShaderNodeMath'), nt.nodes.new('ShaderNodeVectorMath')
    mul.operation, mul.inputs[1].default_value = 'MULTIPLY', 37.0
    nt.links.new(info.outputs['Random'], mul.inputs[0])
    nt.links.new(at.outputs['Vector'], suma.inputs[0])
    nt.links.new(mul.outputs[0], suma.inputs[1])
    return suma.outputs[0]


def _ruido(nt, co, escala, detalle=5, estira=None, rug=0.55):
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Roughness'].default_value = escala, detalle, rug
    if estira:
        m = nt.nodes.new('ShaderNodeMapping')
        m.inputs['Scale'].default_value = estira
        nt.links.new(co, m.inputs['Vector'])
        co = m.outputs[0]
    nt.links.new(co, n.inputs['Vector'])
    return n.outputs[0]


def _rango(nt, v, a, b, c=0.0, d=1.0):
    m = nt.nodes.new('ShaderNodeMapRange')
    for k, x in (('From Min', a), ('From Max', b), ('To Min', c), ('To Max', d)):
        m.inputs[k].default_value = x
    m.interpolation_type = 'SMOOTHSTEP'
    nt.links.new(v, m.inputs['Value'])
    return m.outputs['Result']


def _mezcla(nt, fac, a, b, modo='MIX'):
    m = nt.nodes.new('ShaderNodeMix')
    m.data_type, m.blend_type = 'RGBA', modo
    if isinstance(fac, (int, float)):
        m.inputs[0].default_value = fac
    else:
        nt.links.new(fac, m.inputs[0])
    for i, x in ((6, a), (7, b)):
        if isinstance(x, tuple):
            m.inputs[i].default_value = (*x[:3], 1)
        else:
            nt.links.new(x, m.inputs[i])
    return m.outputs[2]


def mat(nombre, color=(0.8, 0.8, 0.8), metal=0.0, rug=0.5, varia=0.10, suciedad=0.0, sucio=(0.10, 0.075, 0.05), escala=3.0, grano=0.0, fino=60.0, onda=0.0, ancho=6.0, gasta=None, gasto=0.0, filo=0.0, suelto=True, chorrea=0.0, imagen=None, uv=False, brilla=None, alfa=False, **mas):
    """Un material con vida.

    varia: cuánto cambia el tono de un lado a otro · suciedad/sucio: mugre en manchas · grano/fino:
    relieve chiquito · onda/ancho: abolladuras · gasta/gasto: el color de abajo que asoma en manchas ·
    filo: lo mismo, en las orillas · chorrea: escurrimientos verticales · imagen: un letrero pintado."""
    if nombre in MATS:
        return MATS[nombre]
    m = bpy.data.materials.new(nombre)
    MATS[nombre] = m
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    co = _coord(nt, suelto)
    col = tuple(color)
    if imagen:
        im = nt.nodes.new('ShaderNodeTexImage')
        im.image = bpy.data.images.load(imagen, check_existing=True)
        im.interpolation = 'Cubic'
        if uv:
            u = nt.nodes.new('ShaderNodeUVMap')
            nt.links.new(u.outputs[0], im.inputs[0])
        if alfa:
            col = im.outputs['Color']
            nt.links.new(im.outputs['Alpha'], b.inputs['Alpha'])
        else:
            col = _mezcla(nt, im.outputs['Alpha'], col, im.outputs['Color'])
    if varia:
        r = _ruido(nt, co, escala, 3)
        hsv = nt.nodes.new('ShaderNodeHueSaturation')
        nt.links.new(_rango(nt, r, 0.3, 0.7, 1 - varia, 1 + varia), hsv.inputs['Value'])
        if isinstance(col, tuple):
            hsv.inputs['Color'].default_value = (*col[:3], 1)
        else:
            nt.links.new(col, hsv.inputs['Color'])
        col = hsv.outputs[0]
    if gasta is not None and gasto:
        r = _ruido(nt, co, escala * 2.3, 5, rug=0.68)
        col = _mezcla(nt, _rango(nt, r, 0.66 - gasto * 0.22, 0.68 - gasto * 0.2), col, gasta)
    if filo:
        bev, geo, dot = nt.nodes.new('ShaderNodeBevel'), nt.nodes.new('ShaderNodeNewGeometry'), nt.nodes.new('ShaderNodeVectorMath')
        bev.samples = 4
        bev.inputs['Radius'].default_value = filo
        dot.operation = 'DOT_PRODUCT'
        nt.links.new(bev.outputs[0], dot.inputs[0])
        nt.links.new(geo.outputs['Normal'], dot.inputs[1])
        r = _ruido(nt, co, 14, 4, rug=0.7)
        sube = nt.nodes.new('ShaderNodeMath')
        sube.operation = 'MULTIPLY'
        nt.links.new(_rango(nt, dot.outputs['Value'], 0.995, 0.86), sube.inputs[0])
        nt.links.new(_rango(nt, r, 0.38, 0.62), sube.inputs[1])
        col = _mezcla(nt, sube.outputs[0], col, gasta or tuple(min(1, c * 1.8 + 0.12) for c in color))
    if chorrea:
        r = _ruido(nt, co, 1.0, 4, (9, 9, 0.7), 0.6)
        col = _mezcla(nt, _rango(nt, r, 0.5, 0.78, 0, chorrea), col, sucio)
    if suciedad:
        r = _ruido(nt, co, escala * 0.8, 4, rug=0.65)
        col = _mezcla(nt, _rango(nt, r, 0.42, 0.8, 0, suciedad), col, sucio)
    if isinstance(col, tuple):
        b.inputs['Base Color'].default_value = (*col[:3], 1)
    else:
        nt.links.new(col, b.inputs['Base Color'])
    b.inputs['Metallic'].default_value = metal
    r = _ruido(nt, co, escala * 4, 2)
    nt.links.new(_rango(nt, r, 0.3, 0.72, max(0.02, rug * 0.72), min(1, rug * 1.28)), b.inputs['Roughness'])
    normal = None
    for fuerza, tam, dist in ((onda, ancho, 0.02), (grano, fino, 0.004)):
        if not fuerza:
            continue
        bu = nt.nodes.new('ShaderNodeBump')
        bu.inputs['Strength'].default_value = min(1, fuerza)
        bu.inputs['Distance'].default_value = dist * max(1, fuerza)
        nt.links.new(_ruido(nt, co, tam, 3, rug=0.6), bu.inputs['Height'])
        if normal:
            nt.links.new(normal, bu.inputs['Normal'])
        normal = bu.outputs[0]
    if normal:
        nt.links.new(normal, b.inputs['Normal'])
    if brilla:
        b.inputs['Emission Color'].default_value = (*brilla[0], 1)
        b.inputs['Emission Strength'].default_value = brilla[1]
        if imagen:
            nt.links.new(col if not isinstance(col, tuple) else im.outputs['Color'], b.inputs['Emission Color'])
    for k, v in mas.items():
        i = b.inputs[k.replace('_', ' ')]
        i.default_value = (*v, 1) if isinstance(v, tuple) and len(v) == 3 and 'Color' in k else v
    return m


def rejilla(nombre, color, junta, tam=(0.2, 0.2), corre=0.0, ancho=0.012, rug=0.35, varia=0.08, hunde=0.6, eje='xz', suciedad=0.0, sucio=(0.1, 0.08, 0.06), grano=0.0, coat=0.0, suelto=False):
    """Ladrillo, azulejo o loseta, según el tamaño y cuánto se corre cada hilada."""
    if nombre in MATS:
        return MATS[nombre]
    m = bpy.data.materials.new(nombre)
    MATS[nombre] = m
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    co = _coord(nt, suelto)
    sep, jun = nt.nodes.new('ShaderNodeSeparateXYZ'), nt.nodes.new('ShaderNodeCombineXYZ')
    nt.links.new(co, sep.inputs[0])
    ej = {'x': 0, 'y': 1, 'z': 2}
    if eje == 'lados':  # sirve para las dos caras de una esquina
        su = nt.nodes.new('ShaderNodeMath')
        nt.links.new(sep.outputs[0], su.inputs[0])
        nt.links.new(sep.outputs[1], su.inputs[1])
        nt.links.new(su.outputs[0], jun.inputs[0])
        nt.links.new(sep.outputs[2], jun.inputs[1])
    else:
        nt.links.new(sep.outputs[ej[eje[0]]], jun.inputs[0])
        nt.links.new(sep.outputs[ej[eje[1]]], jun.inputs[1])
    t = nt.nodes.new('ShaderNodeTexBrick')
    t.offset, t.squash = corre, 1
    t.inputs['Color1'].default_value = (*[c * (1 - varia) for c in color], 1)
    t.inputs['Color2'].default_value = (*[min(1, c * (1 + varia)) for c in color], 1)
    t.inputs['Mortar'].default_value = (*junta, 1)
    t.inputs['Scale'].default_value = 1
    t.inputs['Mortar Size'].default_value = ancho
    t.inputs['Mortar Smooth'].default_value = 0.2
    t.inputs['Brick Width'].default_value, t.inputs['Row Height'].default_value = tam
    nt.links.new(jun.outputs[0], t.inputs['Vector'])
    col = t.outputs['Color']
    if suciedad:
        col = _mezcla(nt, _rango(nt, _ruido(nt, co, 2.4, 4, rug=0.65), 0.4, 0.78, 0, suciedad), col, sucio)
    nt.links.new(col, b.inputs['Base Color'])
    nt.links.new(_rango(nt, t.outputs['Fac'], 0, 1, rug, 0.85), b.inputs['Roughness'])
    bu = nt.nodes.new('ShaderNodeBump')
    bu.invert = True
    bu.inputs['Strength'].default_value, bu.inputs['Distance'].default_value = hunde, 0.01
    nt.links.new(t.outputs['Fac'], bu.inputs['Height'])
    if grano:
        g = nt.nodes.new('ShaderNodeBump')
        g.inputs['Strength'].default_value, g.inputs['Distance'].default_value = grano, 0.004
        nt.links.new(_ruido(nt, co, 45, 2), g.inputs['Height'])
        nt.links.new(g.outputs[0], bu.inputs['Normal'])
    nt.links.new(bu.outputs[0], b.inputs['Normal'])
    if coat:
        b.inputs['Coat Weight'].default_value = coat
        b.inputs['Coat Roughness'].default_value = 0.08
    return m


def vidrio(nombre='vidrio', color=(0.93, 0.98, 0.97), rug=0.02, ior=1.2):
    """Vidrio delgado: refleja el sol y deja ver adentro sin comerse la luz."""
    if nombre in MATS:
        return MATS[nombre]
    m = bpy.data.materials.new(nombre)
    MATS[nombre] = m
    nt = m.node_tree
    sale = nt.nodes['Material Output']
    nt.nodes.remove(nt.nodes['Principled BSDF'])
    pasa, bri, fre, mez = (nt.nodes.new(x) for x in ('ShaderNodeBsdfTransparent', 'ShaderNodeBsdfAnisotropic', 'ShaderNodeFresnel', 'ShaderNodeMixShader'))
    pasa.inputs[0].default_value = (*color, 1)
    bri.inputs['Roughness'].default_value = rug
    fre.inputs['IOR'].default_value = 1.45
    # por atrás el vidrio se vería como espejo negro: ahí solo deja pasar
    geo, no, por = nt.nodes.new('ShaderNodeNewGeometry'), nt.nodes.new('ShaderNodeMath'), nt.nodes.new('ShaderNodeMath')
    no.operation, no.inputs[0].default_value, por.operation = 'SUBTRACT', 1.0, 'MULTIPLY'
    nt.links.new(geo.outputs['Backfacing'], no.inputs[1])
    nt.links.new(no.outputs[0], por.inputs[0])
    nt.links.new(fre.outputs[0], por.inputs[1])
    nt.links.new(por.outputs[0], mez.inputs[0])
    nt.links.new(pasa.outputs[0], mez.inputs[1])
    nt.links.new(bri.outputs[0], mez.inputs[2])
    nt.links.new(mez.outputs[0], sale.inputs['Surface'])
    return m


def foco(nombre, color, fuerza):
    if nombre in MATS:
        return MATS[nombre]
    m = bpy.data.materials.new(nombre)
    MATS[nombre] = m
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*[min(1, c) for c in color], 1)
    b.inputs['Emission Color'].default_value = (*color, 1)
    b.inputs['Emission Strength'].default_value = fuerza
    return m


# ───────────────────────── Formas ─────────────────────────

RAICES = []  # lo que vuela
_grupo = [None]
CLASE = ['cosa']  # de qué tipo es lo que se está haciendo: decide cómo vuela


class clase:
    def __init__(self, c):
        self.c = c

    def __enter__(self):
        self.antes, CLASE[0] = CLASE[0], self.c

    def __exit__(self, *_):
        CLASE[0] = self.antes


def _raiz(o):
    o['clase'] = CLASE[0]
    RAICES.append(o)


def _marca(me):
    """Guarda en cada vértice dónde nació, para que las texturas no se resbalen."""
    n = len(me.vertices)
    co = np.empty(n * 3, 'f4')
    me.vertices.foreach_get('co', co)
    a = me.attributes.get('rest') or me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT')
    a.data.foreach_set('vector', co)


def pon(nombre, me, mats=None, pos=(0, 0, 0), giro=(0, 0, 0), esc=1, liso=None, normales=False):
    if mats is not None and not me.materials:
        for m in mats if isinstance(mats, (list, tuple)) else [mats]:
            me.materials.append(m)
    if liso is not None:
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(liso))
    if 'rest' not in me.attributes:
        _marca(me)
    o = bpy.data.objects.new(nombre, me)
    s.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = [math.radians(g) for g in giro]
    o.scale = (esc, esc, esc) if isinstance(esc, (int, float)) else esc
    if normales:
        o.modifiers.new('n', 'WEIGHTED_NORMAL').keep_sharp = True
    if _grupo[0]:
        o.parent = _grupo[0]
    else:
        _raiz(o)
    return o


class grupo:
    """Varias piezas que se mueven como una sola: `with grupo('trompo', (x, y, z)) as g:`"""

    def __init__(self, nombre, pos=(0, 0, 0), giro=(0, 0, 0), esc=1):
        g = self.g = bpy.data.objects.new(nombre, None)
        s.collection.objects.link(g)
        g.location, g.rotation_euler, g.scale = pos, [math.radians(x) for x in giro], (esc,) * 3
        self.antes = _grupo[0]
        if self.antes:
            g.parent = self.antes
        else:
            _raiz(g)

    def __enter__(self):
        _grupo[0] = self.g
        return self.g

    def __exit__(self, *_):
        _grupo[0] = self.antes


def _de_bm(bm, nombre):
    me = bpy.data.meshes.new(nombre)
    bm.to_mesh(me)
    bm.free()
    return me


def caja(nombre, tam, pos, m, bisel=0.01, pasos=2, giro=(0, 0, 0), base=False):
    """`base`: la posición es el centro de abajo y no el centro."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=tam, verts=bm.verts)
    if base:
        bmesh.ops.translate(bm, vec=(0, 0, tam[2] / 2), verts=bm.verts)
    b = min(bisel, min(tam) * 0.45)
    if b > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, segments=pasos, profile=0.5, affect='EDGES')
    return pon(nombre, _de_bm(bm, nombre), m, pos, giro, liso=50, normales=b > 0)


def torno(nombre, perfil, m, pos=(0, 0, 0), giro=(0, 0, 0), lados=48, liso=40, esc=1, onda=None):
    """Una pieza torneada. `perfil`: puntos (radio, altura) de abajo hacia arriba. `onda(a, z)`: factor del radio."""
    v, f = [], []
    n = len(perfil)
    for i in range(lados):
        a = 2 * math.pi * i / lados
        for r, z in perfil:
            k = r * (onda(a, z) if onda else 1)
            v.append((k * math.cos(a), k * math.sin(a), z))
    for i in range(lados):
        j = (i + 1) % lados
        f += [(i * n + k, j * n + k, j * n + k + 1, i * n + k + 1) for k in range(n - 1)]
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(v, [], f)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    return pon(nombre, me, m, pos, giro, esc, liso=liso)


def redondo(r, h, b=0.01, n=4):
    """El perfil de un cilindro con las orillas suaves."""
    b = min(b, r * 0.95, h * 0.49)
    q = [math.pi / 2 * i / n for i in range(n + 1)]
    return [(0, 0)] + [(r - b + b * math.sin(a), b - b * math.cos(a)) for a in q] + [(r - b + b * math.cos(a), h - b + b * math.sin(a)) for a in q] + [(0, h)]


def cil(nombre, r, h, pos, m, bisel=0.01, giro=(0, 0, 0), lados=40, acostado=None):
    if acostado:
        giro = {'x': (0, 90, 0), 'y': (-90, 0, 0)}[acostado]
    return torno(nombre, redondo(r, h, bisel), m, pos, giro, lados)


def bola(nombre, r, pos, m, esc=(1, 1, 1), sub=4, giro=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    bmesh.ops.scale(bm, vec=esc, verts=bm.verts)
    return pon(nombre, _de_bm(bm, nombre), m, pos, giro, liso=180)


def tubo(nombre, puntos, r, m, pos=(0, 0, 0), giro=(0, 0, 0), cierra=False, lados=5, suave=True, tapa=True):
    """Un cable, un tubo o un alambre que pasa por esos puntos."""
    cu = bpy.data.curves.new(nombre, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = r, lados, tapa
    cu.resolution_u = 10
    sp = cu.splines.new('NURBS' if suave else 'POLY')
    sp.points.add(len(puntos) - 1)
    for p, q in zip(sp.points, puntos):
        p.co = (*q, 1)
    if suave:
        sp.order_u, sp.use_endpoint_u = min(4, len(puntos)), True
    sp.use_cyclic_u = cierra
    return _curva(nombre, cu, m, pos, giro, 50)


def _curva(nombre, cu, m, pos, giro, liso):
    o = bpy.data.objects.new(nombre + '-c', cu)
    s.collection.objects.link(o)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o)
    bpy.data.curves.remove(cu)
    me.materials.clear()
    me.name = nombre
    return pon(nombre, me, m, pos, giro, liso=liso)


def placa(nombre, contornos, grueso, m, pos=(0, 0, 0), giro=(0, 0, 0), bisel=0.004, liso=35, pasos=2):
    """Una silueta plana con grosor. `contornos`: listas de (x, y); los de adentro son hoyos."""
    cu = bpy.data.curves.new(nombre, 'CURVE')
    cu.dimensions, cu.fill_mode = '2D', 'BOTH'
    cu.extrude, cu.bevel_depth, cu.bevel_resolution = max(0, grueso / 2 - bisel), bisel, pasos
    cu.offset = -bisel
    for c in contornos:
        sp = cu.splines.new('POLY')
        sp.points.add(len(c) - 1)
        for p, q in zip(sp.points, c):
            p.co = (q[0], q[1], 0, 1)
        sp.use_cyclic_u = True
    return _curva(nombre, cu, m, pos, giro, liso)


def hoja(nombre, fila, cols, filas, m, pos=(0, 0, 0), giro=(0, 0, 0), grueso=0, liso=60):
    """Una superficie de rejilla: `fila(u, v)` da el punto (x, y, z), con u y v de 0 a 1."""
    v = [fila(i / (cols - 1), j / (filas - 1)) for j in range(filas) for i in range(cols)]
    f = [(j * cols + i, j * cols + i + 1, (j + 1) * cols + i + 1, (j + 1) * cols + i) for j in range(filas - 1) for i in range(cols - 1)]
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(v, [], f)
    uv = me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        for li, vi in zip(p.loop_indices, p.vertices):
            uv.data[li].uv = ((vi % cols) / (cols - 1), (vi // cols) / (filas - 1))
    o = pon(nombre, me, m, pos, giro, liso=liso)
    if grueso:
        so = o.modifiers.new('g', 'SOLIDIFY')
        so.thickness = grueso
    return o


def letrero(nombre, ancho, alto, m, pos, giro=(0, 0, 0)):
    """Un plano con su imagen completa, de frente a -y."""
    return hoja(nombre, lambda u, v: ((u - 0.5) * ancho, 0, (v - 0.5) * alto), 2, 2, m, pos, giro)


def copia(o, pos, giro=(0, 0, 0), esc=1):
    """Otra igual, sin gastar memoria."""
    n = o.copy()
    s.collection.objects.link(n)
    n.location, n.rotation_euler, n.scale = pos, [math.radians(g) for g in giro], (esc,) * 3
    n.parent = _grupo[0]
    if not _grupo[0]:
        _raiz(n)
    return n


# ───────────────────────── Muros que se rompen ─────────────────────────

def pedazos(poligono, n, semilla=0, filo=0.055, paso=0.11):
    """Parte una silueta (shapely) en pedazos que embonan, con la orilla quebrada."""
    from scipy.spatial import Voronoi
    from shapely.geometry import LineString, MultiLineString, Polygon, box
    from shapely.ops import polygonize, unary_union

    rnd = np.random.default_rng(semilla)
    x0, y0, x1, y1 = poligono.bounds
    pts = []
    while len(pts) < n:
        p = rnd.uniform((x0, y0), (x1, y1))
        if all(math.hypot(*(p - q)) > 0.42 * math.sqrt((x1 - x0) * (y1 - y0) / n) for q in pts):
            pts.append(p)
    lejos = max(x1 - x0, y1 - y0) * 6
    vor = Voronoi(np.array(pts + [(x0 - lejos, y0), (x1 + lejos, y1), (x0, y1 + lejos), (x1, y0 - lejos)]))
    ruido = rnd.uniform(0, 100, 4)

    def quiebra(p):
        a = math.sin(p[0] * 21.7 + ruido[0]) + math.sin(p[1] * 27.3 + ruido[1]) + 0.8 * math.sin((p[0] + p[1]) * 61 + ruido[2])
        b = math.cos(p[1] * 23.1 + ruido[3]) + math.sin(p[0] * 31.7 + ruido[1]) + 0.8 * math.cos((p[0] - p[1]) * 57 + ruido[0])
        return (p[0] + a * filo / 2.6, p[1] + b * filo / 2.6)

    lineas = []
    for a, b in vor.ridge_vertices:
        if a < 0 or b < 0:
            continue
        p, q = vor.vertices[a], vor.vertices[b]
        k = max(2, int(math.hypot(*(q - p)) / paso))
        if k > 4000:
            k = 4000
        lineas.append(LineString([quiebra(p + (q - p) * i / k) for i in range(k + 1)]))
    marco = box(x0 - 1, y0 - 1, x1 + 1, y1 + 1)
    red = unary_union([ln.intersection(marco) for ln in lineas] + [marco.exterior])
    sale = []
    for c in polygonize(red):
        c = c.intersection(poligono)
        for g in getattr(c, 'geoms', [c]):
            if isinstance(g, Polygon) and g.area > 0.004:
                sale.append(g)
    return sale


def quebrado(pol, amp=0.3, paso=0.16, semilla=0, fijo=None):
    """La misma silueta con la orilla arrancada. `fijo(x, y)`: dónde no se toca."""
    from shapely.geometry import Polygon

    rnd = np.random.default_rng(semilla)
    f = rnd.uniform(0, 50, 6)
    b, q = pol.exterior, []
    n = int(b.length / paso)
    c = pol.centroid
    for i in range(n):
        p = b.interpolate(i / n, normalized=True)
        x, y = p.x, p.y
        k = 0.60 * math.sin(x * 1.3 + y * 1.1 + f[0]) + 0.42 * math.sin(x * 2.9 - y * 2.5 + f[1]) + 0.24 * math.sin(x * 6.1 + y * 5.3 + f[2]) + 0.09 * math.sin(x * 13 - y * 11 + f[3])
        k += 0.05 * math.sin(x * 31 + y * 29 + f[4])
        d = -amp * (0.55 + 0.6 * k)
        if fijo and fijo(x, y):
            d = 0
        l = math.hypot(x - c.x, y - c.y)
        q.append((x + (x - c.x) / l * d, y + (y - c.y) / l * d))
    return Polygon(q).buffer(0)


def bloque(nombre, pol, grueso, matriz, fuera, dentro, corte, limite=None):
    """Un pedazo de muro con grosor. Las caras quebradas llevan otro material que las del filo original."""
    from shapely.geometry import Point
    from mathutils.geometry import tessellate_polygon

    anillos = [list(pol.exterior.coords)[:-1]] + [list(r.coords)[:-1] for r in pol.interiors]
    v, f, mi = [], [], []
    base = []
    for an in anillos:
        base.append(len(v) // 1)
        for x, y in an:
            v.append((x, 0, y))
            v.append((x, grueso, y))
    plano = [[Vector((x, y, 0)) for x, y in an] for an in anillos]
    todos = [p for an in anillos for p in an]
    for t in tessellate_polygon(plano):
        a, b, c = t
        pa, pb, pc = todos[a], todos[b], todos[c]
        area = (pb[0] - pa[0]) * (pc[1] - pa[1]) - (pc[0] - pa[0]) * (pb[1] - pa[1])
        if abs(area) < 1e-10:
            continue
        if area < 0:
            b, c = c, b
        f.append((2 * a, 2 * b, 2 * c))
        mi.append(0)
        f.append((2 * a + 1, 2 * c + 1, 2 * b + 1))
        mi.append(1)
    k = 0
    for an in anillos:
        n = len(an)
        for i in range(n):
            j = (i + 1) % n
            a, b = 2 * (k + i), 2 * (k + j)
            f.append((a, a + 1, b + 1, b))
            m = ((an[i][0] + an[j][0]) / 2, (an[i][1] + an[j][1]) / 2)
            mi.append(0 if limite is not None and limite.distance(Point(m)) < 0.004 else 2)
        k += n
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(v, [], f)
    for m in (fuera, dentro, corte):
        me.materials.append(m)
    for p, i in zip(me.polygons, mi):
        p.material_index = i
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # cada pedazo gira sobre su propio centro
    bm.transform(matriz)
    centro = sum((x.co for x in bm.verts), Vector()) / len(bm.verts)
    bm.to_mesh(me)
    bm.free()
    _marca(me)
    me.transform(Matrix.Translation(-centro))
    return pon(nombre, me, None, centro)


def muro(nombre, ancho, alto, grueso, matriz, fuera, dentro, corte, huecos=(), n=9, semilla=0, **k):
    """Un muro de pie sobre x, con sus huecos (x, z, ancho, alto), ya partido."""
    from shapely.geometry import box
    from shapely.ops import unary_union

    p = box(0, 0, ancho, alto)
    if huecos:
        p = p.difference(unary_union([box(x, z, x + w, z + h) for x, z, w, h in huecos]))
    L = p.boundary
    return [bloque(f'{nombre}-{i}', q, grueso, matriz, fuera, dentro, corte, L) for i, q in enumerate(pedazos(p, n, semilla, **k))]


# ───────────────────────── Luz y cámara ─────────────────────────

def sol(rumbo=-60, altura=32, fuerza=5.2, color=(1.0, 0.965, 0.92), orilla=0.55):
    d = bpy.data.lights.new('sol', 'SUN')
    d.energy, d.color, d.angle = fuerza, color, math.radians(orilla)
    o = bpy.data.objects.new('sol', d)
    s.collection.objects.link(o)
    a, b = math.radians(altura), math.radians(rumbo)
    hacia = -Vector((math.sin(b) * math.cos(a), -math.cos(b) * math.cos(a), math.sin(a)))
    o.rotation_euler = hacia.to_track_quat('-Z', 'Y').to_euler()
    return o


def area(nombre, pos, hacia, tam, fuerza, color=(1, 1, 1), alto=None):
    d = bpy.data.lights.new(nombre, 'AREA')
    d.shape, d.size, d.size_y, d.energy, d.color = 'RECTANGLE', tam, alto or tam, fuerza, color
    o = bpy.data.objects.new(nombre, d)
    s.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = (Vector(hacia) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    return o


def punto(nombre, pos, fuerza, color=(1, 0.75, 0.45), r=0.05, padre=None):
    d = bpy.data.lights.new(nombre, 'POINT')
    d.energy, d.color, d.shadow_soft_size = fuerza, color, r
    o = bpy.data.objects.new(nombre, d)
    s.collection.objects.link(o)
    o.location = pos
    o.parent = padre
    return o


CAM = None


def camara(rumbo, altura, lejos, mira, lente=70, f=None):
    """La cámara da vueltas alrededor de `mira`. Rumbo 0 es de frente a -y."""
    global CAM
    if CAM is None or CAM.name not in bpy.data.objects:
        d = bpy.data.cameras.new('camara')
        CAM = bpy.data.objects.new('camara', d)
        s.collection.objects.link(CAM)
        s.camera = CAM
        d.clip_end = 2000
    a, b = math.radians(altura), math.radians(rumbo)
    mira = Vector(mira)
    CAM.location = mira + lejos * Vector((math.sin(b) * math.cos(a), -math.cos(b) * math.cos(a), math.sin(a)))
    CAM.rotation_euler = (mira - CAM.location).to_track_quat('-Z', 'Y').to_euler()
    CAM.data.lens = lente
    if f:
        CAM.data.dof.use_dof = True
        CAM.data.dof.focus_distance = lejos
        CAM.data.dof.aperture_fstop = f
    return CAM


def rinde(ruta, muestras=None, tam=None):
    if muestras:
        s.cycles.samples = muestras
    if tam:
        s.render.resolution_x, s.render.resolution_y = tam
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    s.render.filepath = ruta
    t = time.time()
    bpy.ops.render.render(write_still=True)
    return time.time() - t


def px(p):
    from bpy_extras.object_utils import world_to_camera_view
    c = world_to_camera_view(s, CAM, Vector(p))
    return (c.x, 1 - c.y, c.z)

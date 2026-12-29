"""El botón de WhatsApp: porcelana con un riel de esmalte negro donde rueda una canica de luz.

La forma sale de una fórmula de distancias (así las orillas quedan redondas de verdad) y se vuelve malla.
La luz de la canica se saca aparte, como la diferencia entre la foto con canica y la foto sin ella: el riel
es redondo, así que con girar esa sola foto la canica da la vuelta entera.

    python boton.py <salida> <que> [alto_en_px] [muestras] [cuadros de la luz]

`que`: cuerpo-blanco, cuerpo-negro, hundido-blanco, hundido-negro, luz-blanco, luz-negro.
De la luz salen varios cuadros (<salida>.<i>.png): -1 es sin canica, 0 rodando en el riel y 10 ya en el centro.
Las medidas van en altos de botón: 1 es lo que mide de alto.
"""
import math
import sys

import bpy
import numpy as np
from skimage import measure

sale, que = sys.argv[1], sys.argv[2]
PX, MUESTRAS = int(sys.argv[3]) if len(sys.argv) > 3 else 192, int(sys.argv[4]) if len(sys.argv) > 4 else 96
clase, tono = que.split('-')
PASOS = [int(q) for q in sys.argv[5].split(',')] if len(sys.argv) > 5 else [-1]

LARGO, ALTO = 5.0, 1.0
R = ALTO / 2
CX = -LARGO / 2 + 0.56  # el centro del riel
RIEL, HUECO, CANICA = 0.242, 0.06, 0.06  # radio del riel, medio ancho del canal, radio de la canica
GRUESO = 0.17 if clase != 'hundido' else 0.09  # medio grueso
BASE = -0.17
TILT = math.radians(17) if clase != 'luz' else 0  # la luz se saca de frente: así se puede girar
MARGEN = (0.34, 0.2, 0.34, 0.5)  # izquierda, arriba, derecha, abajo


def min_suave(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def cuerpo(paso_malla):
    """La píldora con su riel, como malla."""
    x = np.arange(-LARGO / 2 - 0.04, (LARGO / 2 + 0.04) if clase != 'luz' else CX + 0.7, paso_malla, dtype=np.float32)
    y = np.arange(-R - 0.04, R + 0.04, paso_malla, dtype=np.float32)
    top = BASE + 2 * GRUESO
    z = np.arange(BASE - 0.03, top + 0.06, paso_malla, dtype=np.float32)
    X, Y = np.meshgrid(x, y, indexing='ij')
    ax = np.maximum(np.abs(X) - (LARGO / 2 - R), 0)
    d2 = np.hypot(ax, Y) - R  # el estadio, visto de frente
    # apenas abombada, como jabón: la luz se resbala en vez de quedarse plana
    domo = 0.028 * (1 - np.clip(1 + d2 / R, 0, 1) ** 2.4)
    b = GRUESO * 0.92
    rc = np.hypot(X - CX, Y)
    V = np.empty((len(x), len(y), len(z)), np.float32)
    for k, zz in enumerate(z):
        w0, w1 = d2 + b, np.abs(zz - domo * (zz > BASE + GRUESO) - (BASE + GRUESO)) - GRUESO + b
        s = np.minimum(np.maximum(w0, w1), 0) + np.hypot(np.maximum(w0, 0), np.maximum(w1, 0)) - b
        # el canal del riel, y al centro la cuna donde cae la canica
        canal = np.hypot(rc - RIEL, zz - (top + domo + 0.008)) - HUECO
        cuna = np.hypot(rc, zz - (top + domo + 0.07)) - 0.115
        s = -min_suave(-s, canal, 0.014)
        s = -min_suave(-s, cuna, 0.02)
        V[:, :, k] = s
    v, f, n, _ = measure.marching_cubes(V, 0.0, spacing=(paso_malla,) * 3)
    v += np.array([x[0], y[0], z[0]])
    m = bpy.data.meshes.new('cuerpo')
    m.vertices.add(len(v)); m.vertices.foreach_set('co', v.astype(np.float32).ravel())
    m.loops.add(len(f) * 3); m.loops.foreach_set('vertex_index', f[:, ::-1].astype(np.int32).ravel())
    m.polygons.add(len(f)); m.polygons.foreach_set('loop_start', np.arange(0, len(f) * 3, 3, dtype=np.int32))
    m.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
    m.update(); m.validate()
    o = bpy.data.objects.new('cuerpo', m)
    bpy.context.collection.objects.link(o)
    return o, top


def material(nombre):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    return m, m.node_tree.nodes, m.node_tree.links


def porcelana(tono):
    m, N, L = material('porcelana')
    p = N['Principled BSDF']
    # el riel es de esmalte negro: el color cambia según qué tan lejos está del centro del riel
    g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], s.inputs[0])
    def mate(op, a, b=None):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, q in enumerate((a, b)):
            if q is None: continue
            if isinstance(q, (int, float)): n.inputs[i].default_value = q
            else: L.new(q, n.inputs[i])
        return n.outputs[0]
    dx = mate('SUBTRACT', s.outputs[0], CX)
    r = mate('SQRT', mate('ADD', mate('MULTIPLY', dx, dx), mate('MULTIPLY', s.outputs[1], s.outputs[1])))
    lejos = mate('ABSOLUTE', mate('SUBTRACT', r, RIEL))
    en = mate('LESS_THAN', lejos, HUECO * 0.965)
    c = N.new('ShaderNodeMix'); c.data_type = 'RGBA'
    L.new(en, c.inputs['Factor'])
    claro = (0.86, 0.865, 0.88, 1) if tono == 'blanco' else (0.012, 0.0125, 0.015, 1)
    dentro = (0.006, 0.0062, 0.008, 1) if tono == 'blanco' else (0.42, 0.43, 0.46, 1)
    c.inputs['A'].default_value, c.inputs['B'].default_value = claro, dentro
    L.new(c.outputs['Result'], p.inputs['Base Color'])
    rug = N.new('ShaderNodeMix'); rug.data_type = 'FLOAT'; L.new(en, rug.inputs['Factor'])
    rug.inputs['A'].default_value, rug.inputs['B'].default_value = 0.34, 0.16
    L.new(rug.outputs['Result'], p.inputs['Roughness'])
    if tono == 'negro':
        L.new(en, p.inputs['Metallic'])
    p.inputs['Coat Weight'].default_value = 1.0
    p.inputs['Coat Roughness'].default_value = 0.06
    p.inputs['Subsurface Weight'].default_value = 0.12 if tono == 'blanco' else 0
    p.inputs['Subsurface Radius'].default_value = (0.06, 0.05, 0.045)
    p.inputs['Subsurface Scale'].default_value = 0.6
    return m


def brilla(color, fuerza, nombre='luz'):
    m, N, L = material(nombre)
    e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = fuerza
    L.new(e.outputs[0], N['Material Output'].inputs['Surface'])
    return m


def panel(lugar, hacia, tam, fuerza, color=(1, 1, 1)):
    l = bpy.data.lights.new('panel', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = tam
    l.energy = fuerza; l.color = color
    o = bpy.data.objects.new('panel', l); bpy.context.collection.objects.link(o)
    o.location = lugar
    d = np.array(hacia, float) - np.array(lugar, float)
    from mathutils import Vector
    o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()
    return o


bpy.ops.wm.read_factory_settings(use_empty=True)
E = bpy.context.scene
cuerpo_, top = cuerpo(0.0062)
cuerpo_.data.materials.append(porcelana(tono))

# el piso, que nada más recibe la sombra
if clase in ('cuerpo', 'hundido'):
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, BASE - 0.004))
    bpy.context.object.is_shadow_catcher = True

# ── las luces: una caja larga arriba, que dibuja la orilla; un relleno; y el azul del planeta a la derecha ──
NEGRO = tono == 'negro'
panel((0, 3.1, 3.5), (0, 0, 0), (16, 1.5), 170 if NEGRO else 335)
panel((0, -4.5, 3.0), (0, 0, 0), (16, 3), 16 if NEGRO else 62, (0.93, 0.95, 1))
if not NEGRO:
    panel((0, 0.4, 6), (0, 0, 0), (14, 4), 142)
W = bpy.data.worlds.new('cuarto'); E.world = W; W.use_nodes = True
W.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.6, 0.7, 1)
W.node_tree.nodes['Background'].inputs[1].default_value = 0.05 if NEGRO else 0.33

# ── la canica ──
canica = None
if clase == 'luz':
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=48, radius=CANICA)
    canica = bpy.context.object
    for q in canica.data.polygons: q.use_smooth = True
    m, N, L = material('canica')
    # casi blanca al centro y azul en la orilla, como algo que de veras está prendido
    lw = N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = 0.3
    ra = N.new('ShaderNodeValToRGB'); L.new(lw.outputs['Facing'], ra.inputs[0])
    ra.color_ramp.elements[0].color, ra.color_ramp.elements[1].color = (0.16, 0.36, 1, 1), (0.001, 0.045, 1, 1)
    ra.color_ramp.elements[1].position = 0.7
    # a la cámara le llega su color; a lo de junto le llega más fuerza, para que se note que alumbra
    lp = N.new('ShaderNodeLightPath'); f = N.new('ShaderNodeMix'); f.data_type = 'FLOAT'
    L.new(lp.outputs['Is Camera Ray'], f.inputs['Factor']); f.inputs['A'].default_value, f.inputs['B'].default_value = 7.5, 1.15
    # y por fuera es vidrio: las lámparas del cuarto se le ven encima
    p = N['Principled BSDF']; p.inputs['Base Color'].default_value = (0, 0.01, 0.06, 1); p.inputs['Roughness'].default_value = 0.08
    p.inputs['Coat Weight'].default_value = 1; p.inputs['Coat Roughness'].default_value = 0.03
    L.new(ra.outputs[0], p.inputs['Emission Color']); L.new(f.outputs['Result'], p.inputs['Emission Strength'])
    canica.data.materials.append(m)


def donde(paso):
    """De 0, rodando en el riel, a 1, dormida en la cuna del centro: brinca la orilla y cae."""
    fondo = top + 0.008 - HUECO + CANICA + 0.002
    centro = top + 0.028 + 0.07 - 0.115 + CANICA + 0.001
    return (CX, RIEL * (1 - paso), fondo + (centro - fondo) * paso + 0.1 * max(0, math.sin(math.pi * min(1, paso * 1.02))) ** 0.8)


# ── la cámara, de frente y un poco desde abajo para que se vea el canto ──
ancho, alto = LARGO + MARGEN[0] + MARGEN[2], ALTO + MARGEN[1] + MARGEN[3]
cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'
o = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(o); E.camera = o
d = 12
if clase == 'luz':
    # nada más el pedazo del riel
    lado = 0.96
    cam.ortho_scale = lado
    # a dónde queda el centro del riel en la foto
    o.location = (CX, -math.sin(TILT) * d + 0, math.cos(TILT) * d + top)
    o.rotation_euler = (TILT, 0, 0)
    # la cara del botón pasa por el centro de la foto
    E.render.resolution_x = E.render.resolution_y = round(PX * lado)
else:
    cam.ortho_scale = max(ancho, alto)
    cx = (MARGEN[2] - MARGEN[0]) / 2
    cy = (MARGEN[1] - MARGEN[3]) / 2
    o.location = (cx, -math.sin(TILT) * d + cy * math.cos(TILT), math.cos(TILT) * d + cy * math.sin(TILT) + BASE + 0.34)
    o.rotation_euler = (TILT, 0, 0)
    E.render.resolution_x, E.render.resolution_y = round(PX * ancho), round(PX * alto)

R_ = E.render
R_.engine = 'CYCLES'; E.cycles.device = 'CPU'; E.cycles.samples = MUESTRAS; E.cycles.use_denoising = True
E.cycles.max_bounces = 8; E.cycles.seed = 3
R_.film_transparent = True
R_.threads_mode = 'FIXED'; R_.threads = 2
R_.image_settings.file_format = 'PNG'; R_.image_settings.color_mode = 'RGBA'; R_.image_settings.color_depth = '16'
E.view_settings.view_transform = 'Standard'
E.view_settings.look = 'None'
E.view_settings.exposure = 0
if canica:
    for i in PASOS:
        canica.hide_render = i < 0
        canica.location = donde(max(0, i) / 10)
        R_.filepath = f'{sale}.{i}.png'
        bpy.ops.render.render(write_still=True)
else:
    R_.filepath = sale
    bpy.ops.render.render(write_still=True)
print('listo', sale, R_.resolution_x, R_.resolution_y)

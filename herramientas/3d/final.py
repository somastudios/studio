"""El cierre: las letras de SOMA como el letrero de un local, con un teléfono que se les enredó y una guirnalda de focos.

    SOMA_3D=<salida> python final.py [--alto] [--borrador]

Las letras las pinta la página (son metal vivo); aquí solo sirven de percha: tapan lo que les pasa por atrás y reciben la
luz de los focos. Salen: `planta` (la planta y los focos, sin fondo), `lumbre` (la luz de los focos sobre el metal, para
sumarla) y `planta-d` (rojo cuándo nace, verde qué tanto se mece, azul si es foco)."""
import math
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from base import Set, azar
from cosas import utileria
from plantas import vivero

ALTO = '--alto' in sys.argv  # en el teléfono las letras son chicas: la planta va al doble
K = 2.05 if ALTO else 1.06
E = 32.5  # puntos del dibujo por unidad: letras de 40 cm
X0, Y0, X1, Y1 = (-35, -330, 687, 380) if ALTO else (-26, -46, 678, 214)
AN = 1300 if ALTO else 2800
S = Set('final-alto' if ALTO else 'final', AN, round(AN * (Y1 - Y0) / (X1 - X0)), muestras=110, fondo=(0.30, 0.42, 1.0), luz_fondo=0.05)
S.s.render.film_transparent = True
S.s.render.image_settings.color_mode = 'RGBA'
r = azar(8)
S.encender = []
c = utileria(S, r)
v = vivero(S, r, c)
D = lambda x, y, z=0.0: ((x - 326) / E, -z, (70 - y) / E)  # del dibujo al mundo; z: hacia quien mira

# ── Las letras, medidas del logo ──
t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'web', 'logo.js')).read()
de = lambda k: re.search(k + r": '([^']+)'", t).group(1)
num = lambda s: [float(q) for q in re.findall(r'-?[\d.]+', s)]


def bezier(d):
    q = num(d)
    p, puntos = q[:2], [q[:2]]
    for i in range(2, len(q), 6):
        a, b, f = q[i:i + 2], q[i + 2:i + 4], q[i + 4:i + 6]
        for k in np.linspace(0, 1, 17)[1:]:
            puntos.append([(1 - k) ** 3 * p[j] + 3 * (1 - k) ** 2 * k * a[j] + 3 * (1 - k) * k * k * b[j] + k ** 3 * f[j] for j in (0, 1)])
        p = f
    return np.array(puntos)


metal = S.mat('metal', (0.80, 0.81, 0.84), metal=1, rug=0.27)
GR = 0.17
eje = bezier(de('s'))
n = np.gradient(eje, axis=0)
n = np.stack([-n[:, 1], n[:, 0]], 1) / np.linalg.norm(n, axis=1)[:, None] * 7.8
aro = lambda R, m=96: [(224.9 + R * math.cos(2 * math.pi * i / m), 69.8 + R * math.sin(2 * math.pi * i / m)) for i in range(m)]
for nombre, ps, hoyos in (('s', np.concatenate([eje + n, (eje - n)[::-1]]).tolist(), ()), ('m', np.array(num(de('m'))).reshape(-1, 2).tolist(), ()), ('a', np.array(num(de('a'))).reshape(-1, 2).tolist(), ()), ('o', aro(56.6 + 6.8), (aro(56.6 - 6.8),))):
    al = lambda qs: [((x - 326) / E, (70 - y) / E) for x, y in qs]
    c.recorte('letra-' + nombre, al(ps), GR, metal, (0, 0, 0), (90, 0, 0), bisel=0.03, hoyos=[al(h) for h in hoyos])

# ── La guirnalda: de punta en punta de las letras ──
F = 0.20
ganchos = [D(58, 9, F), D(225, 9, F), D(357, 13, F), D(468, 13, F), D(588, 12, F)]
v.guirnalda(ganchos, cuelga=0.62 * (1.35 if ALTO else 1), por=2 if ALTO else 4, k=K * (1.05 if ALTO else 0.95), grueso=0.020 * K)
if ALTO:  # arriba, dos hilos de focos de lado a lado, como en una terraza
    for (a, za), (b, zb), cae, n in (((-70, -235), (722, -290), 1.9, 6), ((-70, -150), (722, -118), 1.35, 5)):
        v.guirnalda([D(a, za, -0.5), D(b, zb, -0.5)], cuelga=cae, por=n, k=K * 1.25, grueso=0.020 * K)
focos = [o for o in S.s.objects if o.name.startswith('g-foco')]
S.mundo = []
bpy.context.view_layer.update()
for o in focos:
    p = o.matrix_world.translation
    q = S.foco('lumbre', (p.x, p.y - 0.30, p.z - 0.34 * o.scale.x), 19 * K, (1.0, 0.60, 0.26), 0.15 * K)
    q.visible_camera = q.visible_transmission = False

# ── El teléfono: sube por la A, cruza a la M y cuelga; otra guía se quedó en la S ──
frente = lambda k: (0.05, -1, 0.34)
b, f = -0.27, 0.30
nombres = lambda: {o.name for o in S.s.objects}
antes = nombres()
L = 0.47 * K
v.guia([D(638, 138, b), D(618, 114, f), D(631, 95, b), D(603, 80, f), D(614, 60, b), D(588, 47, f), D(601, 27, b), D(586, 2, f), D(562, 9, 0.12), D(530, 32, 0.22), D(500, 27, 0.2), D(472, 3, f), D(456, 22, b), D(480, 46, f), D(456, 70, b), D(479, 94, f), D(464, 124, 0.26), D(470, 152, 0.3), D(464, 180, 0.26), *([D(471, 232, 0.3), D(463, 284, 0.26), D(468, 330, 0.28)] if ALTO else [])], frente, L=L, cada=0.36 * K, grueso=0.026 * K)
una = nombres() - antes
v.guia([D(104, 40, b), D(92, 12, f), D(70, 4, b), D(47, 14, f), D(24, 20, b), D(12, 44, f), D(30, 64, b), D(8, 84, f), D(2, 108, 0.24), D(9, 140, 0.28), D(3, 164, 0.26), *([D(12, 214, 0.28), D(4, 262, 0.26)] if ALTO else [])], frente, L=L * 0.95, cada=0.37 * K, grueso=0.024 * K)
dos = nombres() - antes - una
# una más chica, que le nació a la primera
v.guia([D(530, 32, 0.24), D(527, 52, 0.30), D(533, 76, 0.28), D(526, 98, 0.30), *([D(533, 140, 0.3), D(527, 184, 0.3)] if ALTO else [])], frente, L=L * 0.8, cada=0.33 * K, grueso=0.020 * K)
tres = nombres() - antes - una - dos

# ── La luz del cuarto: una luna fría de atrás y el azul del planeta ──
S.luz('luna', (-7, 3.5, 9), (0, 0, 0), 5, 900, (0.66, 0.78, 1.0))
S.luz('frente', (-5, -14, 8), (0, 0, 0), 5, 1500, (1.0, 0.90, 0.76))
S.foco('planeta', D(225, 70, 0.5), 9, (0.25, 0.45, 1.0), 0.5)
S.camara((0, -90, (70 - (Y0 + Y1) / 2) / E), (0, 0, (70 - (Y0 + Y1) / 2) / E), 50)
S.cam.data.type = 'ORTHO'
S.cam.data.ortho_scale = (X1 - X0) / E
S.cam.data.shift_x = ((X0 + X1) / 2 - 326) / (X1 - X0)
S.cam.data.clip_end = 300


S.orden = {o.name: i for i, o in enumerate(S.s.objects)}
# las ramas y los cables son curvas: se vuelven malla, para poder escribirles cuándo nacen y esconderlas
dg = bpy.context.evaluated_depsgraph_get()
curvas = [(o.name, o.matrix_world.copy(), bpy.data.meshes.new_from_object(o.evaluated_get(dg)), o) for o in S.s.objects if o.type == 'CURVE']
bpy.data.batch_remove([o for *_, o in curvas])
for nombre, donde, me, _ in curvas:
    o = bpy.data.objects.new(nombre, me)
    o.matrix_world = donde
    S.s.collection.objects.link(o)
letras = [o for o in S.s.objects if o.name.startswith('letra-')]


def datos(nombre):
    """Rojo: cuándo nace. Verde: qué tanto se mece. Azul: si es foco. Va por pieza: cada hoja nace completa, de su tallo."""
    def m(rgb):
        x = bpy.data.materials.new('dato')
        nt = x.node_tree
        nt.nodes.clear()
        em, sale = nt.nodes.new('ShaderNodeEmission'), nt.nodes.new('ShaderNodeOutputMaterial')
        em.inputs[0].default_value = (*rgb, 1)
        nt.links.new(em.outputs[0], sale.inputs[0])
        return x
    s, cy = S.s, S.s.cycles
    for g, (g0, g1) in ((una, (0.10, 1.0)), (dos, (0.05, 0.62)), (tres, (0.52, 0.86))):
        g = [o for o in s.objects if o.name in g and o.type == 'MESH']
        # se crearon en orden, de la raíz a la punta: ese orden es el tiempo
        fila = sorted((o for o in g if not o.name.startswith('rama')), key=lambda o: S.orden[o.name])
        for i, o in enumerate(fila):
            k = g0 + (g1 - g0) * (i // 2) / max(1, len(fila) // 2)
            p = o.matrix_world @ o.data.vertices[0].co
            cuelga = max(0, min(1, (-1.9 - p.z) / 3 + 0.22))
            o.data.materials.clear()
            o.data.materials.append(m((min(1, k + 0.02), cuelga, 0)))
        for o in g:
            if not o.name.startswith('rama'):
                continue
            # la rama nace a lo largo: lleva su tiempo en cada punto
            me, nv = o.data, len(o.data.vertices)
            at = me.attributes.new('nace', 'FLOAT', 'POINT')
            at.data.foreach_set('value', np.linspace(g0, g1, nv).astype('f4'))
            x = m((0, 0.2, 0))
            nt = x.node_tree
            a, j = nt.nodes.new('ShaderNodeAttribute'), nt.nodes.new('ShaderNodeCombineColor')
            a.attribute_name = 'nace'
            nt.links.new(a.outputs['Fac'], j.inputs[0])
            j.inputs[1].default_value = 0.22
            nt.links.new(j.outputs[0], next(q for q in nt.nodes if q.type == 'EMISSION').inputs[0])
            me.materials.clear()
            me.materials.append(x)
    for o in s.objects:
        if o.type == 'MESH' and o.name not in una | dos | tres and not o.name.startswith('letra-'):
            k = (o.matrix_world.translation.x * E + 326) / 652
            o.data = o.data.copy()
            o.data.materials.clear()
            o.data.materials.append(m((max(0, min(1, k)), 0, 1)))
    s.view_settings.look = 'None'
    s.view_settings.view_transform = 'Raw'
    cy.use_denoising, cy.pixel_filter_type, cy.filter_width, cy.use_adaptive_sampling = False, 'BOX', 0.01, False
    S._render(os.path.join(S.dir, nombre + '.png'), 1)


for q, fz in S.encender:
    q.inputs['Emission Strength'].default_value = fz
for o in letras:
    o.is_holdout = True
S.foto('planta')
# la pura luz de los focos sobre el metal
for o in letras:
    o.is_holdout = False
for o in S.s.objects:
    if o.type == 'LIGHT' and not o.name.startswith('lumbre'):
        o.hide_render = True
    elif o.type == 'MESH' and o not in letras:
        o.visible_camera = False
luz = S.s.world.node_tree.nodes['Background'].inputs[1]
luz.default_value = 0
S.foto('lumbre', max(24, S.muestras // 2))
for o in S.s.objects:
    if o.type == 'MESH':
        o.visible_camera = True
for o in letras:
    o.is_holdout = True
datos('planta-d')
S.guarda(caja=[X0, Y0, X1, Y1])

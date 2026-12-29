"""La luna de la i de «sistema.»: el mapa de color y el relieve de la NASA, con el mismo sol que el planeta.

Salen sus fases en una tira, del filo de luz de cuando es de noche a como queda de día. La página
pasa de una a otra conforme amanece (src/web/index.js).

    python luna.py <color.jpg> <relieve.jpg> <salida.webp> [lado] [fases] [muestras] ['json de opciones']
"""
import json
import math
import os
import sys
import tempfile

import bpy
import numpy as np
from mathutils import Vector
from PIL import Image

color, relieve, salida = sys.argv[1:4]
LADO, N, MUESTRAS = (int(sys.argv[i]) if len(sys.argv) > i else d for i, d in ((4, 176), (5, 24), (6, 48)))
o = dict(de=[171, 9], a=[70, 24], sol=11.5, tierra=0.11, relieve=0.02, mira=0, exp=1.0)
o.update(json.loads(sys.argv[7]) if len(sys.argv) > 7 else {})

bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.render.engine = 'CYCLES'
s.cycles.samples, s.cycles.use_denoising, s.cycles.max_bounces = MUESTRAS, True, 1
s.render.resolution_x = s.render.resolution_y = LADO
s.render.film_transparent = True
s.view_settings.view_transform = 'Standard'
s.view_settings.exposure = math.log2(o['exp'])

# el mapa llega enorme y la luna mide un punto: se achica una vez
def chico(ruta, ancho):
    p = os.path.join(tempfile.mkdtemp(), 'm.png')
    Image.MAX_IMAGE_PIXELS = None
    im = Image.open(ruta)
    im.convert('RGB' if im.mode != 'L' else 'L').resize((ancho, ancho // 2), Image.LANCZOS).save(p)
    return p

bpy.ops.mesh.primitive_uv_sphere_add(segments=192, ring_count=96, radius=1)
l = bpy.context.object
bpy.ops.object.shade_smooth()
m = bpy.data.materials.new('luna')
m.use_nodes = True
t, k = m.node_tree, m.node_tree.links.new
b = t.nodes['Principled BSDF']
b.inputs['Roughness'].default_value = 1
b.inputs['Specular IOR Level'].default_value = 0
co = t.nodes.new('ShaderNodeTexImage')
co.image = bpy.data.images.load(chico(color, 2048))
# un poco más de contraste: los mares se tienen que ver aunque mida 60 pixeles
br = t.nodes.new('ShaderNodeBrightContrast')
br.inputs['Contrast'].default_value = 0.05
k(co.outputs['Color'], br.inputs['Color'])
k(br.outputs['Color'], b.inputs['Base Color'])
re = t.nodes.new('ShaderNodeTexImage')
re.image = bpy.data.images.load(chico(relieve, 1024))
re.image.colorspace_settings.name = 'Non-Color'
bu = t.nodes.new('ShaderNodeBump')
bu.inputs['Distance'].default_value = o['relieve']
k(re.outputs['Color'], bu.inputs['Height'])
k(bu.outputs['Normal'], b.inputs['Normal'])
l.data.materials.append(m)
# la cara que siempre vemos queda de frente a la cámara, que mira hacia +Y
l.rotation_euler = (0, 0, math.radians(-90 + o['mira']))

c = bpy.data.cameras.new('c')
c.type, c.ortho_scale = 'ORTHO', 2.02
cam = bpy.data.objects.new('c', c)
cam.location, cam.rotation_euler = (0, -5, 0), (math.pi / 2, 0, 0)
s.collection.objects.link(cam)
s.camera = cam

sol = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN'))
sol.data.energy, sol.data.angle, sol.data.color = o['sol'], math.radians(0.6), (1, 0.97, 0.93)
s.collection.objects.link(sol)
# lo que le rebota el planeta al lado oscuro
w = bpy.data.worlds.new('w')
s.world = w
w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.45, 0.62, 1, 1)
w.node_tree.nodes['Background'].inputs[1].default_value = o['tierra']

tira, d = Image.new('RGBA', (LADO * N, LADO)), tempfile.mkdtemp()
for i in range(N):
    q = i / max(1, N - 1)
    a, h = (math.radians(o['de'][j] + (o['a'][j] - o['de'][j]) * q) for j in (0, 1))
    # hacia el sol, visto desde la cámara: derecha, arriba y hacia acá
    v = Vector((math.sin(a) * math.cos(h), -math.cos(a) * math.cos(h), math.sin(h)))
    sol.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
    s.render.filepath = f'{d}/{i:03d}.png'
    s.render.image_settings.file_format, s.render.image_settings.color_mode = 'PNG', 'RGBA'
    bpy.ops.render.render(write_still=True)
    tira.paste(Image.open(s.render.filepath), (i * LADO, 0))
tira.save(salida, quality=84, method=6)
# y la del teléfono, donde mide 19 puntos: letra/luna-t.webp
n = tira.width // tira.height
chica = Image.new(tira.mode, (n * 64, 64))
for i in range(n):
    chica.paste(tira.crop((i * tira.height, 0, (i + 1) * tira.height, tira.height)).resize((64, 64), Image.LANCZOS), (i * 64, 0))
chica.save(salida.replace('.webp', '-t.webp'), quality=80, method=6)
print(f'{N} fases de {LADO} px, {os.path.getsize(salida) / 1024:.0f} KB')

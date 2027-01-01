"""El señor posando para el billete: forma, luz y de qué color es cada cosa, para grabarlo a líneas después.
retrato3d.py <escala> <muestras>"""
import math
import os
import re
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('SOMA_3D', os.path.join(AQUI, 'grabado'))
sys.path.insert(0, os.path.join(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'), '..', '3d'))
sys.path.insert(0, AQUI)
import bpy

import base
from muneco import Senor
from npc import Gente

base.ESCALA = float(sys.argv[1])
S = base.Set('retrato', 1800, 2000, int(sys.argv[2]), fondo=(0.9, 0.9, 0.9), luz_fondo=0.30)
S.dir = os.environ['SOMA_3D']
G = Gente(S, 5)
Z = Senor(G)
# de tres cuartos, digno, viendo a lo lejos: como todos los de los billetes
Z.pon(x=0, y=0, z=0, bob=0, lean=0, cab=(-1.5, -2, 9), ojos=(0.45, 0.30), abre=0.94, cejas=(5, 0.05), nivel=0, boca='o', lentes='ojos', sombrero='cabeza', manos=((-1.5, 0.6, -1.5), (1.5, 0.6, -1.5)))
Z.R.rotation_euler = (0, 0, math.radians(5))
QUE = {'ala': 2, 'cinta': 3, 'big': 4, 'bola': 1, 'puente': 8, 'torso': 9, 'tubo': 7, 'bolsa': 7, 'sonrisa': 4, 'ceja': 4, 'mono': 6, 'nudo': 6, 'mandil': 7, 'cachete': 10}
for o in bpy.data.objects:
    n = re.match(r'[a-z]*', o.name).group(0)
    o.pass_index = QUE.get(n, 1)
for v, _ in Z.O:
    for o in v.children:
        o.pass_index = 5
for o in bpy.data.objects:  # el bigote y las cejas van a pelo, dibujados
    if o.name.startswith(('big', 'ceja', 'sonrisa', 'o1')):
        o.hide_render = True
for o in Z.L.children_recursive:
    o.pass_index = 8
for b in Z.b:
    b.o.pass_index = 9
S.camara((0, -30, 4.5), (0.02, 0, 3.50), 268)
S.luz('clave', (-9, -13, 9), (0, 0, 3.4), 3.4, 3000, (1, 1, 1))
S.luz('contra', (6, 5, 6), (0, 0, 3.6), 1.6, 900, (1, 1, 1))
S.luz('relleno', (8, -14, 0), (0, 0, 3), 8, 330, (1, 1, 1))
for o in bpy.data.objects:  # lo pegado a la cara no hace sombra: si no, le sale una mueca
    if o.pass_index in (4, 5, 8) or o.name.startswith(('cachete', 'mono', 'nudo')):
        o.visible_shadow = False
vl = S.s.view_layers[0]
vl.use_pass_normal = vl.use_pass_position = vl.use_pass_object_index = vl.use_pass_diffuse_color = vl.use_pass_z = True
i = S.s.render.image_settings
i.media_type = 'MULTI_LAYER_IMAGE'
i.file_format, i.color_depth, i.exr_codec = 'OPEN_EXR_MULTILAYER', '32', 'ZIP'
rr, W_, H_ = S.s.render, S.s.render.resolution_x, S.s.render.resolution_y
S.s.cycles.use_denoising = False  # la forma y el color propio no traen ruido: grandes y de una pasada
S._render(os.path.join(S.dir, 'senor-color.exr'), 1)
barro = S.mat('barro', (0.62, 0.62, 0.62), rug=0.8)
vl.material_override = barro
S.s.cycles.use_denoising = True
rr.resolution_x, rr.resolution_y = W_ // 2, H_ // 2  # la luz es suave: a la mitad basta
S._render(os.path.join(S.dir, 'senor-barro.exr'), int(sys.argv[2]))
print('retrato', [n for n in sorted({o.name.split('.')[0] for o in bpy.data.objects if o.type == 'MESH'})][:40])

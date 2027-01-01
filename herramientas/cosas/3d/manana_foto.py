"""El cuadro de cerca, en la repisa de la tienda, como foto: sin el acabado de papel. manana_foto.py <escala> <muestras> <salida.png> [lente]"""
import math
import os
import sys

R = os.path.dirname(os.path.abspath(__file__)) + os.sep
os.environ.setdefault('SOMA_3D', R + 'sale')
os.environ.setdefault('PELOS', '300')
sys.path.insert(0, R)
ARG = sys.argv[:]
sys.argv = ['gag5.py', 'gato', ARG[1], ARG[2], 'x', '0']
src = open(R + 'gag5.py').read()
g = {'__name__': '__main__', '__file__': R + 'gag5.py'}
exec(compile(src[:src.index("if os.environ.get('PEDAZO'):")], R + 'gag5.py', 'exec'), g)
import bpy
from mathutils import Vector

import manana3d
from papel import lineal

S, Z = g['S'], g['Z']
g['escena'](47)
g['GATO'].pon(aire=0.3, mece=0.35)
Z.ve(False)
# el mismo cuadro, ahora con más relieve; la tienda se queda donde está
for o in g['CUAD_T']:
    o.hide_render = True
v, T, hoja, H = manana3d.enmarca(S, 0.20, 3.34, g['Z1'], 1.50, recarga=5, giro=0, vidrio=True, alto=1.0)
for o in bpy.data.objects:
    if o.type == 'LIGHT':
        o.hide_render = True
c = Vector((0.20, 3.2, g['Z1'] + H * 0.50))
# la luz: una ventana rasante de la izquierda que saca el relieve, y el foco de la tienda
S.luz('ventana', (c.x - 5.6, c.y - 4.6, c.z + 0.9), c, 1.3, 1500, lineal(255, 236, 212), alto=2.6)
S.luz('relleno', (c.x + 2.5, c.y - 10, c.z + 0.5), c, 5, 420, lineal(255, 214, 176))
S.foco('foco-c', (c.x + 0.4, c.y - 2.6, c.z + 3.0), 110, lineal(255, 200, 130), 0.5)
S.s.render.image_settings.media_type = 'IMAGE'
S.s.render.image_settings.file_format = 'PNG'
S.s.render.image_settings.color_mode = 'RGB'
S.camara((c.x + 1.2, c.y - 12.5, c.z + 0.35), (c.x - 0.02, c.y, c.z + 0.03), float(ARG[4]) if len(ARG) > 4 else 136, enfoque=(c.x, c.y + 0.02, c.z), f=4.5)
S.s.view_settings.look, S.s.view_settings.exposure = 'AgX - High Contrast', 0.42
S.s.cycles.max_bounces, S.s.cycles.diffuse_bounces = 6, 3
S._render(ARG[3], int(ARG[2]))
print('foto lista')

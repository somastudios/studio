"""La pared de la tienda con el marco y la hoja en blanco, de frente: ahí se dibuja todo lo demás en vivo. pared3d.py <escala> <muestras> <alta|ancha>"""
import json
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
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

import manana3d
from papel import lineal

S = g['S']
modo = ARG[3]
W, H, frac, arriba = (1800, 2520, 0.39, 0.575) if modo == 'alta' else (3200, 1870, 0.150, 0.540)
S.W, S.H = W, H
S.s.render.resolution_x, S.s.render.resolution_y = round(W * float(ARG[1])), round(H * float(ARG[1]))
S.s.render.resolution_percentage = 100
g['capas']()
g['escena'](47)
muro = set(g['MUROS'][0])
for o in bpy.data.objects:
    if o not in muro:
        o.hide_render = True
# la misma hoja, pero sin tinta
im0 = manana3d._imagen
manana3d._imagen = lambda m, r_, d=False: im0(m, r_.replace('manana', 'blanca'), d)
an = 1.50
PX, PZ = (float(v) for v in os.environ.get('DONDE', '0,3').split(','))  # en qué pedazo de la pared
SAL = os.environ.get('SAL', modo)
Y = 4.02
v, T, hoja, Hm = manana3d.enmarca(S, PX, Y, PZ, an, recarga=0.0, alto=0.5)
for o in T:
    o.pass_index = 7
pw = an * (1 - 2 * (0.062 + 0.050))
ph = pw / manana3d.HOJA
k = pw / 4440
x0, z1 = PX - pw / 2 + 220 * k, PZ + an * 0.112 + ph - 220 * k
rect = ((x0, z1), (x0 + 4000 * k, z1 - 6400 * k))
vw = (rect[1][0] - rect[0][0]) / frac
cz = (rect[0][1] + rect[1][1]) / 2
S.camara((PX, -20, cz), (PX, 0, cz), 100)
c = S.cam
c.data.type, c.data.ortho_scale, c.data.sensor_fit = 'ORTHO', vw * (1 if W >= H else H / W), 'AUTO'
c.location.z = c.location.z + (arriba - 0.5) * vw * H / W
c.rotation_euler = (math.pi / 2, 0, 0)
for o in bpy.data.objects:
    if o.type == 'LIGHT':
        o.hide_render = True
C = Vector((PX, Y, cz))
S.foco('foco', (PX + 0.35, Y - 2.3, cz + 2.1), 250, lineal(255, 206, 140), 0.32)
S.luz('lado', (PX - 4.2, Y - 5, cz + 1.8), C, 1.4, 360, lineal(255, 218, 176))
S.luz('frente', (PX + 1, Y - 12, cz), C, 5, 150, lineal(255, 214, 190))
bpy.context.view_layer.update()
q = [world_to_camera_view(S.s, c, Vector((x, Y - 0.05, z))) for x, z in rect]
json.dump([q[0].x, 1 - q[0].y, q[1].x, 1 - q[1].y], open(R + f'sale/pared-{SAL}.json', 'w'))
S._render(R + f'sale/pared-{SAL}.exr', int(ARG[2]))
print('pared lista', [round(float(t), 4) for t in (q[0].x, 1 - q[0].y, q[1].x, 1 - q[1].y)])

"""Una foto de prueba del anillo.   python foto.py salida.png ancho alto muestras 'json de opciones'"""
import json
import math
import sys
import time

import numpy as np
import bpy  # noqa: abre Blender antes que nada
from mathutils import Vector

import escena as X
import revela as V

sale, w, h, n = sys.argv[1], *(int(x) for x in sys.argv[2:5])
o = dict(lejos=6.2, rumbo=0, alza=13, rueda=-11, mm=50, corre=[0, 0], sol=[62, 24], E=6, luz=1.0, gira=0.3, giro=2.0, exp=0.62, brillo=0.12, f=None, foco=None, mar=[0.004, 0.032, 0.20], polvo=True, cuanto=0.5, rell=0.012)
o.update(json.loads(sys.argv[5]) if len(sys.argv) > 5 else {})
t = time.time()
X.nueva(w, h, n)
c = X.camara(o['lejos'], o['rumbo'], o['alza'], o['rueda'], o['mm'], o['corre'], f=o['f'], foco=o['foco'])
# el sol se da respecto a la cámara: a la derecha (rumbo) y arriba; más de 90 es a contraluz
a, b = (math.radians(x) for x in o['sol'])
L = (c.matrix_world.to_3x3() @ Vector((math.sin(a) * math.cos(b), math.sin(b), math.cos(a) * math.cos(b)))).normalized()
X.planeta(L, o['E'], o['mar'], o['giro'])
X.sol(L, o['E'])
X.relleno(c, o['E'] * o['rell'])
X.anillo(o['luz'], gira=o['gira'])
if o['polvo']:
    X.polvo(L, o['E'], cuanto=o['cuanto'], luz=o['luz'], gira=o['gira'])
t1 = time.time()
X.rinde(sale.replace('.png', '.exr'))
A = V.abre(sale.replace('.png', '.exr'))
V.guarda(V.revela(A, o['exp'], o['brillo']), sale)
print(f'{sale.split("/")[-1]}: armar {t1 - t:.1f} s, foto {time.time() - t1:.1f} s, luz máx {A.max():.1f}')

"""Las monedas contadas tres veces y la calculadora, sin fondo, para recortarlas del periódico."""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('SOMA_3D', os.path.join(AQUI, 'sale'))
sys.path.insert(0, os.path.join(AQUI, '..', '3d'))
import random
import base
from cosas import utileria
base.ESCALA = float(sys.argv[1]) if len(sys.argv) > 1 else 0.3
S = base.Set('monedas', 1400, 1500, int(sys.argv[2]) if len(sys.argv) > 2 else 24, fondo=(0.5, 0.5, 0.5), luz_fondo=0.35, look='AgX - High Contrast')
S.s.render.film_transparent = True
S.s.render.image_settings.color_mode = 'RGBA'
c = utileria(S, random.Random(5))
c.calculadora(0.35, 1.25, -14, 1.0, '4,180', parada=58)
c.pila(-1.55, -0.1, 13, 0.95); c.pila(-0.62, -0.75, 8, 0.95); c.pila(0.42, -0.95, 4, 0.95); c.pila(-2.35, -0.95, 3, 0.95)
c.moneda(1.55, -1.05, 0, 0.95, (0, 0, 20), True, True); c.moneda(1.2, -1.75, 0, 0.9, (0, 0, 70), True, True); c.moneda(-1.2, -1.75, 0, 0.9, (0, 0, 130), True, True); c.moneda(0.1, -1.95, 0.0, 0.86, (0, 0, 10), False, True)
c.moneda(2.25, -0.35, 0.30, 0.95, (58, 0, 24), True, True)
S.luz('sol', (-6, -5, 9), (0, 0, 0.5), 1.6, 1500, (1, 1, 1))
S.luz('contra', (6, 5, 6), (0, 0, 1), 3, 420, (1, 1, 1))
S.camara((-1.6, -12, 7.2), (-0.1, 0, 0.75), 62)
S.dir = os.environ['SOMA_3D']
S.foto('monedas')

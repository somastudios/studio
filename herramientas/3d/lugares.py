"""Los cinco lugares donde pasa cada problema, y lo que pasa: primero cómo es hoy y luego cómo queda, en el mismo lugar.

La foto es cómo queda. El corto (`--corto`) son nada más los cuadros que cambian: se arma en `cortos_hojas.py` a doce
cuadros por segundo, como la plastilina, y su último cuadro es la foto. Nadie mete la mano, las cosas se mueven solas.

La pantalla del celular va apagada: la página pone ahí el sistema funcionando, encima del vidrio, así se le siguen
viendo los reflejos. Un color por lugar, una sola luz.

    SOMA_3D=<salida> python lugares.py <taqueria|barberia|abarrotes|caja|buro> [--alto] [--borrador] [--profundidad]
    SOMA_3D=<salida> python lugares.py <cual> [--alto] --corto --escala=0.66      los cuadros del corto
    … --hoja=0,6,12                                                               nada más esos, para verlos en chico
"""
import json
import math
import os
import sys
import time

import bpy
from mathutils import Matrix

from base import Set, azar, suave
from cosas import utileria

CUAL = next(a for a in sys.argv[1:] if not a.startswith('--'))
ALTO, CORTO = '--alto' in sys.argv, '--corto' in sys.argv
HOJA = next(([int(v) for v in a[7:].split(',')] for a in sys.argv if a.startswith('--hoja=')), None)
hexa = lambda h: tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5))

# color de la pared y de la mesa · celular · su marco · el color que echa su pantalla
LUGAR = {
    'taqueria': ('#c9260f', 'pro17', '#c9561f', '#12a05a', 90),
    'barberia': ('#e39a12', 'base15', '#9fb9d0', '#7ccaff', 80),
    'abarrotes': ('#f27f9d', 'galaxia', '#1b1c20', '#ffc629', 46),
    'caja': ('#0a7a48', 'pixel', '#a9cbb4', '#f3f0e8', 70),
    'buro': ('#1a1c5e', 'base13', '#a8101a', '#0a4bff', 190),
}
color, modelo, marco, brilla, fuerza = LUGAR[CUAL]
NOCHE = CUAL == 'buro'
# en teléfono el reflejo de la pantalla cae justo donde va el texto: ahí, poquito
fuerza *= 1 if NOCHE else 0.28 if ALTO else 0.65
S = Set(CUAL + ('-alto' if ALTO else '') + ('-corto' if CORTO else ''), *((1200, 2200) if ALTO else (2800, 1500)), muestras=16 if CORTO else 34 if ALTO else 26, fondo=(0.05, 0.05, 0.10) if NOCHE else (0.30, 0.28, 0.27), luz_fondo=0.10 if NOCHE else 0.26)
r = azar(5)
C = hexa(color)
c = utileria(S, r)
A = ALTO

# ── La pared y la mesa. Ninguna está recién pintada: la pared tiene parches y la mesa, por dónde se le ha pasado el trapo ──
muro = S.mat('muro', C, rug=0.86, relieve=(2.4, 0.05))
p = c.piel(muro); p.color(p.rampa(p.ruido(0.32, 5, 0.6), (0.30, tuple(v * 0.90 for v in C)), (0.62, C), (0.80, tuple(min(1, v * 1.05) for v in C))))
barra = S.mat('barra', tuple(min(1, v * 1.06) for v in C), rug=0.30, relieve=(1.6, 0.012), Coat_Weight=0.35, Coat_Roughness=0.22)
p = c.piel(barra); p.brillo(p.rampa(p.por(p.ruido(0.9, 6, 0.62, (1, 2.4, 1)), p.rampa(p.ruido(7, 3, 0.7, (1, 0.12, 1)), (0.35, 0.80), (0.60, 1.0))), (0.25, 0.24), (0.55, 0.34), (0.75, 0.46)))
ORILLA = -1.30 if CUAL == 'taqueria' else None  # hasta dónde llega la mesa: a la de la taquería se le ve la orilla
S.caja('muro', (90, 0.4, 60), (0, 7.2, 20), muro, radio=0)
if ORILLA is None:
    S.caja('barra', (90, 60, 1.2), (0, -22.8, -0.6), barra, radio=0.16, pasos=6)
else:
    # la mesa de lámina de toda la vida, con su canto de aluminio acanalado
    S.caja('barra', (90, 7.2 - ORILLA, 0.5), (0, (7.2 + ORILLA) / 2, -0.25), barra, radio=0.05, pasos=4)
    S.caja('faldon', (90, 1, 30), (0, ORILLA + 0.62, -15.4), muro, radio=0.05)
    canto = [(0.0, 0.010), (0.045, 0.012), (0.055, -0.02)] + [(0.055 + 0.022 * math.cos(q * 2 * math.pi / 8), -0.02 - 0.075 * q / 8) for q in range(1, 41)] + [(0.045, -0.42), (0.0, -0.42)]
    S.hoja('canto', [[(x, ORILLA - y, z) for y, z in canto] for x in (-40, -10, 0, 10, 40)], S.mat('aluminio', (0.74, 0.74, 0.75), metal=1, rug=0.30, relieve=(7, 0.10, (0.15, 8, 8))))

# ── Lo que hay en cada lugar. `S.plano`: lo que la página va a mover sola (src/web/motor/foto.js) ──
if CUAL == 'taqueria':
    c.servilletero(0.42, 2.05, -5)
    if A:
        c.molcajete(-2.20, 1.55, 0.92); c.salsera(2.05, 1.6, k=0.98); c.limon(1.62, 0.10, (60, 0, -34), 1.1); c.medio(1.52, -0.72, (68, 0, -20), 1.0); c.cebolla(-1.72, -0.30, 0.74)
        c.servilleta(-1.30, 0.75, 0.62); c.migas(-1.35, -0.75, 16, 0.55, (0.10, 0.30, 0.03), 0.028); c.migas(1.0, -0.9, 9, 0.5, (0.80, 0.76, 0.62), 0.030, semilla=3)
        c.aro_cafe(-0.75, -0.62, 0.42, 0.55, (90, 20, 6), semilla=5)
    else:
        c.molcajete(-2.55, 0.75, 0.80); c.cebolla(-4.75, -0.10, 0.86); c.salsera(2.75, 1.5, (0.92, 0.50, 0.012)); c.salsera(3.6, 3.1)
        c.limon(-1.95, -0.62, (58, 0, -30), 1.1); c.limon(-1.42, 0.30, (118, 0, 62), 1.1); c.medio(-3.30, -0.80, (72, 0, 14), 1.1)
        c.migas(-4.0, -0.75, 26, 0.9, (0.10, 0.30, 0.03), 0.030); c.migas(-2.4, -0.95, 12, 0.7, (0.80, 0.76, 0.62), 0.030, semilla=3)
        c.aro_cafe(2.55, -0.55, 0.46, 0.55, (90, 20, 6), semilla=5)
elif CUAL == 'barberia':
    c.locion(0.42 if A else 0.35, 1.95, 1.0)
    if A:
        S.plano('poste', c.poste(-1.72, 2.5, 0.90)); c.jabonera(-1.86, -0.25, 0.68)
        c.pelitos(-1.62, -0.62, 34, 0.62)
    else:
        S.plano('poste', c.poste(2.15, 1.75, 0.98)); c.jabonera(-2.20, -0.10, 0.80); c.brocha(-3.35, -1.15, (0, 90, 158), 0.86, 0.40)
        c.tijeras(-1.35, -2.05, (0, 0, 64), 0.80); c.pelitos(-2.6, -1.9, 90, 1.7); c.pelitos(1.6, -1.2, 26, 0.9, semilla=9); c.aro_cafe(-4.9, 0.6, 0.5, 0.45, (96, 58, 20), semilla=4)
elif CUAL == 'abarrotes':
    if A:
        QUEDAN = [(1, 1)] + [(i, j) for j in range(3, -1, -1) for i in range(3) if (i, j) != (1, 1)]
        S.plano('huevo', c.charola(-1.98, 0.62, (40, 0, -5), QUEDAN, 0.60, fil=4, col=3, z=0.6021)); c.leche(-1.55, 2.75, 6, dice='')
        c.cartulina(['Hoy no', 'fío,', 'mañana sí'], 1.72, (-1.95, 1.46, 2.80), (-7, 4, -4), alto=1.72)
        c.bolsa(1.72, 1.9, -14); c.jitomate(1.62, -0.30, (24, -12, 20), 0.66)
    else:
        # media cartera, quince: con la completa los de arriba quedaban debajo de «Probarlo»
        QUEDAN = [(3, 1)] + [(i, j) for j in range(2, -1, -1) for i in range(5) if (i, j) != (3, 1)]
        S.plano('huevo', c.charola(-2.72, 0.42, (30, 0, -9), QUEDAN, 0.68, fil=3, col=5, z=0.41)); c.leche(-1.25, 2.6, 9, dice='')
        c.cartulina(['Hoy no', 'fío,', 'mañana sí'], 1.66, (-1.72, 1.32, 3.02), (-7, 5, 4), alto=1.66)
        c.bolsa(2.35, 1.9, -16); c.jitomate(-5.02, -0.55, (24, -10, 30), 0.88); c.jitomate(-4.22, -1.55, (30, 12, 90), 0.80); c.lata(2.75, -0.55, 0, (0.62, 0.02, 0.03), 0.80); c.aro_cafe(-1.2, -1.9, 0.5, 0.42, (120, 46, 60), semilla=6)
elif CUAL == 'caja':
    verde = S.mat('cajita', (0.03, 0.036, 0.034), metal=0.55, rug=0.36, relieve=(11, 0.35))
    x0 = -0.55 if A else 0.35
    S.caja('cajita', (3.5, 2.0, 1.9), (x0, 1.85, 0.95), verde, radio=0.12, pasos=5)
    S.caja('cajita-t', (3.56, 2.06, 0.34), (x0, 1.85, 2.06), verde, radio=0.12, pasos=5)
    c.alambre('cajita-a', [(x0 - 0.8, 1.6, 2.25), (x0 - 0.75, 1.6, 2.52), (x0, 1.6, 2.58), (x0 + 0.75, 1.6, 2.52), (x0 + 0.8, 1.6, 2.25)], 0.06, c.cepillado)
    if A:
        c.calculadora(-1.84, 0.34, 5, 0.62, parada=66); c.clavo(2.0, 2.2, 0.80); c.pila(1.45, -0.05, 7, 0.86); c.pila(-2.42, -0.62, 5, 0.78); c.pila(-1.62, -0.72, 3, 0.78); c.moneda(-0.95, -0.55, 0, 0.78)
    else:
        # la calculadora cabe entre el texto y el celular; el dinero, abajo del texto
        c.calculadora(-1.83, 0.34, 6, 0.58, parada=64); S.caja('calc-atras', (1.0, 0.4, 1.35), (-1.98, 1.30, 0.67), verde, radio=0.08); c.grupos['g-calc'][0].location.z -= 0.073; c.clavo(3.02, 1.5, 0.80); c.pila(-3.55, -0.40, 8, 0.92); c.pila(-2.75, -1.35, 4, 0.92); c.pila(-3.95, -1.75, 2, 0.92); c.moneda(-1.70, -1.75, 0, 0.92)
        c.rollo(-5.95, -0.75, (90, 0, 58), 0.96, z=0.50); c.pluma(2.05, -1.75, (90, 0, -34), 0.9)
        c.alambre('estambre', [(2.22, -1.55, 0.16), (2.6, -1.2, 0.05), (2.4, -0.6, 0.04), (2.9, 0.2, 0.04), (3.4, 0.5, 0.05), (4.4, 1.4, 0.05)], 0.035, S.mat('estambre', (0.86, 0.84, 0.78), rug=0.95, relieve=(50, 0.6)))
        c.aro_cafe(0.85, -1.75, 0.52, 0.65, (40, 26, 8), semilla=7); c.cinta((1.62, 0.832, 1.50), (90, 0, 2), 0.95, 0.30, 'feria', semilla=2)
    calc = c.grupos['g-calc'][0]
    c.plastico(calc, (3.05, 4.05), (0, 0, 0.52))
    c.cinta((0, 1.98, 0.56), (0, 0, 3), 1.9, 0.5, semilla=6, color=(222, 190, 120)).parent = calc
else:
    c.libro(0.15, 1.78, 0, 4, (0.32, 0.03, 0.04)); c.libro(0.10, 1.80, 0.52, -5, (0.55, 0.36, 0.05), (3.2, 2.4, 0.46))
    cable = S.mat('cable', (0.80, 0.80, 0.82), rug=0.45)
    if A:
        c.lampara(-2.20, 2.75, 0.80, fuerza=2600, esmalte=(0.016, 0.040, 0.30)); S.plano('reloj', c.despertador(-1.84, 0.10, 15, 0.60)); c.taza(1.42, 0.35, 0.44)
        c.alambre('cable', [(0.0, 0.10, 0.10), (0.12, -0.28, 0.04), (0.62, -0.52, 0.04), (1.05, -0.30, 0.04), (1.5, -0.55, 0.04), (2.6, -0.45, 0.04)], 0.038, cable)
    else:
        c.lampara(3.0, 2.6, 0.95, fuerza=3400, esmalte=(0.016, 0.040, 0.30)); S.plano('reloj', c.despertador(-1.66, -0.05, 13, 0.53)); c.taza(1.88, 0.15, 0.50); c.lentes(-4.05, -1.15, (8, 0, 18), 0.72); c.llave(-1.35, -1.95, (0, 0, 14), 0.5)
        c.alambre('cable', [(0.0, 0.10, 0.10), (0.1, -0.45, 0.04), (0.7, -0.9, 0.04), (0.5, -1.5, 0.04), (1.4, -1.9, 0.04), (3.6, -1.5, 0.04), (5.4, -0.4, 0.04)], 0.038, cable)
        c.aro_cafe(-2.9, -1.75, 0.42, 0.8, (120, 130, 200), semilla=8)

pantalla = c.celular(modelo, 0, 0, 14, -7 if not A else -4, hexa(marco), hexa(brilla), fuerza)
cel = c.grupos['g-celular'][0]
luz = bpy.data.objects.get('pantalla')
luz.parent, luz.matrix_parent_inverse = cel, cel.matrix_world.inverted()  # si el celular se mueve, su luz va con él

# ── La luz: la misma de toda la página, de arriba a la derecha; en el buró, la de la lámpara ──
if NOCHE:
    lado = -1 if A else 1
    if A:  # en teléfono el texto va en la mesa: ahí nada más se refleja el celular, no la lámpara
        for o in bpy.data.objects:
            if o.name.startswith(('lamp-p', 'foco-l')): o.visible_glossy = False
    S.luz('ventana', (-12, -10, 9), (-1, 0, 1), 7, 520, (0.42, 0.55, 1.0))
    # lo que rebota de la lámpara hacia adelante
    S.luz('rebote', (7 * lado, -7, 8), (-1.5, 0, 1.2), 3, 620, (1.0, 0.60, 0.30))
    S.luz('contra', (-7, 6.0, 9), (-1, 0, 2), 5, 120, (0.55, 0.65, 1.0), alto=2)
else:
    S.luz('sol', (13, -12, 16), (-0.8, 0, 1.4), 2.6, 4300, (1, 0.955, 0.90))
    S.luz('techo', (-3, -3, 15), (-1, 0.5, 0), 14, 720, (0.92, 0.94, 1.0))
    S.luz('frente', (-12, -16, 6), (-1, 0, 2.2), 8, 430, (0.94, 0.95, 1.0))
    S.luz('contra', (-8, 6.0, 11), (-1, 0, 2), 6, 420, (1, 0.95, 0.88), alto=2)

S.camara((0, -24, 6.6), (0, 0, 1.75), lente=90, enfoque=(0, -0.2, 1.9), f=16)
# en teléfono el celular va a la derecha y a su izquierda, quien actúa; en la taquería el que actúa es el celular
donde = (0.5814, 0.125, 0.7614, 0.865) if not A else (0.310, 0.085, 0.700, 0.545) if CUAL == 'taqueria' else (0.480, 0.085, 0.880, 0.560)
S.encaja(pantalla, donde)
S.plano('pantalla', pantalla)
if ORILLA is not None:
    S.plano('orilla', [(-1, ORILLA, 0), (1, ORILLA, 0), (1, ORILLA, -0.44), (-1, ORILLA, -0.44)])
S.rango, S.fino = (18.5, 31.6), 2  # de lo que está enfrente del celular a la pared

if not CORTO:
    S.foto()
    S.guarda(modelo=modelo)
    sys.exit()

# ── El corto ──────────────────────────────────────────────────────────────────────────────────────────────────────────
MM = 0.025
FORMA = c.formas()[modelo]
AN, AL, GR = FORMA['w'] * MM, FORMA['h'] * MM, FORMA['g'] * MM
RESTO = (0, 0, 0, 14, -7 if not A else -4, 0)


def pon_cel(x, y, z, recarga, gira, ladea=0):
    """El celular parado en (x, y): recargado hacia atrás, girado y ladeado sobre una de sus esquinas, como quien camina."""
    a = math.radians(ladea)
    cel.matrix_world = Matrix.Translation((x, y, z + abs(math.sin(a)) * AN / 2)) @ Matrix.Rotation(math.radians(gira), 4, 'Z') @ Matrix.Rotation(-math.radians(recarga), 4, 'X') @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Translation((0, GR / 2, AL / 2))


def vidrio():
    """Dónde quedó su pantalla en este cuadro, o nada si ya no se le ve la cara."""
    bpy.context.view_layer.update()
    b, m, a = FORMA['bisel'], cel.matrix_world, FORMA['aro'] * MM
    x0, z1, z0, f = AN / 2 - a - b[0] * MM, AL / 2 - a - b[1] * MM, -AL / 2 + a + b[2] * MM, -GR / 2 - 0.0115
    cara = (m.to_3x3() @ __import__('mathutils').Vector((0, -1, 0))).normalized()
    q = [m @ __import__('mathutils').Vector(v) for v in ((-x0, f, z1), (x0, f, z1), (x0, f, z0), (-x0, f, z0))]
    if cara.dot((S.cam.location - q[0]).normalized()) < 0.08:
        return None
    return S.esquinas(q)[:8]


def prende(si):
    luz.hide_render = not si


pon_cel(*RESTO)
T = {}  # de cada cuadro, su estado; dos cuadros con el mismo estado son la misma foto
REGION = None

if CUAL == 'taqueria':
    # con cada mensaje vibra y camina tantito él solo, hasta que llega a la orilla y se cae; luego regresa, y ya contesta
    paso = (ORILLA + 0.16) / 4
    q = [('nada', RESTO, 0)] * 4
    for n in range(4):
        y0, y1, l = paso * n, paso * (n + 1), 1 if n % 2 else -1
        q += [(f'm{n + 1}', (0.02 * l, y0, 0.0, 13, -4 + 3 * l, 2.2 * l), 1), (f'm{n + 1}', (-0.03 * l, y0 + paso * 0.45, 0.03, 12, -4 - 4 * l, -4.5 * l), 1), (f'm{n + 1}', (0.02 * l, y1, 0.0, 12, -4 + 2 * l, 2.0 * l), 1)]
        q += [(f'm{n + 1}', (0, y1, 0, 12, -4 - l, 0), 1)] * (3 if n < 3 else 1)
    f = ORILLA + 0.16
    # se asoma, se regresa y se va
    for y, z, re, gi, en in ((f, 0, 2, -3, 1), (f, 0, -7, -3, 1), (f, 0, 3, -3, 1), (f, 0, -5, -2, 1), (f, 0, -16, -2, 1), (f - 0.02, 0, -38, 0, 1), (f - 0.10, -0.10, -78, 2, 1), (f - 0.55, -1.7, -118, 5, 1), (f - 0.85, -4.6, -150, 9, 1)):
        q.append(('m4', (0.0, y, z, re, gi, 0), en))
    q += [('fuera', None, 0)] * 7
    # de regreso
    for y, z, re, gi, la in ((f - 0.9, -3.0, -24, 12, 6), (f - 0.75, -0.2, 4, 8, -5), (f - 0.15, 1.25, 26, -14, 7), (-0.42, 1.05, 22, 6, -5), (-0.06, 0.32, 8, -8, 3), (0.0, 0.0, 20, -2, 0), (0.0, 0.0, 11, -5, 0)):
        q.append(('sube', (0, y, z, re, gi, la), 1))
    q += [('ya', RESTO, 1)]
    T = dict(enumerate(q))

    def acomoda(e):
        que, pose, en = e
        if pose is None:
            pon_cel(0, -30, -30, 0, 0)
        else:
            pon_cel(*pose)
        prende(en)

    LISTO = len(q) - 1
elif CUAL == 'barberia':
    # son las diez y no llega nadie: la espuma se va bajando. Prende el celular y se vuelve a parar
    esp = next(o for o in bpy.data.objects if o.name.startswith('espuma'))
    antes = [tuple(v.co) for v in esp.data.vertices]
    def espuma(h, tuerce=0):
        """`h`: qué tan parada está, 1 es recién batida. Al bajar se ensancha y le salen hoyos."""
        for v, (x, y, z) in zip(esp.data.vertices, antes):
            q = math.hypot(x, y) / 1.03
            baja = 0.96 + (z - 0.96) * h - (1 - min(1, h)) * 0.20 * (1 - q ** 4)
            hoyo = (1 - min(1, h)) * 0.055 * (math.sin(x * 9 + 1.2) * math.cos(y * 8 + x * 3) + 0.6 * math.sin(x * 21) * math.sin(y * 19)) * (1 - q ** 6)
            v.co = (x + tuerce * (z - 0.96), y, baja + hoyo)
        esp.data.update()
    q = [(1.0, 0.0, 0)] * 6
    for i in range(12):
        k = suave((i + 1) / 12)
        q += [(round(1 - 0.92 * k, 3), round(0.10 * math.sin(i * 1.3) * (1 - k), 3), 0)] * 2
    q += [(0.08, 0.0, 0)] * 6
    ENCIENDE = len(q)
    q += [(0.08, 0, 1)] * 2 + [(0.42, 0.06, 1), (0.86, -0.08, 1), (1.18, 0.05, 1), (1.10, -0.04, 1), (0.93, 0.03, 1), (1.05, -0.01, 1), (0.98, 0.0, 1), (1.0, 0.0, 1)]
    T = dict(enumerate(q))

    def acomoda(e):
        espuma(e[0], e[1])
        prende(e[2])

    REGION, LISTO = [c.grupos['g-jab'][0]], len(q) - 1
elif CUAL == 'abarrotes':
    # los huevos desaparecen de uno en uno, hasta que queda el que tiembla. Prende el celular y la charola se vuelve a llenar
    hs = [o for o in c.grupos['g-charola'][0].children if o.name.startswith('huevo')]
    casa = [(tuple(o.location), tuple(o.rotation_euler)) for o in hs]
    n = len(hs)
    orden = list(range(n - 1, 0, -1))  # se van de abajo para arriba; el 0 es el que se queda
    def huevos(van, brinca=(), tiembla=0.0):
        """`van`: cuántos se han ido. `brinca`: los que van en el aire, cuánto y qué tan ladeados."""
        idos, aire = set(orden[:van]), dict((a, (b, g)) for a, b, g in brinca)
        for i, o in enumerate(hs):
            (x, y, z), (a, b, g) = casa[i]
            o.hide_render = i in idos and i not in aire
            alto, lad = aire.get(i, (0, 0))
            o.location = (x, y, z + alto)
            o.rotation_euler = (a + lad, b + (tiembla if i == 0 else 0) + lad * 0.6, g)
    q = [(0, (), 0.0, 0)] * 5
    cada = max(1, round(22 / (n - 1)))
    salto = 1 if n > 13 else 1
    i = 0
    while i < n - 1:
        va = orden[i]
        if cada >= 2:
            q += [(i, ((va, 0.42, 0.35),), 0.0, 0), (i + 1, (), 0.0, 0)]
        else:
            sig = orden[i + 1:i + 2]
            q += [(i, ((va, 0.42, 0.35),) + tuple((s, 0.10, -0.2) for s in sig), 0.0, 0)]
        i += 1
    if cada < 2:
        q += [(n - 1, (), 0.0, 0)]
    # solo, y le da un escalofrío
    q += [(n - 1, (), 0.0, 0)] * 2 + [(n - 1, (), t_, 0) for t_ in (0.13, -0.13, 0.10, -0.08, 0.05, 0.0)] + [(n - 1, (), 0.0, 0)] * 2
    ENCIENDE = len(q)
    q += [(n - 1, (), 0.0, 1)] * 2
    de = n - 1
    lote = 2 if n < 14 else 3
    while de > 0:
        a = max(0, de - lote)
        q += [(de, tuple((orden[j], 0.30, -0.25) for j in range(a, de)), 0.0, 1)]
        de = a
    q += [(0, tuple((orden[j], 0.10, 0.12) for j in range(0, min(n - 1, 3))), 0.0, 1), (0, (), 0.0, 1)]
    T = dict(enumerate(q))

    def acomoda(e):
        huevos(e[0], e[1], e[2])
        prende(e[3])

    REGION, LISTO = [c.grupos['g-charola'][0], *hs], len(q) - 1
elif CUAL == 'caja':
    # la calculadora suma lo mismo tres veces y las tres le da distinto. Prende el celular y ahí sí cuadra
    teclas = {}
    for o in calc.children:
        if 'tecla' in o:
            teclas.setdefault(o['tecla'], []).append((o, tuple(o.location)))
    num = next(o for o in calc.children if o.type == 'FONT' and o.data.body == '7,480')
    giro0, pos0 = tuple(calc.rotation_euler), tuple(calc.location)
    def calcula(dice, hunde='', tiembla=0):
        num.data.body = dice
        for t_, l in teclas.items():
            for o, (x, y, z) in l:
                o.location = (x, y, z - (0.085 if t_ == hunde else 0))
        calc.rotation_euler = (giro0[0], giro0[1] + math.radians(tiembla), giro0[2])
        calc.location = (pos0[0], pos0[1], pos0[2] + abs(tiembla) * 0.008)
    q = [('0', '', 0, 0)] * 3
    for cuenta, sale in (((('4', '4,180'), ('+', '4,180'), ('3', '3,920'), ('-', '8,100'), ('6', '620')), '7,480'), ((('4', '4,180'), ('+', '4,180'), ('9', '3,920'), ('-', '8,100'), ('6', '620')), '7,310'), ((('8', '4,180'), ('+', '4,180'), ('3', '3,920'), ('-', '8,100'), ('2', '620')), '7,655')):
        q += [(d, t_, 0, 0) for t_, d in cuenta] + [(sale, '=', 0, 0)] + [(sale, '', 0, 0)] * 5
    q += [('7,655', '', g, 0) for g in (3, -3, 2.2, -1.6, 0.8, 0)]
    ENCIENDE = len(q)
    q += [('7,655', '', 0, 1)] * 2 + [('0', '=', 0, 1), ('7,480', '', 0, 1)]
    T = dict(enumerate(q))

    def acomoda(e):
        calcula(e[0], e[1], e[2])
        prende(e[3])

    REGION, LISTO = [calc], len(q) - 1
else:
    # diez y media: suena, se prende la lámpara; se apaga; suena; se prende
    foco, reb = bpy.data.objects['foco-l'], bpy.data.objects['rebote']
    b = [(0, 0.0, 0.0)] * 4
    q = [('', 0, 0, 0.0)] * 5
    for n in range(3):
        m = f'n{n + 1}'
        q += [(m, 0, 1, 1.4), (m, 0, 1, -1.4), (m, 0, 1, 1.0), (m, 1, 1, -1.0), (m, 1, 1, 0.0), (m, 1, 1, 0.0), (m, 1, 1, 0.0)]
        q += [('', 1, 0, 0.0)] * (3 if n < 2 else 5) + ([('', 0, 0, 0.0)] * 3 if n < 2 else [])
    ENCIENDE = len(q)
    q += [('ya', 1, 1, 0.0)]
    T = dict(enumerate(q))

    def acomoda(e):
        _, l, p_, g = e
        foco.hide_render = reb.hide_render = not l
        prende(p_)
        x, y, z, re, gi, la = RESTO
        pon_cel(x + g * 0.012, y, z, re, gi, g)

    LISTO = len(q) - 1

# ── A renderizar: cada estado, una vez ──
estados, orden_, quien = [], [], {}
for i in range(len(T)):
    e = T[i] if CUAL not in ('taqueria', 'buro') else (T[i][1], T[i][2]) if CUAL == 'taqueria' else (T[i][1], T[i][2], T[i][3])
    if e not in quien:
        quien[e] = len(estados)
        estados.append(T[i])
    orden_.append(quien[e])
print(f'[{S.nombre}] {len(T)} cuadros, {len(estados)} distintos, acaba en el {LISTO}', flush=True)

if HOJA:
    for i in HOJA:
        if i < len(T):
            acomoda(T[i])
            S._render(os.path.join(S.dir, f'h-{i:03d}.png'), S.muestras)
    sys.exit()

# de cada estado, nada más el pedazo que cambia contra su fondo (apagado o prendido)
def region_de(objetos, aire):
    a = [S.caja_de([q for q in (o, *o.children_recursive) if q.type in ('MESH', 'CURVE', 'FONT')], aire) for o in objetos]
    return [min(v[0] for v in a), min(v[1] for v in a), max(v[2] for v in a), max(v[3] for v in a)]


t0, fotos = time.time(), {}
donde_va = [None] * len(estados)
if CUAL == 'buro':
    region = None  # aquí cambia todo
elif CUAL == 'taqueria':
    region = [0, 0, S.W, S.H]
else:
    region = [S.W, S.H, 0, 0]
    for e in estados:
        acomoda(e)
        a = region_de(REGION, 46 if CUAL != 'caja' else 34)
        region = [min(region[0], a[0]), min(region[1], a[1]), max(region[2], a[2]), max(region[3], a[3])]
# los fondos completos: con el celular apagado y prendido, y lo demás como al principio
prendidos = [e for e in estados if (e[2] if CUAL in ('taqueria', 'buro') else e[-1])]
if CUAL not in ('buro',):
    for nombre, en in (('apagado', 0), ('prendido', 1)):
        if os.path.exists(os.path.join(S.dir, f'{nombre}.png')) and '--sigue' in sys.argv:
            continue
        acomoda(T[0] if not en else T[LISTO])
        prende(en)
        S._render(os.path.join(S.dir, f'{nombre}.png'), S.muestras)
vidrios = []
for n, e in enumerate(estados):
    acomoda(e)
    v = vidrio() if CUAL == 'taqueria' and e[1] is None else vidrio()
    vidrios.append(v if not (CUAL == 'taqueria' and e[1] is None) else None)
    reg = region
    if CUAL == 'taqueria':
        # el celular, su sombra y lo que alumbra
        if e[1] is None:
            reg = [int(S.W * (0.16 if A else 0.44)), int(S.H * 0.02), int(S.W * (0.90 if A else 0.88)), S.H]
        else:
            a = region_de([cel], 0); m = S.k * (150 if A else 170)
            reg = [int(max(0, a[0] - m * 1.3)), int(max(0, a[1] - m * 0.6)), int(min(S.W, a[2] + m * 1.3)), int(min(S.H, a[3] + m * 1.1))]
            # y donde estaba en la foto de atrás, para borrarlo de ahí
            b0 = S.quietos['pantalla']
            q_ = [S.px(p_) for p_ in b0]
            reg = [int(min(reg[0], min(v[0] for v in q_) - m)), int(min(reg[1], min(v[1] for v in q_) - m * 0.6)), int(max(reg[2], max(v[0] for v in q_) + m)), int(max(reg[3], max(v[1] for v in q_) + m))]
    if reg:
        reg = [max(0, reg[0]), max(0, reg[1]), min(S.W, reg[2]), min(S.H, reg[3])]
    donde_va[n] = reg
    ruta = os.path.join(S.dir, f'e-{n:03d}.png')
    if '--sigue' in sys.argv and os.path.exists(ruta):
        continue
    S._render(ruta, S.muestras, reg)
json.dump({'w': S.W, 'h': S.H, 'orden': orden_, 'region': donde_va, 'vidrios': vidrios, 'que': [e[0] if CUAL in ('taqueria', 'buro') else '' for e in T.values()], 'luz': [int(e[2]) if CUAL in ('taqueria', 'buro') else int(e[-1]) for e in T.values()], 'enciende': LISTO if CUAL == 'taqueria' else ENCIENDE, 'listo': LISTO, 'modelo': modelo}, open(os.path.join(S.dir, 'corto.json'), 'w'))
print(f'[{S.nombre}] corto listo: {len(estados)} estados en {time.time() - t0:.0f} s', flush=True)

"""Los cinco lugares donde pasa cada problema, con el celular que lo resuelve recargado entre las cosas.

La pantalla del celular va apagada en la foto: la página pone ahí el sistema funcionando, encima del vidrio, así se
le siguen viendo los reflejos (`mix-blend-mode: screen`). Un color por lugar, una sola luz.

    SOMA_3D=<salida> python lugares.py <taqueria|barberia|abarrotes|caja|buro> [--alto] [--borrador]
"""
import math
import sys

from base import Set, azar
from cosas import utileria

CUAL = next(a for a in sys.argv[1:] if not a.startswith('--'))
ALTO = '--alto' in sys.argv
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
if ALTO and not NOCHE:
    fuerza *= 0.28
elif not NOCHE:
    fuerza *= 0.65
S = Set(CUAL + ('-alto' if ALTO else ''), *((1200, 2200) if ALTO else (2800, 1500)), muestras=48 if ALTO else 64, fondo=(0.05, 0.05, 0.10) if NOCHE else (0.30, 0.28, 0.27), luz_fondo=0.10 if NOCHE else 0.26)
r = azar(5)
C = hexa(color)
muro = S.mat('muro', C, rug=0.86, relieve=(2.4, 0.05))
barra = S.mat('barra', tuple(min(1, v * 1.06) for v in C), rug=0.30, relieve=(1.6, 0.012), Coat_Weight=0.35, Coat_Roughness=0.22)
S.caja('muro', (90, 0.4, 60), (0, 7.2, 20), muro, radio=0)
S.caja('barra', (90, 60, 1.2), (0, -22.8, -0.6), barra, radio=0.16, pasos=6)
c = utileria(S, r)
# en teléfono, lo de los lados se junta alrededor del celular. `S.plano`: lo que la página va a mover (src/web/motor/foto.js)
A = ALTO

if CUAL == 'taqueria':
    c.servilletero(0.42, 2.25, -5)
    if A:
        c.molcajete(-2.25, 1.6, 0.92); c.salsera(2.05, 1.7, k=0.98); c.limon(1.60, -0.70, (60, 0, -34), 1.2); c.medio(2.25, -1.75, (68, 0, -20), 1.25); c.cebolla(-1.75, -1.25, 0.86)
    else:
        c.molcajete(-2.75, 1.25); c.cebolla(-4.75, -0.35, 0.94); c.salsera(2.75, 1.5, (0.92, 0.50, 0.012)); c.salsera(3.6, 3.1)
        c.limon(-2.05, -1.40, (58, 0, -30), 1.2); c.limon(-1.30, -0.55, (118, 0, 62), 1.2); c.medio(-3.10, -2.00, (72, 0, 14), 1.3)
elif CUAL == 'barberia':
    c.locion(0.35, 1.95, 1.0)
    if A:
        S.plano('poste', c.poste(2.1, 1.9, 0.9)); c.jabonera(-2.0, 1.1, 0.92); c.brocha(-3.35, -0.75, (0, 90, 7), 0.80, 0.37); c.tijeras(0.55, -2.0, (0, 0, 68), 0.74)
    else:
        S.plano('poste', c.poste(2.15, 1.75, 0.98)); c.jabonera(-2.45, 0.05, 0.92); c.brocha(-3.35, -1.15, (0, 90, 158), 0.86, 0.40)
        c.tijeras(-1.35, -2.05, (0, 0, 64), 0.80)
elif CUAL == 'abarrotes':
    c.leche(-0.22 if A else -1.15, 2.4, 6 if A else 9)
    if A:
        c.bolsa(2.15, 1.7, -14); S.plano('huevo', c.charola(-2.2, 1.6, (0, 0, -16), [(3, 1)], 0.68)); c.jitomate(-1.75, -1.0, (24, 10, 30), 0.80); c.jitomate(1.75, -0.95, (26, -12, 10), 0.80); c.jitomate(2.35, -1.85, (30, 12, 80), 0.74)
    else:
        c.bolsa(2.45, 1.9, -16); S.plano('huevo', c.charola(-3.0, 0.75, (0, 0, -13), [(3, 1)], 0.80))
        c.jitomate(-4.75, -1.0, (24, -10, 30), 0.98); c.jitomate(-3.55, -1.75, (30, 12, 90), 0.92); c.jitomate(-1.35, -1.55, (26, -14, 10), 0.86); c.lata(2.75, -0.55, 0, (0.62, 0.02, 0.03), 0.80)
elif CUAL == 'caja':
    verde = S.mat('cajita', (0.03, 0.036, 0.034), metal=0.55, rug=0.36, relieve=(11, 0.35))
    S.caja('cajita', (3.5, 2.0, 1.9), (0.35, 1.85, 0.95), verde, radio=0.12, pasos=5)
    S.caja('cajita-t', (3.56, 2.06, 0.34), (0.35, 1.85, 2.06), verde, radio=0.12, pasos=5)
    c.alambre('cajita-a', [(-0.45, 1.6, 2.25), (-0.40, 1.6, 2.52), (0.35, 1.6, 2.58), (1.10, 1.6, 2.52), (1.15, 1.6, 2.25)], 0.06, c.cepillado)
    if A:
        c.calculadora(-2.15, 0.9, 12, 0.78); c.clavo(2.25, 1.9, 0.86); c.pila(1.55, -0.85, 8); c.pila(2.15, -1.75, 4); c.pila(0.95, -1.7, 3); c.rollo(-1.9, -1.55, (90, 0, 62), 0.9, z=0.50)
    else:
        c.calculadora(-3.0, 0.35, 11, 0.94); c.clavo(2.75, 1.5, 0.92); c.pila(-1.35, -1.2, 9); c.pila(-2.25, -2.0, 5); c.pila(-0.95, -2.2, 3); c.moneda(-3.2, -2.35, 0)
        c.rollo(-4.75, -1.45, (90, 0, 58), 1.0, z=0.52); c.pluma(2.05, -1.75, (90, 0, -34), 0.9)
        c.alambre('estambre', [(2.22, -1.55, 0.16), (2.6, -1.2, 0.05), (2.4, -0.6, 0.04), (2.9, 0.2, 0.04), (3.4, 0.5, 0.05), (4.4, 1.4, 0.05)], 0.035, S.mat('estambre', (0.86, 0.84, 0.78), rug=0.95, relieve=(50, 0.6)))
else:
    c.libro(0.15, 1.78, 0, 4, (0.32, 0.03, 0.04)); c.libro(0.10, 1.80, 0.52, -5, (0.55, 0.36, 0.05), (3.2, 2.4, 0.46))
    if A:
        c.lampara(2.7, 3.3, 0.82, fuerza=1700); S.plano('reloj', c.despertador(-1.70, 0.30, 14, 0.66)); c.vasoagua(1.56, 0.55, 0.62); c.llave(0.75, -1.35, (0, 0, 22), 0.5)
    else:
        c.lampara(3.0, 2.9, 0.95, fuerza=2100); S.plano('reloj', c.despertador(-1.86, -0.05, 13, 0.55)); c.vasoagua(1.72, 0.55, 0.62); c.lentes(-4.05, -1.15, (8, 0, 18), 0.72); c.llave(-1.35, -1.95, (0, 0, 14), 0.5)

pantalla = c.celular(modelo, 0, 0, 14, -7 if not A else -4, hexa(marco), hexa(brilla), fuerza)

# ── La luz: la misma de toda la página, de arriba a la derecha; en el buró, la de la lámpara ──
if NOCHE:
    S.luz('ventana', (-12, -10, 9), (-1, 0, 1), 7, 520, (0.42, 0.55, 1.0))
    # lo que rebota de la lámpara hacia adelante
    S.luz('rebote', (7, -7, 8), (-1.5, 0, 1.2), 3, 620, (1.0, 0.60, 0.30))
    S.luz('contra', (-7, 6.0, 9), (-1, 0, 2), 5, 120, (0.55, 0.65, 1.0), alto=2)
else:
    S.luz('sol', (13, -12, 16), (-0.8, 0, 1.4), 2.6, 4300, (1, 0.955, 0.90))
    S.luz('techo', (-3, -3, 15), (-1, 0.5, 0), 14, 720, (0.92, 0.94, 1.0))
    S.luz('frente', (-12, -16, 6), (-1, 0, 2.2), 8, 430, (0.94, 0.95, 1.0))
    S.luz('contra', (-8, 6.0, 11), (-1, 0, 2), 6, 420, (1, 0.95, 0.88), alto=2)

S.camara((0, -24, 6.6), (0, 0, 1.75), lente=90, enfoque=(0, -0.2, 1.9), f=16)
S.encaja(pantalla, (0.295, 0.085, 0.705, 0.565) if ALTO else (0.5814, 0.125, 0.7614, 0.865))
S.plano('pantalla', pantalla)
S.rango, S.fino = (18.5, 31.6), 2  # de lo que está enfrente del celular a la pared
S.foto()
S.guarda(modelo=modelo)

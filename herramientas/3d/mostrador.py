"""El mostrador: de la impresora sale un ticket amarillo con todos los giros, y alrededor hay algo de cada uno.

Es la escena donde acaba el muro de letras de la página: la cámara empieza pegada al papel (puro amarillo) y se
hace para atrás. Por eso el papel va en blanco: las letras se escriben en vivo sobre su plano.

    SOMA_3D=<salida> python mostrador.py [--borrador] [--alto]      `--alto`: para teléfono

Salen tres fotos: `foto` (todo), `sin` (sin el papel, para cuando se corta) y `tinte` (dónde está el papel).
"""
import math
import os
import sys

import bpy
from mathutils import Vector

from base import Set, azar
from cosas import utileria

ALTO = '--alto' in sys.argv
# para el diagnóstico: `--cerca` es la pura impresora, con la pared libre; `--ranura`, por donde sale el papel, para teléfono
CERCA, RANURA = '--cerca' in sys.argv, '--ranura' in sys.argv
S = Set('impresora' if CERCA else 'ranura' if RANURA else 'mostrador-alto' if ALTO else 'mostrador', *((1200, 900) if RANURA else (1200, 2200) if ALTO else (2400, 1500)), muestras=90, fondo=(0.10, 0.13, 0.24), luz_fondo=0.30)
r = azar(11)

# ── El cuarto: todo del mismo azul, como foto de estudio ──
muro = S.mat('muro', (0.010, 0.060, 0.46), rug=0.86, relieve=(2.4, 0.05))
barra = S.mat('barra', (0.012, 0.070, 0.52), rug=0.30, relieve=(1.6, 0.012), Coat_Weight=0.35, Coat_Roughness=0.22)
S.caja('muro', (70, 0.4, 40), (0, 7.2, 14), muro, radio=0)
S.caja('barra', (70, 40, 1.2), (0, -12.7, -0.6), barra, radio=0.16, pasos=6)

# la utilería: materiales, formas y objetos (cosas.py)
globals().update(vars(utileria(S, r)))

# ── La impresora ──
IX, IY = (0.0, 0.6) if ALTO else (1.0, 0.6)
S.caja('imp-cuerpo', (3.5, 3.1, 1.75), (IX, IY, 0.9), negro, radio=0.27, pasos=8)
S.caja('imp-tapa', (3.40, 1.95, 0.40), (IX, IY + 0.42, 1.92), brillante, radio=0.17, pasos=6)
S.caja('imp-ranura', (2.72, 0.17, 0.14), (IX, IY - 0.70, 1.77), hueco, radio=0.03)
S.caja('imp-diente', (2.82, 0.075, 0.12), (IX, IY - 0.84, 1.81), cepillado, radio=0.02)
S.caja('imp-boton', (0.48, 0.27, 0.06), (IX + 1.16, IY - 1.24, 1.79), brillante, radio=0.027)
S.cilindro('imp-led', 0.06, 0.045, (IX - 1.28, IY - 1.24, 1.775), S.brilla('led', (0.10, 1, 0.30), 22), bisel=0.01)

# ── El ticket: sube recargado hacia atrás y arriba se enrosca tantito ──
AN, LARGO, INC = 2.44, 4.95, math.radians(9)
B0 = (IX, IY - 0.72, 1.79)
def punto(sx, s):
    return (B0[0] + sx * AN / 2, B0[1] + math.sin(INC) * s, B0[2] + math.cos(INC) * s)
papel = S.mat('papel', (1.0, 0.555, 0.020), rug=0.62, Subsurface_Weight=0.12, Subsurface_Scale=0.03)
filas, n = [], 60
CURVA, RC = 0.55, 0.42  # cuánto se enrosca y con qué radio
for j in range(n + 1):
    s = (LARGO + CURVA) * (1 - j / n)
    fila = []
    for i in range(13):
        sx = -1 + 2 * i / 12
        if s <= LARGO:
            x, y, z = punto(sx, s)
        else:
            a = (s - LARGO) / RC
            x, y, z = punto(sx, LARGO)
            # se va para atrás en redondo
            u, w = math.sin(a) * RC, (1 - math.cos(a)) * RC
            y += math.sin(INC) * u + math.cos(INC) * w
            z += math.cos(INC) * u - math.sin(INC) * w
        # nadie corta un papel perfecto: una ondita a lo ancho
        fila.append((x, y - 0.018 * math.cos(sx * 1.35) * min(1, s / 1.2), z))
    filas.append(fila)
ticket = S.hoja('ticket', filas, papel)

# ── Cada cosa en su lugar ──
if CERCA or RANURA:
    pass
elif ALTO:
    campana(-2.75, -1.9, 0.95); limon(2.6, -2.55, (70, 20, 30)); medio(1.45, -3.15, (64, 0, -14))  # enfrente no va nada más: ahí se escribe
    mancuerna(3.15, 0.4, (0, 0, 28), 0.82); taza(-3.35, 1.2, 0.86); frasco(2.75, 2.9, 0.95)
    vaso(-2.75, 3.6, 1.0)
else:
    campana(-3.35, -1.15); limon(-6.0, -2.35, (70, 20, 30)); limon(-6.75, -1.25, (30, 80, 120)); medio(-4.85, -3.15, (52, 0, 24))
    tijeras(-1.1, -3.75, (0, 0, 62)); peine(2.05, -4.35, (0, 0, 8))
    taza(-7.7, 1.25, 1.08); pelota(-8.35, -2.9, (24, 18, 40), 0.95)
    lata(-10.9, 1.9, 0, (0.62, 0.012, 0.016), 1.05); lata(-9.5, 3.4, 0, (0.02, 0.26, 0.11), 1.05); lata(-10.85, 1.95, 2.06, (0.90, 0.40, 0.02), 1.05, 40)
    mancuerna(6.5, -0.45, (0, 0, 24))
    frasco(4.35, 1.9, 1.12); vaso(9.75, 1.9, 1.12); lentes(8.15, -3.35, (6, 0, -20), 0.88)
    llave(5.35, -3.55, (0, 0, 22), 0.80); inglesa(-3.4, 3.1, (0, 0, 12), 0.95)

# ── Luz: una sola, fuerte, de arriba a la derecha, como en toda la página ──
S.luz('sol', (15, -13, 17), (0.5, 0, 1.6), 3.4, 5200, (1, 0.955, 0.90))
S.luz('techo', (-3, -3, 17), (0, 0.5, 0), 16, 900, (0.80, 0.88, 1.0))
S.luz('frente', (-13, -17, 7), (0, 0, 2.5), 9, 620, (0.86, 0.91, 1.0))
S.luz('contra', (-9, 6.2, 13), (1, 0, 2), 6, 520, (1, 0.93, 0.85), alto=2)

if CERCA:
    # la misma cámara de la foto grande, con más acercamiento y la impresora a la izquierda
    S.camara((0.7, -20.5, 7.4), (0.7, 0.6, 2.95), lente=72)
    (ax, ay), (bx, _) = S.px(punto(-1, 0)), S.px(punto(1, 0))
    S.cam.data.shift_x, S.cam.data.shift_y = (ax + bx) / 2 / S.W - 0.262, (0.9 - ay / S.H) * S.H / S.W
elif RANURA:
    S.camara((IX, -21, 8.6), (IX, -0.35, 1.72), lente=226)
    S.cam.data.shift_y = (0.66 - S.px(punto(0, 0))[1] / S.H) * S.H / S.W
elif ALTO:
    S.camara((0.0, -21, 9.4), (0.0, 0.2, 1.15), lente=48.5, enfoque=(0, -0.1, 4), f=5.6)  # con aire arriba: el papel nunca llega al menú
else:
    S.camara((0.7, -20.5, 7.4), (0.7, 0.6, 2.95), lente=36.5, enfoque=(1, -0.1, 4), f=5.0)

# lo que la página necesita saber: hasta dónde sube el papel, dónde está el foquito y hasta dónde llegan las cosas
cosas = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE') and o.name.split('.')[0] not in ('muro', 'barra', 'ticket') and not o.name.startswith('imp-')]
MIDE = dict(arriba=round(S.caja_de([ticket], 0)[1]), led=[round(v) for v in S.px((IX - 1.28, IY - 1.24, 1.80))], cosas=round(S.caja_de(cosas, 0)[3])) if not (CERCA or RANURA) else {}
S.plano('ticket', [punto(-1, LARGO), punto(1, LARGO), punto(1, 0), punto(-1, 0)])
if CERCA or RANURA:
    ticket.hide_render = True
    S.foto()
    S.guarda(largo=LARGO, ancho_papel=AN)
    sys.exit()
S.foto()
if '--borrador' not in sys.argv:
    S._tinte('tinte', [ticket], None)
    # sin el papel, nada más el pedazo donde se nota: él y su sombra
    x0, y0, x1, y1 = S.caja_de([ticket], 40)
    ancho = x1 - x0
    reg = [max(0, int(x0 - ancho * 2.2)), max(0, y0 - 20), min(S.W, int(x1 + ancho * 0.4)), min(S.H, y1 + 60)]
    ticket.hide_render = True
    S._render(os.path.join(S.dir, 'sin.png'), S.muestras, reg)
    S.datos['sin'] = [reg[0] / S.W, reg[1] / S.H, reg[2] / S.W, reg[3] / S.H]
S.guarda(largo=LARGO, ancho_papel=AN, **MIDE)

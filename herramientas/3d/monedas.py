"""El dinero, en pilas: un patio rosa a media tarde y siete lugares donde se van juntando monedas.

Cada pila va de vacía a 14 monedas, y cada moneda cae (dos cuadros: en el aire y puesta). Con esto se
cuentan la venta de la semana, a dónde se va el precio de un platillo, el corte y las propinas. Los
letreros van en el frente del escalón.

La foto es más alta que las otras: en un teléfono parado tienen que caber las siete pilas.
"""
import math

from base import Set, azar

S = Set('monedas', 2000, 1280, muestras=110, fondo=(0.42, 0.50, 0.62), luz_fondo=0.26)
r = azar(5)

# ── El patio: muro rosa, muro naranja y el piso de barro ──
rosa = S.mat('rosa', (0.80, 0.075, 0.255), rug=0.88, relieve=(1.3, 0.30))
naranja = S.mat('naranja', (0.86, 0.235, 0.045), rug=0.88, relieve=(1.3, 0.30))
lila = S.mat('lila', (0.40, 0.26, 0.52), rug=0.88, relieve=(1.3, 0.28))
arena = S.manchas(S.mat('arena', (0.74, 0.50, 0.335), rug=0.72, relieve=(2.6, 0.12)), (0.80, 0.585, 0.41), 0.5, 0.35, 0.8)
S.caja('muro', (60, 0.6, 24), (0, 9.5, 10), rosa, radio=0.05)
S.caja('muro-d', (5.2, 5.0, 24), (15.4, 7.0, 10), naranja, radio=0.06)
S.caja('banca', (9.5, 2.2, 2.3), (-7.6, 8.0, 0.35), lila, radio=0.08)
S.caja('piso', (70, 40, 0.5), (0, -6, -1.05), arena, radio=0)

# ── El escalón donde van las pilas; en su frente se escribe ──
AL, FR = 0.98, -1.12
escalon = S.manchas(S.mat('escalon', (0.86, 0.72, 0.56), rug=0.62, relieve=(3.2, 0.10)), (0.90, 0.79, 0.65), 0.6, 0.4, 0.85)
S.caja('escalon', (12.6, 2.5, AL), (4.45, FR + 1.25, -0.8 + AL / 2), escalon, radio=0.075, pasos=5)
ALTO = -0.8 + AL
PASO = 1.55
XS = [-0.2 + PASO * i for i in range(7)]
Y = 0.12
for i, x in enumerate(XS):
    S.plano(f'n{i}', [(x - 0.72, FR - 0.005, ALTO - 0.13), (x + 0.72, FR - 0.005, ALTO - 0.13), (x + 0.72, FR - 0.005, ALTO - 0.83), (x - 0.72, FR - 0.005, ALTO - 0.83)])

# ── Las monedas: aro dorado y centro de plata, con la orilla estriada ──
oro = S.mat('oro', (0.98, 0.60, 0.17), metal=1, rug=0.24, varia=0.10, relieve=(9, 0.03))
plata = S.mat('plata', (0.80, 0.78, 0.74), metal=1, rug=0.27, varia=0.08, relieve=(9, 0.03))
R, G = 0.62, 0.225
N = 14


def moneda(nombre):
    p = [(0.0001, 0.02), (R - 0.10, 0.02), (R - 0.085, 0), (R - 0.02, 0), (R, 0.02), (R, G - 0.02), (R - 0.02, G), (R - 0.085, G), (R - 0.10, G - 0.022), (R - 0.235, G - 0.022), (R - 0.245, G - 0.008), (R - 0.265, G - 0.008)]
    n = len(p)
    o = S.torno(nombre, p, oro, pasos=150)
    for i, v in enumerate(o.data.vertices):
        a, j = divmod(i, n)
        if j in (4, 5) and a % 2:
            v.co.x *= 0.982
            v.co.y *= 0.982
    c = S.torno(nombre + 'c', [(R - 0.262, G - 0.010), (R - 0.29, G - 0.026), (0.21, G - 0.026), (0.19, G - 0.006), (0.12, G - 0.004), (0.0001, G - 0.004)], plata, pasos=60)
    c.parent = o
    return o


pilas = []
for i, x in enumerate(XS):
    P = []
    for j in range(N):
        o = moneda(f'm{i}-{j}')
        o['x'], o['y'], o['g'] = x + r.uniform(-0.035, 0.035), Y + r.uniform(-0.035, 0.035), r.uniform(0, 360)
        o['ix'], o['iy'] = r.uniform(-1, 1), r.uniform(-1, 1)
        P.append(o)
    pilas.append(P)


def pon(P, cuadro):
    """Cuadro 0: nada. Luego dos por moneda: la que viene cayendo, ladeada, y ya puesta."""
    puestas, aire = cuadro // 2, cuadro % 2
    for j, o in enumerate(P):
        ve = j < puestas or (j == puestas and aire)
        for q in (o, *o.children):
            q.hide_render = q.hide_viewport = not ve
        cae = j == puestas and aire
        o.location = (o['x'], o['y'], ALTO + 0.002 + j * (G + 0.003) + (0.34 if cae else 0))
        k = 11 if cae else 0.35
        o.rotation_euler = (math.radians(o['ix'] * k), math.radians(o['iy'] * k), math.radians(o['g']))


for P in pilas:
    pon(P, 0)

# ── Un órgano en su maceta, para que se sepa de qué tamaño es todo ──
barro = S.mat('barro', (0.46, 0.145, 0.060), rug=0.7, relieve=(5, 0.10))
verde = S.mat('cacto', (0.075, 0.205, 0.095), rug=0.55, varia=0.15, relieve=(12, 0.10))
MX, MY = 11.9, 5.6
S.torno('maceta', [(0.0001, 0), (0.86, 0), (0.92, 0.05), (1.16, 1.25), (1.30, 1.28), (1.32, 1.56), (1.20, 1.60), (1.12, 1.58), (1.08, 1.32), (0.0001, 1.30)], barro, (MX, MY, -0.8))
for k, (dx, dy, al, ra) in enumerate([(0, 0, 5.2, 0.44), (-0.56, -0.22, 3.5, 0.35), (0.55, -0.10, 4.2, 0.37), (0.12, -0.52, 2.5, 0.31)]):
    pf = [(ra, 0)] + [(ra * (1 + 0.025 * math.sin(q * 1.9 + k)), al * q / 12) for q in range(1, 12)] + [(ra * math.cos(a), al + ra * 0.9 * math.sin(a)) for a in [math.pi / 2 * q / 8 for q in range(0, 8)]] + [(0.0001, al + ra * 0.9)]
    o = S.torno(f'organo{k}', pf, verde, (MX + dx, MY + dy, 0.45), 72, (r.uniform(-2, 2), r.uniform(-2, 2), 0))
    m = len(pf)
    for i, v in enumerate(o.data.vertices):
        a = i // m
        f = 1 - 0.17 * abs(math.sin(math.pi * a / 72 * 9)) ** 0.7
        v.co.x *= f
        v.co.y *= f

# ── Luz: el sol cae casi derecho, así la sombra de cada pila se queda en su lugar del escalón ──
S.sol('sol', 77, 4.6, (1, 0.80, 0.55))
S.luz('brillo', (4.4, 8.4, 13.4), (4.45, 3, 0.4), 1.1, 900, (1, 0.80, 0.55), abre=120)
S.luz('cielo', (2, -9, 15), (4.4, 2, 1), 11, 560, (0.80, 0.88, 1))
S.luz('frente', (-7, -13, 4.6), (4, 0, 0.8), 5, 560, (1, 0.90, 0.80), alto=3.4)

# El sol de la ventana: una luz dura que pasa por un hueco y dibuja su rectángulo en el muro. El hueco
# va pegado a la luz, para no taparle el paso a las demás.
sombra = S.mat('sombra', (0, 0, 0), rug=1)
LX, LY, LZ = -8.4, -13.5, 14.2
k = 3 / 22.7
HX, FY, HZ, HW, HH = LX + 14.7 * k, LY + 3, LZ - 9.9 * k, 5.2 * k, 5.2 * k
for nombre, tam, pos in (
    ('i', (3, 0.02, 7), (HX - HW / 2 - 1.5, FY, HZ)),
    ('d', (3, 0.02, 7), (HX + HW / 2 + 1.5, FY, HZ)),
    ('a', (HW + 0.02, 0.02, 3), (HX, FY, HZ + HH / 2 + 1.5)),
    ('b', (HW + 0.02, 0.02, 3), (HX, FY, HZ - HH / 2 - 1.5)),
    ('v1', (0.028, 0.02, HH), (HX - HW / 6, FY, HZ)),
    ('v2', (0.028, 0.02, HH), (HX + HW / 6, FY, HZ)),
    ('h', (HW, 0.02, 0.028), (HX, FY, HZ)),
):
    o = S.caja(f'hueco-{nombre}', tam, pos, sombra, radio=0)
    o.visible_camera = o.visible_glossy = o.visible_diffuse = False
S.luz('ventana', (LX, LY, LZ), (HX, FY, HZ), 0.045, 1900, (1, 0.70, 0.40), abre=40)

# el cuadro es más ancho que lo que mira la cámara, sin girarla: las pilas siguen derechas, cabe la de
# «hoy» a la derecha y a la izquierda queda pared para que el teléfono no tape la primera
S.camara((2.35, -18.2, 5.6), (2.35, 0, 1.45), lente=44 * 1720 / 2000, enfoque=(4.4, -0.4, 1.0), f=6.5).data.shift_x = 20 / 2000

S.foto()
for i, P in enumerate(pilas):
    pon(P, 2 * N)
    cosas = [o for m_ in P for o in (m_, *m_.children)]
    x0, y0, x1, y1 = S.caja_de(cosas, 10)
    # la sombra cae al frente, hasta la orilla del escalón
    abajo = S.px((XS[i], FR - 0.01, ALTO - 0.02))[1] + 6 * S.k
    S.pieza(f'p{i}', 2 * N + 1, lambda c, k, P=P: pon(P, c), [x0, max(0, int(y0 - 26 * S.k)), x1, int(max(y1, abajo))], muestras=28)
    pon(P, 0)
S.guarda(foco=0.55)

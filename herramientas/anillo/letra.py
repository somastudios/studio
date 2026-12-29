"""La letra de Soma. Está hecha de tres cosas nada más: aros, barras y puntos.

    python letra.py <salida.woff2>

Es una fuente variable con un eje propio, ORBI: en 0 cada letra está armada; en 100 sus piezas andan
sueltas, cada una por su lado. Al regresar a 0 se acomodan solas."""
import math
import sys

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib.tables.TupleVariation import TupleVariation

EM, X, CAP, ASC, DESC = 1000, 548, 724, 768, -196
V, H = 152, 126  # grueso de lo parado y de lo acostado
P = 97  # radio del punto
seno, coseno, rad = math.sin, math.cos, math.radians


class Pieza:
    """Un pedazo de letra: sus contornos (puntos con bandera de «sobre la curva») y cómo se suelta."""

    def __init__(self, contornos, suelta=(0, 0, 0)):
        self.c, self.suelta = contornos, suelta

    def movida(self, dx, dy, giro):
        ps = [p for c in self.c for p in c]
        cx, cy = (min(p[0] for p in ps) + max(p[0] for p in ps)) / 2, (min(p[1] for p in ps) + max(p[1] for p in ps)) / 2
        a, s = coseno(rad(giro)), seno(rad(giro))
        return [[(cx + dx + (x - cx) * a - (y - cy) * s, cy + dy + (x - cx) * s + (y - cy) * a, on) for x, y, on in c] for c in self.c]

    def corre(self, dx, dy=0):
        return Pieza([[(x + dx, y + dy, on) for x, y, on in c] for c in self.c], self.suelta)

    def al(self, dx, dy, giro=0):
        self.suelta = (dx, dy, giro)
        return self


def arco(cx, cy, rx, ry, a0, a1, primero=True):
    """Un pedazo de elipse en curvas cuadráticas, de a0 a a1 grados (puede ir para atrás)."""
    n = max(1, math.ceil(abs(a1 - a0) / 22.5 - 1e-6))
    d = rad(a1 - a0) / n
    sale = [(cx + rx * coseno(rad(a0)), cy + ry * seno(rad(a0)), 1)] if primero else []
    for i in range(n):
        m, f = rad(a0) + d * (i + 0.5), rad(a0) + d * (i + 1)
        k = 1 / coseno(d / 2)
        sale += [(cx + rx * coseno(m) * k, cy + ry * seno(m) * k, 0), (cx + rx * coseno(f), cy + ry * seno(f), 1)]
    return sale


def aro(cx, cy, rx, ry, gx=V, gy=H, a0=None, a1=None, muerde=0.20, m0=None, m1=None, ix=0):
    """Un aro completo, o de a0 a a1. Las puntas van mordidas, como si por ahí hubiera pasado el punto.
    `ix`: cuánto se recorre el hueco hacia un lado."""
    if a0 is None:
        return Pieza([arco(cx, cy, rx, ry, 360, 0)[:-1], arco(cx + ix, cy, rx - gx, ry - gy, 0, 360)[:-1]])
    fuera = arco(cx, cy, rx, ry, a1, a0)
    dentro = arco(cx + ix, cy, rx - gx, ry - gy, a0, a1)

    def punta(p, q, k, haciaatras):
        # el corte: una curva que se mete en la letra
        mx, my = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2
        l = math.hypot(q[0] - p[0], q[1] - p[1])
        nx, ny = (q[1] - p[1]) / l, -(q[0] - p[0]) / l
        return (mx + nx * l * k * haciaatras, my + ny * l * k * haciaatras, 0)
    c = fuera + [punta(fuera[-1], dentro[0], m0 if m0 is not None else muerde, 1)] + dentro + [punta(dentro[-1], fuera[0], m1 if m1 is not None else muerde, 1)]
    return Pieza([c])


def barra(x0, y0, x1, y1):
    return Pieza([[(x0, y0, 1), (x0, y1, 1), (x1, y1, 1), (x1, y0, 1)]])


def poli(*ps):
    ps = list(ps)
    area = sum(ps[i][0] * ps[(i + 1) % len(ps)][1] - ps[(i + 1) % len(ps)][0] * ps[i][1] for i in range(len(ps)))
    if area > 0:
        ps.reverse()
    return Pieza([[(x, y, 1) for x, y in ps]])


def raya(x0, y0, x1, y1, g):
    """Una diagonal con cortes acostados, de (x0, y0) a (x1, y1): los puntos son el centro de cada corte."""
    return poli((x0 - g / 2, y0), (x1 - g / 2, y1), (x1 + g / 2, y1), (x0 + g / 2, y0))


def punto(cx, cy, r=P):
    return Pieza([arco(cx, cy, r, r, 360, 0)[:-1]])


G = {}  # nombre: (piezas, ancho, código)


def letra(car, piezas, izq=46, der=46, nombre=None, ancho=None):
    ps = [p for q in piezas for c in q.c for p in c if p[2]]
    x0, x1 = min(p[0] for p in ps), max(p[0] for p in ps)
    piezas = [q.corre(izq - x0) for q in piezas]
    G[nombre or car] = (piezas, round(ancho or (x1 - x0 + izq + der)), car)


# ── Redondas ──
O = 12  # lo que lo redondo se pasa de la línea para verse igual de alto
RX, RY = 286, X / 2 + O
CY = X / 2
D = lambda ax, ay, g: (ax, ay, g)


def ojo(gx=V, ix=0):
    return aro(RX, CY, RX, RY, gx, H, ix=ix)


letra('o', [ojo().al(0, 130, 0)], 30, 30)
letra('a', [ojo(146, -4).al(-60, 150), barra(2 * RX - V + 10, 0, 2 * RX + 10, X).al(40, -330)], 30, 58)
letra('b', [ojo(146, 4).al(70, -120), barra(-10, 0, V - 10, ASC).al(-30, 300)], 58, 30)
letra('d', [ojo(146, -4).al(-70, -120), barra(2 * RX - V + 10, 0, 2 * RX + 10, ASC).al(30, 300)], 30, 58)
letra('p', [ojo(146, 4).al(70, 130), barra(-10, DESC, V - 10, X).al(-30, -300)], 58, 30)
letra('q', [ojo(146, -4).al(-70, 130), barra(2 * RX - V + 10, DESC, 2 * RX + 10, X).al(30, -300)], 30, 58)
letra('c', [aro(RX, CY, RX, RY, V, H, 42, 318).al(-90, 0, 130)], 30, 12)
letra('e', [aro(RX, CY, RX, RY, V, H - 6, -10.6, 322, m0=0).al(0, 60, -150), barra(70, CY - 53, 2 * RX - 12, CY + 48).al(190, 60)], 30, 24)
letra('g', [ojo(146, -4).al(-60, 160), barra(2 * RX - V + 10, -30, 2 * RX + 10, X).al(50, 210), aro(RX + 10, -22, RX, 186, V, H - 4, 180 + 28, 360).al(0, -190, 60)], 30, 58)


# ── Arcos y palos ──
def arqueada(x, w, alto=X, g=V, gh=H):
    """El arco de la n: sale del palo izquierdo, da la vuelta y baja por la derecha."""
    r = w / 2
    ry = min(alto * 0.62, r * 1.02 + 8)
    cy = alto + O - ry
    return [aro(x + r, cy, r, ry, g, gh, 0, 180, m0=0, m1=0), barra(x + w - g, 0, x + w, cy + 4)]


def une(*ps):
    """Varias piezas que se sueltan juntas."""
    return Pieza([c for p in ps for c in p.c])


WN = 524
letra('n', [barra(0, 0, V, X).al(-40, 260), une(*arqueada(0, WN)).al(60, -170)], 58, 52)
letra('h', [barra(0, 0, V, ASC).al(-40, 300), une(*arqueada(0, WN)).al(60, -170)], 58, 52)
letra('m', [barra(0, 0, V - 6, X).al(-90, 250), une(*arqueada(0, 494, g=V - 6)).al(0, -230), une(*arqueada(494 - V + 6, 494, g=V - 6)).al(110, 210)], 58, 52)
letra('r', [barra(0, 0, V, X).al(-30, -220), aro(278, X + O - 300, 278, 300, V, H + 6, 50, 158, m1=0).al(80, 190, 40)], 58, 6)
u = [Pieza([[(WN - x, X - y, on) for x, y, on in c] for c in p.c]) for p in arqueada(0, WN)]
letra('u', [barra(WN - V, 0, WN, X).al(40, -260), une(*u).al(-60, 170)], 52, 58)
letra('l', [barra(0, 0, V, ASC).al(0, 320)], 58, 58)
letra('ı', [barra(0, 0, V, X).al(0, -240)], 58, 58, 'dotlessi')
YP = X + 66 + P
letra('i', [barra(0, 0, V, X).al(0, -240), punto(V / 2, YP).al(0, 250)], 58, 58)
jota = lambda: une(barra(120, -18, 120 + V, X), aro(18, -14, 254, 182, V, H, 286, 360, m1=0))
letra('j', [jota().al(0, -200), punto(120 + V / 2, YP).al(0, 250)], -10, 58)
letra('t', [barra(86, 0, 86 + V, X + 158).al(0, 260), barra(0, X - H + 6, 86 + V + 104, X).al(-170, -30)], 14, 20)
letra('f', [une(barra(86, 0, 86 + V, ASC - 190), aro(86 + 196, ASC + O - 206, 196, 206, V, H, 62, 180, m1=0)).al(30, 230), barra(0, X - H + 6, 86 + V + 96, X).al(-150, -40)], 14, -18)
letra('k', [barra(0, 0, V, ASC).al(-40, 300), poli((V - 30, 214), (V - 30, 356), (322, X), (512, X)).al(150, 160, 30), poli((206, 330), (334, 398), (548, 0), (364, 0)).al(140, -150, -30)], 58, 4)


# ── Las de curva doble ──
def ese(w, alto, g=V, h=H, a=38):
    """Dos aros encimados: uno abre para un lado y el otro para el otro."""
    rx = w / 2
    t = (alto + 2 * O + h) / 2  # cada aro mide la mitad y comparten la barra de en medio
    rt, rb = t / 2 - 6, t / 2 + 6
    ct, cb = alto + O - rt, -O + rb
    return [aro(rx + 2, ct, rx - 8, rt, g, h, a, 271, m1=0), aro(rx, cb, rx, rb, g, h, a - 180 + 2, 91, m1=0)]


s_ = ese(474, X, 148, 116)
letra('s', [s_[0].al(130, 130, 60), s_[1].al(-130, -130, 60)], 26, 28)


# ── Diagonales ──
def ve(w, alto, g, punta):
    """La v: dos rayas que se juntan abajo."""
    return [poli((0, alto), (g, alto), (w / 2 + punta / 2, 0), (w / 2 - punta / 2, 0)), poli((w - g, alto), (w, alto), (w / 2 + punta / 2, 0), (w / 2 - punta / 2, 0))]


v = ve(570, X, 172, 172)
letra('v', [v[0].al(-140, 130, 24), v[1].al(140, 130, -24)], 4, 4)
w1, w2 = ve(486, X, 160, 150), [p.corre(486 - 146) for p in ve(486, X, 160, 150)]
letra('w', [w1[0].al(-190, 160, 24), w1[1].al(-60, -190, -16), w2[0].al(60, 190, 16), w2[1].al(190, -140, -24)], 4, 4)
letra('x', [poli((0, X), (190, X), (560, 0), (370, 0)).al(-120, 110, 40), poli((374, X), (556, X), (184, 0), (0, 0)).al(120, -110, 40)], 6, 6)
letra('y', [poli((0, X), (176, X), (356, 90), (252, -6)).al(-140, 130, 24), poli((398, X), (574, X), (288, DESC), (112, DESC)).al(130, -130, -20)], 4, 4)
letra('z', [barra(14, X - H, 482, X).al(0, 190), poli((298, X - H + 2), (482, X - H + 2), (190, H - 2), (0, H - 2)).al(0, 0, 60), barra(0, 0, 492, H).al(0, -190)], 26, 26)

# ── Mayúsculas ──
C2, RCX, RCY = CAP / 2, 372, CAP / 2 + O
VC, HC = 164, 136
letra('O', [aro(RCX, C2, RCX, RCY, VC, HC).al(0, 150)], 32, 32)
letra('Q', [aro(RCX, C2, RCX, RCY, VC, HC).al(0, 150), poli((398, 236), (536, 312), (742, -30), (566, -30)).al(180, -170, 40)], 32, 26)
letra('C', [aro(RCX, C2, RCX, RCY, VC, HC, 40, 320).al(-120, 0, 130)], 32, 14)
letra('G', [aro(RCX, C2, RCX, RCY, VC, HC, 40, 340, m1=0).al(-120, 40, 130), barra(400, C2 - 116, 742, C2 + 12).al(190, 30), barra(742 - VC, 40, 742, C2).al(150, -170)], 32, 42)
letra('D', [barra(0, 0, VC, CAP).al(-150, 60), une(aro(300, C2, 362, CAP / 2, VC, HC, -90, 90, m0=0, m1=0), barra(VC - 20, 0, 304, HC), barra(VC - 20, CAP - HC, 304, CAP)).al(130, -90)], 60, 32)
letra('A', [poli((0, 0), (182, 0), (446, CAP), (262, CAP)).al(-150, 90, -20), poli((526, 0), (712, 0), (450, CAP), (266, CAP)).al(150, 90, 20), barra(150, 144, 562, 144 + 118).al(0, -230)], 4, 4)
letra('B', [barra(0, 0, VC, CAP).al(-150, 60)] + [une(aro(w - ry, cy, ry + 14, ry, VC - 6, HC - 14, -90, 90, m0=0, m1=0).corre(-14), barra(VC - 20, cy - ry, w - ry - 8, cy - ry + HC - 14), barra(VC - 20, cy + ry - HC + 14, w - ry - 8, cy + ry)).al(130, d) for w, cy, ry, d in ((546, CAP - 192, 192, 170), (586, 212, 212, -170))], 60, 30)
letra('E', [barra(0, 0, VC, CAP).al(-150, 0), barra(VC - 20, CAP - HC, 512, CAP).al(120, 170), barra(VC - 20, C2 - 58, 476, C2 + 66).al(220, 0), barra(VC - 20, 0, 524, HC).al(120, -170)], 60, 28)
letra('F', [barra(0, 0, VC, CAP).al(-130, -80), barra(VC - 20, CAP - HC, 510, CAP).al(130, 150), barra(VC - 20, C2 - 76, 468, C2 + 50).al(200, -40)], 60, 8)
letra('H', [barra(0, 0, VC, CAP).al(-130, 160), barra(VC - 20, C2 - 64, 520, C2 + 64).al(0, 0, 90), barra(496, 0, 496 + VC, CAP).al(130, -160)], 60, 60)
letra('I', [barra(0, 0, VC, CAP).al(0, 260)], 60, 60)
letra('J', [une(barra(300, 196, 300 + VC, CAP), aro(228, 200, 236, 212, VC, HC, 188, 360, m1=0)).al(0, 220, -20)], 14, 56)
letra('K', [barra(0, 0, VC, CAP).al(-140, 120), poli((VC - 30, 268), (VC - 30, 434), (424, CAP), (636, CAP)).al(150, 170, 30), poli((262, 420), (394, 510), (668, 0), (470, 0)).al(150, -160, -30)], 60, 4)
letra('L', [barra(0, 0, VC, CAP).al(-60, 230), barra(VC - 20, 0, 496, HC).al(190, -90)], 60, 8)
letra('M', [barra(0, 0, VC - 6, CAP).al(-210, 0), poli((0, CAP), (196, CAP), (500, 60), (344, 60)).al(-60, 200, 20), poli((648, CAP), (844, CAP), (500, 60), (344, 60)).al(60, 200, -20), barra(844 - VC + 6, 0, 844, CAP).al(210, 0)], 60, 60)
letra('N', [barra(0, 0, VC - 4, CAP).al(-150, 140), poli((0, CAP), (180, CAP), (676, 0), (496, 0)).al(0, 0, 40), barra(676 - VC + 4, 0, 676, CAP).al(150, -140)], 60, 60)
letra('P', [barra(0, 0, VC, CAP).al(-130, -120), une(aro(334, CAP - 226, 246, 226, VC, HC, -90, 90, m0=0, m1=0), barra(VC - 20, CAP - HC, 338, CAP), barra(VC - 20, CAP - 452, 338, CAP - 452 + HC - 8)).al(130, 130)], 60, 22)
letra('R', [barra(0, 0, VC, CAP).al(-140, -80), une(aro(334, CAP - 214, 240, 214, VC, HC, -90, 90, m0=0, m1=0), barra(VC - 20, CAP - HC, 338, CAP), barra(VC - 20, CAP - 428, 338, CAP - 428 + HC - 12)).al(130, 150), poli((222, 330), (398, 330), (612, 0), (412, 0)).al(130, -170, -30)], 60, 14)
S_ = ese(606, CAP, 162, 130, 40)
letra('S', [S_[0].al(150, 150, 60), S_[1].al(-150, -150, 60)], 28, 30)
letra('T', [barra(0, CAP - HC, 616, CAP).al(-60, 190), barra(308 - VC / 2, 0, 308 + VC / 2, CAP - 20).al(40, -210)], 12, 12)
letra('U', [une(barra(0, 262, VC, CAP), aro(310, 290, 310, 302, VC, HC, 180, 360, m0=0, m1=0), barra(620 - VC, 262, 620, CAP)).al(0, -210)], 54, 54)
Vm = ve(700, CAP, 186, 184)
letra('V', [Vm[0].al(-160, 130, 20), Vm[1].al(160, 130, -20)], 4, 4)
Wa, Wb = ve(578, CAP, 172, 160), [p.corre(578 - 156) for p in ve(578, CAP, 172, 160)]
letra('W', [Wa[0].al(-210, 160, 20), Wa[1].al(-70, -190, -14), Wb[0].al(70, 190, 14), Wb[1].al(210, -140, -20)], 4, 4)
letra('X', [poli((0, CAP), (208, CAP), (676, 0), (468, 0)).al(-130, 120, 40), poli((462, CAP), (664, CAP), (202, 0), (0, 0)).al(130, -120, 40)], 6, 6)
letra('Y', [poli((0, CAP), (196, CAP), (400, 330), (252, 250)).al(-150, 130, 24), poli((464, CAP), (656, CAP), (404, 250), (262, 330)).al(150, 130, -24), barra(328 - VC / 2, 0, 328 + VC / 2, 350).al(0, -220)], 2, 2)
letra('Z', [barra(20, CAP - HC, 588, CAP).al(0, 190), poli((370, CAP - HC + 2), (588, CAP - HC + 2), (226, HC - 2), (0, HC - 2)).al(0, 0, 60), barra(0, 0, 600, HC).al(0, -190)], 26, 26)

# ── Números ──
N0 = 306
letra('0', [aro(N0, C2, N0, RCY, 158, HC - 4).al(0, 150)], 30, 30)
letra('1', [barra(140, 0, 140 + 160, CAP).al(60, -200), poli((0, 556), (0, 694 - 14), (160, CAP), (300, CAP), (300, 616), (170, 616)).al(-150, 130, 20)], 30, 60)
letra('2', [aro(270, CAP + O - 236, 268, 236, 158, HC - 4, -34, 168, m0=0).al(-40, 200, 40), poli((352, 392), (497, 366), (236, H - 6), (6, H - 6)).al(0, 0, 40), barra(6, 0, 540, HC - 6).al(0, -190)], 26, 28)
t3 = [aro(262, CAP + O - 206, 240, 206, 156, HC - 10, -92, 158, m0=0), aro(268, 214 - O, 268, 226, 160, HC - 6, -158, 92, m1=0)]
letra('3', [t3[0].al(90, 180, 40), t3[1].al(-90, -170, 40), barra(168, C2 - 34, 290, C2 + 86).al(-190, 0)], 24, 28)
letra('4', [poli((0, 158), (0, 262), (296, CAP), (474, CAP), (178, 262), (178, 158)).al(-130, 140, 16), barra(0, 142, 592, 262).al(-150, -90), barra(318, 0, 318 + 158, 440).al(130, -170)], 18, 20)
letra('5', [barra(64, CAP - HC + 4, 520, CAP).al(0, 190), poli((64, CAP), (212, CAP), (196, 344), (30, 344)).al(-170, 60), aro(270, 232 - O + 6, 270, 238, 160, HC - 6, -160, 138, m1=0.05).al(90, -170, 40)], 24, 28)
letra('6', [aro(286, 232 - O + 6, 286, 238, 156, HC - 8).al(0, -160), poli((2, 236), (150, 236), (356, CAP), (166, CAP), (28, 430)).al(-40, 190, 20)], 28, 26)
letra('7', [barra(0, CAP - HC + 2, 540, CAP).al(-60, 190), poli((348, CAP - HC + 6), (540, CAP - HC + 6), (286, 0), (108, 0)).al(60, -160, 20)], 20, 14)
letra('8', [aro(280, CAP + O - 196, 250, 196, 150, HC - 14).al(0, 190), aro(280, 222 - O, 280, 226, 156, HC - 10).al(0, -190)], 26, 26)
letra('9', [Pieza([[(572 - x, CAP - y, on) for x, y, on in c] for c in p.c], (-p.suelta[0], -p.suelta[1], p.suelta[2])) for p in G['6'][0]], 26, 28)

# ── Signos ──
letra('.', [punto(P, P - 4).al(0, 260)], 34, 40, 'period')
letra('…', [punto(P + i * 250, P - 4).al(0, 260 - 120 * i) for i in range(3)], 34, 40, 'ellipsis')
coma = lambda: Pieza([arco(P, P - 4, P, P, 205, -40) + [(P * 1.36, -128, 0), (34, -150, 1), (58, -60, 1)]])
letra(',', [coma().al(0, 230, 30)], 34, 36, 'comma')
letra(':', [punto(P, P - 4).al(0, -170), punto(P, X - P + 4).al(0, 170)], 38, 44, 'colon')
letra(';', [coma().al(0, -150), punto(P, X - P + 4).al(0, 170)], 38, 44, 'semicolon')
letra('·', [punto(P, 330).al(0, 170)], 40, 40, 'periodcentered')
letra('!', [punto(P, P - 4).al(0, -170), poli((P - 82, CAP), (P + 82, CAP), (P + 58, 236), (P - 58, 236)).al(0, 190)], 48, 48, 'exclam')
letra('¡', [punto(P, X - P + 4).al(0, 170), poli((P - 82, X - CAP), (P + 82, X - CAP), (P + 58, X - 236), (P - 58, X - 236)).al(0, -190)], 48, 48, 'exclamdown')
preg = lambda: [punto(262, P - 4).al(0, -170), une(aro(260, CAP + O - 232, 256, 232, 152, HC - 6, -72, 170, m0=0), poli((186, 236), (338, 236), (338, 300), (430, 340), (330, 420), (186, 340))).al(0, 180, 20)]
letra('?', preg(), 22, 24, 'question')
letra('¿', [Pieza([[(520 - x, X - y, on) for x, y, on in c] for c in p.c], (p.suelta[0], -p.suelta[1], p.suelta[2])) for p in preg()], 24, 22, 'questiondown')
letra('-', [barra(0, 226, 300, 346).al(0, 160)], 40, 40, 'hyphen')
letra('–', [barra(0, 226, 470, 346).al(0, 160)], 40, 40, 'endash')
letra('+', [barra(0, C2 - 62, 486, C2 + 62).al(-120, 0, 60), barra(243 - 66, C2 - 243, 243 + 66, C2 + 243).al(120, 0, 60)], 40, 40, 'plus')
letra('×', [poli((0, C2 - 150), (92, C2 - 242), (484, C2 + 150), (392, C2 + 242)).al(-90, 90, 40), poli((392, C2 - 242), (484, C2 - 150), (92, C2 + 242), (0, C2 + 150)).al(90, -90, 40)], 40, 40, 'multiply')
letra('/', [poli((0, -90), (136, -90), (400, CAP + 60), (264, CAP + 60)).al(0, 120, 20)], 14, 14, 'slash')
letra('(', [aro(330, C2, 330, 500, 146, 120, 138, 222, muerde=0.05).al(-110, 0, 20)], 40, 10, 'parenleft')
letra(')', [aro(0, C2, 330, 500, 146, 120, -42, 42, muerde=0.05).al(110, 0, 20)], 10, 40, 'parenright')
an = lambda x: poli((x, 274), (x + 170, 86), (x + 306, 86), (x + 150, 274), (x + 306, 462), (x + 170, 462))
letra('«', [an(0).al(-120, 0), an(230).al(-40, 0)], 30, 30, 'guillemotleft')
letra('»', [Pieza([[(536 - x, y, on) for x, y, on in c] for c in p.c], (40 + 80 * i, 0, 0)) for i, p in enumerate((an(230), an(0)))], 30, 30, 'guillemotright')
letra('$', [S_[0].al(150, 150, 60), S_[1].al(-150, -150, 60), barra(303 - 56, CAP - 30, 303 + 56, CAP + 108).al(0, 170), barra(303 - 56, -108, 303 + 56, 30).al(0, -170)], 28, 30, 'dollar')
letra('%', [aro(176, CAP - 176, 176, 182, 104, 88).al(-90, 150), aro(664, 176, 176, 182, 104, 88).al(90, -150), poli((168, -10), (306, -10), (676, CAP + 10), (538, CAP + 10)).al(0, 0, 40)], 26, 26, 'percent')
letra('&', [aro(262, CAP + O - 180, 206, 180, 138, HC - 20).al(0, 180), aro(276, 214 - O, 276, 226, 156, HC - 6, 26, 330).al(-120, -120, 30), poli((130, 520), (298, 520), (690, 0), (488, 0)).al(120, -90, 30)], 26, 10, 'ampersand')
letra('ª', [aro(120, CAP - 116, 120, 122, 70, 60).al(0, 100), barra(172, CAP - 232, 244, CAP).al(60, 0)], 30, 30, 'ordfeminine')
letra('º', [aro(134, CAP - 128, 134, 134, 80, 66).al(0, 120)], 30, 30, 'ordmasculine')
letra("'", [poli((0, CAP), (140, CAP), (112, 470), (28, 470)).al(0, 120)], 40, 40, 'quotesingle')
letra('"', [poli((0, CAP), (140, CAP), (112, 470), (28, 470)).al(-60, 120), poli((196, CAP), (336, CAP), (308, 470), (224, 470)).al(60, 120)], 40, 40, 'quotedbl')
letra('→', [barra(0, 224, 520, 340).al(-160, 0), poli((330, 282 - 250), (500, 282 - 250), (742, 282), (500, 282 + 250), (330, 282 + 250), (560, 282)).al(140, 0)], 34, 34, 'arrowright')
letra('#', [poli((60, 0), (190, 0), (290, CAP), (160, CAP)).al(-60, 150), poli((330, 0), (460, 0), (560, CAP), (430, CAP)).al(60, -150), barra(0, 180, 590, 290).al(-120, 0), barra(30, 434, 620, 544).al(120, 0)], 26, 26, 'numbersign')
letra(' ', [], nombre='space', ancho=236) if False else G.__setitem__('space', ([], 236, ' '))

# ── Acentos: van encima de la letra que ya existe ──
def acento(cx, y, g=168):
    return poli((cx - 92, y), (cx + 34, y), (cx + 158, y + g), (cx - 22, y + g)).al(140, 190, 30)


def tilde(cx, y):
    return Pieza([[(cx - 196, y + 14, 1), (cx - 176, y + 176, 0), (cx - 66, y + 158, 1), (cx + 34, y + 142, 0), (cx + 66, y + 160, 1), (cx + 92, y + 178, 1), (cx + 196, y + 148, 1), (cx + 176, y - 8, 0), (cx + 70, y + 10, 1), (cx - 30, y + 28, 0), (cx - 60, y + 8, 1), (cx - 92, y - 10, 1)]], (0, 230, 14))


def con(car, base, nombre, marca):
    ps, an, _ = G[base]
    G[nombre] = (ps + marca(an), an, car)


for c, b, n, dx in (('á', 'a', 'aacute', -14), ('é', 'e', 'eacute', 6), ('í', 'dotlessi', 'iacute', 8), ('ó', 'o', 'oacute', 4), ('ú', 'u', 'uacute', 0)):
    con(c, b, n, lambda an, dx=dx: [acento(an / 2 + dx, X + 58)])
for c, b, n, dx in (('Á', 'A', 'Aacute', 0), ('É', 'E', 'Eacute', 20), ('Í', 'I', 'Iacute', 8), ('Ó', 'O', 'Oacute', 4), ('Ú', 'U', 'Uacute', 0)):
    con(c, b, n, lambda an, dx=dx: [acento(an / 2 + dx, CAP + 44, 150)])
con('ü', 'u', 'udieresis', lambda an: [punto(an / 2 - 124, X + 62 + 86, 86).al(-90, 190), punto(an / 2 + 124, X + 62 + 86, 86).al(90, 190)])
con('ñ', 'n', 'ntilde', lambda an: [tilde(an / 2, X + 62)])
con('Ñ', 'N', 'Ntilde', lambda an: [tilde(an / 2, CAP + 58)])

PARES = '''Y a -78|Y o -78|Y e -78|Y u -58|Y s -70|T o -86|T a -86|T e -86|T r -60|T u -56|T i -10|T s -78|T ú -56|T é -70|T á -80|A V -84|V A -84|A T -80|T A -80|A Y -92|Y A -92|L T -98|L V -92|L Y -110|L o -20|P a -40|P . -130|P , -130|F a -44|F . -110|F o -30|T . -110|T , -110|Y . -130|Y , -130|V . -116|V , -116|V a -48|V o -50|V e -50|W a -30|W o -30|v . -84|v , -84|y . -84|y , -84|w . -70|w , -70|r . -92|r , -92|r a -22|r o -22|r e -22|r c -22|r d -22|r g -20|r q -22|f . -50|f , -50|f o -18|f e -18|f a -18|k o -24|k e -24|k a -20|v o -22|o v -22|v e -22|e v -14|v a -20|a v -10|y o -22|o y -22|y a -20|a y -10|y e -22|e y -16|o x -16|x o -20|x e -20|t o -8|o . -30|e . -24|a y -14|K o -50|K e -46|R o -14|R T -30|C o -8|O A -36|A O -36|O V -40|V O -40|A o -28|A v -56|A y -56|A t -30|L a -10|7 . -120|7 , -120|1 1 -28|7 4 -60|¿ Q -10|a . -6|S o -6|z o -14|c o -10|c h 4|c u 2|n o -4|s . -26'''


def construye(sale):
    orden = ['.notdef'] + [n for n in G]
    G['.notdef'] = ([barra(0, 0, 400, CAP)], 500, None)
    nombres = {n: ('uni%04X' % ord(G[n][2]) if n == G[n][2] and not n.isascii() else {'0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine'}.get(n, n)) for n in G}
    orden = [nombres[n] for n in orden]
    fb = FontBuilder(EM, isTTF=True)
    fb.setupGlyphOrder(orden)
    mapa = {ord(G[n][2]): nombres[n] for n in G if G[n][2]}
    mapa[0xA0] = 'space'
    mapa[0x2019] = mapa[ord("'")]
    mapa[0x2212] = mapa[ord('–')]
    fb.setupCharacterMap(mapa)
    glifos, vari, anchos = {}, {}, {}
    for n, (ps, an, _) in G.items():
        pen = TTGlyphPen(None)
        base, suelta = [], []
        for p in ps:
            for c, d in zip(p.c, p.movida(*p.suelta)):
                base.append(c)
                suelta.append(d)
        for c in base:
            cs = [(round(x), round(y)) for x, y, _ in c]
            on = [o for *_, o in c]
            k = on.index(1)
            cs, on = cs[k:] + cs[:k], on[k:] + on[:k]
            pen.moveTo(cs[0])
            i = 1
            while i < len(cs):
                if on[i]:
                    pen.lineTo(cs[i])
                    i += 1
                else:
                    pen.qCurveTo(cs[i], cs[(i + 1) % len(cs)])
                    i += 2
            pen.closePath()
        g = pen.glyph(dropImpliedOnCurves=False)
        g.flags_ = None
        if hasattr(g, 'flags') and len(g.flags):
            g.flags[0] |= 0x40  # las piezas se enciman a propósito
        glifos[nombres[n]] = g
        # los mismos puntos, en el mismo orden, donde quedan cuando está suelta
        ds = []
        for c, d in zip(base, suelta):
            on = [o for *_, o in c]
            k = on.index(1)
            c2, d2 = c[k:] + c[:k], d[k:] + d[:k]
            ds += [(round(b[0]) - round(a[0]), round(b[1]) - round(a[1])) for a, b in zip(c2, d2)]
        if ps:
            assert len(ds) == len(g.coordinates), (n, len(ds), len(g.coordinates))
            vari[nombres[n]] = [TupleVariation({'ORBI': (0, 1, 1)}, ds + [(0, 0)] * 4)]
        anchos[nombres[n]] = an
    fb.setupGlyf(glifos)
    glyf = fb.font['glyf']
    fb.setupHorizontalMetrics({n: (anchos[n], glyf[n].xMin if glyf[n].numberOfContours else 0) for n in orden})
    fb.setupHorizontalHeader(ascent=940, descent=-240)
    fb.setupNameTable(dict(familyName='Soma Orbita', styleName='Regular', uniqueFontIdentifier='SomaOrbita-1', fullName='Soma Orbita', psName='SomaOrbita-Regular', version='Version 1.000', copyright='Soma', designer='Soma', description='Hecha de aros, barras y puntos. El eje ORBI suelta las piezas.'))
    fb.setupFvar([('ORBI', 0, 0, 100, 'Orbita')], [])
    fb.setupGvar(vari)
    fb.setupOS2(sTypoAscender=940, sTypoDescender=-240, sTypoLineGap=0, usWinAscent=1010, usWinDescent=260, sxHeight=X, sCapHeight=CAP, usWeightClass=800, achVendID='SOMA', fsSelection=0x40)
    fb.setupPost(isFixedPitch=0)
    # el espacio entre pares, y lo mismo para las que llevan acento
    fam = {'a': 'aá', 'e': 'eé', 'o': 'oó', 'u': 'uúü', 'i': 'iíı', 'A': 'AÁ', 'O': 'OÓ', 'n': 'nñ'}
    reglas = {}
    for r in PARES.split('|'):
        x, y, k = r.split(' ')
        for a in fam.get(x, x):
            for b in fam.get(y, y):
                reglas[(mapa[ord(a)], mapa[ord(b)])] = k
    fea = 'languagesystem DFLT dflt;languagesystem latn dflt;feature kern {\n' + '\n'.join(f'  pos {a} {b} {k};' for (a, b), k in reglas.items()) + '\n} kern;'
    fb.addOpenTypeFeatures(fea)
    fb.font.flavor = 'woff2' if sale.endswith('woff2') else None
    fb.save(sale)
    import os
    print(sale, len(G), 'glifos', os.path.getsize(sale) // 1024, 'KB')


if __name__ == '__main__':
    construye(sys.argv[1])

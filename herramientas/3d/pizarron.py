"""El pizarrón de la carta y la repisa con lo que se puede acabar.

Tres frascos (o tres botellas, para un bar) con su etiqueta de masking. Cada uno se vacía en 14 cuadros.
Lo de adentro sale blanco y se pinta en la pantalla con el color de lo que sea (aguacate, queso, tequila).
"""
import math
import os

from base import Set, azar, suave

S = Set('pizarron', 1720, 1000, muestras=110, fondo=(0.06, 0.05, 0.045), luz_fondo=0.35)
r = azar(11)

# ── La pared: yeso azul petróleo, con la huella de la brocha ──
S.caja('pared', (44, 0.4, 24), (0, 3.2, 8), S.mat('yeso', (0.030, 0.082, 0.105), rug=0.82, relieve=(1.6, 0.35, (1, 1, 0.35))), radio=0)

# ── El pizarrón ──
madera = S.mat('madera', (0.235, 0.115, 0.050), rug=0.46, varia=0.12, relieve=(2.4, 0.16, (1, 1, 14)))
madera_h = S.mat('madera-h', (0.235, 0.115, 0.050), rug=0.46, varia=0.12, relieve=(2.4, 0.16, (14, 1, 1)))
pizarra = S.manchas(S.mat('pizarra', (0.014, 0.017, 0.018), rug=0.78, relieve=(5, 0.05)), (0.036, 0.040, 0.040), 0.55, 0.42, 0.85, (1, 1, 1.9))
PX, PZ, PW, PH = 2.6, 7.3, 8.3, 5.5
S.caja('pizarra', (PW, 0.16, PH), (PX, 2.88, PZ), pizarra, radio=0.02)
m = 0.46
for s in (-1, 1):
    S.caja(f'marco-v{s}', (m, 0.42, PH + m * 2), (PX + s * (PW + m) / 2, 2.80, PZ), madera, radio=0.06)
    S.caja(f'marco-h{s}', (PW, 0.42, m), (PX, 2.80, PZ + s * (PH + m) / 2), madera_h, radio=0.06)
F = 2.79  # el frente de la pizarra
S.plano('carta', [(PX - PW / 2 + 0.25, F, PZ + PH / 2 - 0.2), (PX + PW / 2 - 0.25, F, PZ + PH / 2 - 0.2), (PX + PW / 2 - 0.25, F, PZ - PH / 2 + 0.2), (PX - PW / 2 + 0.25, F, PZ - PH / 2 + 0.2)])

# ── La repisa ──
S.caja('repisa', (15.5, 3.1, 0.5), (2.9, 1.25, 2.25), madera_h, radio=0.09)
hierro = S.mat('hierro', (0.02, 0.02, 0.022), metal=0.6, rug=0.42)
for x in (-3.2, 8.9):
    S.caja(f'escuadra{x}', (0.26, 2.4, 0.16), (x, 1.5, 1.93), hierro, radio=0.03)
    S.caja(f'escuadra-v{x}', (0.26, 0.16, 1.9), (x, 2.75, 1.1), hierro, radio=0.03)

# Un gis y el borrador, para que se sepa quién escribe ahí
gis = S.mat('gis', (0.85, 0.84, 0.80), rug=0.9)
S.cilindro('gis1', 0.085, 0.95, (7.55, 0.55, 2.59), gis, giro=(0, 90, 24), bisel=0.02)
S.cilindro('gis2', 0.085, 0.6, (7.9, 0.95, 2.59), S.mat('gis-a', (0.85, 0.55, 0.16), rug=0.9), giro=(0, 90, -12), bisel=0.02)
S.caja('borrador', (1.5, 0.62, 0.3), (9.1, 1.2, 2.66), madera_h, radio=0.07, giro=(0, 0, 14))
S.caja('fieltro', (1.46, 0.58, 0.16), (9.1, 1.2, 2.56), S.mat('fieltro', (0.09, 0.09, 0.095), rug=1), radio=0.03, giro=(0, 0, 14))

# ── Los frascos ──
vidrio = S.vidrio('vidrio')
masking = S.mat('masking', (0.86, 0.79, 0.60), rug=0.85, relieve=(24, 0.10, (1, 1, 5)))
contenido = S.mat('contenido', (0.80, 0.80, 0.80), rug=0.55, relieve=(5.5, 0.5), Subsurface_Weight=0.25, Subsurface_Scale=0.06)
tapa = S.mat('tapa', (0.70, 0.70, 0.69), metal=1, rug=0.26)
BASE = 2.5
R, AL = 1.2, 2.72
XS = (-0.25, 2.6, 5.45)


def cinta(nombre, x, y, radio, z0, z1, ang):
    n = 14
    filas = []
    for j in range(2):
        z = z1 if j == 0 else z0
        fila = []
        for i in range(n + 1):
            a = math.radians(-90 - ang / 2 + ang * i / n)
            fila.append((x + radio * math.cos(a), y + radio * math.sin(a), z + 0.02 * math.sin(i * 2.7 + j * 2)))
        filas.append(fila)
    return S.hoja(nombre, filas, masking)


piezas = []
for k, x in enumerate(XS):
    y = 1.15
    S.torno(f'fr{k}', [(0.0001, 0), (R - 0.1, 0), (R - 0.02, 0.04), (R, 0.12), (R, AL - 0.42), (R - 0.05, AL - 0.24), (R - 0.18, AL - 0.12), (R - 0.18, AL), (R - 0.25, AL), (R - 0.25, AL - 0.14), (R - 0.12, AL - 0.27), (R - 0.07, AL - 0.43), (R - 0.07, 0.15), (R - 0.13, 0.09), (0.0001, 0.09)], vidrio, (x, y, BASE))
    S.cilindro(f'tapa{k}', R - 0.13, 0.26, (x, y, BASE + AL - 0.1), tapa, bisel=0.05)
    c = S.torno(f'dentro{k}', [(0.0001, 0.10), (R - 0.14, 0.10), (R - 0.085, 0.16), (R - 0.085, 1), (R - 0.12, 1.03), (0.45, 1.07), (0.0001, 1.10)], contenido, (x, y, BASE), 64)
    c['base'] = [tuple(v.co) for v in c.data.vertices]
    cinta(f'cinta{k}', x, y, R + 0.012, BASE + 0.66, BASE + 1.42, 112)
    a = math.radians(42)
    X, Y = math.sin(a) * (R + 0.02), -math.cos(a) * (R + 0.02)
    S.plano(f'etiqueta{k}', [(x - X, y + Y, BASE + 1.42), (x + X, y + Y, BASE + 1.42), (x + X, y + Y, BASE + 0.66), (x - X, y + Y, BASE + 0.66)])
    piezas.append(c)


def nivel(c, k):
    """De lleno (1) a vacío (0): sube y baja lo de adentro sin deformar el fondo."""
    alto = 0.12 + (AL - 0.62) * k
    for v, (px, py, pz) in zip(c.data.vertices, c['base']):
        v.co.z = pz if pz < 0.9 else 0.02 + alto + (pz - 1) * (0.35 + 0.65 * k)
    c.data.update()
    c.hide_render = k < 0.03


# ── Luz: una lámpara de cuadro sobre el pizarrón y la ventana de la izquierda ──
laton = S.mat('laton', (0.87, 0.60, 0.24), metal=1, rug=0.2, relieve=(2.2, 0.012))
S.cilindro('lamp', 0.34, 7.2, (PX - 3.6, 0.9, 11.35), laton, giro=(0, 90, 0), bisel=0.12)
for x in (PX - 2.2, PX + 2.2):
    S.cilindro(f'brazo{x}', 0.08, 2.1, (x, 2.95, 11.2), laton, giro=(80, 0, 0), bisel=0.02)
S.luz('cuadro', (PX, 0.2, 11.0), (PX, 2.6, 6.2), 8.4, 520, (1, 0.80, 0.56), alto=0.5, abre=130)
S.luz('ventana', (-11, -8, 10), (1, 1.5, 4), 6, 900, (0.80, 0.90, 1.0), alto=7)
S.luz('frente', (6, -12, 7), (2.6, 1, 4), 3.4, 420, (1, 0.93, 0.84))
S.luz('canto', (13, 1.0, 7), (5, 1.2, 3.4), 1.0, 200, (1, 0.86, 0.66), alto=5)

S.camara((1.3, -17.4, 5.7), (1.3, 1.6, 5.35), lente=37, enfoque=(2, 1.2, 4), f=5.5)

for c in piezas:
    nivel(c, 1)
S.foto()
N = 14
for k, c in enumerate(piezas):
    cosas = [o for o in S.s.objects if o.name in (f'fr{k}', f'tapa{k}')]
    S.pieza(f'frasco{k}', N, lambda i, t, c=c: nivel(c, 1 - suave(t)), S.caja_de(cosas, 14), tinte=[c])
    nivel(c, 1)
S.guarda(foco=0.45)

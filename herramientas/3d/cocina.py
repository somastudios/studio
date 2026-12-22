"""La cocina: azulejo verde, la impresora de comandas y la campana de «ya está»."""
import math
import os

from base import Set, azar, sale

S = Set('cocina', 1720, 1000, muestras=110, fondo=(0.05, 0.06, 0.07), luz_fondo=0.35)
r = azar(4)

# ── Pared de azulejo, uno por uno y cada quien un poquito chueco: de ahí salen los brillos ──
azul = S.mat('azulejo', (0.012, 0.085, 0.062), rug=0.13, varia=0.34, relieve=(1.3, 0.045), Coat_Weight=0.6, Coat_Roughness=0.05)
S.caja('junta', (40, 0.3, 18), (2, 5.45, 7), S.mat('junta', (0.35, 0.34, 0.30), rug=0.9), radio=0)
L, A = 2.0, 0.98
for f in range(13):
    for c in range(-9, 13):
        x = c * (L + 0.07) + (f % 2) * L / 2
        S.caja(f'az{f}-{c}', (L, 0.3, A), (x, 5.2 + r.uniform(-0.02, 0.02), 0.55 + f * (A + 0.07)), azul, radio=0.055, pasos=3, giro=(r.uniform(-1.1, 1.1), r.uniform(-0.3, 0.3), r.uniform(-1.1, 1.1)))

# ── La barra de acero ──
acero = S.mat('acero', (0.62, 0.61, 0.59), metal=1, rug=0.3, relieve=(3.2, 0.055, (0.25, 14, 1)))
S.caja('barra', (44, 12, 0.6), (2, -0.9, -0.3), acero, radio=0.12)
S.caja('zoclo', (44, 0.25, 0.9), (2, 4.95, 0.45), acero, radio=0.08)

# ── El riel con comandas de antes ──
aluminio = S.mat('aluminio', (0.72, 0.72, 0.71), metal=1, rug=0.34)
S.caja('riel', (9.4, 0.34, 0.34), (11.2, 4.82, 6.05), aluminio, radio=0.1)
papel = S.mat('papel', (0.90, 0.88, 0.83), rug=0.75, Subsurface_Weight=0.15, Subsurface_Scale=0.02)
tinta = S.mat('tinta', (0.10, 0.10, 0.11), rug=0.8)
for i, (x, alto, g) in enumerate([(7.5, 2.3, -1.6), (9.4, 1.8, 1.3), (11.3, 2.6, -0.7), (13.2, 2.0, 1.8)]):
    filas = [[(sx * 0.78, -0.10 * math.sin(j / 8 * math.pi) - 0.05 * j / 8, -alto * j / 8) for sx in (-1, 1)] for j in range(9)]
    S.hoja(f'vieja{i}', filas, papel, (x, 4.6, 5.94), (0, g, 0))
    for j in range(int(alto / 0.27) - 2):
        an = r.uniform(0.5, 1.2)
        S.caja(f'ren{i}-{j}', (an, 0.012, 0.075), (x - 0.62 + an / 2, 4.44 - 0.03 * j / 8, 5.94 - 0.42 - j * 0.27), tinta, radio=0)

# ── La impresora ──
plastico = S.mat('plastico', (0.022, 0.022, 0.025), rug=0.42, relieve=(60, 0.05))
brillante = S.mat('tapa', (0.015, 0.015, 0.017), rug=0.16)
IX, IY = 3.1, 0.4
S.caja('imp-cuerpo', (2.7, 2.9, 1.5), (IX, IY, 0.8), plastico, radio=0.24, pasos=8)
S.caja('imp-tapa', (2.62, 1.75, 0.34), (IX, IY + 0.42, 1.68), brillante, radio=0.15, pasos=6)
S.caja('imp-ranura', (1.95, 0.16, 0.12), (IX, IY - 0.62, 1.53), S.mat('hueco', (0.004, 0.004, 0.004), rug=1), radio=0.03)
S.caja('imp-diente', (2.05, 0.07, 0.11), (IX, IY - 0.75, 1.57), aluminio, radio=0.02)
S.caja('imp-boton', (0.42, 0.24, 0.05), (IX + 0.86, IY - 1.12, 1.56), brillante, radio=0.025)
S.cilindro('imp-led', 0.055, 0.04, (IX - 0.95, IY - 1.12, 1.55), S.brilla('led', (0.03, 0.18, 1), 26), bisel=0.01)

# El papel sale de la ranura hacia arriba, recargado un poco hacia atrás.
AN, INC = 1.72, math.radians(13)
BASE = (IX, IY - 0.62, 1.56)
def punto(sx, s):
    return (BASE[0] + sx * AN / 2, BASE[1] + math.sin(INC) * s, BASE[2] + math.cos(INC) * s)
nuevo = S.mat('papel-nuevo', (0.93, 0.915, 0.87), rug=0.7, Subsurface_Weight=0.2, Subsurface_Scale=0.03)
hoja = S.hoja('comanda', [[(0, 0, 0)] * 2 for _ in range(13)], nuevo)
LARGO = 3.35
def papel_en(largo):
    n = 12
    for j in range(n + 1):
        s = largo * (1 - j / n)
        for c, sx in enumerate((-1, 1)):
            hoja.data.vertices[j * 2 + c].co = punto(sx, s)
    hoja.data.update()

# ── La campana ──
laton = S.mat('laton', (0.87, 0.60, 0.24), metal=1, rug=0.17, relieve=(2.2, 0.012))
CX, CY = 7.0, -0.7
domo = [(1.16, 0.40), (1.19, 0.43), (1.17, 0.47), (1.13, 0.50)] + [(1.10 * math.cos(a), 0.52 + 0.84 * math.sin(a)) for a in [math.pi / 2 * i / 18 for i in range(1, 18)]] + [(0.10, 1.362), (0.0001, 1.365)]
campana = S.torno('campana', domo, laton, (CX, CY, 0))
S.cilindro('camp-base', 1.02, 0.17, (CX, CY, 0), S.mat('base', (0.02, 0.02, 0.02), rug=0.3), bisel=0.05)
S.cilindro('camp-cuello', 0.42, 0.34, (CX, CY, 0.15), aluminio, bisel=0.05)
perilla = S.torno('perilla', [(0.0001, 1.34), (0.10, 1.34), (0.10, 1.50), (0.22, 1.53), (0.245, 1.58), (0.22, 1.64), (0.12, 1.67), (0.0001, 1.675)], aluminio, (CX, CY, 0))

# ── Lo que hace que sea una cocina ──
loza = S.mat('loza', (0.82, 0.79, 0.73), rug=0.16, Coat_Weight=0.5)
for i in range(7):
    S.torno(f'plato{i}', [(0.0001, 0), (0.95, 0), (1.05, 0.03), (1.72, 0.20), (1.76, 0.235), (1.72, 0.25), (1.05, 0.09), (0.0001, 0.08)], loza, (11.1 + r.uniform(-0.03, 0.03), 2.5, i * 0.125))
S.torno('tazon', [(0.0001, 0), (0.62, 0), (0.66, 0.07), (1.15, 0.52), (1.32, 1.0), (1.35, 1.05), (1.30, 1.06), (1.10, 0.56), (0.60, 0.13), (0.0001, 0.12)], S.mat('barro', (0.42, 0.13, 0.055), rug=0.42), (10.4, -1.0, 0))
limon = S.mat('limon', (0.10, 0.26, 0.025), rug=0.3, varia=0.25, relieve=(16, 0.06))
for i, (x, y, z) in enumerate([(-0.48, -0.32, 0.72), (0.42, -0.42, 0.72), (0.02, 0.44, 0.74), (-0.04, -0.06, 1.22), (0.62, 0.30, 0.86), (-0.62, 0.34, 0.86)]):
    p = [(0.0001, -0.50), (0.07, -0.46)] + [(0.40 * math.sin(a), -0.44 * math.cos(a)) for a in [math.pi * j / 14 for j in range(1, 14)]] + [(0.08, 0.46), (0.0001, 0.51)]
    S.torno(f'limon{i}', p, limon, (10.4 + x, -1.0 + y, z), 40, (r.uniform(40, 100), r.uniform(0, 60), r.uniform(0, 180)))

# ── La lámpara que mantiene caliente ──
S.torno('lampara', [(0.24, 1.55), (0.30, 1.50), (0.34, 1.32), (0.62, 1.12), (1.28, 0.34), (1.42, 0.05), (1.42, 0.0), (1.38, 0.0), (1.24, 0.34), (0.58, 1.06), (0.0001, 1.10)], laton, (5.05, -1.2, 5.5))
S.cilindro('cable', 0.035, 8, (5.05, -1.2, 7.0), plastico, bisel=0.01)
S.torno('bombilla', [(0.36 * math.sin(a), 0.62 - 0.36 * math.cos(a)) for a in [math.pi * i / 16 + 0.0001 for i in range(17)]], S.brilla('bombilla', (1, 0.62, 0.28), 26), (5.05, -1.2, 5.35), 40)

# ── Luz ──
S.luz('calida', (5.05, -1.2, 5.45), (4.9, 0.1, 0), 1.9, 460, (1, 0.72, 0.43), abre=160)
S.luz('papel', (0.5, -12, 8), (3.1, -0.3, 3.4), 2.2, 85, (1, 0.96, 0.9), abre=34)
S.luz('ventana', (-7, -11, 10), (3.4, 1, 2), 7, 2300, (0.92, 0.96, 1.0), alto=7)
S.luz('tira', (15, -7, 7), (6, 0, 1), 1.4, 620, (1, 0.90, 0.78), alto=8)
S.luz('contra', (0, 4.3, 9.6), (3, -0.5, 1), 9, 170, (0.95, 1, 0.98), alto=1)

S.camara((2.7, -16.2, 5.5), (2.7, 0.6, 2.35), lente=38, enfoque=(3.1, -0.4, 2.6), f=3.6)

# ── Lo que cambia ──
if os.environ.get('LARGA'):
    papel_en(LARGO)
    S.foto('larga')
else:
    papel_en(0.16)
    S.foto()
papel_en(LARGO)
reg = S.caja_de([hoja], 26)
S.pieza('papel', 26, lambda i, k: papel_en(0.16 + (LARGO - 0.16) * k), reg,
        planos=lambda i, k: {'comanda': S.esquinas([punto(-1, 0.16 + (LARGO - 0.16) * k), punto(1, 0.16 + (LARGO - 0.16) * k), punto(1, 0), punto(-1, 0)], ve=(0.16 + (LARGO - 0.16) * k) / LARGO)})
papel_en(0.16)

def aprieta(i, k):
    baja = [0, 0.55, 1, 0.8, 0.35, 0, -0.12, 0, 0, 0, 0, 0, 0, 0][i]
    t = max(0, i - 2)
    vaiven = math.sin(t * 1.9) * math.exp(-t * 0.34) if i > 2 else 0
    perilla.location.z = -0.13 * baja
    campana.rotation_euler = (math.radians(2.1 * vaiven), math.radians(3.6 * vaiven), 0)
    perilla.rotation_euler = campana.rotation_euler
S.pieza('campana', 14, aprieta, S.caja_de([campana, perilla], 34))
S.guarda(largo=LARGO, ancho_papel=AN)

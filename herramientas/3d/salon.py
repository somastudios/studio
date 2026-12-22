"""El salón de noche, en maqueta: ocho mesas con su lámpara.

Las lámparas se renderizan aparte, cada una sola en lo oscuro. En la pantalla se suman a la foto del
color y con la fuerza que haga falta: así cada mesa se prende del color de quien la atiende.
"""
import math

from base import FOTO, Set, azar

S = Set('salon', 1720, 1000, muestras=110, fondo=(0.030, 0.038, 0.075), luz_fondo=0.55)
r = azar(21)
AN, FO = 14.2, 10.6  # el piso

# ── La base de la maqueta, con su plaquita ──
nogal = S.mat('nogal', (0.055, 0.026, 0.014), rug=0.34, relieve=(2.2, 0.10, (14, 1, 1)), Coat_Weight=0.4, Coat_Roughness=0.2)
S.caja('base', (AN + 1.5, FO + 1.5, 1.3), (0, 0, -0.77), nogal, radio=0.13, pasos=5)
laton = S.mat('laton', (0.87, 0.60, 0.24), metal=1, rug=0.24, relieve=(2.2, 0.012))
FR = -(FO + 1.5) / 2
S.caja('placa-o', (7.3, 0.05, 1.02), (0.4, FR - 0.01, -0.78), laton, radio=0.03)
S.caja('placa', (7.1, 0.07, 0.84), (0.4, FR - 0.02, -0.78), S.mat('esmalte', (0.80, 0.74, 0.62), rug=0.3), radio=0.03)
S.plano('placa', [(0.4 - 3.4, FR - 0.06, -0.38), (0.4 + 3.4, FR - 0.06, -0.38), (0.4 + 3.4, FR - 0.06, -1.18), (0.4 - 3.4, FR - 0.06, -1.18)])

# ── Piso de duela ──
duela = S.mat('duela', (0.36, 0.185, 0.085), rug=0.42, varia=0.28, relieve=(3.0, 0.10, (10, 1, 1)))
fila = 0
y = -FO / 2 + 0.22
while y < FO / 2:
    x = -AN / 2 - r.uniform(0, 1.6)
    while x < AN / 2:
        l = r.uniform(1.9, 3.0)
        a, b = max(x, -AN / 2), min(x + l, AN / 2)
        if b - a > 0.15:
            S.caja('d', (b - a - 0.025, 0.415, 0.1), ((a + b) / 2, y, -0.07 + r.uniform(-0.004, 0.004)), duela, radio=0.012, pasos=2)
        x += l
    y += 0.44

# ── Dos paredes ──
muro = S.mat('muro', (0.115, 0.045, 0.075), rug=0.85, relieve=(2.2, 0.10))
lambrin = S.mat('lambrin', (0.050, 0.022, 0.036), rug=0.5)
ALTO = 4.3
YB, XL = FO / 2 + 0.12, -AN / 2 - 0.12
S.caja('muro-b', (AN + 0.5, 0.26, ALTO), (-0.13, YB + 0.13, ALTO / 2 - 0.1), muro, radio=0.03)
S.caja('muro-l', (0.26, FO + 0.24, ALTO), (XL - 0.13, 0, ALTO / 2 - 0.1), muro, radio=0.03)
S.caja('lam-b', (AN, 0.07, 1.25), (0, YB - 0.03, 0.6), lambrin, radio=0.02)
S.caja('lam-l', (0.07, FO, 1.25), (XL + 0.03, 0, 0.6), lambrin, radio=0.02)
S.caja('mol-b', (AN, 0.13, 0.09), (0, YB - 0.05, 1.26), laton, radio=0.02)
S.caja('mol-l', (0.13, FO, 0.09), (XL + 0.05, 0, 1.26), laton, radio=0.02)

# Ventanas a la noche, en la pared de la izquierda
noche = S.brilla('noche', (0.045, 0.12, 0.46), 0.85)
marco = S.mat('marco', (0.03, 0.03, 0.035), rug=0.4)
for yv in (-2.9, 0.4):
    S.caja('vid', (0.05, 2.1, 1.75), (XL + 0.02, yv, 2.42), noche, radio=0.01)
    for dy in (-1.08, 0, 1.08):
        S.caja('mv', (0.13, 0.09, 1.9), (XL + 0.05, yv + dy, 2.42), marco, radio=0.015)
    for dz in (-0.92, 0, 0.92):
        S.caja('mh', (0.13, 2.2, 0.09), (XL + 0.05, yv, 2.42 + dz), marco, radio=0.015)
S.caja('puerta', (0.09, 1.35, 2.9), (XL + 0.03, 3.7, 1.4), S.mat('puerta', (0.12, 0.045, 0.02), rug=0.4), radio=0.03)
S.cilindro('chapa', 0.07, 0.1, (XL + 0.08, 3.2, 1.35), laton, giro=(0, 90, 0), bisel=0.02)

# La barra y su repisa, al fondo
S.caja('barra', (5.0, 0.95, 1.3), (-3.6, YB - 1.35, 0.6), S.mat('barra', (0.07, 0.03, 0.018), rug=0.4), radio=0.05)
S.caja('barra-t', (5.2, 1.15, 0.1), (-3.6, YB - 1.38, 1.3), S.mat('cubierta', (0.75, 0.72, 0.68), rug=0.18, relieve=(2, 0.02)), radio=0.03)
S.caja('barra-p', (5.0, 0.05, 0.05), (-3.6, YB - 1.95, 0.32), laton, radio=0.02)
licor = [S.vidrio(f'lic{i}', c, rug=0.06) for i, c in enumerate([(0.95, 0.55, 0.14), (0.25, 0.65, 0.35), (0.85, 0.90, 0.92), (0.75, 0.18, 0.12)])]
for z in (2.05, 2.95):
    S.caja('rep', (4.8, 0.36, 0.08), (-3.6, YB - 0.22, z), nogal, radio=0.02)
    S.luz('rep', (-3.6, YB - 0.10, z + 0.12), (-3.6, YB - 0.25, z + 1), 4.4, 5, (1, 0.66, 0.34), alto=0.05)
    x = -5.8
    while x < -1.35:
        h = r.uniform(0.48, 0.66)
        S.torno('bot', [(0.0001, 0), (0.10, 0), (0.115, 0.02), (0.115, h * 0.6), (0.045, h * 0.76), (0.045, h), (0.0001, h)], r.choice(licor), (x, YB - 0.24, z + 0.04), 20)
        x += r.uniform(0.26, 0.36)

# La ventanilla de la cocina, prendida
S.caja('paso', (3.0, 0.06, 1.25), (3.9, YB - 0.02, 2.15), S.brilla('paso', (1, 0.47, 0.15), 1.15), radio=0.01)
for x in (2.36, 5.44):
    S.caja('pv', (0.13, 0.2, 1.5), (x, YB - 0.08, 2.15), aluminio := S.mat('aluminio', (0.72, 0.72, 0.71), metal=1, rug=0.3), radio=0.02)
for z in (1.47, 2.83):
    S.caja('ph', (3.2, 0.5 if z < 2 else 0.2, 0.1), (3.9, YB - (0.22 if z < 2 else 0.08), z), aluminio, radio=0.02)
for i, x in enumerate((3.1, 3.7, 4.4)):
    S.torno('pl', [(0.0001, 0), (0.2, 0), (0.33, 0.05), (0.0001, 0.02)], S.mat('loza', (0.85, 0.82, 0.76), rug=0.2), (x, YB - 0.32, 1.53), 32)
S.foco('cocina', (3.9, YB - 0.9, 2.3), 26, (1, 0.62, 0.30), 0.5)

# ── Las mesas ──
cubierta = S.mat('mesa', (0.030, 0.022, 0.020), rug=0.38, relieve=(2.0, 0.05, (10, 1, 1)))
fierro = S.mat('fierro', (0.025, 0.025, 0.028), metal=0.5, rug=0.42)
asiento = S.mat('asiento', (0.42, 0.10, 0.055), rug=0.55)
loza = S.mat('loza2', (0.86, 0.83, 0.77), rug=0.2)
copa = S.vidrio('copa', (0.95, 0.97, 1), rug=0.03)
piel = [S.mat(f'piel{i}', c, rug=0.6) for i, c in enumerate([(0.52, 0.28, 0.17), (0.66, 0.40, 0.26), (0.38, 0.19, 0.11)])]
ropa = [S.mat(f'ropa{i}', c, rug=0.8) for i, c in enumerate([(0.09, 0.17, 0.32), (0.62, 0.50, 0.34), (0.10, 0.26, 0.20), (0.50, 0.16, 0.12), (0.30, 0.30, 0.33)])]
pelo = [S.mat(f'pelo{i}', c, rug=0.7) for i, c in enumerate([(0.018, 0.012, 0.010), (0.07, 0.035, 0.018), (0.20, 0.19, 0.18)])]


def silla(x, y, ang):
    a = math.radians(ang)
    ux, uy = math.cos(a), math.sin(a)
    g = (0, 0, ang)
    S.caja('as', (0.54, 0.54, 0.1), (x, y, 0.62), asiento, radio=0.045, giro=g)
    S.caja('re', (0.07, 0.52, 0.58), (x + ux * 0.27, y + uy * 0.27, 1.0), asiento, radio=0.03, giro=g)
    for sx in (-1, 1):
        for sy in (-1, 1):
            S.cilindro('pa', 0.028, 0.6, (x + ux * 0.2 * sx - uy * 0.2 * sy, y + uy * 0.2 * sx + ux * 0.2 * sy, 0), fierro, bisel=0.005, pasos=10)


def persona(x, y, ang):
    a = math.radians(ang)
    px, py = x - math.cos(a) * 0.02, y - math.sin(a) * 0.02
    S.torno('cu', [(0.0001, 0), (0.22, 0.02), (0.24, 0.2), (0.215, 0.44), (0.12, 0.58), (0.075, 0.64), (0.0001, 0.66)], r.choice(ropa), (px, py, 0.67), 28)
    S.torno('ca', [(0.165 * math.sin(t), 0.165 - 0.175 * math.cos(t)) for t in [math.pi * i / 14 + 0.0001 for i in range(15)]], r.choice(piel), (px, py, 1.30), 28)
    S.torno('pe', [(0.185 * math.sin(t), 0.17 - 0.19 * math.cos(t)) for t in [math.pi * i / 14 + 0.0001 for i in range(6, 15)]], r.choice(pelo), (px + math.cos(a) * 0.03, py + math.sin(a) * 0.03, 1.31), 28)


MESAS = [(-4.95, -3.1), (-1.6, -3.5), (1.75, -3.1), (5.05, -3.5), (-4.6, 0.35), (-1.2, 0.0), (2.2, 0.55), (5.3, 0.05)]
LAMP = 2.75
bombs = []
OCUPA = [(0, 180), (180,), (0, 90, 180), (90, 270), (0, 180), (), (0, 180, 270), (180,)]
for i, (x, y) in enumerate(MESAS):
    n = i + 1
    S.cilindro('tapa', 0.94, 0.09, (x, y, 1.13), cubierta, bisel=0.03)
    S.cilindro('aro', 0.955, 0.035, (x, y, 1.15), laton, bisel=0.012)
    S.cilindro('poste', 0.06, 1.13, (x, y, 0), fierro, bisel=0.01, pasos=24)
    S.cilindro('pie', 0.42, 0.05, (x, y, 0), fierro, bisel=0.02, pasos=48)
    giro0 = [20, -14, 35, 8, -24, 12, 40, -10][i]
    for ang in (0, 90, 180, 270):
        a = math.radians(ang + giro0)
        silla(x + math.cos(a) * 1.22, y + math.sin(a) * 1.22, ang + giro0)
        if ang in OCUPA[i]:
            persona(x + math.cos(a) * 1.2, y + math.sin(a) * 1.2, ang + giro0)
            S.torno('plm', [(0.0001, 0), (0.12, 0), (0.2, 0.03), (0.0001, 0.014)], loza, (x + math.cos(a) * 0.62, y + math.sin(a) * 0.62, 1.225), 28)
            b = a + 0.5
            S.torno('cop', [(0.0001, 0), (0.055, 0), (0.012, 0.02), (0.012, 0.12), (0.065, 0.2), (0.055, 0.3)], copa, (x + math.cos(b) * 0.66, y + math.sin(b) * 0.66, 1.225), 20)
    # el número, en la cubierta, derecho para quien mira
    t = math.radians(26)
    ux, uy, vx, vy = math.cos(t), math.sin(t), -math.sin(t), math.cos(t)
    q = 0.44
    S.plano(f'n{n}', [(x - ux * q + vx * q, y - uy * q + vy * q, 1.225), (x + ux * q + vx * q, y + uy * q + vy * q, 1.225), (x + ux * q - vx * q, y + uy * q - vy * q, 1.225), (x - ux * q - vx * q, y - uy * q - vy * q, 1.225)])
    S.torno('pant', [(0.045, 0.40), (0.06, 0.36), (0.10, 0.31), (0.36, 0.05), (0.38, 0.0), (0.365, 0.0), (0.34, 0.05), (0.0001, 0.30)], laton, (x, y, LAMP), 48)
    S.cilindro('cab', 0.014, 3.2, (x, y, LAMP + 0.38), marco, bisel=0.003, pasos=8)
    bombs.append(S.torno('foco', [(0.095 * math.sin(t), 0.02 - 0.095 * math.cos(t)) for t in [math.pi * k / 10 + 0.0001 for k in range(11)]], S.brilla(f'b{n}', (1, 1, 1), 0.0), (x, y, LAMP + 0.06), 24))

# ── La luz de la noche ──
luna = S.luz('luna', (-9, -9, 13), (0, 0, 0), 6, 900, (0.50, 0.62, 1.0))
S.luz('contra', (9, 11, 9), (0, 0, 1), 5, 320, (0.62, 0.52, 1.0))
S.luz('placa', (3, -15, 3), (0.4, FR, -0.7), 2, 62, (1, 0.88, 0.70), abre=36)

# De frente y un poco desde la derecha. La maqueta queda a la derecha: a la izquierda va el teléfono.
S.camara((9.6, -22.5, 16.6), (0, 0, 0.5), lente=54, enfoque=(0.5, -2, 1), f=9)
bx, by = (AN + 1.5) / 2, (FO + 1.5) / 2
caja = S.encaja([(sx * bx, sy * by, -1.42) for sx in (-1, 1) for sy in (-1, 1)] + [(XL, YB, ALTO), (AN / 2, YB, ALTO), (XL, -FO / 2, ALTO)], (0.315, 0.05, 0.985, 0.93))

S.foto()

# ── Cada lámpara, sola en lo oscuro ──
todas = [o for o in S.s.objects if o.type == 'LIGHT']
import bpy

fondo = S.s.world.node_tree.nodes['Background'].inputs[1]
antes = fondo.default_value
apagados = []
for m in bpy.data.materials:
    e = m.node_tree and m.node_tree.nodes.get('Principled BSDF')
    if e and e.inputs['Emission Strength'].default_value > 0:
        apagados.append((e.inputs['Emission Strength'], e.inputs['Emission Strength'].default_value))
        e.inputs['Emission Strength'].default_value = 0
for o in todas:
    o.hide_render = True
fondo.default_value = 0
# con el piso de madera la luz azul sale verde: para las lámparas va casi gris
for n in duela.node_tree.nodes:
    if n.type == 'HUE_SAT':
        color = n.inputs['Color'].default_value[:]
        n.inputs['Color'].default_value = (0.27, 0.235, 0.205, 1)
luces = []
for i, (x, y) in enumerate(MESAS):
    o = S.foco(f'lam{i}', (x, y, LAMP + 0.02), 420, (1, 1, 1), 0.09)
    o.hide_render = True
    luces.append(o)
for i, (x, y) in enumerate(MESAS):
    luces[i].hide_render = False
    e = bpy.data.materials[f'b{i + 1}'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
    e.default_value = 60
    esq = [S.px((x + dx, y + dy, z)) for dx in (-2.9, 2.9) for dy in (-2.9, 2.9) for z in (0, 3.3)]
    region = [int(max(0, min(p[0] for p in esq))), int(max(0, min(p[1] for p in esq))), int(min(S.W, max(p[0] for p in esq))), int(min(S.H, max(p[1] for p in esq)))]
    S.pieza(f'luz{i + 1}', 1, lambda *_: None, region, muestras=40)
    e.default_value = 0
    luces[i].hide_render = True
for o in todas:
    o.hide_render = False
fondo.default_value = antes
for n in duela.node_tree.nodes:
    if n.type == 'HUE_SAT':
        n.inputs['Color'].default_value = color
for s, v in apagados:
    s.default_value = v
S.guarda(foco=0.5, libre=1, maqueta=[round(v, 4) for v in caja], luces=[f'luz{i + 1}' for i in range(8)])

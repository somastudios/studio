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

ALTO = '--alto' in sys.argv
# para el diagnóstico: `--cerca` es la pura impresora, con la pared libre; `--ranura`, por donde sale el papel, para teléfono
CERCA, RANURA = '--cerca' in sys.argv, '--ranura' in sys.argv
S = Set('impresora' if CERCA else 'ranura' if RANURA else 'mostrador-alto' if ALTO else 'mostrador', *((1200, 900) if RANURA else (1200, 2200) if ALTO else (2400, 1500)), muestras=150, fondo=(0.10, 0.13, 0.24), luz_fondo=0.30)
r = azar(11)

# ── El cuarto: todo del mismo azul, como foto de estudio ──
muro = S.mat('muro', (0.010, 0.060, 0.46), rug=0.86, relieve=(2.4, 0.05))
barra = S.mat('barra', (0.012, 0.070, 0.52), rug=0.30, relieve=(1.6, 0.012), Coat_Weight=0.35, Coat_Roughness=0.22)
S.caja('muro', (70, 0.4, 40), (0, 7.2, 14), muro, radio=0)
S.caja('barra', (70, 40, 1.2), (0, -12.7, -0.6), barra, radio=0.16, pasos=6)

# ── Materiales ──
negro = S.mat('plastico', (0.020, 0.020, 0.024), rug=0.40, relieve=(60, 0.05))
brillante = S.mat('tapa', (0.012, 0.012, 0.015), rug=0.14)
acero = S.mat('acero', (0.78, 0.78, 0.79), metal=1, rug=0.19)
cepillado = S.mat('cepillado', (0.70, 0.70, 0.71), metal=1, rug=0.34, relieve=(9, 0.05, (0.3, 22, 1)))
laton = S.mat('laton', (0.90, 0.62, 0.25), metal=1, rug=0.16, relieve=(2.2, 0.012))
loza = S.mat('loza', (0.86, 0.85, 0.82), rug=0.15, Coat_Weight=0.6)
hueco = S.mat('hueco', (0.004, 0.004, 0.004), rug=1)


# ── Formas que faltan en el taller ──
def recorte(nombre, puntos, grueso, mat, pos, giro=(0, 0, 0), bisel=0.02, hoyos=()):
    """Una figura plana con grueso, como cortada de una lámina. `hoyos`: contornos que se le quitan."""
    c = bpy.data.curves.new(nombre, 'CURVE')
    c.dimensions, c.fill_mode = '2D', 'BOTH'
    c.extrude, c.bevel_depth, c.bevel_resolution = max(0.001, grueso / 2 - bisel), bisel, 3
    for ps in (puntos, *hoyos):
        s = c.splines.new('POLY')
        s.points.add(len(ps) - 1)
        for p, (x, y) in zip(s.points, ps):
            p.co = (x, y, 0, 1)
        s.use_cyclic_u = True
    return S._pon(nombre, c, mat, pos, giro)


def alambre(nombre, puntos, radio, mat, pos=(0, 0, 0), giro=(0, 0, 0), cierra=False, radios=None):
    """Un tubo que pasa por los puntos."""
    c = bpy.data.curves.new(nombre, 'CURVE')
    c.dimensions = '3D'
    c.bevel_depth, c.bevel_resolution, c.resolution_u, c.use_fill_caps = radio, 6, 24, True
    s = c.splines.new('NURBS')
    s.points.add(len(puntos) - 1)
    for i, (p, q) in enumerate(zip(s.points, puntos)):
        p.co = (*q, 1)
        p.radius = radios[i] if radios else 1
    s.use_cyclic_u, s.use_endpoint_u, s.order_u = cierra, not cierra, 4
    return S._pon(nombre, c, mat, pos, giro)


def arco(cx, cy, rx, ry, a0, a1, n=16):
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def junta(nombre, piezas, pos, giro):
    """Amarra varias piezas para moverlas como una."""
    o = bpy.data.objects.new(nombre, None)
    S.s.collection.objects.link(o)
    for p in piezas:
        p.parent = o
    o.location, o.rotation_euler = pos, [math.radians(g) for g in giro]
    return o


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

# ── La campana ──
def campana(x, y, k=1):
    domo = [(1.16, 0.40), (1.19, 0.43), (1.17, 0.47), (1.13, 0.50)] + [(1.10 * math.cos(a), 0.52 + 0.84 * math.sin(a)) for a in [math.pi / 2 * i / 18 for i in range(1, 18)]] + [(0.10, 1.362), (0.0001, 1.365)]
    ps = [S.torno('campana', domo, laton), S.cilindro('camp-base', 1.02, 0.17, (0, 0, 0), S.mat('base', (0.02, 0.02, 0.02), rug=0.3), bisel=0.05), S.cilindro('camp-cuello', 0.42, 0.34, (0, 0, 0.15), cepillado, bisel=0.05),
          S.torno('perilla', [(0.0001, 1.34), (0.10, 1.34), (0.10, 1.50), (0.22, 1.53), (0.245, 1.58), (0.22, 1.64), (0.12, 1.67), (0.0001, 1.675)], cepillado)]
    o = junta('g-campana', ps, (x, y, 0), (0, 0, 0)); o.scale = (k, k, k)

# ── Limones, y uno partido ──
cascara = S.mat('limon', (0.11, 0.30, 0.022), rug=0.28, varia=0.22, relieve=(16, 0.07))
PERFIL = [(0.0001, -0.52), (0.07, -0.48)] + [(0.42 * math.sin(a), -0.46 * math.cos(a)) for a in [math.pi * j / 18 for j in range(1, 18)]] + [(0.08, 0.48), (0.0001, 0.53)]
def limon(x, y, giro, k=1.25, z=None):
    o = S.torno('limon', PERFIL, cascara, (x, y, z if z is not None else 0.42 * k), 48, giro); o.scale = (k, k, k)
def medio(x, y, giro, k=1.3):
    from PIL import Image, ImageDraw
    f = os.path.join(S.dir, 'gajo.png')
    N = 700
    im = Image.new('RGB', (N, N), (74, 122, 28)); d = ImageDraw.Draw(im); c = N / 2
    d.ellipse((14, 14, N - 14, N - 14), fill=(232, 240, 196))
    for i in range(10):
        a = math.radians(i * 36 + 4)
        ps = [(c + 34 * math.cos(a + 0.31), c + 34 * math.sin(a + 0.31))] + [(c + 296 * math.cos(a + 0.05 + t * 0.52), c + 296 * math.sin(a + 0.05 + t * 0.52)) for t in [q / 8 for q in range(9)]]
        d.polygon(ps, fill=(168 + r.randint(-10, 10), 205 + r.randint(-8, 8), 88 + r.randint(-12, 12)))
        for _ in range(26):
            b, q0 = a + 0.08 + r.random() * 0.46, 70 + r.random() * 150
            d.line((c + q0 * math.cos(b), c + q0 * math.sin(b), c + (q0 + 60) * math.cos(b), c + (q0 + 60) * math.sin(b)), fill=(196, 226, 128), width=4)
    im.save(f)
    pulpa = S.textura(S.mat('pulpa', (1, 1, 1), rug=0.12, Subsurface_Weight=0.35, Subsurface_Scale=0.06, Coat_Weight=0.7), f)
    m = [(rr, z) for rr, z in PERFIL if z <= 0.001] + [(0.42, 0.0)]
    c1 = S.torno('mitad', m, cascara, pasos=64)
    me = bpy.data.meshes.new('cara'); nn = 64
    v = [(0.415 * math.cos(2 * math.pi * i / nn), 0.415 * math.sin(2 * math.pi * i / nn), 0.004) for i in range(nn)]
    me.from_pydata(v, [], [tuple(range(nn))]); uv = me.uv_layers.new()
    for li, vi in zip(me.polygons[0].loop_indices, me.polygons[0].vertices): uv.data[li].uv = (0.5 + v[vi][0] / 0.84, 0.5 + v[vi][1] / 0.84)
    o = junta('g-medio', [c1, S._pon('cara', me, pulpa)], (x, y, 0.40 * k), giro); o.scale = (k, k, k)

# ── Tijeras de barbero ──
def tijeras(x, y, giro, k=1):
    ps = []
    for l in (1, -1):
        hoja = [(-0.10, -0.12), (0.13, -0.10), (0.10, 1.0), (0.015, 2.75), (-0.02, 2.75), (-0.13, 1.0)]
        hoja = [(q[0] * l, q[1]) for q in hoja]
        a = recorte('filo', hoja, 0.075, acero, (0, 0, 0.05 * l), (0, 0, 9 * l), bisel=0.022)
        t = math.radians(9 * l)
        cx, cy = -0.52 * l * math.cos(t) + 1.62 * math.sin(t), -0.52 * l * math.sin(t) - 1.62 * math.cos(t)
        b = alambre('mango', [(0.0, 0.05, 0.05 * l), (-0.06 * l, -0.4, 0.04 * l), (-0.22 * l, -0.85, 0.02 * l), (-0.30 * l, -1.18, 0)], 0.085, acero, giro=(0, 0, 9 * l))
        aro = alambre('aro', [(cx + 0.30 * math.cos(q), cy + 0.40 * math.sin(q), 0) for q in [2 * math.pi * i / 12 for i in range(12)]], 0.085, acero, cierra=True)
        ps += [a, b, aro]
    ps.append(S.cilindro('eje', 0.13, 0.16, (0, 0.12, -0.05), laton, bisel=0.03))
    o = junta('g-tijeras', ps, (x, y, 0.12 * k), giro); o.scale = (k, k, k)

def peine(x, y, giro, k=1):
    m = S.mat('carey', (0.012, 0.010, 0.010), rug=0.16, Coat_Weight=0.5)
    ps = [S.caja('lomo', (3.0, 0.26, 0.11), (0, 0.32, 0), m, radio=0.05)]
    for i in range(38):
        ps.append(S.caja('d', (0.034 if i > 18 else 0.05, 0.62, 0.075), (-1.42 + i * 0.0765, -0.06, 0), m, radio=0.012, pasos=2))
    o = junta('g-peine', ps, (x, y, 0.07), giro); o.scale = (k, k, k)

# ── La mancuerna, y el globo amarrado a ella ──
def mancuerna(x, y, giro, k=1):
    hule = S.mat('hule', (0.86, 0.10, 0.012), rug=0.42, relieve=(40, 0.04))
    ps = []
    for l in (1, -1):
        hexa = [(0.78 * math.cos(math.radians(60 * i + 30)), 0.78 * math.sin(math.radians(60 * i + 30))) for i in range(6)]
        ps.append(recorte('disco', hexa, 0.95, hule, (1.28 * l, 0, 0), (0, 90, 0), bisel=0.13))
        ps.append(S.cilindro('tapa', 0.36, 0.07, (1.28 * l + (0.45 if l > 0 else -0.52), 0, 0), cepillado, bisel=0.02, giro=(0, 90, 0)))
    ps.append(S.cilindro('barra', 0.175, 1.9, (-0.95, 0, 0), S.mat('moleteado', (0.72, 0.72, 0.73), metal=1, rug=0.26, relieve=(95, 0.35)), bisel=0.02, giro=(0, 90, 0)))
    o = junta('g-mancuerna', ps, (x, y, 0.675 * k), giro); o.scale = (k, k, k)

def globo(x, y, z, hasta, color=(0.95, 0.16, 0.30), k=1):
    latex = S.mat('latex', color, rug=0.10, Subsurface_Weight=0.25, Subsurface_Scale=0.5, Coat_Weight=0.8, Coat_Roughness=0.03)
    p = [(0.0001, -1.42), (0.05, -1.41), (0.10, -1.36)] + [(1.22 * math.sin(a) * (1 - 0.10 * (1 + math.cos(a))), -1.32 * math.cos(a) + (0.05 if a > 1.6 else 0)) for a in [math.pi * j / 34 for j in range(2, 34)]] + [(0.0001, 1.37)]
    ps = [S.torno('globo', p, latex, pasos=96), S.torno('nudo', [(0.0001, -1.62), (0.16, -1.60), (0.10, -1.50), (0.05, -1.42), (0.05, -1.38)], latex, pasos=32)]
    o = junta('g-globo', ps, (x, y, z), (4, -6, 0)); o.scale = (k, k, k)
    a, b = Vector((x - 0.12, y, z - 1.55 * k)), Vector(hasta)
    alambre('hilo', [tuple(a.lerp(b, t) + Vector((0.28 * math.sin(t * 5.2), 0.1 * math.sin(t * 4), 0))) for t in [i / 9 for i in range(10)]], 0.014, S.mat('hilo', (0.85, 0.84, 0.80), rug=0.8))

# ── La taza ──
def taza(x, y, k=1):
    cafe = S.mat('cafe', (0.045, 0.016, 0.006), rug=0.06)
    ps = [S.torno('plato', [(0.0001, 0.02), (0.6, 0.02), (0.72, 0.05), (1.32, 0.19), (1.36, 0.225), (1.31, 0.235), (0.72, 0.11), (0.0001, 0.10)], loza),
          S.torno('taza', [(0.0001, 0.12), (0.42, 0.12), (0.47, 0.16), (0.62, 0.36), (0.80, 0.74), (0.86, 1.08), (0.875, 1.115), (0.855, 1.13), (0.83, 1.10), (0.77, 0.76), (0.58, 0.40), (0.0001, 0.30)], loza),
          S.torno('cafe', [(0.0001, 0.985), (0.815, 0.985)], cafe),
          alambre('asa', [(0.76, 0, 0.92), (1.02, 0, 1.0), (1.26, 0, 0.86), (1.22, 0, 0.60), (0.98, 0, 0.46), (0.66, 0, 0.44)], 0.068, loza)]
    o = junta('g-taza', ps, (x, y, 0), (0, 0, -38)); o.scale = (k, k, k)

# ── Los lentes ──
def lentes(x, y, giro, k=1):
    pasta = S.mat('pasta', (0.014, 0.012, 0.012), rug=0.13, Coat_Weight=0.6)
    mica = S.vidrio('mica', (0.97, 0.99, 1.0), ior=1.15)
    ps = []
    for l in (1, -1):
        c = [(1.02 * l + 0.80 * (abs(math.cos(a)) ** 0.72) * math.copysign(1, math.cos(a)), 0.58 * (abs(math.sin(a)) ** 0.78) * math.copysign(1, math.sin(a)) + 0.06 * math.cos(a) * l) for a in [2 * math.pi * i / 28 for i in range(28)]]
        ps.append(alambre('aro', [(px, 0, pz) for px, pz in c], 0.088, pasta, cierra=True))
        ps.append(recorte('mica', c, 0.03, mica, (0, 0, 0), (90, 0, 0), bisel=0.004))
        ps.append(alambre('pata', [(1.80 * l, 0.02, 0.26), (1.90 * l, 0.5, 0.27), (1.84 * l, 1.7, 0.24), (1.74 * l, 2.5, 0.10), (1.68 * l, 2.95, -0.32)], 0.062, pasta))
    ps.append(alambre('puente', [(-0.25, 0, 0.16), (-0.1, -0.03, 0.27), (0.1, -0.03, 0.27), (0.25, 0, 0.16)], 0.082, pasta))
    o = junta('g-lentes', ps, (x, y, 0.60 * k), giro); o.scale = (k, k, k)

# ── La llave del hotel ──
def llave(x, y, giro, k=1):
    diente = [(0.0, -0.09), (1.75, -0.09), (1.75, -0.36), (1.58, -0.36), (1.58, -0.24), (1.42, -0.24), (1.42, -0.40), (1.22, -0.40), (1.22, -0.09), (1.95, -0.09), (1.95, 0.09), (0.0, 0.09)]
    ps = [recorte('cana', diente, 0.13, laton, (0, 0, 0.08), bisel=0.03), alambre('ojo', [(-0.42 + 0.44 * math.cos(q), 0.38 * math.sin(q), 0.08) for q in [2 * math.pi * i / 12 for i in range(12)]], 0.085, laton, cierra=True),
          alambre('argolla', [(-0.98 + 0.26 * math.cos(q), 0.26 * math.sin(q), 0.10 + 0.05 * math.sin(q)) for q in [2 * math.pi * i / 12 for i in range(12)]], 0.028, acero, cierra=True)]
    rojo = S.mat('acrilico', (0.62, 0.010, 0.028), rug=0.08, Coat_Weight=0.7, Transmission_Weight=0.25)
    rombo = arco(-2.55, 0, 0.62, 0.62, 45, 315, 26) + [(-1.36, -0.16)] + arco(-1.30, 0, 0.16, 0.16, -90, 90, 8) + [(-1.36, 0.16)]
    ps.append(recorte('placa', rombo, 0.14, rojo, (0, 0, 0.08), bisel=0.035))
    f = bpy.data.curves.new('12', 'FONT'); f.body, f.size, f.extrude, f.align_x, f.align_y = '12', 0.72, 0.008, 'CENTER', 'CENTER'
    ps.append(S._pon('num', f, S.mat('blanco', (0.95, 0.93, 0.88), rug=0.5), (-2.55, 0, 0.158), (0, 0, 0)))
    o = junta('g-llave', ps, (x, y, 0.02), giro); o.scale = (k, k, k)

# ── La llave de tuercas ──
def inglesa(x, y, giro, k=1):
    fuera = [(-1.7, -0.17), (1.35, -0.20)] + arco(1.95, 0, 0.60, 0.58, 215, 325, 10) + [(2.42, -0.20), (2.02, -0.24), (1.84, 0.0), (2.02, 0.24), (2.42, 0.20)] + arco(1.95, 0, 0.60, 0.58, 35, 145, 10) + [(1.35, 0.20), (-1.7, 0.17)] + arco(-2.02, 0, 0.50, 0.50, 25, 335, 22)
    dentro = [(-2.02 + 0.27 * math.cos(math.radians(30 * i)) * (1 if i % 2 else 0.86), 0.27 * math.sin(math.radians(30 * i)) * (1 if i % 2 else 0.86)) for i in range(12)]
    o = recorte('inglesa', fuera, 0.24, acero, (x, y, 0.13 * k), giro, bisel=0.045, hoyos=[dentro]); o.scale = (k, k, k)

# ── El frasco de la farmacia ──
def frasco(x, y, k=1):
    ambar = S.vidrio('ambar', (1.0, 0.36, 0.04), rug=0.04, ior=1.25)
    ps = [S.torno('frasco', [(0.0001, 0.0), (0.56, 0.0), (0.62, 0.05), (0.62, 1.62), (0.52, 1.74), (0.50, 1.80), (0.455, 1.80), (0.47, 1.72), (0.57, 1.58), (0.57, 0.09), (0.0001, 0.07)], ambar),
          S.cilindro('tapa', 0.60, 0.42, (0, 0, 1.74), loza, bisel=0.05), S.cilindro('etiqueta', 0.628, 0.92, (0, 0, 0.36), S.mat('etiqueta', (0.93, 0.92, 0.88), rug=0.6), bisel=0.002)]
    p1, p2 = S.mat('pildora', (0.93, 0.92, 0.90), rug=0.3), S.mat('pildora2', (0.02, 0.32, 0.55), rug=0.25, Coat_Weight=0.4)
    for i in range(34):
        a, q = r.random() * 6.28, 0.40 * math.sqrt(r.random())
        S_ = S.torno('pil', [(0.0001, -0.07), (0.09, -0.06), (0.12, 0), (0.09, 0.06), (0.0001, 0.07)], p1 if i % 3 else p2, (q * math.cos(a), q * math.sin(a), 0.16 + 0.036 * i), 20, (r.uniform(0, 180), r.uniform(0, 180), 0)); ps.append(S_)
    o = junta('g-frasco', ps, (x, y, 0), (0, 0, 20)); o.scale = (k, k, k)
    for dx, dy, g, m in ((-1.05, -0.55, 20, p1), (-0.78, -0.98, 70, p2)):
        S.torno('suelta', [(0.0001, -0.08), (0.12, -0.065), (0.155, 0), (0.12, 0.065), (0.0001, 0.08)], m, (x + dx * k, y + dy * k, 0.08), 32, (0, 0, g))

# ── El hueso ──
def hueso(x, y, giro, k=1):
    import numpy as np
    from skimage import measure
    q = 0.035
    X, Y, Z = np.meshgrid(np.arange(-1.7, 1.7, q), np.arange(-0.95, 0.95, q), np.arange(-0.45, 0.45, q), indexing='ij')
    def une(a, b, s): h = np.clip(0.5 + 0.5 * (b - a) / s, 0, 1); return b + (a - b) * h - s * h * (1 - h)
    d = np.hypot(np.hypot(np.maximum(np.abs(X) - 0.95, 0), Y), Z * 1.25) - 0.27
    for sx in (1, -1):
        for sy in (1, -1): d = une(d, np.sqrt((X - 1.12 * sx) ** 2 + (Y - 0.31 * sy) ** 2 + (Z * 1.25) ** 2) - 0.37, 0.14)
    v, f, *_ = measure.marching_cubes(d.astype('f4'), 0, spacing=(q,) * 3)
    me = bpy.data.meshes.new('hueso'); me.from_pydata([tuple(p) for p in v - np.array([1.7, 0.95, 0.45])], [], [tuple(int(i) for i in t[::-1]) for t in f])
    for p in me.polygons: p.use_smooth = True
    o = S._pon('hueso', me, S.mat('galleta', (0.60, 0.33, 0.13), rug=0.72, relieve=(9, 0.35)), (x, y, 0.33 * k), giro); o.scale = (k, k, k)

# ── Latas de la tienda ──
def lata(x, y, z, color, k=1, g=0):
    ps = [S.torno('lata', [(0.0001, 0.03), (0.70, 0.03), (0.74, 0.0), (0.79, 0.02), (0.79, 0.07), (0.755, 0.10), (0.755, 1.86), (0.79, 1.89), (0.79, 1.94), (0.74, 1.96), (0.70, 1.91), (0.0001, 1.90)], acero),
          S.torno('papel', [(0.762, 0.20), (0.764, 1.76)], S.mat('etq', color, rug=0.35, Coat_Weight=0.3)), S.torno('franja', [(0.767, 0.82), (0.767, 1.16)], S.mat('franja', (0.94, 0.92, 0.86), rug=0.4))]
    o = junta('g-lata', ps, (x, y, z), (0, 0, g)); o.scale = (k, k, k)

# ── Un vaso con lápices, un pincel y un cepillo de dientes ──
def vaso(x, y, k=1):
    ps = [S.torno('vaso', [(0.0001, 0), (0.60, 0), (0.64, 0.04), (0.72, 1.62), (0.715, 1.65), (0.69, 1.65), (0.61, 0.09), (0.0001, 0.08)], S.mat('peltre', (0.90, 0.89, 0.86), rug=0.12, Coat_Weight=0.8)),
          S.torno('filo', [(0.722, 1.60), (0.728, 1.66), (0.705, 1.675), (0.684, 1.655)], S.mat('azulito', (0.01, 0.05, 0.42), rug=0.15))]
    madera = S.mat('madera', (0.66, 0.40, 0.19), rug=0.6)
    for (a, inc, col, h) in ((200, 13, (0.72, 0.018, 0.012), 2.7), (300, 11, (0.015, 0.30, 0.14), 2.45), (70, 9, (0.03, 0.03, 0.035), 2.9)):
        hexa = [(0.095 * math.cos(math.radians(60 * i)), 0.095 * math.sin(math.radians(60 * i))) for i in range(6)]
        q = [recorte('lapiz', hexa, h, S.mat('laca', col, rug=0.2, Coat_Weight=0.5), (0, 0, h / 2), bisel=0.008), S.torno('punta', [(0.092, h), (0.026, h + 0.27)], madera, pasos=24), S.torno('mina', [(0.027, h + 0.268), (0.0001, h + 0.36)], S.mat('mina', col, rug=0.4), pasos=16)]
        ps.append(junta('l', q, (0.30 * math.cos(math.radians(a)), 0.30 * math.sin(math.radians(a)), 0.12), (inc * math.sin(math.radians(a)) * -1, inc * math.cos(math.radians(a)), 0)))
    c = S.mat('cepillo', (0.02, 0.55, 0.62), rug=0.18, Coat_Weight=0.4)
    q = [alambre('mango', [(0, 0, 0), (0, 0, 1.2), (0.03, 0, 2.2), (0.0, 0, 3.0), (0.0, 0, 3.35)], 0.075, c, radios=[1.1, 1.3, 0.75, 1.0, 1.0])]
    for i in range(6):
        for j in (-1, 0, 1): q.append(S.cilindro('cerda', 0.026, 0.28, (0.05, j * 0.052, 2.86 + i * 0.088), loza if (i + j) % 2 else S.mat('cerdaz', (0.05, 0.30, 0.9), rug=0.5), bisel=0.004, giro=(0, 90, 0), pasos=10))
    ps.append(junta('cd', q, (-0.24, 0.05, 0.1), (3, -9, 24)))
    o = junta('g-vaso', ps, (x, y, 0), (0, 0, 0)); o.scale = (k, k, k)

# ── Piedras del spa ──
def piedras(x, y, k=1):
    m = S.mat('piedra', (0.050, 0.052, 0.058), rug=0.5, varia=0.35, relieve=(7, 0.06))
    z = 0
    for (a, b, c, dx, g) in ((0.95, 0.78, 0.30, 0, 10), (0.72, 0.60, 0.25, 0.06, 60), (0.48, 0.42, 0.20, -0.04, 120)):
        o = S.torno('piedra', [(0.0001, -1)] + [(math.sin(t) ** 0.86, -math.cos(t)) for t in [math.pi * i / 24 for i in range(1, 24)]] + [(0.0001, 1)], m, (x + dx * k, y, z + c * k), 64, (0, 0, g)); o.scale = (a * k, b * k, c * k); z += 2 * c * k * 0.97


# ── Cada cosa en su lugar ──
if CERCA or RANURA:
    pass
elif ALTO:
    campana(-2.75, -1.9, 0.95); limon(2.6, -2.7, (70, 20, 30)); medio(1.5, -3.6, (64, 0, -14)); tijeras(-0.9, -4.0, (0, 0, 66), 0.86)
    mancuerna(3.15, 0.4, (0, 0, 28), 0.82); globo(2.75, 3.4, 8.2, (3.3, 0.5, 0.8), k=1.15); taza(-3.35, 1.2, 0.86); frasco(2.75, 2.9, 0.95)
    vaso(-2.75, 3.6, 1.0)
else:
    campana(-3.35, -1.15); limon(-6.0, -2.35, (70, 20, 30)); limon(-6.75, -1.25, (30, 80, 120)); medio(-4.85, -3.15, (52, 0, 24))
    tijeras(-1.1, -3.75, (0, 0, 62)); peine(2.05, -4.35, (0, 0, 8))
    taza(-7.7, 1.25, 1.08); hueso(-7.95, -3.75, (0, 0, 22), 0.9)
    lata(-10.9, 1.9, 0, (0.62, 0.012, 0.016), 1.05); lata(-9.5, 3.4, 0, (0.02, 0.26, 0.11), 1.05); lata(-10.85, 1.95, 2.06, (0.90, 0.40, 0.02), 1.05, 40)
    mancuerna(6.5, -0.45, (0, 0, 24)); globo(8.7, 2.8, 6.9, (6.95, -0.1, 0.9), k=1.28)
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
    S.camara((0.0, -21, 9.4), (0.0, 0.2, 1.15), lente=52, enfoque=(0, -0.1, 4), f=5.6)
else:
    S.camara((0.7, -20.5, 7.4), (0.7, 0.6, 2.95), lente=36.5, enfoque=(1, -0.1, 4), f=5.0)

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
S.guarda(largo=LARGO, ancho_papel=AN)

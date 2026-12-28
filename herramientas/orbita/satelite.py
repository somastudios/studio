"""El satélite de Soma: una pantalla con cuerpo de máquina espacial.

De frente es pura pantalla; de atrás, oro arrugado, tornillos y el puerto azul con el que se acopla.
La pantalla ve a -y. Medidas en metros: la ancha es de 1.60 x 1.00 y la alta de 0.76 x 1.32."""
import math
import random
import sys

import bpy  # antes que mathutils: él lo trae
from mathutils import Vector

import taller as T
from taller import bola, caja, cil, copia, foco, grupo, hoja, letrero, mat, placa, redondo, torno, tubo, vidrio

pi, seno, coseno = math.pi, math.sin, math.cos
ANCHA, ALTA = (1.60, 1.00), (0.76, 1.32)


def esquinas(w, h, r, n=8):
    """Un rectángulo de orillas redondas."""
    p = []
    for cx, cy, a in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        p += [(cx + r * coseno(math.radians(a + 90 * i / n)), cy + r * seno(math.radians(a + 90 * i / n))) for i in range(n + 1)]
    return p


def oro():
    """La cobija dorada: láminas delgadas, arrugadas y con costuras."""
    if 'oro' in T.MATS:
        return T.MATS['oro']
    m = mat('oro', (1.0, 0.56, 0.16), metal=1, rug=0.24, varia=0.10, escala=4)
    nt = m.node_tree
    N, b = nt.nodes, nt.nodes['Principled BSDF']
    co = T._coord(nt, True)
    # dobleces de papel: celdas de Voronoi con orilla filosa, en dos tamaños
    antes = None
    for esc, fu, di in ((9, 0.75, 0.020), (26, 0.55, 0.007)):
        v = N.new('ShaderNodeTexVoronoi')
        v.feature, v.distance = 'F1', 'EUCLIDEAN'
        v.inputs['Scale'].default_value = esc
        if 'Randomness' in v.inputs:
            v.inputs['Randomness'].default_value = 1
        mp = N.new('ShaderNodeMapping')
        ru = N.new('ShaderNodeTexNoise')
        ru.inputs['Scale'].default_value = esc * 0.6
        su = N.new('ShaderNodeVectorMath')
        su.operation = 'MULTIPLY_ADD'
        su.inputs[1].default_value = (0.10, 0.10, 0.10)
        nt.links.new(co, ru.inputs['Vector'])
        nt.links.new(ru.outputs['Color'], su.inputs[0])
        nt.links.new(co, su.inputs[2])
        nt.links.new(su.outputs[0], v.inputs['Vector'])
        bu = N.new('ShaderNodeBump')
        bu.inputs['Strength'].default_value, bu.inputs['Distance'].default_value = fu, di
        nt.links.new(v.outputs['Distance'], bu.inputs['Height'])
        if antes:
            nt.links.new(antes, bu.inputs['Normal'])
        antes = bu.outputs[0]
    nt.links.new(antes, b.inputs['Normal'])
    return m


def celdas():
    """Celda solar: azul casi negro, con sus hilos de plata."""
    if 'celda' in T.MATS:
        return T.MATS['celda']
    m = T.rejilla('celda', (0.012, 0.026, 0.105), (0.16, 0.20, 0.32), (0.0975, 0.0975), 0, 0.0028, 0.12, 0.30, 0.35, 'xz', coat=1.0)
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Metallic'].default_value = 0.35
    return m


def pantalla(nombre, imagen=None, fuerza=1.35):
    """El vidrio prendido: brilla por dentro y refleja el sol por fuera."""
    m = bpy.data.materials.new('pantalla-' + nombre)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0.004, 0.004, 0.005, 1)
    b.inputs['Roughness'].default_value = 0.05
    b.inputs['Coat Weight'].default_value = 0.6
    b.inputs['Emission Strength'].default_value = fuerza
    if imagen:
        im = nt.nodes.new('ShaderNodeTexImage')
        im.image = bpy.data.images.load(imagen, check_existing=True)
        im.extension = 'EXTEND'
        nt.links.new(im.outputs['Color'], b.inputs['Emission Color'])
    else:
        b.inputs['Emission Color'].default_value = (0.02, 0.10, 0.9, 1)
    return m


def satelite(alta=False, imagen=None, pos=(0, 0, 0), giro=(0, 0, 0), abre=1.0, numero='14', nombre='satelite'):
    """`abre`: qué tan abiertos van los paneles, de 0 (doblados contra el cuerpo) a 1."""
    W, H = ALTA if alta else ANCHA
    bl = mat('blanco-nave', (0.80, 0.80, 0.78), rug=0.42, varia=0.04, suciedad=0.10, sucio=(0.35, 0.32, 0.28), escala=5, grano=0.10, fino=220, gasta=(0.42, 0.42, 0.43), gasto=0.05, filo=0.006)
    ne = mat('negro-nave', (0.012, 0.012, 0.014), rug=0.5, varia=0.1, grano=0.2, fino=200)
    al = mat('aluminio', (0.66, 0.67, 0.69), metal=1, rug=0.30, varia=0.06, grano=0.10, fino=240)
    am = mat('pasamanos', (0.86, 0.50, 0.045), metal=0.75, rug=0.30, varia=0.05)
    az = foco('azul-soma', (0.03, 0.22, 1.0), 9)
    o = oro()
    rnd = random.Random(int(numero) if numero.isdigit() else 1)
    with grupo(nombre, pos, giro) as g:
        b = 0.055  # el marco
        # el marco, con su canto, y el vidrio tantito sumido
        placa('marco', [esquinas(W + 2 * b, H + 2 * b, 0.085), esquinas(W, H, 0.040)[::-1]], 0.085, bl, (0, 0.0, 0), (90, 0, 0), 0.010, 40, 3)
        placa('empaque', [esquinas(W + 0.012, H + 0.012, 0.045), esquinas(W - 0.030, H - 0.030, 0.030)[::-1]], 0.02, ne, (0, -0.024, 0), (90, 0, 0), 0.004)
        v = hoja('vidrio', lambda u, w: ((u - 0.5) * W, 0, (w - 0.5) * H), 2, 2, pantalla(nombre, imagen), (0, -0.018, 0))
        caja('espalda', (W + 0.06, 0.05, H + 0.06), (0, 0.040, 0), bl, 0.02, 3)
        # tornillos del marco
        for sx in (-1, 1):
            for sz in (-1, 1):
                cil('t', 0.013, 0.010, (sx * (W / 2 + b * 0.42), -0.040, sz * (H / 2 + b * 0.42)), al, 0.003, (90, 0, 0), 20)
                caja('ranura', (0.017, 0.003, 0.0035), (sx * (W / 2 + b * 0.42), -0.0505, sz * (H / 2 + b * 0.42)), ne, 0, 1, (0, rnd.uniform(0, 180), 0))
        # pasamanos, como los de la estación
        for sx in (-1, 1):
            x, l = sx * (W / 2 + b + 0.045), H * 0.42
            tubo('pasamano', [(sx * (W / 2 + b - 0.01), 0.01, l / 2), (x, 0.0, l / 2), (x, 0.0, -l / 2), (sx * (W / 2 + b - 0.01), 0.01, -l / 2)], 0.0125, am, suave=False, lados=6)
        # el cuerpo: oro arrugado, con cinturones y su tapa
        cw, ch, cd = (0.92, 0.66, 0.46) if not alta else (0.52, 0.86, 0.42)
        cy = 0.065 + cd / 2
        caja('cuerpo', (cw, cd, ch), (0, cy, 0), o, 0.035, 4)
        for sx in (-0.28, 0.28):
            caja('cinto', (0.035, cd + 0.012, ch + 0.012), (sx * cw, cy, 0), bl, 0.006, 2)
        yb = 0.065 + cd
        # el puerto azul: con esto se acopla
        torno('puerto', [(0.205, 0), (0.215, 0.012), (0.215, 0.070), (0.200, 0.082), (0.176, 0.082), (0.166, 0.070), (0.150, 0.010), (0.150, 0)], al, (0, yb, 0), (-90, 0, 0), 72, 35)
        torno('aro', [(0.194, 0.0835), (0.194, 0.0885), (0.182, 0.0885), (0.182, 0.0835)], az, (0, yb, 0), (-90, 0, 0), 72, 60)
        torno('fondo', [(0.150, 0.008), (0.05, 0.030), (0.03, 0.055), (0, 0.055)], ne, (0, yb, 0), (-90, 0, 0), 48)
        for i in range(8):
            a = pi / 8 + i * pi / 4
            cil('perno', 0.011, 0.018, (0.236 * coseno(a), yb, 0.236 * seno(a)), al, 0.003, (-90, 0, 0), 16)
        # toberas
        for sx in (-1, 1):
            for sz in (-1, 1):
                torno('tobera', [(0.018, 0), (0.022, 0.012), (0.016, 0.028), (0.026, 0.055), (0.040, 0.095), (0.042, 0.098), (0.038, 0.095), (0.022, 0.052), (0.010, 0.030), (0, 0.030)], mat('tobera', (0.30, 0.25, 0.22), metal=1, rug=0.35, varia=0.25), (sx * cw * 0.40, yb - 0.01, sz * ch * 0.39), (-90, 0, 0), 32)
        # radiador de aletas, arriba, y sensores
        for i in range(9):
            caja('aleta', (cw * 0.62, 0.010, 0.075), (0, 0.12 + i * (cd - 0.10) / 9, ch / 2 + 0.036), bl, 0.003, 1, (28, 0, 0))
        for i, x in enumerate((-0.30, -0.20)):
            torno('ojo', [(0, 0), (0.036, 0), (0.036, 0.10), (0.030, 0.10), (0.028, 0.03), (0, 0.028)], ne, (x * cw, 0.12, -ch / 2 - 0.0), (180, 0, 0), 32)
        # antenas
        zt = H / 2 + b
        with grupo('plato', (W * 0.33, 0.16, zt - 0.02)):
            tubo('brazo', [(0, 0, -0.02), (0, 0.01, 0.10), (0.02, 0.0, 0.17)], 0.011, al)
            torno('plato', [(0, 0)] + [(0.175 * k / 10, 0.055 * (k / 10) ** 2) for k in range(1, 11)] + [(0.178, 0.057), (0.172, 0.060), (0, 0.006)], bl, (0.03, -0.01, 0.20), (52, 18, 0), 64, 40)
            for k in range(3):
                a = k * 2 * pi / 3
                p = Vector((0.03, -0.01, 0.20))
                from mathutils import Euler
                R = Euler((math.radians(52), math.radians(18), 0)).to_matrix()
                tubo('pata', [tuple(p + R @ Vector((0.13 * coseno(a), 0.13 * seno(a), 0.033))), tuple(p + R @ Vector((0, 0, 0.145)))], 0.0035, al, suave=False, lados=3)
            bola('foco', 0.016, tuple(p + R @ Vector((0, 0, 0.145))), al, sub=2)
        for x, l, inc in ((-W * 0.36, 0.44, -9), (-W * 0.30, 0.30, 7)):
            cil('vara', 0.0045, l, (x, 0.12, zt - 0.03), al, 0.001, (4, inc, 0), 10)
            bola('punta', 0.010, (x + l * seno(math.radians(inc)), 0.12 - l * 0.07, zt - 0.03 + l * 0.994), ne, sub=2)
        # paneles solares: se abren como alas
        for sx in (-1, 1):
            with grupo('ala', (sx * (cw / 2 + 0.01), 0.24, 0)):
                pw, ph = 0.60, 0.96
                largo = (W / 2 + b + 0.12) - cw / 2
                tubo('yugo', [(0, 0, 0), (sx * largo, 0.02, 0)], 0.016, al, suave=False)
                a = math.radians(-26)
                with grupo('panel', (sx * largo, 0.02, 0), (0, 0, sx * math.degrees(-a) * abre + sx * 118 * (1 - abre))):
                    for z in (-1, 1):
                        tubo('v', [(0, 0, 0), (sx * 0.075, 0, z * ph * 0.36)], 0.010, al, suave=False, lados=4)
                    cx = sx * (0.075 + pw / 2)
                    caja('marco', (pw, 0.022, ph), (cx, 0.004, 0), al, 0.005, 2)
                    caja('atras', (pw - 0.03, 0.004, ph - 0.03), (cx, 0.016, 0), mat('kapton', (0.62, 0.21, 0.035), metal=0.45, rug=0.34, varia=0.10, escala=6, onda=0.25, ancho=9), 0.001, 1)
                    for z in (-0.30, 0, 0.30):
                        caja('hilo', (pw - 0.05, 0.002, 0.004), (cx, 0.0188, z), bl, 0, 1)
                    caja('celdas', (pw - 0.022, 0.010, ph - 0.022), (cx, -0.008, 0), celdas(), 0.002, 1)
                    caja('lomo', (0.02, 0.03, ph), (cx, 0.018, 0), al, 0.004, 1)
        # el foquito de que está trabajando
        bola('led', 0.012, (0, -0.045, -H / 2 - b * 0.50), az, (1, 0.6, 1), 3)
    return g


if __name__ == '__main__':
    # python satelite.py <salida.png> [ancho] [alto] [muestras] [vista]
    a = sys.argv[1:] + [None] * 6
    an, al_, mu, vi = int(a[1] or 1200), int(a[2] or 800), int(a[3] or 40), a[4] or 'dos'
    T.nueva(an, al_, mu)
    P = T.SALIDA + '/pantallas/'
    satelite(False, P + 'caja-venta.png', (-1.35, 0, 0), (0, 0, -24), numero='14', nombre='uno')
    satelite(True, P + 'fila-turno.png', (1.65, 0.2, 0.05), (6, -8, 150), numero='41', nombre='dosx')
    T.sol(rumbo=52, altura=30, fuerza=5.6)
    T.camara(0, 6, 9.2, (0.05, 0, 0.02), 62)
    print('render', round(T.rinde(a[0]), 1), 's')

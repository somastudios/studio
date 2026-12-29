"""La vitrina de los trabajos: una repisa con un hueco para cada página que ya está abierta, con el celular que la
enseña y las cosas de su marca. Cada hueco es de su color y trae su propia luz.

    SOMA_3D=<salida> python vitrina.py [--alto] [--borrador] [--profundidad]

Salen dos fotos iguales, una apagada y otra prendida: la página prende los huecos uno por uno y pone la página de cada
quien en su pantalla (src/web/motor/vitrina.js)."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from base import PROF, Set, azar
from cosas import utileria
from plantas import vivero

ALTO = '--alto' in sys.argv  # para teléfono: dos y dos
hexa = lambda h: tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5))
S = Set('vitrina-alto' if ALTO else 'vitrina', *((1200, 2200) if ALTO else (2800, 1500)), muestras=80, fondo=(0.22, 0.17, 0.14), luz_fondo=0.05)
r = azar(11)
c = utileria(S, r)

AN, AL, HO, T, CE = 3.95, 4.75, 2.9, 0.2, 0.56  # cada hueco por dentro (ancho, alto, fondo), el grueso de la repisa y la cenefa del nombre
COL, FIL = (2, 2) if ALTO else (4, 1)
W, H = COL * AN + (COL + 1) * T, FIL * (AL + T + CE) + T
F, B = -HO / 2, HO / 2

# ── El mueble ──
laca = S.mat('laca', (0.017, 0.015, 0.023), rug=0.24, relieve=(2.2, 0.02), Coat_Weight=0.7, Coat_Roughness=0.08)
led_no = S.mat('led', (0.62, 0.61, 0.58), rug=0.5)
led_si = S.brilla('led-si', (1.0, 0.90, 0.76), 26)
perfil = S.mat('perfil', (0.55, 0.55, 0.56), metal=1, rug=0.32)
S.caja('pared', (90, 0.3, 90), (0, B + 1.25, H / 2), S.mat('pared', (0.085, 0.060, 0.047), rug=0.82, relieve=(1.3, 0.06)), radio=0)
for i in range(COL + 1):
    S.caja('canto', (T, HO, H), (-W / 2 + T / 2 + i * (AN + T), 0, H / 2), laca, radio=0.035)
S.caja('techo', (W, HO, T), (0, 0, H - T / 2), laca, radio=0.035)
piso = lambda f: H - T - f * (AL + T + CE) - AL  # la altura del piso de cada fila
for f in range(FIL):
    S.caja('tabla', (W, HO, T), (0, 0, piso(f) - T / 2), laca, radio=0.035)
    S.caja('cenefa', (W, 0.16, CE + 0.02), (0, F + 0.08, piso(f) - T / 2 - CE / 2), laca, radio=0.035)
if FIL > 1:  # atrás de la cenefa de arriba, el techo del hueco de abajo
    S.caja('doble', (W, HO - 0.2, 0.05), (0, 0.1, piso(0) - T - CE + 0.03), laca, radio=0)
S.caja('base', (W, HO, T * 0.6), (0, 0, T * 0.3), laca, radio=0.03)

huecos, tiras, luces, pantallas = [], [], [], []
S.encender = []  # lo que brilla solo: (su material, qué tanto)


def hueco(i, color, tono=(1.0, 0.93, 0.84), fuerza=92):
    """El hueco `i`: pinta sus cinco paredes, le pone su tira de luz y devuelve dónde está su centro y su piso."""
    col, fil = i % COL, i // COL
    x, z = -W / 2 + T + AN / 2 + col * (AN + T), piso(fil)
    m = S.mat(f'color-{i}', color, rug=0.62, relieve=(3, 0.03))
    suelo = S.mat(f'suelo-{i}', tuple(v * 1.04 for v in color), rug=0.26, relieve=(1.8, 0.012), Coat_Weight=0.4, Coat_Roughness=0.18)
    g = 0.03
    S.caja('fondo', (AN, g, AL), (x, B - g, z + AL / 2), m, radio=0)
    for l in (-1, 1): S.caja('lado', (g, HO - 0.10, AL), (x + l * (AN / 2 - g / 2), 0.05, z + AL / 2), m, radio=0)
    S.caja('cielo', (AN, HO - 0.10, g), (x, 0.05, z + AL - g / 2), m, radio=0)
    S.caja('suelo', (AN, HO - 0.06, g), (x, 0.03, z + g / 2), suelo, radio=0)
    S.caja('perfil', (AN - 0.3, 0.16, 0.11), (x, F + 0.34, z + AL - 0.08), perfil, radio=0.02)
    tiras.append(S.caja('tira', (AN - 0.42, 0.09, 0.03), (x, F + 0.34, z + AL - 0.145), led_no, radio=0.01))
    luces.append(S.luz(f'tira-{i}', (x, F + 0.36, z + AL - 0.19), (x, 0.55, z + 1.1), AN - 0.5, fuerza, tono, alto=0.10))
    huecos.append([(x - AN / 2, F, z + AL), (x + AN / 2, F, z + AL), (x + AN / 2, F, z), (x - AN / 2, F, z)])
    return x, z + g


def celular(i, modelo, x, y, z, gira, marco, brilla, fuerza):
    antes = {o.name for o in S.s.objects}
    pantallas.append(c.celular(modelo, x, y, 10, gira, hexa(marco), brilla, fuerza, z=z))
    luces.extend(o for o in S.s.objects if o.name not in antes and o.type == 'LIGHT')
    S.plano(f'p{i}', pantallas[-1])


# ── Alvento: la sudadera negra doblada, su cordón y el hilo con el que se cose ──
def alvento(x, z):
    celular(0, 'pixel', x + 0.60, 0.20, z, -8, '#1f2125', (1.0, 0.90, 0.74), 24)
    felpa = S.mat('felpa', (0.0115, 0.012, 0.0145), rug=0.96, Sheen_Weight=0.5, Sheen_Roughness=0.5)
    p = c.piel(felpa); p.relieve(p.ruido(95, 5, 0.7), 0.55, 0.012); p.relieve(p.ruido(5, 3, 0.5), 0.35, 0.05)
    cx, cy, alto = x - 0.98, -0.46, z
    for j, (w, d, h, dx, g) in enumerate(((1.86, 1.62, 0.27, 0.0, 1), (1.82, 1.58, 0.24, 0.03, -1), (1.84, 1.60, 0.26, -0.02, 1.5), (1.76, 1.54, 0.23, 0.02, -0.5), (1.72, 1.50, 0.20, -0.01, 1))):
        o = S.caja('doblez', (w, d, h), (cx + dx, cy, alto + h / 2), felpa, radio=h * 0.38, pasos=10, giro=(0, 0, g))
        s = o.modifiers.new('mas', 'SUBSURF'); s.levels = s.render_levels = 2; s.subdivision_type = 'SIMPLE'
        c.chueco(o, 0.085, 0.36); c.chueco(o, 0.035, 0.13)
        alto += h * 0.90
    # la capucha, doblada encima
    o = c.bola('capucha', lambda t, a: (0.66 * math.sin(t) * (1 + 0.05 * math.cos(3 * a + 1)), 0.17 * math.cos(t)), felpa, 96, 48, (cx, cy + 0.12, alto + 0.09)); c.chueco(o, 0.07, 0.35)
    cordon = S.mat('cordon', (0.80, 0.76, 0.68), rug=0.9, relieve=(70, 0.5))
    punta = S.mat('punta', (0.75, 0.74, 0.72), metal=1, rug=0.22)
    for l, pts in ((-1, [(-0.20, -0.30, 0.17), (-0.26, -0.58, 0.12), (-0.34, -0.80, 0.02), (-0.36, -0.875, -0.20), (-0.30, -0.88, -0.44), (-0.34, -0.885, -0.62)]), (1, [(0.14, -0.30, 0.17), (0.16, -0.56, 0.13), (0.10, -0.80, 0.03), (0.13, -0.87, -0.14), (0.07, -0.88, -0.30), (0.11, -0.885, -0.46)])):
        q = [(cx + a, cy + b, alto + h) for a, b, h in pts]
        c.alambre('cordon', q, 0.030, cordon); e = q[-1]
        S.cilindro('punta', 0.036, 0.17, (e[0], e[1], e[2] - 0.13), punta, bisel=0.01, pasos=32)
    tela = S.mat('etiqueta', (0.86, 0.84, 0.79), rug=0.85, relieve=(80, 0.4))
    S.caja('etiqueta', (0.36, 0.022, 0.25), (cx + 0.56, cy - 0.80, z + 0.86), tela, radio=0.006, giro=(-4, 0, 2))
    c.letrero('M', 0.17, S.mat('tinta', (0.02, 0.02, 0.022), rug=0.8), (cx + 0.56, cy - 0.815, z + 0.86), (86, 0, 2), 0.001)
    # el carrete, con el hilo enrollado y la aguja recargada
    madera = S.mat('madera', (0.46, 0.27, 0.13), rug=0.42, relieve=(3, 0.18, (1, 1, 9)), Coat_Weight=0.3, Coat_Roughness=0.2)
    hilo = S.mat('hilo', (0.016, 0.017, 0.020), rug=0.55, Sheen_Weight=0.4)
    p = c.piel(hilo); N, L = hilo.node_tree.nodes.new, hilo.node_tree.links.new
    o_ = N('ShaderNodeTexWave'); o_.bands_direction = 'Z'; o_.inputs['Scale'].default_value = 16; o_.inputs['Distortion'].default_value = 0.6
    L(N('ShaderNodeTexCoord').outputs['Object'], o_.inputs['Vector']); p.relieve(o_.outputs[0], 0.9, 0.02)
    kx, ky, kz = cx - 0.44, cy - 0.02, alto + 0.13
    S.torno('carrete', c.curva([(0.0001, 0), (0.36, 0.0), (0.40, 0.05), (0.38, 0.12), (0.22, 0.19)], 5) + c.curva([(0.22, 0.83), (0.38, 0.90), (0.40, 0.97), (0.36, 1.02), (0.0001, 1.02)], 5), madera, (kx, ky, kz), 96)
    S.torno('hilo', c.curva([(0.20, 0.17), (0.30, 0.20), (0.335, 0.35), (0.345, 0.51), (0.335, 0.67), (0.30, 0.82), (0.20, 0.85)], 6), hilo, (kx, ky, kz), 96)
    c.alambre('aguja', [(kx + 0.62, ky - 0.36, kz - 0.02), (kx + 0.50, ky - 0.24, kz + 0.42), (kx + 0.37, ky - 0.11, kz + 0.90)], 0.014, punta)
    c.alambre('hebra', [(kx + 0.33, ky - 0.10, kz + 0.60), (kx + 0.60, ky - 0.36, kz + 0.44), (kx + 0.80, ky - 0.44, kz + 0.10), (kx + 0.98, ky - 0.52, kz - 0.02), (kx + 1.18, ky - 0.66, kz - 0.03)], 0.011, S.mat('hebra', (0.02, 0.02, 0.022), rug=0.7))


# ── Skullcat: la lámpara de tres anillos y el gato ──
def skullcat(x, z):
    celular(1, 'ultra', x - 0.84, 0.20, z, 8, '#6f6c68', (1.0, 0.62, 0.30), 24)
    lx, ly = x + 0.86, 0.22
    negro = S.mat('pla-negro', (0.012, 0.012, 0.013), rug=0.42, Coat_Weight=0.25, Coat_Roughness=0.3)
    p = c.piel(negro); N, L = negro.node_tree.nodes.new, negro.node_tree.links.new
    capas = N('ShaderNodeTexWave'); capas.bands_direction = 'Z'; capas.inputs['Scale'].default_value = 14
    L(N('ShaderNodeTexCoord').outputs['Object'], capas.inputs['Vector']); p.relieve(capas.outputs[0], 0.35, 0.01)
    S.torno('pie', c.curva([(0.0001, 0), (0.50, 0.0), (0.54, 0.04), (0.50, 0.30), (0.46, 0.80), (0.42, 0.90), (0.0001, 0.90)], 6), negro, (lx, ly, z), 96)
    # los anillos: impresos en capas, con la luz adentro. De frente brillan más que en la orilla
    luz = bpy.data.materials.new('anillo'); nt = luz.node_tree; N, L, b = nt.nodes.new, nt.links.new, nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0.20, 0.080, 0.022, 1); b.inputs['Roughness'].default_value = 0.40
    # brilla del foquito hacia afuera: blanco cálido en medio, brasa en la orilla
    centro = bpy.data.objects.new('foquito', None); S.s.collection.objects.link(centro); centro.location = (lx, ly, z + 1.74)
    lejos = N('ShaderNodeTexCoord'); lejos.object = centro
    aplana, mide = N('ShaderNodeVectorMath'), N('ShaderNodeVectorMath'); aplana.operation, mide.operation = 'MULTIPLY', 'LENGTH'
    aplana.inputs[1].default_value = (0.92, 0.0, 0.88); L(lejos.outputs['Object'], aplana.inputs[0]); L(aplana.outputs[0], mide.inputs[0])
    ram = N('ShaderNodeValToRGB'); e = ram.color_ramp.elements; ram.color_ramp.interpolation = 'EASE'
    e[0].color, e[1].color, e[1].position = (2.6, 1.55, 0.66, 1), (0.16, 0.020, 0.0015, 1), 1.0
    for p_, q_ in ((0.24, (1.35, 0.60, 0.15)), (0.58, (0.52, 0.135, 0.016))): e.new(p_).color = (*q_, 1)
    L(mide.outputs['Value'], ram.inputs['Fac'])
    co = N('ShaderNodeTexCoord'); a, b2 = N('ShaderNodeTexWave'), N('ShaderNodeTexWave')
    for w, e in ((a, (1, 1, 1.5)), (b2, (1, -1, 1.5))):
        w.bands_direction = 'DIAGONAL'; w.inputs['Scale'].default_value = 7.5; mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = e; L(co.outputs['Object'], mp.inputs['Vector']); L(mp.outputs['Vector'], w.inputs['Vector'])
    mz = N('ShaderNodeMath'); mz.operation = 'MAXIMUM'; L(a.outputs[0], mz.inputs[0]); L(b2.outputs[0], mz.inputs[1])
    bu = N('ShaderNodeBump'); bu.inputs['Strength'].default_value, bu.inputs['Distance'].default_value = 0.75, 0.03; L(mz.outputs[0], bu.inputs['Height']); L(bu.outputs['Normal'], b.inputs['Normal'])
    # la trama también se ve en la luz: la línea de plástico deja pasar menos
    tr = N('ShaderNodeMapRange'); tr.inputs['To Min'].default_value, tr.inputs['To Max'].default_value = 1.0, 0.66; L(mz.outputs[0], tr.inputs['Value'])
    vec = N('ShaderNodeVectorMath'); vec.operation = 'SCALE'; L(ram.outputs['Color'], vec.inputs[0]); L(tr.outputs['Result'], vec.inputs['Scale'])
    L(vec.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 0
    for k in range(3):
        tri = lambda t, q: (0.90 * (1 + 0.075 * math.cos(3 * q + 0.4)) * (0.60 + 0.40 * abs(math.sin(t)) ** 0.62), 0.325 * math.cos(t))
        c.bola('anillo', tri, luz, 144, 48, (lx, ly, z + 1.16 + k * 0.60), (0, 0, 14 * k))
    luces.append(S.foco('lampara', (lx - 0.35, ly - 1.25, z + 1.9), 46, (1.0, 0.52, 0.20), 0.55)); luces[-1].visible_camera = False
    S.encender.append((b, 1.5))
    # el gato: una silueta impresa, sentada, viendo la lámpara
    perfil_ = [(0.30, 0.0), (0.315, 0.045), (0.235, 0.075), (0.205, 0.20), (0.215, 0.36), (0.25, 0.50), (0.285, 0.595), (0.365, 0.625), (0.425, 0.675), (0.405, 0.745), (0.355, 0.80), (0.350, 0.955), (0.265, 0.865), (0.205, 0.868), (0.125, 0.965), (0.100, 0.82), (0.070, 0.72), (0.010, 0.60), (-0.11, 0.47), (-0.225, 0.32), (-0.285, 0.165), (-0.275, 0.045), (-0.22, 0.0)]
    n, liso = len(perfil_), []
    for a in range(n):
        p0, p1, p2, p3 = (perfil_[(a + d) % n] for d in (-1, 0, 1, 2))
        filo = a in (11, 14)  # las puntas de las orejas se quedan picudas
        for q in range(1 if filo else 6):
            t = q / 6; liso.append(tuple(0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t * t + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t ** 3) for d in (0, 1)))
    ps = [c.recorte('gato', liso, 0.15, negro, (0, 0, 0.0), (90, 0, 0), bisel=0.035),
          c.alambre('cola', [(-0.20, 0, 0.055), (-0.40, 0, 0.045), (-0.60, 0, 0.075), (-0.70, 0, 0.22), (-0.62, 0, 0.36), (-0.50, 0, 0.34)], 0.050, negro)]
    o = c.junta('g-gato', ps, (x + 0.10, -0.86, z + 0.01), (0, 0, 10)); o.scale = (1.12, 1.12, 1.12)


# ── Fragante: el perfume que se sirve en frasquitos ──
def fragante(x, z):
    celular(2, 'base16', x + 0.84, 0.20, z, -8, '#e4e5ea', (1.0, 0.34, 0.42), 24)
    vidrio, oro = S.vidrio('vidrio', (0.98, 0.97, 0.97), rug=0.01, ior=1.22), S.mat('oro', (0.90, 0.62, 0.24), metal=1, rug=0.18)
    acabado = S.mat('tapa-negra', (0.010, 0.009, 0.010), rug=0.16, Coat_Weight=0.8, Coat_Roughness=0.05)

    def jugo(n, q, luz=0.0):  # tantito encendido: en un hueco tan chico, el líquido se vería negro
        m = S.vidrio(n, q, rug=0.0, ior=1.12); b = m.node_tree.nodes['Principled BSDF']
        b.inputs['Emission Color'].default_value = (*q, 1); S.encender.append((b, luz)) if luz else None
        return m

    def frasquito(px, py, k, q, lleno, tapa=oro):
        ps = [S.torno('tubo', c.curva([(0.0001, 0.0), (0.20, 0.0), (0.245, 0.035), (0.25, 0.10)], 5) + [(0.25, 1.24)] + c.curva([(0.25, 1.24), (0.235, 1.33), (0.16, 1.39), (0.145, 1.42), (0.145, 1.50)], 5) + [(0.115, 1.50), (0.115, 1.40), (0.205, 1.29), (0.212, 1.22), (0.212, 0.09), (0.19, 0.06), (0.0001, 0.06)], vidrio, (0, 0, 0), 96),
              S.torno('jugo', [(0.0001, 0.066), (0.185, 0.066), (0.2085, 0.095), (0.2085, lleno), (0.200, lleno - 0.012), (0.0001, lleno - 0.012)], q, (0, 0, 0), 96),
              S.cilindro('casquillo', 0.172, 0.24, (0, 0, 1.44), tapa, bisel=0.02), S.cilindro('boton', 0.105, 0.20, (0, 0, 1.66), tapa, bisel=0.03),
              S.cilindro('boquilla', 0.022, 0.03, (0, -0.10, 1.77), acabado, bisel=0.004, giro=(90, 0, 0)), S.cilindro('popote', 0.014, 1.26, (0.02, 0, 0.12), S.mat('popote', (0.9, 0.9, 0.9), rug=0.3, Transmission_Weight=0.6), bisel=0.002, giro=(0, 1.5, 0), pasos=20)]
        o = c.junta('g-frasquito', ps, (px, py, z), (0, 0, r.uniform(-20, 20))); o.scale = (k, k, k)

    # la botella de la que se sirve: facetada, con su tapa negra
    bx, by = x - 1.18, 0.62
    oscuro = S.vidrio('botella', (0.52, 0.035, 0.085), rug=0.02, ior=1.24)
    S.torno('botella', [(0.0001, 0.0), (0.56, 0.0), (0.62, 0.06), (0.62, 1.50), (0.50, 1.66), (0.20, 1.74), (0.20, 1.92), (0.14, 1.92), (0.14, 1.72), (0.44, 1.60), (0.55, 1.46), (0.55, 0.10), (0.0001, 0.10)], oscuro, (bx, by, z), 10, (0, 0, 9)).data.polygons.foreach_set('use_smooth', [False] * 120)
    S.torno('esencia', [(0.0001, 0.11), (0.53, 0.11), (0.53, 1.12), (0.0001, 1.12)], jugo('esencia', (0.62, 0.02, 0.07), 0.10), (bx, by, z), 10, (0, 0, 9))
    S.cilindro('cuello', 0.235, 0.12, (bx, by, z + 1.84), oro, bisel=0.02)
    S.torno('tapon', c.curva([(0.0001, 0.0), (0.27, 0.0), (0.30, 0.05), (0.30, 0.52), (0.26, 0.60), (0.0001, 0.60)], 5), acabado, (bx, by, z + 1.95), 10)
    frasquito(x - 0.42, -0.16, 1.02, jugo('rosa', (1.0, 0.30, 0.36), 0.30), 1.02)
    frasquito(x - 1.02, -0.62, 0.86, jugo('ambar', (1.0, 0.42, 0.05), 0.36), 0.80)
    frasquito(x - 0.36, -0.95, 0.70, jugo('claro', (1.0, 0.78, 0.42), 0.26), 1.10, acabado)


# ── Intensity: el disco de 25 y su mancuerna ──
def intensity(x, z):
    celular(3, 'pro17', x - 0.60, 0.20, z, 8, '#d8622a', (1.0, 0.30, 0.26), 24)
    hule = S.mat('hule-rojo', (0.56, 0.010, 0.014), rug=0.36, relieve=(26, 0.05), Coat_Weight=0.25, Coat_Roughness=0.25)
    acero = S.mat('acero', (0.70, 0.70, 0.72), metal=1, rug=0.24, relieve=(34, 0.05))
    blanco = S.mat('letra', (0.88, 0.86, 0.82), rug=0.45)
    R = 1.32 # se dibuja a este tamaño y luego se encoge
    ps = [S.torno('disco', c.curva([(0.24, -0.15), (0.40, -0.165), (0.52, -0.13), (0.94, -0.115), (1.05, -0.17), (1.22, -0.185), (R, -0.13), (R, 0.0), (R, 0.13), (1.22, 0.185), (1.05, 0.17), (0.94, 0.115), (0.52, 0.13), (0.40, 0.165), (0.24, 0.15)], 6), hule, (0, 0, 0), 160),
          S.torno('aro', c.curva([(0.17, -0.18), (0.25, -0.20), (0.285, -0.17), (0.285, 0.17), (0.25, 0.20), (0.17, 0.18)], 4) + [(0.17, -0.18)], acero, (0, 0, 0), 96)]
    ps += [c.letrero('25', 0.40, blanco, (0, 0.735, 0.118), (0, 0, 0), 0.006), c.letrero('KG', 0.25, blanco, (0, -0.735, 0.118), (0, 0, 0), 0.006)]
    # unas líneas de goma alrededor, como los de verdad
    for a in range(0, 360, 6):
        if min((a + 90) % 180, 180 - (a + 90) % 180) > 34: ps.append(S.caja('diente', (0.030, 0.13, 0.02), (0.735 * math.cos(math.radians(a)), 0.735 * math.sin(math.radians(a)), 0.118), hule, radio=0.006, pasos=2, giro=(0, 0, a - 90)))
    t = 13
    k = 0.90; o = c.junta('g-disco', ps, (x + 0.80, B - 0.42, z + k * (R * math.cos(math.radians(t)) + 0.04)), (90 - t, 0, 0)); o.scale = (k, k, k)
    # la mancuerna, enfrente
    negro = S.mat('hule-negro', (0.016, 0.016, 0.018), rug=0.45, relieve=(30, 0.06), Coat_Weight=0.2)
    ps = []
    for l in (1, -1):
        hexa_ = [(0.40 * math.cos(math.radians(60 * i + 30)), 0.40 * math.sin(math.radians(60 * i + 30))) for i in range(6)]
        ps.append(c.recorte('cabeza', hexa_, 0.52, negro, (0.70 * l, 0, 0), (0, 90, 0), bisel=0.07))
        ps.append(S.cilindro('tapa', 0.19, 0.03, (0.70 * l + (0.245 if l > 0 else -0.275), 0, 0), acero, bisel=0.01, giro=(0, 90, 0)))
    ps.append(S.cilindro('barra', 0.095, 1.02, (-0.51, 0, 0), S.mat('moleteado', (0.70, 0.70, 0.71), metal=1, rug=0.26, relieve=(130, 0.35)), bisel=0.01, giro=(0, 90, 0)))
    c.junta('g-mancuerna', ps, (x + 0.86, -0.72, z + 0.347), (0, 0, -17))


# de qué color es cada hueco: el mismo que su trabajo en src/web/textos.js. El de Intensity, tantito más claro que negro
for i, (pon, color) in enumerate(((alvento, '#d9c8b0'), (skullcat, '#ee6a00'), (fragante, '#d81f4a'), (intensity, '#34363f'))):
    # el naranja se lava con luz blanca, y el vidrio la pide
    pon(*hueco(i, hexa(color), *{'skullcat': ((1.0, 0.76, 0.50), 58), 'fragante': ((1.0, 0.95, 0.90), 104)}.get(pon.__name__, ())))

# ── Lo que cualquiera le pondría encima: una guirnalda de focos y un teléfono sembrado en una lata de chiles ──
p = vivero(S, azar(23), c)
p.guirnalda([(-W / 2 + T / 2 + i * (AN + T), F - 0.05, H - 0.07) for i in range(COL + 1)], cuelga=0.30, por=3, k=1.08)
px = W / 2 - (1.75 if ALTO else 2.1)
tierra = p.lata(px, -0.45, H, g=-9, k=0.92)
p.mata(px, -0.45, tierra, n=19, R=0.50, L=0.72)
fr = lambda k: (0, -1, 0.35 + 0.5 * (1 - k))
lz = -W * 0.02 if not ALTO else -W * 0.20  # hasta dónde llega la rama que va por encima
p.guia([(px - 0.3, -0.7, tierra + 0.05), (px - 0.85, -1.05, tierra - 0.05), (px - 1.25, -1.25, H + 0.42), (px - 2.2, -1.30, H + 0.10), ((px + lz) / 2 - 0.6, -1.18, H + 0.08), (lz + 0.9, -1.36, H + 0.10), (lz, F - 0.14, H + 0.02), (lz - 0.35, F - 0.20, H - 0.62)], fr, L=0.60, cada=0.42)
cae = H - (3.6 if not ALTO else 5.2)
bx = W / 2 - 0.12
p.guia([(px + 0.4, -0.75, tierra + 0.05), (px + 0.95, -1.15, tierra - 0.08), (bx - 0.35, F - 0.10, H + 0.32), (bx, F - 0.24, H - 0.35), (bx + 0.10, F - 0.20, (H + cae) / 2 + 0.3), (bx - 0.06, F - 0.22, cae + 0.4), (bx + 0.04, F - 0.24, cae)], fr, L=0.56, cada=0.40)
p.guia([(px + 0.35, -0.95, tierra + 0.04), (px + 0.72, -1.25, tierra - 0.12), (px + 0.78, F - 0.16, H + 0.20), (px + 0.70, F - 0.26, H - 0.50), (px + 0.56, F - 0.22, H - 1.10)], fr, L=0.50, cada=0.36)

# ── La luz del cuarto: casi nada. Dibuja la orilla del mueble y deja adivinar lo que hay ──
for l in (-1, 1):
    S.luz('halo', (0, B + 0.50, H / 2 + l * (H / 2 - 0.45)), (0, B + 1.2, H / 2 + l * (H / 2 + 0.7)), W * 0.94, 260, (1.0, 0.62, 0.30), alto=0.4)
    S.luz('halo', (l * (W / 2 - 0.45), B + 0.50, H / 2), (l * (W / 2 + 0.7), B + 1.2, H / 2), 0.4, 105, (1.0, 0.62, 0.30), alto=H * 0.94)
S.luz('contra', (-W * 0.9, -6, H + 6), (0, 0, H * 0.5), 4, 520, (1.0, 0.86, 0.72), alto=3)
S.luz('lado', (W * 1.0, -9, H * 0.9), (0, 0, H * 0.45), 5, 260, (1.0, 0.74, 0.52))
# el teléfono tiene su propia luz, calientita, como de ventana
S.luz('ventana', (px - 5.5, -7.5, H + 6.5), (px, -0.8, H + 0.8), 2.0, 62, (1.0, 0.90, 0.74), abre=34)
luces.append(S.luz('ventana', (px - 4.5, -8.5, H + 5.0), (px - 0.4, -0.8, H + 0.7), 1.8, 92, (1.0, 0.82, 0.56), abre=30))
S.luz('frente', (0, -26, H * 0.7), (0, 0, H * 0.5), 10, 300, (0.86, 0.88, 1.0))

S.camara((0, -36 if not ALTO else -32, H / 2 + 1.2), (0, 0, H / 2), lente=70, enfoque=(0, -0.6, H / 2), f=11)
frente = [(-W / 2, F, H), (W / 2, F, H), (W / 2, F, 0), (-W / 2, F, 0)]
S.encaja(frente, (0.08, 0.205, 0.92, 0.800) if ALTO else (0.10, 0.300, 0.90, 0.815))
y0 = -S.cam.location.y
S.rango, S.fino = (y0 + F - 0.1, y0 + B + 1.3), 2


def prende(si):
    for o in luces: o.hide_render = not si
    for o in tiras: o.data.materials[0] = led_si if si else led_no
    for b, f in S.encender: b.inputs['Emission Strength'].default_value = f if si else 0.0


prende(False)
if '--prendida' not in sys.argv:
    S.foto('apagada')
if not PROF:
    prende(True)
    S.foto('prendida')
q = lambda p: [round(v / d, 5) for v, d in zip(S.px(p), (S.W, S.H))]
S.guarda(huecos=[[*q(h[0]), *q(h[2])] for h in huecos], mueble=[*q(frente[0]), *q(frente[2])], cenefa=round((S.px((0, F, piso(0) - T))[1] - S.px((0, F, piso(0) - T - CE))[1]) / -S.H, 5))

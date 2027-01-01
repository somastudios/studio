"""Póster 2, «Asómate»: el local que están arreglando, con los vidrios tapados de periódico y un hoyito con luz.

La cámara está en la banqueta, de noche. La luz sale de adentro. 1 unidad = 10 cm.
"""
import math
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('SOMA_3D', os.path.join(AQUI, 'sale'))
sys.path.insert(0, os.path.join(AQUI, '..', '3d'))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Vector

import base
from papel import BLANCO, GALLETA, HOJAS, campo, hoyo, imagen, lineal, malla, mascara, papel, planeta

base.ESCALA = float(sys.argv[1]) if len(sys.argv) > 1 else 0.3
MU = int(sys.argv[2]) if len(sys.argv) > 2 else 20
SALE = sys.argv[3] if len(sys.argv) > 3 else 'poster2'
H = lambda n: os.path.join(HOJAS, f'hoja-{n}.png')
AZUL = lineal(28, 104, 255)
S = base.Set('poster2', 1170, 2532, MU, fondo=(0.05, 0.07, 0.14), luz_fondo=0.12, look='AgX - Medium High Contrast')
r = np.random.default_rng(6)
col = S.s.collection
# el vidrio: de -6.6 a 6.6, y de 2.6 a 24 de alto
X0, X1, Z0, Z1 = -6.6, 6.6, 3.2, 31
cx, cz, rx, rz = 0.55, 15.6, 3.35, 3.55
f = hoyo('hoyo2', 1700, 2800, 33, ((cx - X0) / (X1 - X0), (Z1 - cz) / (Z1 - Z0)), (rx / (X1 - X0), rz / (Z1 - Z0)), 10, 0.34, 0.085)
HM = (f, X0, Z0, X1, Z1)

# ── las hojas: pliegos grandes, encimados, pegados por adentro ──
h_, w_ = 6.1, 4.5
plan = [  # columna, renglón, hoja, giro
    (-4.7, 27.6, 'i4', -1.4), (-0.6, 27.9, 'i2', 1.0), (3.6, 27.5, 'i3', -1.1), (6.9, 27.8, 'c2', 1.3),
    (-4.9, 22.3, 'i1', 1.2), (-0.9, 22.6, 'p3', -1.6), (3.3, 22.2, 'c1', 1.9), (6.3, 22.5, 'i2', -1),
    (-4.6, 16.9, 'p1', -2.2), (-0.5, 17.2, 'i3', 0.9), (3.5, 16.7, 'i4', -1.5), (6.7, 17.1, 'p4', 1.2),
    (-5.1, 11.6, 'c2', 1.4), (-1.3, 11.4, 'p4', -0.8), (2.8, 11.7, 'i1', 2.1), (6.4, 11.3, 'i2', -1.2),
    (-4.4, 6.3, 'i4', -1.1), (-0.3, 6.1, 'i2', 1.6), (3.7, 6.4, 'p2', -2.4), (7.0, 6.0, 'c1', 1),
    (-5.2, 1.6, 'i3', 0.8), (-1.2, 1.4, 'c1', -1.2), (2.9, 1.7, 'i1', 1.1), (6.6, 1.3, 'i4', -0.8),
]
orden = list(range(len(plan)))
r.shuffle(orden)
for k, q in enumerate(orden):
    x, z, n, g = plan[q]
    g = math.radians(g)
    fi, co = 30, 22
    u, v = np.meshgrid(np.linspace(-w_ / 2, w_ / 2, co), np.linspace(h_ / 2, -h_ / 2, fi))
    y = 0.05 + 0.012 * k + 0.09 * (campo(fi, co, r, 3, 2) + 0.8)
    P = np.dstack([x + u * math.cos(g) - v * math.sin(g), y, z + u * math.sin(g) + v * math.cos(g)])
    m = papel(f'h{k}', H(n), masc=mascara(f'p2-{k}', w_, h_, 300 + k, (0.25, 0.08, 0.3, 0.08), 0.5, 0.012, 800), atras=H(plan[(q + 7) % len(plan)][2]), pasa=0.56, hoyo_mundo=HM, tono=r.uniform(0.94, 1.03), arruga=0.34, gasta=0.3)
    malla(f'h{k}', P, m, col)

# las lengüetas: lo que se rasgó sigue colgando de la orilla
ang = [(-108, 2.9, 3.4, 1.25), (-58, 2.2, 2.5, 1.0), (176, 2.2, 2.2, 1.0), (14, 2.0, 2.1, 0.9)]
for k, (a, an, la, cu) in enumerate(ang):
    a = math.radians(a)
    bx, bz = cx + math.cos(a) * rx * 1.02, cz + math.sin(a) * rz * 1.02
    fi, co = 26, 16
    t = np.linspace(0, 1, fi)[:, None]
    s = np.linspace(-0.5, 0.5, co)[None]
    ancho = an * (1 - 0.72 * t ** 1.3)
    # sale de la orilla hacia afuera del vidrio (hacia la calle) y cae doblada
    fuera = np.array([math.cos(a), math.sin(a)])
    lado = np.array([-math.sin(a), math.cos(a)])
    giro = t * cu * 2.2
    largo = la * np.cumsum(np.cos(giro), 0) / fi
    alza = la * np.cumsum(np.sin(giro), 0) / fi
    X = bx + fuera[0] * largo + lado[0] * s * ancho
    Z = bz + fuera[1] * largo + lado[1] * s * ancho - 0.28 * alza
    Y = -0.03 - alza - 0.10 * np.sin(s * 5 + k) * t
    m = papel(f'l{k}', H(['i3', 'i1', 'c2', 'i4', 'c1', 'i2'][k]), (0.15 * k % 0.6, 0.3, 0.15 * k % 0.6 + 0.3, 0.3 + 0.3 * la / an * 0.74), mascara(f'p2l-{k}', an, la, 400 + k, (0.2, 1, 1.0, 1), 1.2, 0.08, 500), atras=H('p3'), pasa=0.42, arruga=0.3)
    malla(f'l{k}', np.dstack([X * np.ones_like(s), Y * np.ones_like(s), Z * np.ones_like(s)]), m, col)

# diurex viejo en las juntas
dx = S.mat('diurex', (0.78, 0.60, 0.30), rug=0.22, Alpha=0.42)
for x, z, g, l in ((-2.6, 20.2, 84, 1.5), (1.3, 19.9, 2, 1.7), (-2.9, 9.3, -6, 1.8), (1.2, 8.8, 88, 1.4), (4.9, 9.2, 4, 1.6), (4.8, 19.6, 92, 1.5)):
    S.caja(f'dx{x}', (l, 0.006, 0.42), (x, 0.03, z), dx, radio=0.003, pasos=1, giro=(0, g, 0))

# la escalera de quien está arreglando: no se ve, se ve su sombra en el papel
esc = S.mat('escalera', (0.5, 0.5, 0.5), rug=0.6)
def palo(a, b, g=0.17):
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cylinder_add(radius=g, depth=d.length, location=(a + b) / 2, rotation=d.to_track_quat('Z', 'Y').to_euler(), vertices=10)
    bpy.context.object.data.materials.append(esc)
ex, ey = 4.5, 1.1
for lado in (-1, 1):
    palo((ex - 1.5 + lado * 0.95, ey, 2.4), (ex - 0.2 + lado * 0.62, ey + 0.2, 13.6))
    palo((ex + 1.7 + lado * 0.95, ey + 1.6, 2.4), (ex + 0.1 + lado * 0.62, ey + 0.3, 13.6), 0.12)
for i in range(7):
    t = (i + 0.7) / 7.4
    x, z = ex - 1.5 + 1.3 * t, 2.4 + 11.2 * t
    palo((x - 0.95 + 0.3 * t, ey, z), (x + 0.95 - 0.3 * t, ey, z), 0.13)

# el letrero, a mano, pegado por fuera
let = S.mat('letrero', (0.9, 0.9, 0.9), rug=0.7)
S.textura(let, os.path.join(HOJAS, 'letrero.png'))
fi, co = 14, 20
u, v = np.meshgrid(np.linspace(-2.25, 2.25, co), np.linspace(1.54, -1.54, fi))
a = math.radians(-4)
malla('letrero', np.dstack([-3.75 + u * math.cos(a) - v * math.sin(a), -0.16 - 0.10 * (campo(fi, co, r) + 1), 6.55 + u * math.sin(a) + v * math.cos(a)]), let, col)
for x, z, g in ((-5.75, 8.1, 40), (-1.75, 7.85, -46)):
    S.caja(f'dl{x}', (1.25, 0.006, 0.40), (x, -0.36, z), dx, radio=0.003, pasos=1, giro=(0, g, 0))

# el vidrio, con lo poquito que refleja de la calle
vid = bpy.data.materials.new('vidrio')
nt = vid.node_tree
gl, tr, mx = nt.nodes.new('ShaderNodeBsdfGlossy'), nt.nodes.new('ShaderNodeBsdfTransparent'), nt.nodes.new('ShaderNodeMixShader')
gl.inputs['Roughness'].default_value = 0.03
fr = nt.nodes.new('ShaderNodeFresnel')
fr.inputs[0].default_value = 1.45
nt.links.new(fr.outputs[0], mx.inputs[0])
nt.links.new(tr.outputs[0], mx.inputs[1])
nt.links.new(gl.outputs[0], mx.inputs[2])
nt.links.new(mx.outputs[0], nt.nodes['Material Output'].inputs['Surface'])

# ── el marco de aluminio y la pared roja de dos tonos ──
alu = S.mat('aluminio', (0.10, 0.10, 0.11), metal=1, rug=0.42, relieve=(8, 0.05))
S.caja('marco-i', (0.55, 0.7, 30), (X0 - 0.05, -0.25, 15), alu, radio=0.05)
S.caja('marco-d', (0.55, 0.7, 30), (X1 + 0.05, -0.25, 15), alu, radio=0.05)
S.caja('marco-b', (14, 0.8, 0.6), (0, -0.3, Z0 - 0.05), alu, radio=0.05)
rojo = S.mat('rojo', lineal(214, 30, 24), rug=0.62, relieve=(2.2, 0.30))
S.manchas(rojo, lineal(150, 18, 14), 0.5, 0.45, 0.8)
S.caja('pared', (30, 1, 20), (0, -0.15, Z0 - 10.25), rojo, radio=0.02)
S.caja('friso', (30, 1.5, 8), (0, -0.35, 27.85), rojo, radio=0.03)
S.caja('marco-t', (14, 0.8, 0.5), (0, -0.45, 23.75), alu, radio=0.05)
S.caja('pared-i', (8, 1, 50), (X0 - 4.3, 0.1, 10), rojo, radio=0.02)
S.caja('pared-d', (8, 1, 50), (X1 + 4.3, 0.1, 10), rojo, radio=0.02)

# por dentro la fachada es blanca: si no, el rojo rebota y todo sale rosa
zo = S.mat('zoclo', (0.84, 0.89, 0.97), rug=0.9)
S.caja('zoclo', (30, 0.2, 9), (0, 0.75, Z0 - 4.2), zo, radio=0.01)
for x in (-11.9, 11.9):
    S.caja(f'zoclo{x}', (9.6, 0.2, 46), (x, 0.95, 12), zo, radio=0.01)
S.caja('zoclo-t', (30, 0.2, 9), (0, 0.95, 29), zo, radio=0.01)

# ── adentro: un local nuevo, con su luz ──
muro = S.mat('muro', (0.78, 0.83, 0.92), rug=0.9)
S.caja('fondo', (40, 0.4, 44), (0, 20, 14), muro)
S.caja('suelo', (40, 24, 0.4), (0, 12.9, 1), S.mat('suelo', (0.62, 0.66, 0.74), rug=0.35))
mad = S.mat('madera', (0.74, 0.56, 0.38), rug=0.5, relieve=(5, 0.1, (1, 1, 12)))
S.caja('barra', (16, 3.4, 8.2), (2.5, 9.5, 5.0), S.mat('barra', (0.93, 0.94, 0.96), rug=0.35), radio=0.12)
S.caja('cubierta', (16.6, 4.0, 0.5), (2.5, 9.4, 9.3), mad, radio=0.08)
TINTES = [(0.93, 0.92, 0.89), (0.80, 0.07, 0.05), (0.93, 0.92, 0.89), (0.90, 0.62, 0.16), (0.10, 0.11, 0.14), (0.86, 0.78, 0.64), (0.93, 0.92, 0.89), (0.16, 0.36, 0.30)]
tintes = [S.mat(f'tinte{i}', c, rug=0.5) for i, c in enumerate(TINTES)]
hoja_ = S.mat('planta', (0.05, 0.24, 0.07), rug=0.55)
for i in range(4):
    S.caja(f'rep{i}', (24, 2.2, 0.28), (0, 18.6, 11.5 + i * 3.6), mad, radio=0.05)
    x, k = -9.8, i * 3
    while x < 10:
        k += 1
        z0, t = 11.64 + i * 3.6, r.uniform()
        if t < 0.42:  # cuadernos parados, parejitos
            for q in range(int(r.integers(4, 8))):
                S.caja(f'l{i}{x:.2f}', (0.20, 1.3, 1.95 + 0.06 * (q % 2)), (x + 0.1, 18.3, z0 + 1.0), tintes[(k + q) % 8], radio=0.02, pasos=1)
                x += 0.225
        elif t < 0.66:  # botes
            a_ = r.uniform(0.38, 0.55)
            S.cilindro(f'b{i}{x:.2f}', a_, r.uniform(1.1, 1.9), (x + a_, 18.1, z0 + 0.75), tintes[k % 8])
            x += a_ * 2
        elif t < 0.90:  # cajas
            w, h = r.uniform(1.1, 1.8), r.uniform(0.8, 1.7)
            S.caja(f'c{i}{x:.2f}', (w, 1.3, h), (x + w / 2, 18.2, z0 + h / 2), tintes[k % 8], radio=0.05)
            x += w
        else:  # una plantita
            S.cilindro(f'm{i}{x:.2f}', 0.36, 0.7, (x + 0.5, 18.0, z0 + 0.35), tintes[5])
            for q in range(13):
                an, la = q * 2.4, 0.5 + 0.5 * r.uniform()
                bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(x + 0.5 + math.cos(an) * 0.32, 18.0 + math.sin(an) * 0.3, z0 + 0.95 + la * 0.5), scale=(0.16, 0.05, la), rotation=(math.sin(an) * -0.5, math.cos(an) * 0.6, an), segments=12, ring_count=8)
                bpy.context.object.data.materials.append(hoja_)
            x += 1.1
        x += r.uniform(0.18, 0.6)
# el planeta: la lámpara del local
pl = planeta(S, 1.62, (-0.75, 6.6, 16.9), 0.55, (0.35, 0.25, 0.9), azul=(3, 30, 205), orilla=(86, 150, 255))
S.cilindro('cable', 0.03, 16, (-0.75, 6.6, 26.4), S.mat('cable', (0.02, 0.02, 0.02)))
# el celular en el mostrador, con la caja cuadrada
if os.path.exists(os.path.join(HOJAS, 'pantalla-caja.png')):
    S.caja('cel', (2.5, 0.24, 5.2), (1.95, 8.0, 12.15), S.mat('cel', (0.02, 0.02, 0.025), metal=0.6, rug=0.3), radio=0.11, giro=(-8, 0, -6))
    o = bpy.data.objects['cel']
    bpy.ops.mesh.primitive_plane_add(size=1)
    p = bpy.context.object
    p.scale = (2.32, 5.02, 1)
    p.rotation_euler = (math.radians(90 - 8), 0, math.radians(-6))
    p.location = o.location + Vector((-0.0135, -0.1285, -0.018))
    q = bpy.data.materials.new('pantalla')
    nt = q.node_tree
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = imagen(os.path.join(HOJAS, 'pantalla-caja.png'))
    nt.links.new(t.outputs[0], nt.nodes['Principled BSDF'].inputs['Emission Color'])
    nt.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.15
    nt.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0, 0, 0, 1)
    p.data.materials.append(q)

# adentro: un reflector de obra, chico, para que la escalera haga sombra; y la luz pareja de los anaqueles
S.luz('obra', (3.6, 12.5, 21.0), (-1.2, 0, 10.5), 1.5, 15500, (1, 0.91, 0.77))
S.luz('techo', (0, 11.5, 26), (0, 18.6, 13), 12, 1650, (1, 0.97, 0.92))
S.foco('azul', (-0.75, 4.0, 15.6), 300, lineal(90, 150, 255), 1.0)
# la calle: el farol nada más le pega a la pared
S.luz('friso', (-3, -12, 31), (0, 0, 25.5), 4, 190, (1, 0.80, 0.60), abre=70)
S.luz('farol', (-4, -15, 11), (-0.5, 0, -1.4), 4, 620, (1, 0.80, 0.60), abre=70)
S.luz('al-letrero', (-7, -14, 13), (-3.75, 0, 6.5), 1.6, 130, (1, 0.90, 0.78), abre=26)
S.luz('calle', (12, -26, 12), (0, 0, 10), 12, 420, (0.55, 0.66, 1))

S.camara((0.0, -47, 11.45), (0, 0, 11.45), 57.5)
S.dir = os.environ['SOMA_3D']
S.foto(SALE)

"""Póster 1, «Arráncalo»: NO CUADRA con letras de ocho periódicos sobre rojo, el NO ya rasgado y abajo el «ya».

Todo son hojas de verdad puestas en una mesa roja y vistas desde arriba. 1 unidad = 100 px del póster (1170 x 2532).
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
from PIL import Image

import base
import papel as P_
from papel import BLANCO, GALLETA, HOJAS, MASC, campo, imagen, lineal, malla, mascara, papel, ruido1

base.ESCALA = float(sys.argv[1]) if len(sys.argv) > 1 else 0.3
MU = int(sys.argv[2]) if len(sys.argv) > 2 else 20
SALE = sys.argv[3] if len(sys.argv) > 3 else 'poster1'
AZUL = lineal(28, 104, 255)
S = base.Set('poster1', 1170, 2532, MU, fondo=(1, 0.975, 0.95), luz_fondo=0.42)
S.s.view_settings.view_transform, S.s.view_settings.look = 'Standard', 'None'
S.s.cycles.max_bounces = 4
r = np.random.default_rng(12)
col = S.s.collection
W, H = 11.7, 25.32


def rota(nombre, w, h, semilla, corte, parte, mordida, desgarre=0.34, orilla=0.05, lado=1300):
    """Una hoja rasgada de lado a lado. `corte`: por dónde pasa (fracción de alto en la orilla izquierda y en la derecha)."""
    f = mascara(nombre, w, h, semilla, mordida, 1, orilla, lado)
    a = np.asarray(Image.open(f), np.float32) / 255
    HH, WW = a.shape[:2]
    q = np.random.default_rng(semilla + 500)
    y, x = np.mgrid[0:HH, 0:WW].astype(np.float32)
    px = HH / h
    # el rasgón: grande y quebrado, con sus mordidas chiquitas encima
    linea = (np.linspace(corte[0], corte[1], WW) * HH + ruido1(WW, q, 3, 3, 0.55) * desgarre * 1.25 * px + ruido1(WW, q, 6, 16, 0.9) * desgarre * 0.34 * px)
    pela = (np.clip(ruido1(WW, q, 5, 5, 0.75) * 0.8 + 0.72, 0.30, None)) * 0.25 * px
    fino = np.asarray(Image.fromarray((q.uniform(0, 1, (HH // 2 + 1, WW // 2 + 1)) * 255).astype(np.uint8)).resize((WW, HH), Image.BILINEAR), np.float32) / 255 - 0.5
    d = (linea[None] - y) if parte == 'arriba' else (y - linea[None])
    a[..., 0] *= np.clip((d + fino * 4) * 0.8 + 0.5, 0, 1)
    a[..., 1] *= np.clip((d - (pela if parte == 'arriba' else pela * 0.22)[None] + fino * 6) * 0.55 + 0.5, 0, 1)
    Image.fromarray((a * 255).astype(np.uint8)).save(f)
    return f


def pon(nombre, tex, w, h, x, y, z, gira=0, masc=None, mord=(0.8, 0.3, 0.9, 0.3), onda=0.05, sube=None, sem=1, mat=None, orilla=0.035, tono=1.0, caja=(0, 0, 1, 1), atras=None, res=34):
    """`x`, `y`: el centro, en unidades del póster desde arriba a la izquierda. `sube(u, v)`: cuánto se despega, 0..1 en cada eje."""
    masc = masc or mascara('p1-' + nombre, w, h, sem, mord, 1, orilla, 900)
    fi, co = max(8, int(res * h / max(w, h))), max(8, int(res * w / max(w, h)))
    u, v = np.meshgrid(np.linspace(0, 1, co), np.linspace(0, 1, fi))
    a = math.radians(gira)
    X, Y = (u - 0.5) * w, (0.5 - v) * h
    Z = z + onda * (campo(fi, co, np.random.default_rng(sem)) + 0.6)
    # las orillas siempre se levantan tantito
    filo = np.clip(1 - np.minimum.reduce([u, 1 - u, v, 1 - v]) / 0.09, 0, 1) ** 2
    Z += filo * 0.05 * (1 + campo(fi, co, np.random.default_rng(sem + 1), 2, 3))
    if sube:
        dx, dy, dz = sube(u, v)
        X, Y, Z = X + dx, Y + dy, Z + dz
    M = np.dstack([x - W / 2 + X * math.cos(a) - Y * math.sin(a), H / 2 - y + X * math.sin(a) + Y * math.cos(a), Z])
    m = mat or papel('m-' + nombre, os.path.join(HOJAS, tex), caja, masc, atras=atras or os.path.join(HOJAS, 'hoja-i3.png'), pasa=0.0, tono=tono, arruga=0.16, detras=0.05, ruido=0.9, gasta=0.8)
    return malla(nombre, M, m, col)


# ── la mesa: rojo parejo ──
rojo = S.mat('rojo', lineal(222, 32, 26), rug=0.9, relieve=(1.1, 0.05))
rojo.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.12
S.caja('mesa', (40, 50, 1), (0, 0, -0.5), rojo, radio=0.01, pasos=1)


# ── la hoja de abajo, en blanco, con el «ya» escrito a mano ──
def tinta_de(nombre, ruta, masc, caja):
    m = papel(nombre, os.path.join(HOJAS, 'blanco.png'), (0, 0, 1, 1), masc, atras=os.path.join(HOJAS, 'hoja-i2.png'), pasa=0, tono=1.05, arruga=0.2, detras=0.035, ruido=0.7)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    era = b.inputs['Base Color'].links[0].from_socket
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = imagen(ruta)
    t.extension = 'EXTEND'
    mp = nt.nodes.new('ShaderNodeMapping')
    x0, y0, x1, y1 = caja
    mp.inputs['Location'].default_value, mp.inputs['Scale'].default_value = (x0, 1 - y1, 0), (x1 - x0, y1 - y0, 1)
    nt.links.new(nt.nodes.new('ShaderNodeTexCoord').outputs['UV'], mp.inputs[0])
    nt.links.new(mp.outputs[0], t.inputs[0])
    inv = nt.nodes.new('ShaderNodeInvert')
    nt.links.new(t.outputs[0], inv.inputs['Color'])
    mx = nt.nodes.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    nt.links.new(inv.outputs[0], mx.inputs[0])
    # donde hay tinta no cuenta el papel: así el azul sale vivo
    nt.links.new(era, mx.inputs[6])
    mx.inputs[7].default_value = (*AZUL, 1)
    nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    return m


bw, bh = 10.7, 12.8
mb = mascara('p1-base', bw, bh, 77, (0.5, 0.35, 1.0, 0.4), 1, 0.03, 1300)
# «ya» vive en una lámina de 1500 x 1100: aquí se dice en dónde cae de la hoja
esc = 1500 / 10.9  # pixeles de la lámina por unidad
vx, vy = -0.35, -6.05  # esquina de la hoja en la lámina, en unidades
caja_ya = (vx * esc / 1500, vy * esc / 1100, (vx + bw) * esc / 1500, (vy + bh) * esc / 1100)
pon('base', '', bw, bh, 5.75, 9.7, 0.03, -1.2, mb, sem=5, onda=0.04, mat=tinta_de('ya', os.path.join(HOJAS, 'rec-ya2.png'), mb, caja_ya))


# ── el NO, rasgado: lo de arriba sigue pegado y se levanta por la orilla ──
def jala(cuanto, desde, lado=0.0):
    """La orilla de abajo se despega y se enrosca hacia quien la jala."""
    def f(u, v):
        k = np.clip((v - desde) / (1 - desde), 0, 1)
        onda = 0.75 + 0.35 * np.sin(u * 7.1 + 0.8) + 0.18 * np.sin(u * 17 + 2)
        kk = k ** 1.9 * onda * (1 + lado * (u - 0.5))
        return 0 * u, kk * cuanto * 0.10, kk * cuanto
    return f


nw, nh, ow, oh = 6.35, 10.6, 7.1, 10.9
mn = rota('p1-N', nw, nh, 24, (0.565, 0.60), 'arriba', (0.7, 0.25, 0, 0.3), 0.30)
mo = rota('p1-O', ow, oh, 34, (0.63, 0.575), 'arriba', (0.8, 0.3, 0, 0.25))
pon('N', 'rec-N.png', nw, nh, 3.12, 7.95, 0.16, 3.2, mn, sem=21, onda=0.05, sube=jala(2.4, 0.30, -0.6), res=60, tono=0.97)
pon('O', 'rec-O.png', ow, oh, 8.15, 7.7, 0.34, -2.6, mo, sem=34, onda=0.05, sube=jala(2.1, 0.34, 0.5), res=60, tono=1.04)

# el pedazo que ya se arrancó, cayéndose por la orilla
ms = rota('p1-O2', ow, oh, 34, (0.63, 0.575), 'abajo', (0, 0.3, 0.9, 0.3))


def cae(u, v):
    k = (u - 0.35)
    return 0 * u, 0 * u, 0.9 + 1.5 * k ** 2 + 0.35 * np.sin(v * 5)


pon('O2', 'rec-O.png', ow, oh, 10.0, 12.15, 0.9, 72, ms, sem=34, onda=0.1, sube=cae, res=60, tono=1.04)

# ── el punto: confeti de perforadora, lo único azul ──
ba = S.mat('punto', AZUL, rug=0.75)
S.cilindro('punto', 0.37, 0.05, (8.08 - W / 2, H / 2 - 7.05, 0.66), ba, bisel=0.012, giro=(5, -4, 0))

# ── CUADRA ──
L = [('C', 2.65, 5.5, 1.10, 17.55, 3.5, 1.00), ('U', 2.8, 5.4, 3.10, 17.85, -2.5, 1), ('A', 2.65, 5.7, 4.95, 17.4, 1.8, 0.95), ('D', 2.7, 5.3, 6.85, 17.9, -3.2, 1.05), ('R', 2.8, 5.6, 8.75, 17.5, 2.4, 1), ('A2', 2.8, 5.5, 10.68, 17.85, -1.6, 0.99)]
for i, (n, w, h, x, y, g, t) in enumerate(L):
    pon(n, f'rec-{n}.png', w, h, x, y, 0.42 + [0.0, 0.2, 0.06, 0.26, 0.1, 0.3][i], g, sem=61 + i * 7, mord=[(0.9, 0.25, 0.9, 0.2), (0.2, 0, 1, 0.3), (1, 0.3, 0.7, 0.2), (0, 0.2, 1.0, 0.2), (0.9, 0.2, 0.3, 0), (0.8, 0.2, 1, 0.25)][i], tono=t, orilla=0.055)

# ── las monedas, recortadas con tijera ──
a, b = Image.open(os.path.join(HOJAS, 'rec-monedas.png')).size
w = 7.3
pon('mon', 'rec-monedas.png', w, w * b / a, 8.95, 22.55, 0.9, 6, os.path.join(HOJAS, 'rec-monedas-m.png'), sem=3, onda=0.07, tono=1.03)

# la luz: una sola, de arriba a la izquierda
S.sol('sol', 48, 2.35, (1, 0.975, 0.95), 0, 2.2)
o = bpy.data.objects['sol']
from mathutils import Vector
o.rotation_euler = Vector((0.62, -0.72, -1.15)).to_track_quat('-Z', 'Y').to_euler()

S.camara((0, 0, 60), (0, 0, 0), 50)
S.cam.rotation_euler = (0, 0, 0)
S.cam.data.type = 'ORTHO'
S.cam.data.ortho_scale = H
S.dir = os.environ['SOMA_3D']
S.foto(SALE)

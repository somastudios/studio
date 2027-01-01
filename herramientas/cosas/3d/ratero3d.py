"""«El ratero»: el gato trae los 300. Cuatro tomas a 24 cuadros. ratero3d.py <escala> <muestras> <salida> f1,f2,…
Deja por cuadro sus capas (con la posición de la tela de cada billete, para ponerle el grabado después) y sus datos."""
import json
import math
import os
import sys

R = os.path.dirname(os.path.abspath(__file__)) + os.sep
os.environ.setdefault('SOMA_3D', R + 'ratero')
os.environ.setdefault('PELOS', '300')
sys.path.insert(0, R)
ARG = sys.argv[:]
sys.argv = ['gag5.py', 'gato', ARG[1], ARG[2], 'x', '0']
src = open(R + 'gag5.py').read()
g = {'__name__': '__main__', '__file__': R + 'gag5.py'}
exec(compile(src[:src.index("if os.environ.get('PEDAZO'):")], R + 'gag5.py', 'exec'), g)
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

import ratero_tiempo as RT
from papel import lineal, malla

S, Z, GATO, G, col, lamina = g['S'], g['Z'], g['GATO'], g['G'], g['col'], g['lamina']
SALE = ARG[3]
TT = {k: f() for k, f in RT.TOMA.items()}
LB, WB, KG, OG = 2.97, 1.463, GATO.E.scale.x, Vector(GATO.E.location)
gris = S.mat('billete-gris', (0.80, 0.80, 0.80), rug=0.6)
for b in GATO.bill:
    b[0].hide_render = True
NL, NW = 46, 13
BIL = [malla(f'billete{k}', np.zeros((NL, NW, 3)) + np.arange(NL)[:, None, None] * 0.01, gris, col) for k in range(3)]


def pon_malla(o, P):
    o.data.vertices.foreach_set('co', P.astype(np.float32).ravel())
    o.data.update()
    o.hide_render = False


def colgado(k, x, fuera, arruga, gira, curva):
    """El billete que asoma de la repisa: dobla en la orilla, cuelga, y si lo empujan por abajo se arquea. En medidas del gato."""
    l, c = np.linspace(0, LB, NL), np.linspace(-WB / 2, WB / 2, NW)
    e, r = l - (LB - fuera), 0.10
    s = np.maximum(0, e - r * math.pi / 2)
    a = np.clip(e / r, 0, math.pi / 2)
    lo = max(fuera - r * math.pi / 2, 1e-3)
    th = curva * s / 1.8 + math.atan(2 * math.sqrt(max(arruga, 0))) * np.cos(math.pi * np.clip(s / lo, 0, 1))
    ds = np.r_[0, np.diff(s)]
    y = np.where(e < 0, -e, 0) - 0.10 - 0.014 * k - r * np.sin(a) - np.cumsum(np.sin(th) * ds)
    z = -r * (1 - np.cos(a)) - np.cumsum(np.cos(th) * ds)
    t = math.radians(gira)
    C, Y = np.meshgrid(c, y)
    _, D = np.meshgrid(c, -z)
    w = np.clip(D * 3, 0, 1)
    X = x + C * math.cos(t) + D * math.sin(t)
    Zz = 0.05 - D * math.cos(t) + C * math.sin(t) * w
    Y = Y - 0.045 * np.cos(C * 2.3) * np.clip(D, 0, 1)
    return np.dstack([X, Y, Zz]) * KG + np.array(OG)


def suelto(cen, giro, cabeceo, vuelta, curva, torcido, k=1.35, onda=0.0, fase=0.0):
    """El papel en el aire: se dobla parejo a lo largo (no se estira), y se tuerce. `curva` en vueltas de radián por hoja."""
    L, w = LB * KG * k, WB * KG * k
    l = np.linspace(-0.5, 0.5, NL)
    th = curva * l * 1.6 + onda * np.sin(l * 9 + fase)
    dl = L / (NL - 1)
    v, n = np.cumsum(np.cos(th)) * dl, np.cumsum(np.sin(th)) * dl
    v, n = v - v.mean(), n - n.mean()
    c = np.linspace(-w / 2, w / 2, NW)
    tu = np.radians(torcido) * l
    P = np.zeros((NL, NW, 3))
    P[..., 0] = c[None] * np.cos(tu)[:, None]
    P[..., 1] = -n[:, None] + c[None] * np.sin(tu)[:, None]
    P[..., 2] = -v[:, None]
    M = np.array((Matrix.Rotation(math.radians(-giro), 3, 'Y') @ Matrix.Rotation(math.radians(cabeceo), 3, 'X') @ Matrix.Rotation(math.radians(vuelta), 3, 'Z')))
    return P @ M.T + np.array(cen)


def mezcla(P, Q, t):
    return P * (1 - t) + Q * t


# ── las cámaras ──
S.camara((-1.35, -22, 5.5), (-1.80, 3, 4.70), 222)
CA = S.cam
S.camara((-1.35, -22, 4.9), (-1.62, 1.5, 3.66), 172)
CB = S.cam
CB0 = CB.location.copy()
RB = CB.rotation_euler.copy()

# ── la toma a contraluz: otro rincón, lejos ──
XC = 60.0
antes = set(bpy.data.objects)
S.camara((XC, -30, 0), (XC, 0, 0), 205)
CC = S.cam
muro = malla('muro-c', np.array([[(XC - 9, 9, 8), (XC + 9, 9, 8)], [(XC - 9, 9, -8), (XC + 9, 9, -8)]], float), G.pap('i2', (0.0, 0.1, 0.55, 0.65), tono=1.0, color=lineal(150, 74, 58), clara=0.2), col)
LAM = Vector((XC + 0.50, 4.5, 1.62))
S.cilindro('cable-c', 0.045, 8, (LAM.x, LAM.y, LAM.z + 5.2), G.negro, bisel=0.002, pasos=10)
S.cilindro('rosca-c', 0.36, 0.62, (LAM.x, LAM.y, LAM.z + 0.98), G.negro, bisel=0.08, pasos=28)
for n in ('bulbo',):
    o = next((o for o in bpy.data.objects if o.name.split('.')[0] == n or (n == 'bulbo' and o.type == 'MESH' and o.data.materials and o.data.materials[0].name == 'bulbo')), None)
    q = o.copy()
    col.objects.link(q)
    q.scale = [v * 3.1 for v in o.scale]
    q.location = LAM if n == 'bulbo' else LAM + Vector((0, 0, 0.1))
    q.parent = None
mano = S.mat('guante-c', lineal(246, 230, 202), rug=0.9, relieve=(3, 0.03))
MC = []
KH = 2.15
for s in (-1, 1):
    v = bpy.data.objects.new('mano-c', None)
    col.objects.link(v)
    hi = []
    a0 = set(bpy.data.objects)
    S.caja('palma-c', (0.44 * KH, 0.25 * KH, 0.56 * KH), (s * 0.14 * KH, 0.06, 0.05 * KH), mano, radio=0.115 * KH, pasos=6)
    S.caja('pulgar-c', (0.17 * KH, 0.15 * KH, 0.46 * KH), (-s * 0.16 * KH, -0.20 * KH, 0.20 * KH), mano, radio=0.075 * KH, pasos=5, giro=(0, -s * 38, 0))
    for i in range(3):
        S.caja('dedo-c', (0.42 * KH, 0.14 * KH, 0.135 * KH), (-s * 0.15 * KH, 0.15 * KH, (0.24 - 0.155 * i) * KH), mano, radio=0.065 * KH, pasos=4, giro=(0, s * 6 * (1 - i), 0))
    S.caja('puno-c', (0.50 * KH, 0.34 * KH, 0.42 * KH), (s * 0.26 * KH, 0.06, -0.40 * KH), g['T_'] and G.pap('c2', (0.0, 0.1, 0.5, 0.42), tono=1.0, color=g['T_']['MOSTAZA']), radio=0.12 * KH, pasos=5, giro=(0, s * 24, 0))
    for o in set(bpy.data.objects) - a0:
        o.parent = v
    MC.append(v)
S.luz('c-frente', (XC - 6, -16, 4), (XC, 0, -0.6), 4, 3400, lineal(255, 214, 184))
S.foco('c-pared', (LAM.x, LAM.y + 1.6, LAM.z), 900, lineal(255, 176, 96), 0.5)
S.foco('c-foco', (LAM.x, LAM.y - 1.4, LAM.z), 700, lineal(255, 200, 130), 0.5)
SET_C = [o for o in bpy.data.objects if o not in antes]
SET_A = [o for o in antes if o.type in ('MESH', 'CURVE', 'CURVES', 'LIGHT')]
BC = malla('billetec', np.zeros((NL, NW, 3)) + np.arange(NL)[:, None, None] * 0.01, gris, col)
SET_C.append(BC)
g['capas']()
vl = S.s.view_layers[0]
vl.use_pass_uv = True
S.s.render.image_settings.color_depth, S.s.render.image_settings.exr_codec = '32', 'ZIP'
for k, o in enumerate(BIL):
    o.pass_index = 10 + k
BC.pass_index = 30
for v in MC:
    for o in v.children:
        o.pass_index = 1
S.s.cycles.max_bounces, S.s.cycles.diffuse_bounces = 3, 2
S.s.cycles.denoising_prefilter, S.s.cycles.denoising_quality = 'FAST', 'FAST'
g['escena'](47)
FIJOS = {o.name: o.hide_render or o.name.split('.')[0] == 'billete' for o in SET_A}
SENOR = None
XS = (5.42, 6.42, 7.34)
IZQ0 = (-1.02, -1.32, 0.95)


def gato(T, i, f, ej, lejos):
    GATO.pon(aire=float(T['aire'][i]), mece=T['cola'][i], ojo=int(T['ojo'][i]), brazo=ej, lejos=float(lejos), orejas=tuple(float(v) for v in T['orejas'][i]), eriza=float(T['eriza'][i]), hierve=f // 4, cab=float(T['cabg'][i]),
             pupila=tuple(float(v) for v in T['pupila'][i]), billetes=False)


def camara(c):
    S.s.camera = S.cam = c


def mira(c, x, z, zoom, lente):
    """Mueve el encuadre sin mover la cámara: corre el cuadro, como en un plano."""
    c.data.lens = lente * zoom
    c.data.shift_x, c.data.shift_y = x, z


def px(c, p):
    from bpy_extras.object_utils import world_to_camera_view
    bpy.context.view_layer.update()
    q = world_to_camera_view(S.s, c, Vector(p))
    return [q.x, 1 - q.y, q.z]


def cuadro(f):
    t, i = RT.donde(f)
    T, d = TT[t], dict(toma=t, i=i)
    en_c = t == 'C'
    for o in SET_C:
        o.hide_render = not en_c
    for o in SET_A:
        o.hide_render = en_c or FIJOS[o.name]
    for o in BIL:
        o.hide_render = True
    if en_c:
        camara(CC)
        z = float(T['zoom'][i])
        k = (z - 1) / 0.84
        mira(CC, 0.085 * k * z, 0.262 * k * z, z, 205)
        cen = (XC + float(T['lado'][i]), 0, float(T['sube'][i]))
        gi = float(T['giro'][i])
        kk = 2.6 / (WB * KG)
        pon_malla(BC, suelto(cen, gi, 2.0, 0, float(T['curva'][i]), 1.5, k=kk))
        for s, v in zip((-1, 1), MC):
            a = math.radians(-gi)
            p = Vector((s * 1.47, 0, -1.30 + 0.05 * s))
            v.location = Vector(cen) + Vector((p.x * math.cos(a) + p.z * math.sin(a), 0.02, p.z * math.cos(a) - p.x * math.sin(a)))
            v.rotation_euler = (0, a + s * 0.05, 0)
        d.update(luz=float(T['luz'][i]), guino=int(T['guino'][i]), foco=px(CC, LAM), holo=0.5 + gi * 0.06, manos=[px(CC, v.location) for v in MC], ancho=1.0 * z)
        return d
    # ── la tienda ──
    Z.ve(True)
    hz = float(T['hz'][i])
    ca = tuple(float(v) for v in T['cab'][i])
    q = dict(x=float(T['hx'][i]), bob=hz, lean=float(T['lean'][i]), cab=ca, sombrero='cabeza', lentes='ojos', boca='sonrisa')
    if 'ojos' in T:
        q.update(ojos=tuple(float(v) for v in T['ojos'][i]), abre=float(T['abre'][i]), cejas=tuple(float(v) for v in T['cejas'][i]))
    else:
        q.update(ojos=(0, -0.5), cejas=(2, 0.08))
    if t == 'A':
        camara(CA)
        u = i / 75
        mira(CA, 0.010 * u, -0.012 * u, 1 + 0.035 * u, 222)
        Z.pon(**q)
        gato(T, i, f, RT.brazo(*T['mano'][i]), T['lejos'][i])
        for k in range(3):
            fu, ar, gi, cu = (float(v) for v in T['bil'][i, k])
            if fu > 0.02:
                pon_malla(BIL[k], colgado(k, XS[k], min(fu, 2.96), ar, gi, cu))
        d['holo'] = [0.3 + 0.01 * float(T['bil'][i, k, 2]) + 0.2 * float(T['bil'][i, k, 3]) for k in range(3)]
        return d
    camara(CB)
    mira(CB, 0, 0.030 + 0.075 * float(T['camz'][i]), float(T['zoom'][i]), 172)
    bx = float(T['hx'][i])
    if t == 'B':
        ab, mz = (float(v) for v in T['manos'][i])
        q['manos'] = ((bx - ab, -0.55, mz, 1), (bx + ab, -0.55, mz, 1))
        Z.pon(**q)
        gato(T, i, f, RT.brazo(*T['mano'][i]), T['lejos'][i])
        x, zz, ce, gi, cb, vu, cu, to = (float(v) for v in T['vuelo'][i])
        D0, D1, Dr = 24.4, 4.05, 23.0
        D = 1 / ((1 - ce) / D0 + ce / D1)
        C = np.array(CB0)
        ref = np.array((x, 1.0, zz))
        cen = C + (ref - C) * (D / Dr)
        pr = float(T['prende'][i])
        te = float(T['tiembla'][i])
        P = suelto(cen, gi, cb, vu, cu, to, 1.0 + 0.9 * RT.sua(min(1, i / 11)), 0.10 * (1 - pr) * math.sin(f * 0.8), f * 0.9)
        if pr > 0:
            en = suelto((bx, -0.60, mz + 0.16), float(T['lean'][i]) * 0.6, 4, 360, 0.10 + 0.55 * te, 3 * te, 1.9, 0.05 * te, f)
            P = mezcla(P, en, pr)
        pon_malla(BIL[2], P)
        d['holo'] = [0, 0, 0.5 + 0.012 * gi + 0.012 * cb + 0.10 * te]
        d['cerca'] = [0, 0, float(np.clip(ce * 1.15, 0, 1))]
        return d
    # ── ya, ya ──
    K = RT.K
    to, va, ja, su = (float(T[n][i]) for n in ('toque', 'va', 'jala', 'suelta'))
    h = np.array(RT.CUELGA)
    m = K(np.array(to), (0, h), (0.5, (4.90, -1.10, -40, 0.14)), (0.84, (5.45, -0.02, 20, 0.18)), (1.0, (5.72, -1.28, -22, 0.16)))
    dh, zh = (float(v) for v in T['manod'][i])
    dh -= 0.05
    hand = np.array((bx + dh - 0.30, -0.62, zh))
    gan = np.array(((hand[0] + 0.05 - OG.x) / KG, (zh + 0.86 - OG.z) / KG, -28, 0.16))  # donde engancha el billete
    m = K(np.array(va), (0, m), (0.5, ((m[0] + gan[0]) / 2, max(m[1], gan[1]) + 0.9, 0, 0.2)), (1, gan))
    met = np.array((6.95, -0.22, 32, 0.20))
    m = m + (met - gan) * ja if va >= 1 else m
    m = m * (1 - su) + h * su
    lj = K(np.array(to), (0, 0.0), (0.45, 4.0), (0.84, 11.5), (1, 11.5)) * (1 - va) + 13.6 * va
    lj = float(lj * (1 - max(0, min(1, ja)) ** 0.8)) if va >= 1 else float(lj)
    q['manos'] = ((bx - 1.35, 0.1, -0.9, 1), (*hand, 1))
    Z.pon(**q)
    gato(T, i, f, RT.brazo(*m), lj)
    if ja < 0.98:
        a = 0.0 if ja <= 0 else ja
        cen = np.array((hand[0] - 0.02, -0.66, zh + 0.52))
        punta = np.array((m[0] * KG + OG.x, 0, m[1] * KG + OG.z))
        arr = np.array((punta[0] - 0.02, -0.66 + (2.8 + 0.66) * a ** 0.8, punta[2] - 0.45 + 0.1 * a))
        w = 0 if ja <= 0 else min(1, a * 3)
        P = suelto(cen * (1 - w) + arr * w, 7 - 20 * w * (1 - a), 5 + 26 * w * (1 - a), 0, 0.12 + 1.5 * w * (1 - a), 5 + 18 * w * (1 - a), 1.75 - 0.75 * a, 0.03 * math.sin(f * 0.7), f * 0.5)
        pon_malla(BIL[2], P)
        d['holo'] = [0, 0, 0.45 + 0.5 * w]
    else:
        d['holo'] = [0.3, 0.3, 0.3]
        for k in range(3):
            fu, ar, gi, cu = (float(v) for v in T['bil'][i, k])
            if fu > 0.02:
                pon_malla(BIL[k], colgado(k, XS[k], min(fu, 2.96), 0, gi, cu))
    return d


if __name__ == '__main__':
    os.makedirs(S.dir, exist_ok=True)
    for f in map(int, ARG[4].split(',')):
        r = os.path.join(S.dir, f'{SALE}-{f:03d}')
        if os.environ.get('SIGUE') and os.path.exists(r + '.json'):
            continue
        d = cuadro(f)
        S._render(r + '.exr', int(ARG[2]))
        json.dump(d, open(r + '.json', 'w'), default=float)
    print('cuadros listos', flush=True)

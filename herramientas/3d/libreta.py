"""La libreta: el mostrador visto desde arriba. La pluma escribe sola, el hilito con el que está amarrada jala la taza, se tira
el café y la tinta se corre. Y el mismo mostrador después: donde estaba la libreta está el celular; se tira el café otra
vez y no pasa nada.

    SOMA_3D=<salida> python libreta.py <libreta|cel> [--alto] [--borrador]            cómo queda al final
    SOMA_3D=<salida> python libreta.py <cual> [--alto] --corto --escala=0.66 [--sigue] los cuadros
    … --hoja=0,10,20                                                                  nada más esos

Medidas: un milímetro es 0.025. La hoja mide 98 por 146.
"""
import heapq
import json
import math
import os
import sys
import time

import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates, zoom

from base import Set, azar, suave
from cosas import utileria

CUAL = next(a for a in sys.argv[1:] if not a.startswith('--'))
A, CORTO = '--alto' in sys.argv, '--corto' in sys.argv
HOJA = next(([int(v) for v in a[7:].split(',')] for a in sys.argv if a.startswith('--hoja=')), None)
LIB = CUAL == 'libreta'
hexa = lambda h: tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5))
S = Set(CUAL + ('-alto' if A else '') + ('-corto' if CORTO else ''), *((1200, 2200) if A else (2800, 1500)), muestras=16 if CORTO else 38 if A else 28, fondo=(0.32, 0.29, 0.27), luz_fondo=0.30)
c = utileria(S, azar(5))
NARANJA = hexa('#f2560f')
PALABRAS = ['lo que debe Beto', 'la cita de las 5', 'si queda leche']

# ── El mostrador: laminado naranja, con el trapo pasado mil veces ──
mesa = S.mat('mesa', NARANJA, rug=0.34, relieve=(1.6, 0.010), Coat_Weight=0.30, Coat_Roughness=0.25)
p = c.piel(mesa)
p.color(p.rampa(p.ruido(0.5, 5, 0.6), (0.30, tuple(v * 0.90 for v in NARANJA)), (0.60, NARANJA), (0.80, tuple(min(1, v * 1.06) for v in NARANJA))))
p.brillo(p.rampa(p.por(p.ruido(1.1, 6, 0.62, (1, 2.4, 1)), p.rampa(p.ruido(8, 3, 0.7, (1, 0.10, 1)), (0.35, 0.78), (0.60, 1.0))), (0.25, 0.26), (0.55, 0.38), (0.75, 0.50)))
rayas = p.ruido(26, 2, 0.5, (0.05, 1.6, 1)); p.relieve(p.rampa(rayas, (0.68, 0.0), (0.74, 1.0)), 0.10, 0.006)
S.caja('mesa', (60, 60, 1), (0, 0, -0.5), mesa, radio=0)

# la hoja: dónde está, qué tan ladeada y qué tan gorda es la libreta
PX, PY, PAN, PAL, GIRO, GRUESO = -0.10, 0.42, 3.92, 5.60, math.radians(-3.2), 0.13
def en_hoja(u, v, z=0.0):
    """De la hoja (u, v de 0 a 1, desde arriba a la izquierda) al mostrador."""
    x, y = (u - 0.5) * PAN, (0.5 - v) * PAL
    return Vector((PX + x * math.cos(GIRO) - y * math.sin(GIRO), PY + x * math.sin(GIRO) + y * math.cos(GIRO), GRUESO + z))
def a_hoja(x, y):
    x, y = x - PX, y - PY
    return (x * math.cos(GIRO) + y * math.sin(GIRO)) / PAN + 0.5, 0.5 - (-x * math.sin(GIRO) + y * math.cos(GIRO)) / PAL

# ── La taza, y para dónde se cae ──
TX, TY = (1.72, 2.62) if A else (2.55, 2.05)
if not LIB:
    TX, TY = (1.62, 2.75) if A else (2.05, 2.15)
CAE = (Vector((-0.80, -0.60, 0)) if LIB else Vector((-0.16, -1.0, 0))).normalized()
HUYE = Vector((0.42, 0.62, 0)) if LIB else Vector((0.10, 0.10, 0))  # para dónde rueda ya tirada
K_T = 0.92
peltre, filo_ = S.mat('peltre', (0.90, 0.89, 0.86), rug=0.13, Coat_Weight=0.8), S.mat('filo-t', (0.012, 0.055, 0.40), rug=0.18, Coat_Weight=0.6)
desc = c.piel(peltre); desc.color(desc.rampa(desc.por(desc.celdas(5.2), desc.ruido(9, 3), 'ADD'), (0.28, (0.05, 0.05, 0.07)), (0.32, (0.86, 0.85, 0.82)), (0.7, (0.92, 0.91, 0.88))))
cuerpo = [S.torno('taza', c.curva([(0.0001, 0.05), (0.66, 0.05), (0.80, 0.0), (0.88, 0.04), (0.96, 0.22), (1.02, 0.9), (1.05, 1.62), (1.10, 1.78)], 6) + [(1.13, 1.80), (1.12, 1.83), (1.06, 1.80), (1.00, 1.62), (0.97, 0.9), (0.90, 0.24), (0.0001, 0.12)], peltre, pasos=110),
          S.torno('taza-f', [(1.095, 1.765), (1.135, 1.785), (1.140, 1.815), (1.115, 1.838), (1.075, 1.815)], filo_, pasos=110),
          c.alambre('taza-a', [(0.98, 0, 1.42), (1.28, 0, 1.52), (1.62, 0, 1.36), (1.66, 0, 0.92), (1.42, 0, 0.52), (0.98, 0, 0.46)], 0.085, peltre)]
liquido = S.torno('cafe-t', [(0.0001, 1.36), (1.005, 1.36), (1.015, 1.375)], S.mat('cafe-t', (0.050, 0.018, 0.006), rug=0.05, Coat_Weight=1.0, Coat_Roughness=0.02), pasos=90)
taza = c.junta('g-tazon', [*cuerpo, liquido], (TX, TY, 0), (0, 0, 0)); taza.scale = (K_T,) * 3
ASA = math.radians(-28 if LIB else 20)
def pon_taza(cae, corre=0.0, rueda=0.0, huye=0.0):
    """`cae`: grados que lleva de caerse, sobre su orilla de abajo. `corre`: cuánto se recorrió. `rueda`: ya tirada, cuánto rodó."""
    a, R_ = math.radians(cae), 0.90 * K_T
    eje = Vector((0, 0, 1)).cross(CAE).normalized(); piv = Vector((TX, TY, 0)) + CAE * (R_ + corre)
    alza = Vector((0, 0, 0.16 * K_T * math.sin(a)))  # la boca es más ancha que el fondo: al quedar acostada se levanta tantito
    M = Matrix.Translation(piv + alza + HUYE * huye) @ Matrix.Rotation(a, 4, eje) @ Matrix.Translation(-CAE * R_) @ Matrix.Rotation(ASA + math.radians(rueda), 4, 'Z') @ Matrix.Scale(K_T, 4)
    taza.matrix_world = M
    liquido.hide_render = cae > 34

BOCA = Vector((TX, TY, 0)) + CAE * (0.90 + 1.75) * K_T  # donde queda la boca ya tirada: de ahí sale el café

# ── Lo de alrededor ──
if A and not LIB:  # abajo va la frase: las monedas se quedan a un lado del celular
    c.moneda(-2.30, -0.72, 0, 0.86, (0, 0, 20), True, True); c.moneda(-2.42, 0.25, 0, 0.86, (0, 0, 130), True, True); c.moneda(-2.28, -0.18, 0.10, 0.74, (4, 8, 60), False, True)
elif A:
    c.moneda(1.82, -3.00, 0, 0.86, (0, 0, 20), True, True); c.moneda(1.12, -3.30, 0, 0.86, (0, 0, 130), True, True); c.moneda(1.50, -3.17, 0.10, 0.74, (4, 8, 60), False, True)
    if LIB: c.cinta((2.30, 4.15, 0.012), (0, 0, 64), 1.25, 0.46, semilla=3)
elif not LIB:  # a la izquierda va la frase: lo demás se junta del otro lado
    c.moneda(3.30, 1.85, 0, 0.9, (0, 0, 20), True, True); c.moneda(3.98, 1.52, 0, 0.9, (0, 0, 130), True, True); c.moneda(3.64, 1.70, 0.10, 0.78, (4, 8, 60), False, True)
    c.rollo(3.05, -0.55, (90, 0, 24), 0.9, z=0.47)
else:
    c.calculadora(-4.95, 0.75, 7, 0.86, '3,650'); calc = c.grupos['g-calc'][0]
    c.plastico(calc, (3.05, 4.05), (0, 0, 0.52)); c.cinta((0, 1.98, 0.56), (0, 0, 3), 1.9, 0.5, semilla=6, color=(222, 190, 120)).parent = calc
    c.moneda(-3.62, -2.62, 0, 0.9, (0, 0, 20), True, True); c.moneda(-4.32, -2.32, 0, 0.9, (0, 0, 130), True, True); c.moneda(-3.97, -2.47, 0.10, 0.78, (4, 8, 60), False, True)
    c.rollo(5.35, -1.55, (90, 0, 28), 0.9, z=0.47)
    c.cinta((4.25, 3.05, 0.012), (0, 0, 40), 1.35, 0.46, semilla=3)
if LIB:  # donde va el texto no hay nada
    c.aro_cafe(-1.75 if A else -2.75, -2.95 if A else 2.35, 0.86, 0.75, (74, 26, 6), semilla=9)
    c.migas(1.0 if A else 3.2, -3.0, 14, 0.9, (0.70, 0.46, 0.20), 0.030)

# ── Papel, tinta y café ──────────────────────────────────────────────────────────────────────────────────────────────
TW = 980 if S.k < 0.9 else 1500
TH = int(TW * PAL / PAN)
RENGLON = 0.1005  # de alto de hoja
Y1 = 0.300  # donde se para el primer renglón escrito
ruta_t = os.path.join(S.dir, 'hoja.png')
turno_h = 0


def papel_base():
    """Papel de libreta: rayas azules, margen rojo, tantito amarillo y con la sombra de lo que se escribió en la hoja de arriba."""
    g = np.random.default_rng(3)
    im = np.ones((TH, TW, 3), 'f4') * np.array((0.955, 0.940, 0.895), 'f4')
    n = zoom(g.random((12, 9)), (TH / 12, TW / 9), order=3)[:TH, :TW]; f = gaussian_filter(g.random((TH, TW)), 0.8)
    im *= (0.965 + 0.05 * n + 0.10 * (f - 0.5))[..., None]
    yy, xx = np.mgrid[0:TH, 0:TW].astype('f4'); yy /= TH; xx /= TW
    raya = np.zeros((TH, TW), 'f4')
    for i in range(16):
        y = Y1 - RENGLON * 1.0 + i * RENGLON * 0.5 + 0.012
        if y > 0.985: break
        raya = np.maximum(raya, np.clip(1.6 - np.abs(yy - y) * TH / (1.25 * TW / 980), 0, 1) * (0.75 + 0.25 * np.sin(xx * 40 + i)))
    im = im * (1 - 0.72 * raya[..., None]) + np.array((0.36, 0.56, 0.80), 'f4') * 0.72 * raya[..., None]
    mar = np.clip(1 - np.abs(xx - 0.105) * TW / (1.4 * TW / 980), 0, 1)
    im = im * (1 - 0.75 * mar[..., None]) + np.array((0.86, 0.26, 0.28), 'f4') * 0.75 * mar[..., None]
    # lo que se escribió ayer, marcado de tanto apretar
    d = Image.new('L', (TW, TH), 0); q = ImageDraw.Draw(d); fu = ImageFont.truetype(c.pluma_de('homemade-apple'), int(TH * 0.045))
    for i, t in enumerate(('2 kg de limón', 'Toño 150', 'llamar al del gas')):
        q.text((TW * (0.16 + 0.05 * i), TH * (0.62 + i * RENGLON)), t, font=fu, fill=60)
    h = np.asarray(d.filter(ImageFilter.GaussianBlur(1.4))).astype('f4') / 255
    im *= (1 - 0.16 * h + 0.10 * np.roll(h, (2, 2), (0, 1)))[..., None]
    # ── lo vivido: una libreta de mostrador nunca está nueva ──
    e = TW / 980; d = Image.new('L', (TW, TH), 0); q = ImageDraw.Draw(d)
    # algo de hoy en la mañana, ya hecho y tachado
    fu = ImageFont.truetype(c.pluma_de('homemade-apple'), int(TH * 0.040)); x0, y0 = TW * 0.150, TH * 0.150
    q.text((x0, y0), '3 kg de masa', font=fu, fill=235, anchor='ls'); w = q.textlength('3 kg de masa', font=fu)
    for k, (a0, a1) in enumerate(((-0.020, -0.012), (-0.009, -0.018))):
        ps = [(x0 - 10 * e + (w + 22 * e) * s, y0 + TH * (a0 + (a1 - a0) * s) + 3.4 * e * math.sin(s * 9 + k * 2)) for s in np.linspace(0, 1, 40)]
        q.line(ps, fill=240, width=max(2, round(3.2 * e)), joint='curve')
    # el garabato de cuando la pluma no pinta: al principio casi no se ve
    n_ = 420; ps = [(TW * (0.545 + 0.150 * s) + 25 * e * math.cos(s * 47), TH * 0.112 + 21 * e * math.sin(s * 47) * (0.8 + 0.3 * math.sin(s * 5))) for s in np.linspace(0, 1, n_)]
    for k in range(n_ - 1): q.line(ps[k:k + 2], fill=int(238 * min(1, max(0.10, (k / n_ - 0.10) * 2.4)) * (0.55 if 60 < k < 90 or 150 < k < 168 else 1)), width=max(2, round(2.6 * e)))
    # la cuenta, hecha ahí mismo
    fu = ImageFont.truetype(c.pluma_de('homemade-apple'), int(TH * 0.036))
    for k, s in enumerate(('180', '95', '60')): q.text((TW * (0.872 + 0.006 * (k % 2)), TH * (0.655 + 0.041 * k)), s, font=fu, fill=228, anchor='rs')
    q.line([(TW * 0.755, TH * 0.752), (TW * 0.892, TH * 0.746)], fill=235, width=max(2, round(3 * e))); q.text((TW * 0.878, TH * 0.795), '335', font=fu, fill=235, anchor='rs')
    a = np.asarray(d.filter(ImageFilter.GaussianBlur(0.7 * e))).astype('f4')[..., None] / 255 * (0.74 + 0.16 * n[..., None])
    im = im * (1 - a) + (im * 0.16 + np.array((0.035, 0.085, 0.54), 'f4') * 0.84) * a
    # grasa: el papel se transparenta, con la orilla tantito más oscura
    for x_, y_, r, f_ in ((0.315, 0.800, 0.105, 1.0), (0.475, 0.872, 0.040, 0.8), (0.215, 0.905, 0.026, 0.7)):
        rr = np.hypot(xx - x_, (yy - y_) * PAL / PAN) / r + 0.30 * (n - 0.5); th = np.arctan2(yy - y_, xx - x_); rr = rr + 0.060 * np.sin(2 * th + x_ * 9) + 0.045 * np.sin(3 * th + y_ * 14) + 0.018 * np.sin(5 * th + x_ * 31) + 0.05 * (gaussian_filter(f, 5 * e) - 0.5) * 6; s = np.clip((1.02 - rr) / 0.10, 0, 1); an = np.exp(-((rr - 0.97) / 0.05) ** 2)
        im *= 1 - f_ * (s[..., None] * np.array((0.075, 0.095, 0.190), 'f4') + an[..., None] * np.array((0.050, 0.062, 0.100), 'f4'))
    # dedos: por donde se agarra y se voltea la hoja
    or_ = np.minimum(np.minimum(xx, 1 - xx) * PAN, (1 - yy) * PAL); mugre = np.exp(-or_ / 0.075) * (0.35 + 0.65 * n) + 0.55 * np.exp(-(((xx - 0.93) / 0.10) ** 2 + ((yy - 0.90) / 0.09) ** 2)) * (0.6 + 0.4 * f)
    im *= 1 - np.clip(mugre, 0, 1)[..., None] * np.array((0.13, 0.15, 0.19), 'f4')
    # la esquina que ya se dobló muchas veces
    l_ = ((xx - 0.80) / 0.20 + (yy - 0.985) / 0.105) / math.hypot(1 / 0.20, 1 / 0.105); im *= (1 - 0.17 * np.exp(-(l_ / 0.0030) ** 2) + 0.07 * np.exp(-((l_ - 0.0065) / 0.0032) ** 2) - 0.045 * np.clip(l_ / 0.004, 0, 1))[..., None]
    return im


def tinta_de(k):
    """La tinta que ya se escribió: `k`, cuántos renglones (1.5 es uno y medio)."""
    im = np.zeros((TH, TW), 'f4')
    for i, (t, m, an) in enumerate(ESCRITO):
        q = min(1, max(0, k - i))
        if q <= 0: continue
        xx = np.arange(TW, dtype='f4')
        corte = m[0] + (m[1] - m[0]) * q
        im = np.maximum(im, t * np.clip((corte - xx) / 5, 0, 1)[None])
    return im


def escribe():
    """Cada renglón en su capa, con la tinta dispareja de una pluma de mostrador, y de dónde a dónde va."""
    fu, g, l = ImageFont.truetype(c.pluma_de('homemade-apple'), int(TH * 0.0585)), np.random.default_rng(7), []
    for i, t in enumerate(PALABRAS):
        d = Image.new('L', (TW, TH), 0); q = ImageDraw.Draw(d); x = TW * 0.150; w = q.textlength(t, font=fu); y = TH * (Y1 + i * RENGLON)
        q.text((x, y), t, font=fu, fill=255, anchor='ls', stroke_width=max(1, round(TW / 980)), stroke_fill=235)
        d = d.rotate((0.9, -0.5, 0.7)[i], center=(x, y), resample=Image.BICUBIC)
        n = zoom(g.random((60, 40)), (TH / 60, TW / 40), order=1)[:TH, :TW]
        l.append((np.asarray(d).astype('f4') / 255 * (0.80 + 0.26 * n), (x - 8, x + w + 14), None))
    return l


BASE, ESCRITO = papel_base(), escribe()
AZUL_P = np.array((0.010, 0.050, 0.62), 'f4')  # tinta de pluma

# ── Cómo se riega: en qué momento llega el café a cada punto del mostrador ──
G_ = 0.036  # lo que mide un cuadrito, en unidades
MX, MY = (-3.4, 3.4) if A else (-6.6, 6.6), (-5.6, 5.4) if A else (-4.2, 4.2)
NX, NY = int((MX[1] - MX[0]) / G_), int((MY[1] - MY[0]) / G_)


def celda(x, y):
    return (np.asarray(x) - MX[0]) / G_, (np.asarray(y) - MY[0]) / G_


def llegada():
    g = np.random.default_rng(21 if LIB else 34)
    n1 = zoom(g.random((9, 9)), (NY / 9, NX / 9), order=3)[:NY, :NX]; n2 = zoom(g.random((26, 26)), (NY / 26, NX / 26), order=3)[:NY, :NX]
    vel = np.clip(0.34 + 0.95 * n1 + 0.42 * n2, 0.16, 2.0)
    yy, xx = np.mgrid[0:NY, 0:NX].astype('f4'); X, Y = MX[0] + xx * G_, MY[0] + yy * G_
    u, v = a_hoja(X, Y); dentro = (u > 0) & (u < 1) & (v > 0) & (v < 1)
    if LIB:
        vel = np.where(dentro, vel * 1.12, vel * 0.80)
        # en la hoja corre para donde están las letras
        letras = np.exp(-((v - (Y1 + RENGLON * 0.8)) / 0.20) ** 2); vel = np.where(dentro, vel * (0.72 + 0.75 * letras), vel)
    else:
        w, h = CEL_AN / 2 + 0.03, CEL_AL / 2 + 0.03
        du, dv = np.abs((X - CX) * math.cos(CG) + (Y - CY) * math.sin(CG)) - w, np.abs(-(X - CX) * math.sin(CG) + (Y - CY) * math.cos(CG)) - h
        cel = np.maximum(du, dv) < 0
        vel = np.where(cel, 1e-4, vel)
        vel = vel * np.clip(1.25 - 0.55 * (X - CX) / 2.2, 0.6, 1.7)  # el mostrador está tantito chueco: se va para el celular
    d = np.stack([X - BOCA.x, Y - BOCA.y], -1); r = np.linalg.norm(d, axis=-1) + 1e-6; hacia = (d[..., 0] * CAE.x + d[..., 1] * CAE.y) / r
    vel = vel * (0.30 + 0.95 * np.clip(hacia + 0.35, 0, 1.35))
    i0, j0 = [int(round(float(q))) for q in celda(BOCA.x - CAE.x * 0.25, BOCA.y - CAE.y * 0.25)]
    T_ = np.full((NY, NX), 1e9, 'f8'); T_[j0, i0] = 0; pila = [(0.0, j0, i0)]; vec = [(-1, 0, 1), (1, 0, 1), (0, -1, 1), (0, 1, 1), (-1, -1, 1.4142), (-1, 1, 1.4142), (1, -1, 1.4142), (1, 1, 1.4142), (-2, -1, 2.236), (-2, 1, 2.236), (2, -1, 2.236), (2, 1, 2.236), (-1, -2, 2.236), (1, -2, 2.236), (-1, 2, 2.236), (1, 2, 2.236)]
    while pila:
        t, j, i = heapq.heappop(pila)
        if t > T_[j, i]: continue
        if t > 9: break
        for a, b, l_ in vec:
            y, x = j + a, i + b
            if 0 <= y < NY and 0 <= x < NX:
                q = t + l_ * G_ / vel[y, x]
                if q < T_[y, x]: T_[y, x] = q; heapq.heappush(pila, (q, y, x))
    T_ = np.minimum(T_, 9.0)
    return gaussian_filter(T_, 1.6), dentro


if not LIB:
    MM = 0.025
    F_ = c.formas()['pro17']
    CEL_AN, CEL_AL, CEL_GR = F_['w'] * MM, F_['h'] * MM, F_['g'] * MM
    CX, CY, CG = (-0.62, 0.62, math.radians(5.0)) if A else (-0.35, 0.30, math.radians(5.0))

LLEGA, DENTRO = llegada()
yy, xx = np.mgrid[0:NY, 0:NX].astype('f4'); u_, v_ = a_hoja(MX[0] + xx * G_, MY[0] + yy * G_)
SOBRE = np.clip(0.5 + np.minimum(np.minimum(u_, 1 - u_) * PAN, np.minimum(v_, 1 - v_) * PAL) / (2.4 * G_), 0, 1); SOBRE = SOBRE * SOBRE * (3 - 2 * SOBRE)  # 1 en la hoja, 0 afuera
charco_m = bpy.data.materials.new('charco'); nt = charco_m.node_tree
b_ = nt.nodes['Principled BSDF']
b_.inputs['Base Color'].default_value = (0.052, 0.017, 0.004, 1); b_.inputs['Roughness'].default_value = 0.05
b_.inputs['Coat Weight'].default_value, b_.inputs['Coat Roughness'].default_value = 1.0, 0.02
at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'grueso'; nt.links.new(at.outputs['Fac'], b_.inputs['Alpha'])
cc = nt.nodes.new('ShaderNodeAttribute'); cc.attribute_name = 'tono'; nt.links.new(cc.outputs['Color'], b_.inputs['Base Color'])
charco = None


def pon_charco(t, azul=0.0):
    """El café a los `t` de haberse tirado: una película gordita, con su orilla redonda. `azul`: cuánta tinta lleva."""
    global charco
    if charco:
        m = charco.data; bpy.data.objects.remove(charco); bpy.data.meshes.remove(m); charco = None
    if t <= 0: return
    if (LLEGA < t).sum() < 30: return
    # qué tan adentro del charco está cada punto, en unidades y con fracciones: así la orilla sale lisa y no en cuadritos
    orilla = (t - LLEGA) / np.maximum(1e-3, np.hypot(*np.gradient(LLEGA)) / G_)
    orilla = gaussian_filter(np.clip(orilla, -4 * G_, 4 * G_), 0.8)
    d = np.where(orilla < 3 * G_, np.maximum(orilla, 0), np.maximum(3 * G_, distance_transform_edt(LLEGA < t) * G_ - 0.5 * G_))
    h = gaussian_filter(0.115 * (1 - np.exp(-np.minimum(d, 0.8) / 0.085)), 1.1)
    si = orilla > -2.2 * G_
    borde = np.clip((orilla / G_ + 0.7) / 1.5, 0, 1); borde = borde * borde * (3 - 2 * borde)
    # la libreta es más alta que el mostrador: ahí el café se baja, en curva y no en escalón
    base = 0.004 + GRUESO * SOBRE if LIB else np.full((NY, NX), 0.004)
    base = gaussian_filter(base, 1.2) if LIB else base
    jj, ii = np.nonzero(si); idx = np.full((NY, NX), -1, 'i8'); idx[jj, ii] = np.arange(len(jj))
    co = np.stack([MX[0] + ii * G_, MY[0] + jj * G_, base[jj, ii] + h[jj, ii]], -1)
    q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4); q = q[(q >= 0).all(1)]
    me = bpy.data.meshes.new('charco'); me.from_pydata(co.tolist(), [], q.tolist())
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    g_ = me.attributes.new('grueso', 'FLOAT', 'POINT'); g_.data.foreach_set('value', (np.clip(1 - np.exp(-h[jj, ii] / 0.022), 0, 0.965) * borde[jj, ii]).astype('f4'))
    tono = me.color_attributes.new('tono', 'FLOAT_COLOR', 'POINT')
    cafe, az = np.array((0.060, 0.019, 0.004)), np.array((0.004, 0.030, 0.42))
    if LIB and azul > 0:
        u, v = a_hoja(co[:, 0], co[:, 1]); k = map_coordinates(AZULEA, [np.clip(v, 0, 1) * (AZULEA.shape[0] - 1), np.clip(u, 0, 1) * (AZULEA.shape[1] - 1)], order=1) * np.clip((u + 0.035) / 0.05, 0, 1) * np.clip((1.035 - u) / 0.05, 0, 1); k = np.clip(k * azul, 0, 1)[:, None]
    else: k = np.zeros((len(co), 1))
    col = np.concatenate([cafe * (1 - k) + az * k, np.ones((len(co), 1))], 1)
    tono.data.foreach_set('color', col.astype('f4').ravel())
    charco = S._pon('charco', me, charco_m)


def hoja_mojada(k, t, corre):
    """La hoja a los `t` del café, con `k` renglones escritos y la tinta corrida `corre` (de 0 a 1)."""
    ink = tinta_de(k)
    im = BASE.copy()
    if t > 0:
        vv, uu = np.mgrid[0:TH, 0:TW].astype('f4'); P = [(uu / TW - 0.5) * PAN, (0.5 - vv / TH) * PAL]
        X = PX + P[0] * math.cos(GIRO) - P[1] * math.sin(GIRO); Y = PY + P[0] * math.sin(GIRO) + P[1] * math.cos(GIRO)
        cx, cy = celda(X, Y); L_ = map_coordinates(LLEGA, [cy, cx], order=1, mode='nearest')
        edad = np.clip(t - L_, 0, None)
        # el papel mojado se mancha: café clarito, y más cargado en la orilla
        moja = np.clip(edad / 0.05, 0, 1); borde = np.exp(-(edad / 0.10) ** 2) * moja
        man = np.clip(0.50 * moja + 0.35 * borde, 0, 1)[..., None]
        im = im * (1 - man) + im * np.array((0.70, 0.50, 0.33), 'f4') * man
        if corre > 0:
            # la tinta se suelta donde ya llegó: se borra la letra y el azul se va con el agua
            f = np.clip(edad / 0.9, 0, 1) * corre
            esc = TW / 980
            capas = [ink] + [gaussian_filter(ink, s * esc) * m for s, m in ((3, 1.5), (8, 2.6), (20, 4.6), (46, 8.0), (92, 13.0))]
            # se recorre para donde corre el café
            dx, dy = CAE.x * math.cos(GIRO) + CAE.y * math.sin(GIRO), CAE.x * math.sin(GIRO) - CAE.y * math.cos(GIRO)
            q = f * (len(capas) - 1.001); i = q.astype(int); fr = q - i
            st = np.stack([np.roll(cap, (int(dy * n * 9 * esc), int(dx * n * 9 * esc)), (0, 1)) for n, cap in enumerate(capas)])
            yy, xx = np.mgrid[0:TH, 0:TW]
            ink = np.clip(st[i, yy, xx] * (1 - fr) + st[np.minimum(i + 1, len(capas) - 1), yy, xx] * fr, 0, 1)
    a = np.clip(ink, 0, 1)[..., None]
    im = im * (1 - a) + (im * 0.12 + AZUL_P * 0.88) * a
    global turno_h
    turno_h += 1  # con otro nombre cada vez: si no, Blender se queda con la de antes
    f = os.path.join(S.dir, f'hoja-{turno_h % 2}.png')
    Image.fromarray((np.clip(im, 0, 1) * 255).astype('u1')).save(f)
    vieja = im_.image
    im_.image = bpy.data.images.load(f)
    bpy.data.images.remove(vieja)
    return ink


if LIB:
    # ── La libreta: de resorte arriba, con las hojas de abajo tantito salidas ──
    pasta, hojas_m = S.mat('pasta-l', (0.010, 0.020, 0.075), rug=0.45, relieve=(30, 0.05)), S.mat('hojas-l', (0.86, 0.84, 0.78), rug=0.9, relieve=(60, 0.5, (0.05, 0.05, 9)))
    L0 = Matrix.Translation((PX, PY, 0)) @ Matrix.Rotation(GIRO, 4, 'Z')
    def en_lib(o):
        o.matrix_world = L0 @ o.matrix_world; return o
    bpy.context.view_layer.update()
    for o in (S.caja('pasta-l', (PAN + 0.10, PAL + 0.12, 0.05), (0, -0.01, 0.025), pasta, radio=0.02), S.caja('hojas-l', (PAN, PAL, GRUESO - 0.056), (0, 0, 0.05 + (GRUESO - 0.056) / 2), hojas_m, radio=0.004)):
        bpy.context.view_layer.update(); en_lib(o)
    pap = S.mat('papel', (0.9, 0.9, 0.86), rug=0.62, Subsurface_Weight=0.05, Subsurface_Scale=0.02); S.textura(pap, '/dev/null') if False else None
    Image.fromarray((BASE * 255).clip(0, 255).astype('u1')).save(ruta_t)
    img = bpy.data.images.load(ruta_t); nt = pap.node_tree; im_ = nt.nodes.new('ShaderNodeTexImage'); im_.image = img; nt.links.new(im_.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
    moj = nt.nodes['Principled BSDF']
    # la hoja de arriba, con una esquina que se levanta
    n_ = 40
    def alza(u, v): return 0.004 + 0.16 * max(0, (u - 0.80) / 0.20) ** 2 * max(0, (v - 0.86) / 0.14) ** 2 + 0.010 * math.sin(u * 5 + 1) * math.sin(v * 4)
    hoja = S.hoja('hoja', [[tuple(en_hoja(u / n_, v / n_, alza(u / n_, v / n_))) for u in range(n_ + 1)] for v in range(n_ + 1)], pap)
    hoyo = S.mat('hoyo', (0.02, 0.015, 0.012), rug=1); alam = S.mat('resorte', (0.80, 0.80, 0.81), metal=1, rug=0.20)
    for i in range(22):
        u = 0.045 + 0.91 * i / 21; q = en_hoja(u, 0.030)
        S.cilindro('hoyo', 0.062, 0.004, (q.x, q.y, GRUESO + 0.006), hoyo, bisel=0.001, pasos=18)
        up = Vector((-math.sin(GIRO), math.cos(GIRO), 0)); la = Vector((math.cos(GIRO), math.sin(GIRO), 0))
        ps = []
        for w in range(15):
            a = math.pi * (1.10 - 1.20 * w / 14); ps.append(tuple(q + up * (0.13 + 0.17 * math.cos(a)) + Vector((0, 0, 0.17 * math.sin(a) - 0.01)) + la * (0.018 * (w / 14) - 0.01)))
        c.alambre('res', ps, 0.024, alam)
        c.alambre('res2', [tuple(Vector(p_) + la * 0.052) for p_ in ps], 0.024, alam)
    # ── La pluma, amarrada con su hilito a una cinta pegada en el mostrador ──
    c.pluma(0, 0, (0, 0, 0), 0.92, (0.010, 0.060, 0.52), 0); plu = c.grupos['g-pluma'][0]
    S_tapa = S.cilindro('pluma-t', 0.165, 0.42, (0, 0, 2.74), S.mat('pluma-t', (0.010, 0.045, 0.40), rug=0.25), bisel=0.03, pasos=40); S_tapa.parent = plu
    estambre = S.mat('estambre', (0.84, 0.80, 0.70), rug=0.95, relieve=(50, 0.6))
    hilo = None
    ANCLA = Vector((2.30, 4.15, 0.03)) if A else Vector((4.25, 3.05, 0.03))
    def pon_pluma(punta, hacia=(0.46, -0.52), alza_=0.72, z=0.0):
        """`punta`: dónde está la punta; `hacia`: para dónde se recarga."""
        d = Vector((hacia[0], hacia[1], alza_)).normalized(); R_ = d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        plu.matrix_world = Matrix.Translation(Vector(punta) + Vector((0, 0, z))) @ R_ @ Matrix.Scale(0.92, 4) @ Matrix.Translation((0, 0, 0.14))
        return Vector(punta) + Vector((0, 0, z)) + d * 3.02
    def pon_hilo(fin, tenso):
        """El hilito: de la cola de la pluma, por detrás del asa de la taza, a su cinta. `tenso`: 0 anda suelto en la mesa, 1 jala."""
        global hilo
        if hilo:
            m = hilo.data; bpy.data.objects.remove(hilo); bpy.data.curves.remove(m)
        asa = Vector((TX, TY, 0)) + Vector((math.cos(ASA), math.sin(ASA), 0)) * 1.62 * K_T + Vector((0, 0, 0.42))
        baja = Vector((asa.x + 0.25, asa.y - 0.55, 0.04))
        medio = [fin.lerp(asa, t) for t in (0.0, 0.08, 0.25, 0.5, 0.75, 0.95)]
        suelto = [fin, fin + Vector((0.12, -0.10, -0.25)), Vector((fin.x * 0.5 + asa.x * 0.5 + 0.55, fin.y * 0.6 + asa.y * 0.4 - 0.55, 0.05)), Vector((fin.x * 0.25 + asa.x * 0.75 + 0.75, asa.y - 1.15, 0.04)), baja, asa + Vector((0.02, -0.12, -0.10))]
        ps = [tuple(a.lerp(b, tenso)) for a, b in zip(suelto, medio)] + [tuple(asa), tuple(asa.lerp(ANCLA, 0.35) + Vector((0.25 * (1 - tenso), 0.05, -0.16))), tuple(ANCLA + Vector((-0.12, -0.20, 0.0))), tuple(ANCLA)]
        hilo = c.alambre('hilito', ps, 0.030, estambre)
else:
    # ── El celular, acostado donde estaba la libreta. Del café de aquel día quedó la mancha ──
    vieja = LLEGA_V = None
    N = 700
    g = np.random.default_rng(5); xx = np.linspace(-1, 1, N); X, Y = np.meshgrid(xx, xx); r_ = np.hypot(X * 1.0, Y * 1.25) + 0.20 * (zoom(g.random((7, 7)), N / 7, order=3)[:N, :N] - 0.5) + 0.07 * (zoom(g.random((22, 22)), N / 22, order=3)[:N, :N] - 0.5)
    a = 0.15 * np.exp(-((r_ - 0.74) / 0.030) ** 2) + 0.09 * (r_ < 0.74) * (0.5 + 0.5 * zoom(g.random((9, 9)), N / 9, order=3)[:N, :N])
    im = np.zeros((N, N, 4), 'u1'); im[..., :3] = (80, 26, 6); im[..., 3] = (np.clip(a, 0, 1) * 255).astype('u1')
    c.calca('mancha-vieja', im, 6.4, (-0.9, 0.2, 0.003), (0, 0, 24), rug=0.4)
    PANT = c.celular('pro17', 0, 0, 0, 0, hexa('#c9561f'), (1, 1, 1), 0)
    cel = c.grupos['g-celular'][0]
    luz_c = bpy.data.lights.new('pantalla', 'AREA')
    def pon_cel(dx=0.0, dy=0.0, g_=0.0):
        cel.matrix_world = Matrix.Translation((CX + dx, CY + dy, CEL_GR / 2 + 0.004)) @ Matrix.Rotation(CG + math.radians(g_), 4, 'Z') @ Matrix.Rotation(-math.pi / 2, 4, 'X')
    def vidrio():
        bpy.context.view_layer.update()
        b, m, a_ = F_['bisel'], cel.matrix_world, F_['aro'] * MM
        x0, z1, z0, f = CEL_AN / 2 - a_ - b[0] * MM, CEL_AL / 2 - a_ - b[1] * MM, -CEL_AL / 2 + a_ + b[2] * MM, -CEL_GR / 2 - 0.0115
        return [tuple(m @ Vector(v)) for v in ((-x0, f, z1), (x0, f, z1), (x0, f, z0), (-x0, f, z0))]
    pon_cel()

# ── La luz: de arriba a la derecha, como en toda la página ──
S.luz('sol', (12, 8, 17), (0, 0.4, 0), 2.4, 4700, (1, 0.95, 0.88))
S.luz('techo', (-4, 2, 18), (0, 0, 0), 14, 900, (0.92, 0.94, 1.0)).visible_glossy = False  # en el café y en el vidrio se vería como un velo gris
S.luz('relleno', (-13, -9, 9), (0, 0, 0), 8, 420, (0.94, 0.95, 1.0)).visible_glossy = False
S.luz('brillo', (3.5, 13, 9), (0, 1, 0), 6, 520, (1, 0.97, 0.92), alto=2.2)

# desde arriba, tantito inclinada: así la taza tiene cuerpo
S.camara((0, -8.6 if A else -8.2, 24.4 if A else 22.4), (0, -0.55 if A else -0.10, 0), lente=88 if A else 92, enfoque=(0, 0.4, 0.1), f=22)
ESQ = [tuple(en_hoja(u, v)) for u, v in ((0, 0), (1, 0), (1, 1), (0, 1))]
S.encaja(ESQ, ((0.075, 0.140, 0.905, 0.725) if LIB else (0.075, 0.115, 0.905, 0.700)) if A else (0.350, 0.055, 0.640, 0.955) if LIB else (0.480, 0.055, 0.770, 0.955))
S.plano('hoja', ESQ)
S.rango, S.fino = (21.0, 28.5), 3

# ── Qué pasa en cada cuadro ──────────────────────────────────────────────────────────────────────────────────────────
Q = []  # de cada cuadro, su estado
if LIB:
    CAIDA = [0, 0, 2, 7, 19, 41, 70, 91, 84, 90, 88, 90]
    def renglon(i, q):
        t, m, _ = ESCRITO[i]; x = (m[0] + (m[1] - m[0]) * q) / TW
        return x, Y1 + i * RENGLON - 0.012 + 0.010 * math.sin(q * 41)
    Q += [('escribe', 0.0, 0.0)] * 4
    for i, n in enumerate((9, 8, 7)):
        Q += [('escribe', i + (j + 1) / n, 0.0) for j in range(n)] + ([('escribe', i + 1.0, 0.0)] if i < 2 else [])
    Q += [('escribe', 3.0, 0.0)] * 2
    Q += [('jala', 3.0, t_) for t_ in (0.25, 0.60, 0.88, 1.0)]
    T0 = len(Q)
    for j in range(38):  # lo rápido, cuadro por cuadro; ya que nada más se riega, de dos en dos
        Q.append(('tira', j if j < 12 else j - j % 2, 0))
    def acomoda(e):
        que, k, m = e
        if que == 'escribe':
            i = min(2, int(k - 1e-6)) if k > 0 else 0; q = k - i
            u, v = renglon(i, q); fin = pon_pluma(en_hoja(u, v, 0.02), z=0.0 if 0 < k < 3 else 0.10)
            pon_hilo(fin, 0.0); pon_taza(0); pon_charco(0); hoja_mojada(k, 0, 0)
        elif que == 'jala':
            # acabó, y se va: el hilito se estira
            a, b = en_hoja(*renglon(2, 1.0), 0.02), en_hoja(0.02, 0.86, 0.0) + Vector((-0.9 if not A else -0.35, -0.4, -GRUESO))
            q = m; pos = a.lerp(b, q); pos.z = 0.10 + 0.5 * math.sin(q * math.pi)
            fin = pon_pluma(pos, (0.46 + 0.10 * q, -0.52 + 1.0 * q), 0.72 - 0.60 * q); pon_hilo(fin, q); pon_taza(0); pon_charco(0); hoja_mojada(3, 0, 0)
        else:
            j = k; b = en_hoja(0.02, 0.86, 0.0) + Vector((-0.9 if not A else -0.35, -0.4, -GRUESO)); b.z = 0.10
            fin = pon_pluma(b, (0.56, 0.48), 0.12); ca = CAIDA[min(j, len(CAIDA) - 1)]
            pon_hilo(fin, 1.0 if j < 7 else 0.75)
            pon_taza(ca, 0.0, 0 if j < 8 else min(26, (j - 7) * 5), suave(min(1, max(0, (j - 7) / 9))))
            t = 0 if j < 5 else 3.15 * (1 - (1 - min(1, (j - 4) / 24)) ** 2.0)
            corre = suave(min(1, max(0, (j - 9) / 26)))
            global AZULEA
            ink = hoja_mojada(3, t, corre)
            AZULEA = np.clip(gaussian_filter(zoom(ink, 0.25, order=1), 5) * 2.2, 0, 1)
            pon_charco(t, corre)
else:
    CAIDA = [0, 3, 11, 28, 55, 84, 92, 85, 90, 88, 90]
    Q += [('calma', 0)] * 8
    Q += [('vibra', v) for v in (1, -1, 2, -2, 3, -3, 4, 5)]
    T0 = len(Q)
    Q += [('tira', j if j < 12 else j - j % 2) for j in range(32)]
    def acomoda(e):
        que, j = e
        if que == 'calma': pon_cel(); pon_taza(0); pon_charco(0)
        elif que == 'vibra':
            # llega un mensaje: vibra, camina tantito y topa con la taza
            pon_cel(0.045 * abs(j) * 0.80, 0.045 * abs(j) * 0.40, 1.6 * (1 if j > 0 else -1) if abs(j) < 5 else 0); pon_taza(0); pon_charco(0)
        else:
            pon_cel(0.18, 0.09, 0); pon_taza(CAIDA[min(j, len(CAIDA) - 1)], 0, 0 if j < 7 else min(16, (j - 6) * 4), suave(min(1, max(0, (j - 6) / 8))))
            pon_charco(0 if j < 3 else (2.05 if A else 2.75) * (1 - (1 - min(1, (j - 2) / 24)) ** 2.0))
            for i, o in enumerate(GOTAS): o.hide_render = j < 6 + i % 4
    # gotas que brincan encima del vidrio
    GOTAS = []
    for i, (u, v, k_) in enumerate(((0.90, 0.45, 0.130), (0.74, 0.55, 0.075), (0.88, 0.63, 0.055), (0.95, 0.55, 0.080), (0.62, 0.47, 0.040), (0.83, 0.36, 0.062), (0.52, 0.60, 0.030))):
        x, y = (u - 0.5) * CEL_AN, (0.5 - v) * CEL_AL
        GOTAS.append(c.gota(CX + 0.18 + x * math.cos(CG) - y * math.sin(CG), CY + 0.09 + x * math.sin(CG) + y * math.cos(CG), k_, (0.05, 0.016, 0.004), CEL_GR + 0.018, 1.15, 30)); GOTAS[-1].hide_render = True

print(f'[{S.nombre}] {len(Q)} cuadros · el café se tira en el {T0}', flush=True)
mas = {'lineas': [[round(v, 5) for v in S.esquinas([tuple(en_hoja(a / TW, Y1 + i * RENGLON - 0.042)), tuple(en_hoja(b / TW, Y1 + i * RENGLON - 0.042)), tuple(en_hoja(b / TW, Y1 + i * RENGLON + 0.010)), tuple(en_hoja(a / TW, Y1 + i * RENGLON + 0.010))])[:8]] for i, (_, (a, b), _) in enumerate(ESCRITO)], 'palabras': PALABRAS} if LIB else {}

if HOJA:
    for i in HOJA:
        if i < len(Q): acomoda(Q[i]); S._render(os.path.join(S.dir, f'h-{i:03d}.png'), S.muestras); print('cuadro', i, flush=True)
    sys.exit()
if not CORTO:
    acomoda(Q[-1])
    if not LIB:
        S.plano('pantalla', vidrio())
    S.foto()
    S.guarda(**mas)
    if LIB and '--profundidad' not in sys.argv:
        # por dónde se riega la tinta hasta llenar la pantalla: primero las letras, luego lo mojado, luego todo
        np.save(os.path.join(S.dir, 'llega.npy'), LLEGA); json.dump({'mx': MX, 'my': MY, 'g': G_}, open(os.path.join(S.dir, 'llega.json'), 'w'))
    sys.exit()

t0, orden_, estados, quien = time.time(), [], [], {}
for e in Q:
    if e not in quien: quien[e] = len(estados); estados.append(e)
    orden_.append(quien[e])
# De cada estado se renderiza nada más lo que cambió contra el de antes, con todo y su sombra: se va pegando uno encima del otro
from bpy_extras.object_utils import world_to_camera_view
SOL = Vector((12, 7.6, 17))
donde_va, antes, movidos = [], None, {}


def cambia(e):
    """El rectángulo de la foto que ocupa lo que se movió para llegar a este estado."""
    bpy.context.view_layer.update()
    j = e[1] if e[0] == 'tira' else -1
    l = ([plu, hilo] if j < 9 else []) + [taza] if LIB else [cel, taza] + [g_ for g_ in GOTAS if not g_.hide_render]
    ps = []
    for o in l + ([charco] if charco else []):
        m = tuple(round(v, 5) for f in o.matrix_world for v in f)
        if o not in (charco, hilo if LIB else None) and movidos.get(o.name) == m: continue
        movidos[o.name] = m
        for q in (o, *o.children_recursive):
            if q.type not in ('MESH', 'CURVE', 'FONT') or q.hide_render: continue
            for c_ in q.bound_box:
                P = q.matrix_world @ Vector(c_)
                for k_ in (P, P - SOL * (max(0, P.z) * 1.12 / SOL.z)):
                    v = world_to_camera_view(S.s, S.cam, k_); ps.append((v.x * S.W, (1 - v.y) * S.H))
    if not ps: return antes or [0, 0, S.W, S.H]
    m = 44 * S.k
    return [int(max(0, min(p_[0] for p_ in ps) - m)), int(max(0, min(p_[1] for p_ in ps) - m)), int(min(S.W, max(p_[0] for p_ in ps) + m)), int(min(S.H, max(p_[1] for p_ in ps) + m))]


vidrios = []
for n, e in enumerate(estados):
    acomoda(e)
    caja = cambia(e); reg = [min(caja[0], antes[0]), min(caja[1], antes[1]), max(caja[2], antes[2]), max(caja[3], antes[3])] if antes else None
    antes = caja; donde_va.append(reg)
    if not LIB: vidrios.append(S.esquinas(vidrio())[:8])
    ruta = os.path.join(S.dir, f'e-{n:03d}.png')
    if '--sigue' in sys.argv and os.path.exists(ruta): continue
    S._render(ruta, S.muestras, reg)
    if n % 10 == 0: print(f'[{S.nombre}] {n} de {len(estados)} en {time.time() - t0:.0f} s', flush=True)
json.dump({'w': S.W, 'h': S.H, 'orden': orden_, 'region': donde_va, 'sobre': 'anterior', 'vidrios': vidrios, 'cae': T0, 'modelo': 'pro17', **mas}, open(os.path.join(S.dir, 'corto.json'), 'w'))
print(f'[{S.nombre}] corto listo: {len(estados)} estados en {time.time() - t0:.0f} s', flush=True)

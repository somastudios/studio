"""Lo que hay en la esquina y lo que flota: cada función hace una cosa, parada en su base."""
import math
import os
import random

import bpy  # antes que mathutils: él lo trae
from mathutils import Vector

import taller as T
from taller import bola, caja, cil, copia, foco, grupo, hoja, letrero, mat, placa, redondo, rejilla, torno, tubo, vidrio

TEX = T.TEX
seno, coseno, pi = math.sin, math.cos, math.pi


def tx(n):
    return os.path.join(TEX, n + '.png')


# ── Materiales de siempre ──
def acero():
    return mat('acero', (0.62, 0.63, 0.65), metal=1, rug=0.26, varia=0.06, grano=0.12, fino=160, onda=0.12, ancho=7)


def fierro(nombre='fierro', color=(0.03, 0.03, 0.035)):
    return mat(nombre, color, rug=0.42, varia=0.15, gasta=(0.16, 0.055, 0.02), gasto=0.35, escala=9, grano=0.25, fino=90)


def oxido():
    return mat('oxido', (0.22, 0.075, 0.03), rug=0.85, varia=0.35, escala=14, grano=0.8, fino=70)


def plastico(nombre, color, rug=0.32, **k):
    return mat(nombre, color, rug=rug, varia=0.05, grano=0.06, fino=200, suciedad=0.16, **k)


def lamina(nombre, color, **k):
    return mat(nombre, color, rug=0.36, varia=0.08, gasta=(0.30, 0.13, 0.07), gasto=0.22, escala=6, onda=0.18, ancho=4, **k)


def madera(nombre='madera', color=(0.42, 0.24, 0.11)):
    return mat(nombre, color, rug=0.6, varia=0.3, escala=5, grano=0.35, fino=40)


def concreto(nombre='concreto', color=(0.40, 0.385, 0.36), **k):
    return mat(nombre, color, rug=0.88, varia=0.14, suciedad=0.3, sucio=(0.13, 0.11, 0.09), grano=0.7, fino=42, onda=0.25, ancho=5, **k)


# ── Taquería ──
def trompo(pos, giro=(0, 0, 0), esc=1):
    """El trompo de pastor con su piña, en su base con quemador."""
    carne = mat('pastor', (0.55, 0.115, 0.035), rug=0.42, varia=0.34, escala=11, gasta=(0.10, 0.022, 0.012), gasto=0.55, grano=0.9, fino=24, onda=0.9, ancho=11, Coat_Weight=0.35, Coat_Roughness=0.25, Subsurface_Weight=0.05)
    pina = mat('pina', (0.86, 0.50, 0.045), rug=0.42, varia=0.22, escala=16, gasta=(0.42, 0.18, 0.03), gasto=0.3, grano=0.7, fino=30)
    hojas = mat('hoja-pina', (0.09, 0.20, 0.05), rug=0.5, varia=0.35, escala=8)
    a = acero()
    rnd = random.Random(4)
    with grupo('trompo', pos, giro, esc) as g:
        caja('base', (0.46, 0.40, 0.05), (0, 0.04, 0.025), a, 0.012)
        torno('charola', [(0, 0.05), (0.20, 0.05), (0.225, 0.075), (0.215, 0.078), (0.19, 0.06), (0, 0.06)], a)
        cil('eje', 0.009, 0.92, (0, 0, 0.05), a, 0.003, lados=16)
        # la carne: capas, más ancha arriba
        n = 34
        perfil = [(0.0, 0.10)]
        for i in range(n):
            k = i / (n - 1)
            r = 0.062 + 0.088 * k ** 0.8 - 0.05 * max(0, k - 0.86) / 0.14
            z = 0.10 + 0.50 * k
            perfil += [(r - 0.008, z), (r + 0.003, z + 0.004), (r + 0.002, z + 0.0105), (r - 0.007, z + 0.0135)]
        perfil.append((0.0, 0.617))
        fase = [rnd.uniform(0, 6.3) for _ in range(80)]
        torno('carne', perfil, carne, lados=96, liso=60, onda=lambda an, z: 1 + 0.035 * seno(3 * an + fase[int(z * 70) % 80]) + 0.022 * seno(9 * an + fase[int(z * 90) % 80] * 2) + 0.012 * seno(23 * an + z * 300))
        # la piña con su corte en gajos y su penacho
        torno('pina', [(0, 0.62), (0.05, 0.62), (0.072, 0.645), (0.076, 0.70), (0.066, 0.75), (0.03, 0.775), (0, 0.777)], pina, lados=60, liso=30, onda=lambda an, z: 1 + 0.03 * abs(seno(6 * an + 34 * z)) + 0.03 * abs(seno(6 * an - 34 * z)))
        for i in range(26):
            an, k = i * 2.4, i / 26
            lar, inc = 0.09 + 0.07 * (1 - k) * rnd.uniform(0.8, 1.2), 0.25 + 1.0 * (1 - k)
            hoja(f'hoja{i}', lambda u, v, an=an, lar=lar, inc=inc: ((u - 0.5) * 0.022 * (1 - v) ** 0.7, lar * v * seno(inc) * (0.6 + 0.4 * v), 0.775 + lar * v * coseno(inc) - 0.01 * abs(u - 0.5)), 3, 7, hojas, giro=(0, 0, math.degrees(an)))
        # el quemador de atrás, con su rejilla al rojo
        caja('respaldo', (0.30, 0.03, 0.62), (0, 0.235, 0.38), a, 0.008)
        for i in range(3):
            caja(f'panal{i}', (0.24, 0.012, 0.16), (0, 0.214, 0.19 + 0.19 * i), foco('brasa', (1.0, 0.17, 0.02), 5.5), 0.004)
            for j in range(9):
                caja(f'reja{i}{j}', (0.004, 0.008, 0.166), (-0.112 + 0.028 * j, 0.205, 0.19 + 0.19 * i), fierro(), 0.001)
        for x in (-0.17, 0.17):
            cil('poste', 0.008, 0.86, (x, 0.235, 0.05), a, 0.002, lados=12)
        T.punto('calor', (0, 0.13, 0.36), 5, (1, 0.32, 0.08), 0.08, g)
    return g


def mesa_trompo(pos, giro=(0, 0, 0)):
    a = acero()
    with grupo('mesa-trompo', pos, giro) as g:
        caja('cubierta', (0.72, 0.58, 0.04), (0, 0, 0.84), a, 0.01)
        caja('faldon', (0.68, 0.54, 0.42), (0, 0, 0.60), lamina('lamina-roja', (0.52, 0.035, 0.028)), 0.01)
        for x in (-0.31, 0.31):
            for y in (-0.24, 0.24):
                caja('pata', (0.035, 0.035, 0.84), (x, y, 0.42), a, 0.004)
        cil('gas', 0.11, 0.34, (0, 0.02, 0.02), lamina('gris-gas', (0.42, 0.44, 0.45)), 0.04)
    return g


def banco(pos, color=(0.55, 0.03, 0.025), giro=(0, 0, 0)):
    a = acero()
    with grupo('banco', pos, giro) as g:
        torno('asiento', [(0, 0.66), (0.15, 0.66), (0.165, 0.675), (0.168, 0.70), (0.155, 0.725), (0.10, 0.733), (0, 0.735)], plastico('vinil-' + str(color[0]), color, 0.28))
        torno('aro', [(0.158, 0.655), (0.172, 0.655), (0.172, 0.68), (0.158, 0.68)], a)
        for i in range(4):
            an = pi / 4 + i * pi / 2
            tubo('pata', [(0.10 * coseno(an), 0.10 * seno(an), 0.66), (0.21 * coseno(an), 0.21 * seno(an), 0.0)], 0.011, a, suave=False)
        tubo('descanso', [(0.172 * coseno(i * pi / 12), 0.172 * seno(i * pi / 12), 0.22) for i in range(24)], 0.007, a, cierra=True)
    return g


def silla_plastico(pos, giro=(0, 0, 0), color=(0.62, 0.028, 0.022)):
    """La silla de plástico de todas las fiestas."""
    m = plastico('silla', color, 0.36)
    with grupo('silla', pos, giro) as g:
        hoja('asiento', lambda u, v: ((u - 0.5) * (0.46 - 0.05 * v), (v - 0.5) * 0.44, 0.43 - 0.022 * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2) - 0.018 * max(0, 0.25 - v) * 8 * 0.5), 15, 13, m, grueso=0.007)
        hoja('respaldo', lambda u, v: ((u - 0.5) * (0.42 + 0.05 * seno(v * pi)), 0.215 + 0.12 * v + 0.045 * (2 * u - 1) ** 2 * -1, 0.44 + 0.42 * v - 0.05 * (2 * u - 1) ** 4 * v), 15, 13, m, grueso=0.007)
        for x in (-1, 1):
            for y, z in ((-1, 0), (1, 0)):
                tubo('pata', [(x * 0.20, y * 0.19, 0.425), (x * 0.245, y * 0.245, 0)], 0.017, m, suave=False)
            tubo('brazo', [(x * 0.215, 0.25, 0.64), (x * 0.265, 0.14, 0.655), (x * 0.27, -0.06, 0.65), (x * 0.255, -0.19, 0.60), (x * 0.232, -0.20, 0.42)], 0.015, m)
    return g


def mesa_plastico(pos, giro=(0, 0, 0), color=(0.62, 0.028, 0.022)):
    m = plastico('silla', color, 0.36)
    with grupo('mesa', pos, giro) as g:
        caja('cubierta', (0.74, 0.74, 0.025), (0, 0, 0.72), m, 0.012, 3)
        caja('borde', (0.70, 0.70, 0.05), (0, 0, 0.69), m, 0.01)
        for x in (-1, 1):
            for y in (-1, 1):
                tubo('pata', [(x * 0.29, y * 0.29, 0.68), (x * 0.345, y * 0.345, 0)], 0.022, m, suave=False)
    return g


def plato(pos, giro=(0, 0, 0), tacos=3, esc=1):
    """Plato de plástico con su bolsa, y los tacos con todo."""
    pl = plastico('plato', (0.80, 0.34, 0.05), 0.3)
    tor = mat('tortilla', (0.82, 0.60, 0.29), rug=0.72, varia=0.10, escala=22, gasta=(0.36, 0.17, 0.06), gasto=0.34, grano=0.4, fino=60)
    car = mat('pastor', (0.55, 0.115, 0.035))
    ver, ceb = mat('cilantro', (0.06, 0.24, 0.03), rug=0.6, varia=0.4, escala=40), mat('cebolla', (0.86, 0.86, 0.80), rug=0.35, varia=0.06)
    pin = mat('pina', (0.86, 0.50, 0.045))
    rnd = random.Random(int(abs(pos[0]) * 100) + tacos)
    with grupo('plato', pos, giro, esc) as g:
        torno('plato', [(0, 0), (0.075, 0), (0.085, 0.006), (0.125, 0.018), (0.128, 0.021), (0.12, 0.021), (0.08, 0.010), (0, 0.007)], pl, esc=(1.15, 0.85, 1))
        for t in range(tacos):
            y = (t - (tacos - 1) / 2) * 0.052
            with grupo('taco', (0, y, 0.016), (0, 0, rnd.uniform(-8, 8))):
                R = 0.062
                hoja('tortilla', lambda u, v: (lambda a, r: ((r * coseno(a)), 0.020 * (1 if seno(a) > 0 else -1) * (abs(seno(a)) ** 0.8) * (r / R) * 0.9, abs(r * seno(a)) * 0.86 + 0.002 * seno(9 * a)))(u * 2 * pi, 0.004 + (R - 0.004) * v), 49, 8, tor, grueso=0.0022)
                for i in range(22):
                    x = rnd.uniform(-0.046, 0.046)
                    h = 0.050 * math.sqrt(max(0, 1 - (x / 0.062) ** 2))
                    caja('c', (rnd.uniform(0.010, 0.020), rnd.uniform(0.006, 0.012), rnd.uniform(0.005, 0.010)), (x, rnd.uniform(-0.011, 0.011), h - rnd.uniform(0.0, 0.016)), car, 0.002, 1, (rnd.uniform(0, 180),) * 3)
                for i in range(13):
                    x = rnd.uniform(-0.040, 0.040)
                    h = 0.050 * math.sqrt(max(0, 1 - (x / 0.062) ** 2)) + 0.004
                    caja('o', (0.0055, 0.0045, 0.0045), (x, rnd.uniform(-0.012, 0.012), h), ceb, 0.001, 1, (rnd.uniform(0, 180),) * 3)
                    caja('v', (0.008, 0.005, 0.0012), (x + rnd.uniform(-0.01, 0.01), rnd.uniform(-0.013, 0.013), h + 0.003), ver, 0, 1, (rnd.uniform(0, 180),) * 3)
                caja('p', (0.018, 0.013, 0.005), (rnd.uniform(-0.02, 0.02), 0, 0.058), pin, 0.0015, 1, (18, 12, 30))
    return g


def limon(pos, giro=(0, 0, 0), medio=False, esc=1):
    c = mat('limon', (0.17, 0.38, 0.035), rug=0.32, varia=0.18, escala=30, grano=0.5, fino=260, Coat_Weight=0.3)
    with grupo('limon', pos, giro, esc) as g:
        torno('limon', [(0, -0.030), (0.006, -0.0285), (0.016, -0.023), (0.0235, -0.011), (0.0245, 0), (0.0235, 0.011), (0.016, 0.023), (0.006, 0.0285), (0, 0.030)][:5 if medio else 9] + ([(0, 0)] if medio else []), c, lados=36, liso=70)
        if medio:
            torno('pulpa', [(0.0215, 0.0004), (0, 0.0006)], mat('pulpa', (0.60, 0.74, 0.22), rug=0.18, varia=0.12, escala=50, Coat_Weight=0.6), lados=36)
            for i in range(9):
                caja('gajo', (0.0195, 0.0009, 0.0006), (0.0098 * coseno(i * 2 * pi / 9), 0.0098 * seno(i * 2 * pi / 9), 0.0010), mat('piel-limon', (0.86, 0.90, 0.66), rug=0.5), 0, 1, (0, 0, i * 40))
    return g


def salsa(pos, color=(0.42, 0.02, 0.012), giro=(0, 0, 0), nombre='salsa'):
    m = plastico('bote-' + nombre, color, 0.28)
    with grupo(nombre, pos, giro) as g:
        torno('bote', [(0, 0), (0.030, 0), (0.034, 0.005), (0.034, 0.115), (0.029, 0.132), (0.016, 0.139), (0.016, 0.150), (0, 0.150)], m, lados=32)
        torno('pico', [(0.0145, 0.150), (0.0145, 0.160), (0.004, 0.200), (0.0022, 0.206), (0, 0.206)], m, lados=24)
    return g


def servilletero(pos, giro=(0, 0, 0)):
    a = acero()
    with grupo('servilletero', pos, giro) as g:
        caja('cuerpo', (0.10, 0.12, 0.17), (0, 0, 0.085), a, 0.012, 3)
        caja('papel', (0.012, 0.085, 0.135), (-0.047, 0, 0.09), mat('papel', (0.86, 0.85, 0.82), rug=0.9, varia=0.03), 0.002)
        hoja('serv', lambda u, v: (-0.054 - 0.03 * v ** 2, (u - 0.5) * 0.08, 0.05 + 0.10 * v + 0.004 * seno(u * 9)), 9, 9, mat('papel', (0.86, 0.85, 0.82)))
    return g


def celular(pos, giro=(0, 0, 0), pantalla=None, esc=1):
    with grupo('celular', pos, giro, esc) as g:
        caja('cuerpo', (0.074, 0.0085, 0.154), (0, 0, 0), mat('cel', (0.02, 0.021, 0.024), rug=0.25, metal=0.6, varia=0.04), 0.0038, 4)
        r, c = 0.0085, []
        for cx, cz, a0 in ((0.0345 - r, 0.0745 - r, 0), (-0.0345 + r, 0.0745 - r, 90), (-0.0345 + r, -0.0745 + r, 180), (0.0345 - r, -0.0745 + r, 270)):
            c += [(cx + r * coseno(math.radians(a0 + 90 * i / 6)), cz + r * seno(math.radians(a0 + 90 * i / 6))) for i in range(7)]
        vid = foco('pantalla-cel', (0.30, 0.52, 1.0), 2.2) if not pantalla else mat('pantalla-' + pantalla, (0, 0, 0), rug=0.1, varia=0, imagen=tx(pantalla), uv=True, brilla=((1, 1, 1), 1.6))
        if pantalla:
            letrero('vidrio', 0.069, 0.149, vid, (0, -0.0046, 0))
        else:
            placa('vidrio', [c], 0.0006, vid, (0, -0.0043, 0), (90, 0, 0), 0.0001)
    return g


def libreta(pos, giro=(0, 0, 0), esc=1):
    """La de fiado, con su pluma amarrada."""
    pasta, papel = mat('pasta', (0.05, 0.10, 0.28), rug=0.5, varia=0.12, gasta=(0.5, 0.45, 0.38), gasto=0.3, escala=16), mat('papel', (0.86, 0.85, 0.82))
    with grupo('libreta', pos, giro, esc) as g:
        caja('pasta', (0.150, 0.004, 0.208), (0, 0.007, 0), pasta, 0.0012)
        caja('hojas', (0.144, 0.010, 0.202), (0.001, 0.0, 0), papel, 0.001)
        letrero('hoja', 0.144, 0.202, mat('hoja-libreta', (0.9, 0.9, 0.86), rug=0.85, varia=0.02, imagen=tx('libreta'), uv=True), (0.001, -0.0056, 0))
        for i in range(17):
            z = -0.092 + 0.0115 * i
            tubo('aro', [(-0.0735 + 0.0075 * coseno(a), 0.001 + 0.0095 * seno(a), z) for a in [2 * pi * k / 12 for k in range(12)]], 0.0009, acero(), cierra=True, lados=3)
        with grupo('pluma', (0.105, -0.03, -0.02), (18, 8, 24)):
            cil('p', 0.0038, 0.125, (0, 0, -0.06), plastico('pluma', (0.03, 0.08, 0.42)), 0.001, lados=16)
            torno('punta', [(0.0038, -0.06), (0.0008, -0.075), (0, -0.0755)], acero(), lados=16)
        tubo('hilo', [(0.07, 0.004, 0.10), (0.10, -0.02, 0.14), (0.15, -0.05, 0.10), (0.13, -0.045, 0.04), (0.111, -0.035, 0.035)], 0.0011, mat('hilo', (0.75, 0.70, 0.6), rug=0.9), lados=3)
    return g


def calculadora(pos, giro=(0, 0, 0), esc=1):
    neg = plastico('calcu', (0.10, 0.10, 0.11), 0.4)
    with grupo('calculadora', pos, giro, esc) as g:
        caja('cuerpo', (0.105, 0.018, 0.150), (0, 0, 0), neg, 0.006, 3)
        caja('lcd', (0.085, 0.002, 0.030), (0, -0.0092, 0.050), mat('lcd', (0.33, 0.40, 0.30), rug=0.15, varia=0.02), 0.001)
        for f in range(5):
            for c in range(4):
                col = (0.75, 0.16, 0.05) if (f, c) == (0, 0) else (0.72, 0.72, 0.70) if c < 3 else (0.30, 0.31, 0.33)
                caja('t', (0.0165, 0.006, 0.0125), (-0.0325 + 0.0216 * c, -0.0108, 0.022 - 0.0205 * f), plastico(f'tecla{col[0]}', col, 0.45), 0.0022, 2)
    return g


def garrafon(pos, giro=(0, 0, 0), esc=1):
    """Garrafón de agua, a medio llenar."""
    m = mat('garrafon', (0.20, 0.46, 0.86), rug=0.08, varia=0.03, Transmission_Weight=0.92, IOR=1.18, grano=0.03, fino=40)
    ondas = []
    for i in range(41):
        z = 0.012 + 0.335 * i / 40
        ondas.append((0.133 - 0.006 * (0.5 + 0.5 * coseno(z * 78)), z))
    with grupo('garrafon', pos, giro, esc) as g:
        torno('garrafon', [(0, 0.02), (0.09, 0.012), (0.12, 0)] + ondas + [(0.125, 0.365), (0.09, 0.405), (0.045, 0.432), (0.028, 0.445), (0.027, 0.485), (0, 0.486)], m, lados=56, liso=60)
        torno('tapa', [(0.031, 0.462), (0.031, 0.492), (0.027, 0.497), (0, 0.497)], plastico('tapa-g', (0.05, 0.16, 0.6)), lados=36)
    return g


def caja_refresco(pos, giro=(0, 0, 0), color=(0.62, 0.05, 0.03), botellas=((0.16, 0.05, 0.02), (0.55, 0.20, 0.02), (0.10, 0.30, 0.06))):
    m = plastico(f'reja{color[0]}{color[1]}', color, 0.42)
    rnd = random.Random(int(pos[2] * 100) + int(color[0] * 50))
    with grupo('refrescos', pos, giro) as g:
        W, D, H = 0.42, 0.30, 0.20
        caja('fondo', (W, D, 0.014), (0, 0, 0.007), m, 0.003)
        for y in (-1, 1):
            for z, h in ((0.05, 0.075), (0.175, 0.05)):
                caja('lado', (W, 0.012, h), (0, y * (D / 2 - 0.006), z), m, 0.003)
            for x in (-0.2, -0.1, 0, 0.1, 0.2):
                caja('v', (0.014, 0.012, H), (x * 1.02, y * (D / 2 - 0.006), H / 2), m, 0.003)
        for x in (-1, 1):
            caja('lado', (0.012, D, 0.075), (x * (W / 2 - 0.006), 0, 0.05), m, 0.003)
            caja('lado', (0.012, D, 0.05), (x * (W / 2 - 0.006), 0, 0.175), m, 0.003)
        base = {}
        for i in range(4):
            for j in range(3):
                if rnd.random() < 0.12:
                    continue
                c = rnd.choice(botellas)
                p = (-0.15 + 0.10 * i, -0.095 + 0.095 * j, 0.015)
                if c in base:
                    with grupo('b', p) as q:
                        for o in base[c].children:
                            n = o.copy()
                            T.s.collection.objects.link(n)
                            n.parent = q
                    continue
                with grupo('b', p) as q:
                    torno('vid', [(0, 0), (0.028, 0), (0.031, 0.006), (0.030, 0.06), (0.026, 0.085), (0.030, 0.12), (0.029, 0.15), (0.014, 0.205), (0.0125, 0.235), (0, 0.235)], mat(f'refresco{c[0]}{c[1]}', c, rug=0.07, varia=0.04, Coat_Weight=0.7, Coat_Roughness=0.04), lados=24)
                    torno('cor', [(0.0145, 0.226), (0.0155, 0.229), (0.0145, 0.238), (0, 0.239)], mat('corcholata', (0.75, 0.72, 0.66), metal=0.7, rug=0.35), lados=20)
                base[c] = q
    return g


def cubeta(pos, giro=(0, 0, 0), color=(0.80, 0.80, 0.77), planta=False):
    m = plastico(f'cubeta{color[0]}', color, 0.4, gasta=(0.24, 0.30, 0.42), gasto=0.3)
    with grupo('cubeta', pos, giro) as g:
        torno('cubeta', [(0, 0.004), (0.118, 0), (0.122, 0.006), (0.145, 0.33), (0.154, 0.332), (0.154, 0.350), (0.145, 0.352), (0.139, 0.345), (0.117, 0.012), (0, 0.012)], m, lados=48)
        for z in (0.27, 0.30):
            torno('anillo', [(0.1415, z), (0.150, z), (0.150, z + 0.006), (0.1415, z + 0.006)], m)
        tubo('asa', [(-0.152, 0, 0.315), (-0.15, -0.06, 0.24), (0, -0.165, 0.17), (0.15, -0.06, 0.24), (0.152, 0, 0.315)], 0.0028, acero())
        if planta:
            torno('tierra', [(0.139, 0.315), (0, 0.325)], mat('tierra', (0.07, 0.045, 0.03), rug=1, grano=1, fino=60))
            sab = mat('sabila', (0.13, 0.27, 0.12), rug=0.4, varia=0.2, escala=20, Coat_Weight=0.15)
            rnd = random.Random(3)
            for i in range(17):
                an, k = i * 2.4, i / 17
                lar, inc = 0.40 - 0.14 * k + rnd.uniform(-0.04, 0.04), 1.05 - 0.85 * k
                hoja('penca', lambda u, v, an=an, lar=lar, inc=inc: ((u - 0.5) * 0.062 * (1 - v ** 1.8), 0.02 + lar * v * seno(inc) * (1 - 0.18 * v), 0.32 + lar * v * coseno(inc) - 0.05 * inc * v * v + 0.018 * (2 * abs(u - 0.5)) * (1 - v)), 5, 12, sab, giro=(0, 0, math.degrees(an)), grueso=0.012)
    return g


def refri(pos, giro=(0, 0, 0)):
    """Refrigerador de refrescos, prendido."""
    with grupo('refri', pos, giro) as g:
        c = lamina('refri', (0.74, 0.74, 0.72))
        for x in (-0.31, 0.31):
            caja('lado', (0.04, 0.56, 1.8), (x, 0, 0.95), c, 0.008)
        caja('atras', (0.62, 0.03, 1.8), (0, 0.27, 0.95), c, 0.004)
        caja('abajo', (0.66, 0.58, 0.16), (0, 0, 0.10), c, 0.01)
        caja('arriba', (0.66, 0.60, 0.22), (0, 0, 1.80), lamina('refri-azul', (0.05, 0.16, 0.48)), 0.012)
        T.area('luz-refri', (0, -0.18, 1.66), (0, 0.05, 0), 0.5, 16, (0.86, 0.94, 1), 0.1).parent = g
        cols = [(0.58, 0.03, 0.02), (0.80, 0.42, 0.02), (0.05, 0.30, 0.08), (0.05, 0.14, 0.52), (0.75, 0.73, 0.70), (0.22, 0.05, 0.02)]
        rnd = random.Random(8)
        for i in range(5):
            z = 0.22 + 0.285 * i
            caja('repisa', (0.58, 0.46, 0.008), (0, 0.02, z), acero(), 0.002)
            q = rnd.sample(cols, 3)
            for j in range(8):
                caja('lata', (0.056, 0.30, 0.17 if i % 2 else 0.20), (-0.246 + 0.0703 * j, 0.0, z + (0.09 if i % 2 else 0.105)), plastico(f'lata{q[j * 3 // 8][0]}{q[j * 3 // 8][1]}', q[j * 3 // 8], 0.25), 0.022, 3)
        caja('puerta', (0.58, 0.012, 1.46), (0, -0.285, 0.94), vidrio(), 0.002)
        for x in (-0.295, 0.295):
            caja('m', (0.03, 0.03, 1.5), (x, -0.285, 0.94), acero(), 0.004)
        caja('jala', (0.02, 0.03, 0.4), (0.25, -0.315, 1.0), acero(), 0.006)
    return g


def plancha(pos, giro=(0, 0, 0)):
    a = acero()
    rnd = random.Random(2)
    with grupo('plancha', pos, giro) as g:
        caja('mueble', (1.3, 0.62, 0.84), (0, 0, 0.42), a, 0.012)
        caja('plancha', (1.24, 0.54, 0.03), (0, 0, 0.865), mat('comal', (0.035, 0.03, 0.028), metal=0.7, rug=0.42, varia=0.3, escala=7), 0.006)
        for i in range(60):
            caja('carne', (rnd.uniform(0.02, 0.05), rnd.uniform(0.015, 0.03), 0.012), (rnd.uniform(-0.5, 0.05), rnd.uniform(-0.2, 0.2), 0.888), mat('pastor', (0.5, 0.1, 0.03)), 0.003, 1, (0, 0, rnd.uniform(0, 180)))
        tor = mat('tortilla', (0.82, 0.60, 0.29))
        for x, y in ((0.25, -0.12), (0.41, -0.10), (0.30, 0.06), (0.47, 0.08)):
            cil('t', 0.07, 0.003, (x, y, 0.881), tor, 0.001, lados=32)
        for i in range(5):
            cil('perilla', 0.022, 0.025, (-0.5 + 0.25 * i, -0.335, 0.72), fierro('negro', (0.02, 0.02, 0.02)), 0.006, acostado='y', lados=20)
    return g


# ── Barbería ──
def cana(pos, giro=(0, 0, 0), esc=1):
    """El poste de barbero."""
    if 'franjas' not in T.MATS:
        m = mat('franjas', (0.85, 0.85, 0.83), rug=0.25, varia=0, grano=0)
        nt = m.node_tree
        N = nt.nodes
        b = N['Principled BSDF']
        at, sep, atan, ma, ram = N.new('ShaderNodeAttribute'), N.new('ShaderNodeSeparateXYZ'), N.new('ShaderNodeMath'), N.new('ShaderNodeMath'), N.new('ShaderNodeValToRGB')
        at.attribute_name = 'rest'
        nt.links.new(at.outputs['Vector'], sep.inputs[0])
        atan.operation = 'ARCTAN2'
        nt.links.new(sep.outputs[1], atan.inputs[0])
        nt.links.new(sep.outputs[0], atan.inputs[1])
        di, su = N.new('ShaderNodeMath'), N.new('ShaderNodeMath')
        di.operation, di.inputs[1].default_value = 'DIVIDE', 2 * pi
        nt.links.new(atan.outputs[0], di.inputs[0])
        ma.operation, ma.inputs[1].default_value = 'MULTIPLY', 3.6
        nt.links.new(sep.outputs[2], ma.inputs[0])
        nt.links.new(di.outputs[0], su.inputs[0])
        nt.links.new(ma.outputs[0], su.inputs[1])
        fr = N.new('ShaderNodeMath')
        fr.operation = 'FRACT'
        nt.links.new(su.outputs[0], fr.inputs[0])
        nt.links.new(fr.outputs[0], ram.inputs[0])
        ram.color_ramp.interpolation = 'CONSTANT'
        e = ram.color_ramp.elements
        e[0].position, e[0].color = 0, (0.82, 0.82, 0.80, 1)
        e[1].position, e[1].color = 0.25, (0.55, 0.018, 0.018, 1)
        for p, c in ((0.5, (0.82, 0.82, 0.80, 1)), (0.75, (0.018, 0.055, 0.30, 1))):
            x = e.new(p)
            x.color = c
        nt.links.new(ram.outputs[0], b.inputs['Base Color'])
        nt.links.new(ram.outputs[0], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = 0.35
    a = mat('cromo', (0.80, 0.81, 0.83), metal=1, rug=0.10, varia=0.03, grano=0)
    with grupo('cana', pos, giro, esc) as g:
        torno('abajo', [(0, 0), (0.035, 0.002), (0.075, 0.03), (0.092, 0.06), (0.092, 0.085), (0.078, 0.095), (0, 0.095)], a)
        cil('cilindro', 0.066, 0.50, (0, 0, 0.09), T.MATS['franjas'], 0.002, lados=64)
        torno('vidrio', [(0.080, 0.09), (0.080, 0.59)], vidrio(), lados=64)
        torno('arriba', [(0, 0.585), (0.078, 0.585), (0.092, 0.595), (0.092, 0.62), (0.070, 0.645), (0.045, 0.66), (0, 0.662)], a)
        bola('bola', 0.052, (0, 0, 0.70), a, sub=4)
        caja('brazo', (0.03, 0.12, 0.03), (0, 0.13, 0.075), a, 0.006)
        caja('brazo2', (0.03, 0.12, 0.03), (0, 0.13, 0.605), a, 0.006)
    return g


def silla_barbero(pos, giro=(0, 0, 0)):
    v = mat('vinil-n', (0.30, 0.028, 0.022), rug=0.30, varia=0.10, grano=0.18, fino=120, onda=0.12, ancho=16, Coat_Weight=0.2)
    a = mat('cromo', (0.80, 0.81, 0.83), metal=1, rug=0.10, varia=0.03, grano=0)
    with grupo('silla-barbero', pos, giro) as g:
        torno('base', [(0, 0), (0.30, 0), (0.315, 0.012), (0.30, 0.03), (0.10, 0.06), (0.065, 0.09), (0.06, 0.30), (0.085, 0.31), (0.085, 0.36), (0, 0.36)], a, lados=64)
        caja('asiento', (0.52, 0.50, 0.13), (0, 0, 0.44), v, 0.045, 5)
        caja('zoclo', (0.54, 0.48, 0.05), (0, 0.01, 0.365), a, 0.015, 3)
        caja('respaldo', (0.48, 0.12, 0.56), (0, 0.27, 0.80), v, 0.045, 5, (-10, 0, 0))
        caja('cabecera', (0.27, 0.09, 0.15), (0, 0.345, 1.18), v, 0.035, 4, (-10, 0, 0))
        for x in (-0.05, 0.05):
            cil('var', 0.008, 0.14, (x, 0.335, 1.02), a, 0.002, (-10, 0, 0), 12)
        for x in (-1, 1):
            caja('brazo', (0.075, 0.42, 0.055), (x * 0.30, -0.01, 0.665), v, 0.022, 4)
            caja('soporte', (0.03, 0.30, 0.20), (x * 0.30, 0.02, 0.55), a, 0.012, 2)
        caja('pies', (0.36, 0.20, 0.025), (0, -0.46, 0.13), a, 0.008, 2, (18, 0, 0))
        for x in (-0.12, 0.12):
            tubo('barra', [(x, -0.22, 0.38), (x, -0.34, 0.30), (x, -0.42, 0.16)], 0.012, a)
    return g


# ── Consultorio y gimnasio ──
def sillon_dental(pos, giro=(0, 0, 0)):
    v = mat('vinil-d', (0.06, 0.36, 0.38), rug=0.28, varia=0.06, grano=0.12, fino=120, Coat_Weight=0.25)
    bl, a = plastico('blanco', (0.80, 0.81, 0.80), 0.28), acero()
    with grupo('sillon-dental', pos, giro) as g:
        caja('base', (0.46, 0.62, 0.08), (0, 0, 0.04), bl, 0.03, 4)
        caja('col', (0.24, 0.30, 0.34), (0, 0.02, 0.24), bl, 0.05, 4)
        hoja('cojin', lambda u, w: ((u - 0.5) * (0.54 - 0.16 * w ** 3), -0.78 + 1.62 * w, 0.46 + 0.10 * max(0, 0.42 - w) * 0.2 + 0.62 * max(0, w - 0.45) ** 1.25 + 0.022 * (1 - (2 * u - 1) ** 4)), 13, 30, v, grueso=-0.085)
        caja('cabeza', (0.25, 0.20, 0.085), (0, 0.90, 0.83), v, 0.035, 4, (32, 0, 0))
        for x in (-1, 1):
            caja('brazo', (0.07, 0.36, 0.05), (x * 0.33, 0.02, 0.66), v, 0.022, 4)
        tubo('brazo-l', [(0.36, 0.25, 0.1), (0.42, 0.28, 0.9), (0.40, 0.22, 1.55), (0.24, 0.0, 1.62), (0.10, -0.10, 1.52)], 0.018, bl)
        torno('lampara', [(0, 0), (0.12, 0.012), (0.145, 0.045), (0.12, 0.09), (0.04, 0.12), (0, 0.12)], bl, (0.08, -0.12, 1.42), (24, 0, 0))
        cil('luz', 0.105, 0.006, (0.08, -0.125, 1.408), foco('dental', (0.95, 0.98, 1), 9), 0.002, (24, 0, 0))
        T.punto('p-dental', (0.05, -0.18, 1.30), 14, (0.92, 0.97, 1), 0.08, g)
    return g


def prenda(nombre, pos, color, giro=(0, 0, 0), ancho=0.46, largo=0.56, rayas=None, cae=0.0, esc=1):
    """Una playera, colgada o echada encima de algo (`cae`: cuánto se dobla hacia atrás)."""
    m = mat('tela-' + nombre, color, rug=0.92, varia=0.10, grano=0.5, fino=260, onda=0.5, ancho=9, Sheen_Weight=0.3)
    c = [(-0.09, 0), (-0.22, -0.03), (-0.40, -0.17), (-0.31, -0.27), (-0.225, -0.20), (-0.235, -0.56), (0.235, -0.56), (0.225, -0.20), (0.31, -0.27), (0.40, -0.17), (0.22, -0.03), (0.09, 0), (0.05, -0.045), (0, -0.06), (-0.05, -0.045)]
    c = [(x * ancho / 0.46, y * largo / 0.56) for x, y in c]
    from shapely.geometry import Point, Polygon
    pol = Polygon(c)
    n = 46
    x0, y0, x1, y1 = pol.bounds
    v, idx, f = [], {}, []
    for j in range(n + 1):
        for i in range(n + 1):
            x, y = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * j / n
            if pol.buffer(0.004).contains(Point(x, y)):
                k = -y / largo
                yy = 0.012 * seno(x * 34 + 2 * k) * (0.3 + k) + 0.010 * seno(x * 13 + 5 * k)
                zz = y
                if cae:
                    r = 0.05
                    d = -y - 0.10
                    if d > 0:
                        yy, zz = yy + min(d, 1.57 * r) * 0.2, -0.10 - d
                    else:
                        yy, zz = yy + cae * (-d) * 0.9, -0.10 - d * 0.35
                idx[(i, j)] = len(v)
                v.append((x, yy, zz))
    for (i, j) in list(idx):
        q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
        if all(p in idx for p in q):
            f.append([idx[p] for p in q])
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(v, [], f)
    o = T.pon(nombre, me, m, pos, giro, esc, liso=180)
    so = o.modifiers.new('g', 'SOLIDIFY')
    so.thickness = 0.006
    return o


def caminadora(pos, giro=(0, 0, 0), ropa=True):
    """La caminadora de toda casa: con ropa encima."""
    n, a = plastico('camina', (0.055, 0.058, 0.065), 0.4), acero()
    with grupo('caminadora', pos, giro) as g:
        caja('riel', (0.07, 1.62, 0.10), (-0.33, 0, 0.12), n, 0.02, 3)
        caja('riel', (0.07, 1.62, 0.10), (0.33, 0, 0.12), n, 0.02, 3)
        caja('banda', (0.60, 1.56, 0.035), (0, 0, 0.135), mat('hule', (0.02, 0.02, 0.022), rug=0.7, grano=0.5, fino=90), 0.012)
        caja('motor', (0.72, 0.30, 0.17), (0, 0.80, 0.16), n, 0.05, 5)
        for x in (-1, 1):
            tubo('poste', [(x * 0.35, 0.78, 0.16), (x * 0.35, 0.70, 0.75), (x * 0.34, 0.60, 1.26)], 0.028, n)
            tubo('mano', [(x * 0.34, 0.62, 1.14), (x * 0.35, 0.40, 1.12), (x * 0.35, 0.12, 1.06)], 0.018, a)
        caja('tablero', (0.70, 0.10, 0.30), (0, 0.62, 1.34), n, 0.03, 4, (28, 0, 0))
        caja('pantalla', (0.34, 0.004, 0.13), (0, 0.568, 1.345), foco('camina-p', (0.9, 0.10, 0.03), 2.2), 0.002, 1, (28, 0, 0))
        if ropa:
            prenda('toalla', (0.02, 0.50, 1.46), (0.74, 0.40, 0.10), (0, 0, 0), 0.40, 0.62, cae=0.6)
            prenda('sudadera', (-0.345, 0.34, 1.20), (0.10, 0.14, 0.24), (0, 0, 90), 0.42, 0.66, cae=0.5)
            prenda('blusa', (0.355, 0.30, 1.20), (0.56, 0.10, 0.16), (0, 0, -90), 0.38, 0.58, cae=0.5)
    return g


def mancuerna(pos, giro=(0, 0, 0), esc=1, color=(0.025, 0.026, 0.028)):
    h = mat(f'pesa{color[0]}', color, rug=0.55, varia=0.12, grano=0.35, fino=80, gasta=(0.35, 0.35, 0.36), gasto=0.06)
    a = mat('cromo', (0.80, 0.81, 0.83), metal=1, rug=0.10, varia=0.03, grano=0)
    with grupo('mancuerna', pos, giro, esc) as g:
        # el mango, con su grafilado
        torno('mango', [(0, -0.075)] + [(0.0135 + 0.0025 * coseno((z / 0.075) * 1.4) + (0.0004 if i % 2 else 0), z) for i, z in enumerate([-0.075 + 0.15 * k / 60 for k in range(61)])] + [(0, 0.075)], a, giro=(0, 90, 0), lados=40, liso=20)
        for x in (-1, 1):
            hexa = [(0.052 * coseno(pi / 6 + k * pi / 3), 0.052 * seno(pi / 6 + k * pi / 3)) for k in range(6)]
            placa('cabeza', [hexa], 0.075, h, (x * 0.108, 0, 0), (0, 90, 0), 0.007, 40, 3)
            cil('tapa', 0.026, 0.003, (x * 0.1445, 0, 0), mat('num', (0.62, 0.62, 0.62), metal=0.9, rug=0.35), 0.001, (0, 90 * x, 0))
    return g


def costal(pos):
    c = mat('costal', (0.42, 0.030, 0.024), rug=0.36, varia=0.10, onda=0.35, ancho=5, grano=0.15, fino=90)
    with grupo('costal', pos) as g:
        torno('costal', [(0, 0), (0.14, 0.01), (0.165, 0.04), (0.17, 0.5), (0.165, 0.92), (0.14, 0.95), (0, 0.955)], c, lados=48)
        for z in (0.2, 0.48, 0.76):
            torno('cinta', [(0.171, z), (0.1735, z + 0.002), (0.1735, z + 0.045), (0.171, z + 0.047)], fierro('negro', (0.02, 0.02, 0.02)))
        for i in range(4):
            an = i * pi / 2
            tubo('cad', [(0.13 * coseno(an), 0.13 * seno(an), 0.95), (0, 0, 1.25)], 0.006, acero(), suave=False)
    return g


# ── Azotea ──
def tinaco(pos, giro=(0, 0, 0)):
    m = mat('tinaco', (0.016, 0.016, 0.018), rug=0.44, varia=0.12, suciedad=0.35, sucio=(0.16, 0.14, 0.12), escala=2.4, grano=0.10, fino=70, chorrea=0.5)
    ps = [(0, 0), (0.50, 0), (0.535, 0.03)]
    for i in range(46):
        z = 0.05 + 0.92 * i / 45
        ps.append((0.54 + 0.012 * coseno(z * 48), z))
    ps += [(0.52, 1.03), (0.40, 1.17), (0.26, 1.25), (0.235, 1.26), (0.235, 1.30), (0, 1.30)]
    with grupo('tinaco', pos, giro) as g:
        torno('tinaco', ps, m, lados=72, liso=60)
        torno('tapa', [(0.262, 1.285), (0.27, 1.30), (0.262, 1.335), (0.20, 1.36), (0, 1.372)], m, lados=48)
        tubo('sube', [(0.56, 0.0, -0.2), (0.60, 0.02, 0.1), (0.62, 0, 0.9), (0.55, 0, 1.12), (0.42, 0, 1.13)], 0.014, mat('pvc', (0.74, 0.73, 0.68), rug=0.4))
        tubo('baja', [(0.50, 0.1, 0.06), (0.66, 0.12, 0.05), (0.70, 0.12, -0.18)], 0.016, mat('cobre', (0.55, 0.22, 0.10), metal=1, rug=0.4, varia=0.3))
    return g


def tanque_gas(pos, giro=(0, 0, 0)):
    m = lamina('tanque', (0.70, 0.71, 0.70), chorrea=0.35, sucio=(0.30, 0.12, 0.05))
    with grupo('tanque', pos, giro) as g:
        R, L = 0.27, 1.05
        arco = [(R * math.sqrt(max(0, 1 - (k / 8) ** 2)), 0.5 * R * k / 8) for k in range(9)]
        torno('tanque', [(r, -L / 2 - z) for r, z in reversed(arco)] + [(r, L / 2 + z) for r, z in arco], m, (0, 0, 0.40), (0, 90, 0), 56, 60)
        for x in (-0.36, 0.36):
            caja('pata', (0.06, 0.36, 0.16), (x, 0, 0.08), m, 0.01)
        torno('domo', [(0.10, 0), (0.10, 0.09), (0.085, 0.12), (0, 0.13)], m, (0, 0, 0.655))
        letrero('gas', 0.62, 0.23, mat('gaslp', (0.70, 0.71, 0.70), rug=0.4, varia=0, imagen=tx('gas'), uv=True), (0, -0.2745, 0.41), (0, 0, 0))
    return g


def antena(pos, giro=(0, 0, 0)):
    a = mat('alum', (0.58, 0.59, 0.61), metal=1, rug=0.38, varia=0.1)
    with grupo('antena', pos, giro) as g:
        cil('mastil', 0.014, 2.1, (0, 0, 0), a, 0.003, lados=12)
        tubo('barra', [(-0.62, 0, 2.02), (0.62, 0, 2.02)], 0.009, a, suave=False)
        for i in range(9):
            x, w = -0.58 + 0.145 * i, 0.20 + 0.045 * i
            tubo('e', [(x, -w, 2.032), (x, w, 2.032)], 0.0045, a, suave=False)
        for i in (-1, 1):
            tubo('v', [(-0.60, 0, 2.03), (-0.72, i * 0.36, 2.03 + 0.26)], 0.004, a, suave=False)
        tubo('cable', [(0, 0.01, 2.0), (0.05, 0.03, 1.5), (0.03, 0.02, 0.8), (0.12, 0.06, 0.1), (0.3, 0.1, 0.0)], 0.005, fierro('negro', (0.02, 0.02, 0.02)))
    return g


def plato_tv(pos, giro=(0, 0, 0)):
    m = lamina('plato-tv', (0.60, 0.61, 0.62))
    with grupo('parabolica', pos, giro) as g:
        cil('m', 0.02, 0.5, (0, 0, 0), m, 0.004, lados=16)
        torno('plato', [(0, 0)] + [(0.36 * k / 10, 0.14 * (k / 10) ** 2) for k in range(1, 11)] + [(0.365, 0.142), (0.355, 0.146), (0, 0.008)], m, (0, -0.06, 0.58), (58, 0, 0), 56, 40)
        tubo('brazo', [(0, -0.05, 0.42), (0, -0.30, 0.42), (0, -0.42, 0.62)], 0.012, m)
        caja('lnb', (0.05, 0.10, 0.06), (0, -0.40, 0.66), plastico('blanco', (0.8, 0.81, 0.8)), 0.012, 3, (-30, 0, 0))
    return g


def clima(pos, giro=(0, 0, 0)):
    m = lamina('clima', (0.72, 0.71, 0.66))
    with grupo('clima', pos, giro) as g:
        caja('c', (0.82, 0.30, 0.58), (0, 0, 0.29), m, 0.018, 3)
        for i in range(9):
            r = 0.03 + 0.025 * i
            tubo('r', [(-0.12 + r * coseno(k * pi / 14), -0.158, 0.30 + r * seno(k * pi / 14)) for k in range(28)], 0.003, fierro('negro', (0.02, 0.02, 0.02)), cierra=True, lados=2)
        cil('hoyo', 0.235, 0.012, (-0.12, -0.140, 0.30), fierro('negro', (0.02, 0.02, 0.02)), 0.002, acostado='y')
        for i in range(4):
            caja('aspa', (0.18, 0.004, 0.09), (-0.12 + 0.11 * coseno(i * pi / 2), -0.150, 0.30 + 0.11 * seno(i * pi / 2)), plastico('aspa', (0.25, 0.26, 0.27)), 0.002, 1, (25, -90 * i, 0))
    return g


def poste(pos):
    """El poste con su transformador, su lámpara y su nudo de cables."""
    c = concreto('poste', (0.44, 0.43, 0.40))
    with grupo('poste', pos) as g:
        torno('poste', [(0, -0.3), (0.15, -0.3), (0.095, 7.4), (0, 7.4)], c, lados=16, liso=20)
        for z, w in ((6.95, 1.7), (6.25, 1.3)):
            caja('cruceta', (w, 0.09, 0.10), (0, -0.11, z), madera('cruceta', (0.28, 0.19, 0.12)), 0.008)
            for x in (-0.45, -0.15, 0.15, 0.45):
                torno('aisla', [(0, 0), (0.035, 0), (0.045, 0.02), (0.03, 0.035), (0.045, 0.05), (0.03, 0.065), (0.02, 0.10), (0, 0.10)], mat('porcelana', (0.30, 0.10, 0.05), rug=0.15, varia=0.1, Coat_Weight=0.5), (x * w, -0.11, z + 0.05), lados=20)
        tr = lamina('transfo', (0.36, 0.38, 0.38), chorrea=0.4, sucio=(0.2, 0.08, 0.03))
        torno('transfo', redondo(0.25, 0.78, 0.04), tr, (0.36, -0.02, 5.15), lados=40)
        for i in range(10):
            an = i * pi / 5
            caja('aleta', (0.07, 0.012, 0.56), (0.36 + 0.27 * coseno(an), -0.02 + 0.27 * seno(an), 5.52), tr, 0.004, 1, (0, 0, i * 36))
        for x in (-0.09, 0.09):
            torno('boq', [(0, 0), (0.03, 0), (0.045, 0.03), (0.028, 0.05), (0.042, 0.08), (0.026, 0.10), (0.036, 0.13), (0.012, 0.17), (0, 0.17)], mat('porcelana', (0.3, 0.1, 0.05)), (0.36 + x, -0.02, 5.93), lados=20)
        tubo('brazo', [(0, 0, 5.6), (-0.4, -0.25, 6.05), (-1.0, -0.55, 6.15)], 0.028, acero())
        with grupo('lampara', (-1.12, -0.60, 6.13), (0, 0, 28)):
            caja('cab', (0.44, 0.17, 0.09), (0, 0, 0), lamina('luminaria', (0.45, 0.46, 0.47)), 0.035, 4)
            caja('foco', (0.28, 0.12, 0.03), (-0.04, 0, -0.045), foco('sodio', (1.0, 0.52, 0.16), 14), 0.012, 3)
        neg = fierro('cable', (0.014, 0.014, 0.016))
        rnd = random.Random(11)
        for i in range(15):
            x, z = rnd.uniform(-0.6, 0.6), rnd.choice((7.05, 6.36, 5.9, 5.75, 5.4))
            lar, an, cae = rnd.uniform(0.9, 2.4), rnd.uniform(0, 2 * pi), rnd.uniform(0.1, 0.9)
            tubo('cable', [(x * 0.6, -0.1, z), (x * 0.6 + lar * 0.35 * coseno(an), -0.1 + lar * 0.35 * seno(an), z - cae * 0.5), (x * 0.6 + lar * 0.7 * coseno(an + 0.3), lar * 0.7 * seno(an + 0.3), z - cae * 0.4), (x * 0.6 + lar * coseno(an + 0.7), lar * seno(an + 0.7), z + rnd.uniform(-0.3, 0.6))], 0.0075, neg, lados=3)
        for k in range(5):  # el nudo
            tubo('rollo', [((0.19 + 0.02 * k) * coseno(j * pi / 6), -0.18 - 0.02 * k, 4.75 + (0.22 + 0.015 * k) * seno(j * pi / 6)) for j in range(12)], 0.007, neg, cierra=True, lados=3)
        letrero('anuncio', 0.30, 0.23, mat('fio', (0.9, 0.9, 0.86), rug=0.9, varia=0.05, imagen=tx('fio'), uv=True), (0.0, -0.155, 1.75), (0, 0, 3))
    return g


def foquito(pos, largo=0.5):
    with grupo('foquito', pos) as g:
        cil('cable', 0.004, largo, (0, 0, -largo), fierro('cable', (0.014, 0.014, 0.016)), 0.001, lados=8)
        torno('socket', [(0, 0), (0.018, 0), (0.020, 0.04), (0.010, 0.06), (0, 0.06)], fierro('negro', (0.02, 0.02, 0.02)), (0, 0, -largo - 0.04), lados=20)
        bola('foco', 0.033, (0, 0, -largo - 0.075), foco('calido', (1.0, 0.62, 0.25), 60), (1, 1, 1.15), 3)
        T.punto('luz', (0, 0, -largo - 0.16), 34, (1, 0.62, 0.30), 0.05, g)
    return g


def carton(nombre, imagen, ancho, alto, pos, giro=(0, 0, 0), color=(0.50, 0.32, 0.17), esc=1):
    """Un letrero de cartón o de cartulina, tantito pandeado."""
    m = mat('carton-' + imagen, color, rug=0.92, varia=0.05, escala=8, grano=0.3, fino=80, imagen=tx(imagen), uv=True)
    return hoja(nombre, lambda u, v: ((u - 0.5) * ancho, 0.012 * (2 * u - 1) ** 2 - 0.02 * max(0, v - 0.7) ** 1.5 + 0.012 * seno(v * 4), (v - 0.5) * alto), 15, 13, m, pos, giro, 0.004)

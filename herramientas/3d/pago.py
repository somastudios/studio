"""Lo que acompaña a «Cómo se paga», acostado sobre el papel blanco de la página: los recibos de cada mes con su clip y
la llave de quien ya es dueño. Salen sin fondo y con su sombra, así que el papel es el de la página.

    SOMA_3D=<salida> python pago.py <mes|llave> [--borrador]"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from base import Set, azar
from cosas import utileria
from PIL import Image, ImageDraw, ImageFont

CUAL = sys.argv[1]
S = Set('pago-' + CUAL, 1300, 1000, muestras=72, fondo=(0.86, 0.90, 1.0), luz_fondo=0.42)
# va junto a los colores de la página: aquí el amarillo tiene que salir amarillo, no como en una foto
S.s.view_settings.look = 'None'
S.s.view_settings.view_transform = 'Khronos PBR Neutral'
S.s.render.film_transparent = True
S.s.render.image_settings.color_mode = 'RGBA'
r = azar(3)
c = utileria(S, r)
piso = S.caja('piso', (60, 60, 0.1), (0, 0, -0.05), S.mat('piso', (0.90, 0.92, 0.96), rug=0.8), radio=0)
piso.is_shadow_catcher = True


def recibo(mes, papel, x, y, gira, alto, sube, tinta=(20, 21, 28)):
    """Un recibo de papelería: el mes en grande, unos renglones y su picadita abajo."""
    W, H, q = 760, 1400, bpy.path.clean_name(mes)
    im = Image.new('RGB', (W, H), papel); d = ImageDraw.Draw(im)
    f = lambda t: ImageFont.truetype(c.orbita(), t)
    d.text((62, 236), mes, font=f(148 if len(mes) < 7 else 128), fill=tinta)
    gris = tuple(int(a * 0.62 + b * 0.38) for a, b in zip(papel, tinta))
    for i in range(5):
        yy = 520 + i * 92
        d.rounded_rectangle((64, yy, 64 + (250, 330, 210, 300, 260)[i], yy + 17), 8, fill=gris); d.rounded_rectangle((W - 64 - (90, 120, 80, 104, 96)[i], yy, W - 64, yy + 17), 8, fill=gris)
    d.line((64, 1010, W - 64, 1010), fill=tinta, width=7)
    # el aro de Soma, de sello
    d.ellipse((W / 2 - 88, 1070, W / 2 + 88, 1246), outline=tinta, width=26); d.ellipse((W / 2 - 34, 1124, W / 2 + 34, 1192), fill=tinta)
    ruta = os.path.join(S.dir, q + '.png'); im.save(ruta)
    m = S.textura(S.mat('recibo', (1, 1, 1), rug=0.72, relieve=(5, 0.12), Subsurface_Weight=0.08, Subsurface_Scale=0.03), ruta)
    w, h, nx, ny, f1 = 2.5, 4.6, 40, 46, r.uniform(0, 6)
    pts = []
    for j in range(ny + 1):
        k = j / ny; fila = []
        for i in range(nx + 1):
            u = i / nx
            yy = h / 2 - h * k + (0.075 * (i % 2) if j == ny else 0)
            # abajo se levanta un poco y las orillas no están del todo planas
            z = alto + sube * max(0, k - 0.62) ** 2 * (1 + 0.25 * (u - 0.5)) + 0.012 * math.sin(5 * u + f1) * math.sin(4 * k + f1)
            fila.append((w * (u - 0.5), yy, z))
        pts.append(fila)
    return S.hoja('recibo', pts, m, (x, y, 0), (0, 0, gira))


if CUAL == 'mes':
    recibo('enero', (252, 251, 248), -1.22, -0.34, -19, 0.03, 0.35)
    recibo('febrero', (255, 158, 186), -0.10, -0.10, -5, 0.10, 0.75)
    recibo('marzo', (255, 190, 20), 1.08, -0.30, 9, 0.17, 1.35)
    # el clip que los junta
    lam = S.mat('clip', (0.012, 0.012, 0.014), rug=0.20, Coat_Weight=0.6)
    ps = [S.caja('clip', (1.75, 0.62, 0.34), (0, 0, 0.17), lam, radio=0.12, pasos=6), S.cilindro('lomo', 0.155, 1.75, (-0.875, 0.30, 0.20), lam, bisel=0.03, giro=(0, 90, 0))]
    for l, zz in ((1, 0.40), (-1, 0.10)):
        ps.append(c.alambre('asa', [(-0.52, 0.26, zz * 0.7), (-0.50, 0.26 - 0.3 * l, zz), (-0.30, 0.26 - 0.72 * l, zz), (-0.24, 0.26 - 1.0 * l, zz), (0, 0.26 - 1.14 * l, zz), (0.24, 0.26 - 1.0 * l, zz), (0.30, 0.26 - 0.72 * l, zz), (0.50, 0.26 - 0.3 * l, zz), (0.52, 0.26, zz * 0.7)], 0.045, c.acero))
    c.junta('g-clip', ps, (-0.02, 1.98, 0.12), (0, 0, -3))
    ANCHO, ARRIBA = 9.0, 0.32
else:
    diente = [(0.0, -0.10), (1.70, -0.10), (1.70, -0.40), (1.53, -0.40), (1.53, -0.27), (1.40, -0.27), (1.40, -0.46), (1.21, -0.46), (1.21, -0.30), (1.09, -0.30), (1.09, -0.10), (2.02, -0.10), (2.06, 0.0), (2.02, 0.10), (0.0, 0.10)]
    cabeza = c.arco(-0.46, 0, 0.60, 0.56, 14, 346, 40)
    hoyo = [(-0.78 + 0.155 * math.cos(math.radians(15 * i)), 0.155 * math.sin(math.radians(15 * i))) for i in range(24)]
    oro = S.mat('oro-llave', (0.88, 0.60, 0.25), metal=1, rug=0.22); p = c.piel(oro); p.relieve(p.ruido(7, 6, 0.7, (0.5, 9, 1)), 0.10, 0.01); p.brillo(p.rampa(p.ruido(3, 6, 0.7), (0.3, 0.14), (0.7, 0.36)))
    def llave(giro, z, k):
        ps = [c.recorte('cana', diente, 0.15, oro, (0, 0, 0), bisel=0.03), c.recorte('cabeza', cabeza, 0.19, oro, (0, 0, 0), bisel=0.045, hoyos=[hoyo]), S.torno('filete', [(0.34, 0.092), (0.35, 0.110), (0.375, 0.110), (0.385, 0.092)], oro, (-0.40, 0, 0), 64)]
        o = c.junta('g-llave', ps, (0, 0, 0), (0, 0, 0))
        # cuelga de la argolla: gira alrededor de su hoyito
        a = math.radians(giro); o.rotation_euler = (0, 0, a); o.scale = (k, k, k); o.location = (-0.05 + 0.78 * k * math.cos(a), 0.05 + 0.78 * k * math.sin(a), z)
    llave(-24, 0.125, 1.30); llave(-62, 0.36, 1.02)
    c.alambre('argolla', [(-0.42 + 0.47 * math.cos(q), 0.10 + 0.47 * math.sin(q), 0.20 + 0.13 * math.sin(q - 0.6)) for q in [2 * math.pi * i / 16 for i in range(16)]], 0.042, c.acero, cierra=True)
    # el llavero: la O de Soma, de esmalte
    azul = S.mat('esmalte', (0.005, 0.070, 0.95), rug=0.10, Coat_Weight=1.0, Coat_Roughness=0.04)
    blanco = S.mat('esmalte-b', (0.90, 0.91, 0.93), rug=0.14, Coat_Weight=1.0, Coat_Roughness=0.04)
    x, y = -1.92, 0.66
    S.torno('llavero', [(0.0001, 0.0), (1.02, 0.0), (1.08, 0.03), (1.08, 0.17), (1.04, 0.205), (0.99, 0.205), (0.97, 0.180), (0.0001, 0.180)], c.acero, (x, y, 0.01), 128)
    S.torno('llavero-a', [(0.0001, 0.196), (0.95, 0.196), (0.972, 0.186), (0.972, 0.17)], azul, (x, y, 0.01), 128)
    S.torno('aro', [(0.40, 0.19), (0.41, 0.214), (0.60, 0.214), (0.61, 0.19)], blanco, (x, y, 0.01), 128); S.torno('punto', [(0.0001, 0.214), (0.205, 0.214), (0.215, 0.19)], blanco, (x, y, 0.01), 64)
    c.alambre('eslabon', [(x + 0.96 + 0.20 * math.cos(q), y - 0.24 + 0.155 * math.sin(q), 0.17 + 0.07 * math.cos(q)) for q in [2 * math.pi * i / 12 for i in range(12)]], 0.036, c.acero, cierra=True)
    ANCHO, ARRIBA = 7.7, 0.0

# ── La luz de toda la página: de arriba a la derecha ──
S.luz('sol', (10, 9, 13), (0, 0, 0), 2.0, 3300, (1, 0.965, 0.92))
S.luz('techo', (-6, 4, 14), (0, 0, 0), 12, 900, (0.93, 0.95, 1.0))
S.luz('reflejo', (0, -13, 9), (0, 0, 0), 9, 300, (0.95, 0.96, 1.0), alto=3)
S.camara((0, ARRIBA - 0.001, 30), (0, ARRIBA, 0), lente=50)
S.cam.data.sensor_width = 36
S.cam.data.lens = 36 * 30 / (ANCHO * 1.02)
S.foto()

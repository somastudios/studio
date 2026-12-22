"""Empaca lo que renderizó un set: la foto y sus piezas, en WebP, y sus medidas en un solo archivo.

    python empaca.py cocina [barra …]

Deja public/3d/<set>/*.webp y src/demos/escenas/sets.json (qué cuadro va dónde). Cada pieza es una
sola imagen con todos sus cuadros acomodados en rejilla.
"""
import base64
import hashlib
import io
import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

AQUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(AQUI))
SALIDA = os.environ.get('SOMA_3D', '/tmp/soma-3d')
MAX = 4096  # lo que aguanta la tarjeta de video de un teléfono viejo


def rejilla(cuadros, modo):
    w, h = cuadros[0].size
    n = len(cuadros)
    cols = min(n, MAX // w)
    # lo más cuadrada que se pueda
    cols = min(cols, max(1, round(math.sqrt(n * h / w))))
    while math.ceil(n / cols) * h > MAX and cols < MAX // w:
        cols += 1
    filas = math.ceil(n / cols)
    o = Image.new(modo, (cols * w, filas * h))
    for i, c in enumerate(cuadros):
        o.paste(c, ((i % cols) * w, (i // cols) * h))
    return o, cols, filas


def profundidad(im, libre):
    """La profundidad lista para mover la cámara sin que se rompan las orillas.

    Lo muy delgado (cables, patas) se va con lo que tiene atrás: si se moviera solo, se vería cortado.
    En una maqueta, lo oscuro de alrededor toma la profundidad de la orilla más cercana, así su
    silueta queda entera.
    """
    im = im.convert('L').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    if not libre:
        return im
    p = np.asarray(im, dtype=np.float32)
    hay = Image.fromarray(((p > 6) * 255).astype('uint8')).filter(ImageFilter.MinFilter(5))
    hay = (np.asarray(hay) > 0).astype(np.float32)
    # se encoge hasta que todo hueco tenga de dónde tomar, y se regresa rellenando
    pisos = [(p * hay, hay)]
    while min(pisos[-1][0].shape) > 2:
        v, w = (np.pad(x, ((0, x.shape[0] % 2), (0, x.shape[1] % 2)), mode='edge') for x in pisos[-1])
        junta = lambda x: x[0::2, 0::2] + x[1::2, 0::2] + x[0::2, 1::2] + x[1::2, 1::2]
        v, w = junta(v), junta(w)
        k = np.minimum(w, 1) / np.maximum(w, 1e-6)
        pisos.append((v * k, w * k))
    v, w = pisos.pop()
    lleno = v / np.maximum(w, 1e-6)
    for v, w in reversed(pisos):
        alto, ancho = v.shape
        sube = np.asarray(Image.fromarray(lleno).resize((ancho, alto), Image.BILINEAR))
        lleno = v + sube * (1 - w)
    return Image.fromarray(np.clip(lleno, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.8))


def desvanece(im):
    """La luz de una lámpara, apagándose hacia las orillas de su recorte: cortada en seco se ve el cuadro."""
    a = np.asarray(im, dtype=np.float32)
    def ventana(n):
        t = np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / (n * 0.24), 0, 1)
        return t * t * (3 - 2 * t)
    a = np.maximum(a - 2, 0) * (255 / 253) * ventana(a.shape[0])[:, None, None] * ventana(a.shape[1])[None, :, None]
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))


def main():
    lista = os.path.join(REPO, 'src/demos/escenas/sets.json')
    sets = json.load(open(lista)) if os.path.exists(lista) else {}
    for nombre in sys.argv[1:]:
        de = os.path.join(SALIDA, nombre)
        a = os.path.join(REPO, 'public/3d', nombre)
        os.makedirs(a, exist_ok=True)
        # las medidas salen de la pasada de profundidad (--profundidad), que es la que se puede repetir gratis
        d = json.load(open(os.path.join(de, 'set-p.json')))
        s = {'w': d['ancho'], 'h': d['alto'], 'piezas': {}, **{k: v for k, v in d.items() if k not in ('ancho', 'alto', 'piezas')}}
        peso = 0

        def guarda(im, archivo, q):
            nonlocal peso
            ruta = os.path.join(a, archivo)
            im.save(ruta, 'WEBP', quality=q, method=6)
            peso += os.path.getsize(ruta)

        foto = Image.open(os.path.join(de, 'foto.png')).convert('RGB')
        guarda(foto, 'foto.webp', 84)
        # lo que se ve mientras baja: la misma foto, chiquita
        chica = io.BytesIO()
        foto.resize((32, round(32 * foto.height / foto.width))).save(chica, 'WEBP', quality=50)
        s['mini'] = 'data:image/webp;base64,' + base64.b64encode(chica.getvalue()).decode()
        if os.path.exists(os.path.join(de, 'foto-p.png')):
            guarda(profundidad(Image.open(os.path.join(de, 'foto-p.png')), d.get('libre')).convert('RGB'), 'foto-p.webp', 90)
        for p, x in d['piezas'].items():
            cuadros = [Image.open(os.path.join(de, f'{p}-{i:03d}.png')).convert('RGB') for i in range(x['n'])]
            if p in d.get('luces', []):
                cuadros = [desvanece(c) for c in cuadros]
            im, cols, filas = rejilla(cuadros, 'RGB')
            guarda(im, f'{p}.webp', 80)
            if p not in d.get('luces', []) and os.path.exists(os.path.join(de, f'{p}-p-000.png')):
                # la profundidad va más chica, en la misma rejilla que los cuadros
                w, h = Image.open(os.path.join(de, f'{p}-p-000.png')).size
                ip = Image.new('L', (cols * w, filas * h))
                for i in range(x['n']):
                    ip.paste(Image.open(os.path.join(de, f'{p}-p-{i:03d}.png')), ((i % cols) * w, (i // cols) * h))
                guarda(ip.convert('RGB'), f'{p}-p.webp', 88)
            tine = os.path.exists(os.path.join(de, f'{p}-t-000.png'))
            if tine:
                ts = [Image.open(os.path.join(de, f'{p}-t-{i:03d}.png')).convert('L') for i in range(x['n'])]
                it, *_ = rejilla(ts, 'L')
                guarda(it.resize((it.width // 2, it.height // 2), Image.LANCZOS).convert('RGB'), f'{p}-t.webp', 80)
            s['piezas'][p] = {'n': x['n'], 'cols': cols, 'filas': filas, 'region': [round(v, 5) for v in x['region']], **({'planos': x['planos']} if x['planos'] else {}), **({'tinte': 1} if tine else {})}
        # cambia cuando cambia cualquiera de sus archivos: así un teléfono no revuelve los de antes con los nuevos
        h = hashlib.md5()
        for x in sorted(os.listdir(a)):
            h.update(open(os.path.join(a, x), 'rb').read())
        s['v'] = h.hexdigest()[:8]
        sets[nombre] = s
        print(f'{nombre}: {peso / 1024:.0f} KB')
    with open(lista, 'w') as f:
        json.dump(sets, f, separators=(',', ':'))


if __name__ == '__main__':
    main()

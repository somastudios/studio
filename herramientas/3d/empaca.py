"""Empaca lo que renderizó un set: la foto y sus piezas, en WebP, y sus medidas en un solo archivo.

    python empaca.py cocina [barra …]

Deja public/3d/<set>/*.webp y src/demos/escenas/sets.json (qué cuadro va dónde). Cada pieza es una
sola imagen con todos sus cuadros acomodados en rejilla.
"""
import base64
import io
import json
import math
import os
import sys

from PIL import Image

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
            guarda(Image.open(os.path.join(de, 'foto-p.png')).convert('L').convert('RGB'), 'foto-p.webp', 90)
        for p, x in d['piezas'].items():
            im, cols, filas = rejilla([Image.open(os.path.join(de, f'{p}-{i:03d}.png')).convert('RGB') for i in range(x['n'])], 'RGB')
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
        sets[nombre] = s
        print(f'{nombre}: {peso / 1024:.0f} KB')
    with open(lista, 'w') as f:
        json.dump(sets, f, separators=(',', ':'))


if __name__ == '__main__':
    main()

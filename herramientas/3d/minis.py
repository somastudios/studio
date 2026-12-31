"""La miniatura borrosa de cada foto: 24 puntos de ancho, pegada en el programa de la página. Con mala señal es lo que se
ve mientras llega la buena, así nunca hay un hueco: hay una foto enfocándose (src/web/minis.js). Se vuelve a correr cada
vez que cambia una foto de public/web.

    python minis.py public/web src/web/minis.json"""
import base64
import io
import json
import os
import sys

from PIL import Image

A, DATOS = sys.argv[1:3]
LUGARES = ('taqueria', 'barberia', 'abarrotes', 'caja', 'buro')
FOTOS = [f'lugares/{l}{f}' for l in LUGARES for f in ('', '-alta')] + ['pasos/prendida', 'pasos/prendida-alta', 'vitrina/prendida', 'vitrina/prendida-alta', 'mostrador', 'mostrador-c', 'cerebro/frente', 'cerebro/aro']
FOTOS += [f'libreta/{n}{f}' for n in ('libreta', 'cel') for f in ('', '-alta')]

sale, total = {}, 0
for n in FOTOS:
    ruta = os.path.join(A, n + '.webp')
    if not os.path.exists(ruta):
        continue
    im = Image.open(ruta)
    k = 24 / min(im.size)
    if im.mode == 'RGBA':
        im = im.convert('RGBa')  # sin que el color de lo transparente se cuele en la orilla
    im = im.resize((round(im.width * k), round(im.height * k)), Image.BOX)
    im = im.convert('RGBA' if im.mode == 'RGBa' else 'RGB')
    b = io.BytesIO()
    im.save(b, 'WEBP', quality=30, alpha_quality=30, method=6)
    sale[n] = base64.b64encode(b.getvalue()).decode()
    total += len(sale[n])
    print(n, im.size, len(sale[n]), 'letras')
json.dump(sale, open(DATOS, 'w'), separators=(',', ':'))
print('todo', round(total / 1024, 1), 'KB en', len(sale))

"""Arma los cortos para la página: junta los cuadros (`lugares.py --corto`, `libreta.py --corto`), les pone lo que se ve en
el celular cuando anda suelto y los deja en video, a doce cuadros por segundo. El último cuadro es la foto del lugar.

    python cortos_hojas.py <renders> <pantallas de cortos_pantallas.cjs> public/web src/web/cortos.json [cual…]"""
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image

from pantallas import pantalla as pon_pantalla

DE, PANT, A, DATOS = sys.argv[1:5]
pantalla = lambda im, nombre, v, **o: pon_pantalla(im, os.path.join(PANT, nombre + '.png'), v, **o)
IDS = sys.argv[5:] or ['taqueria', 'barberia', 'abarrotes', 'caja', 'buro', 'libreta', 'cel']
CPS, ESPERA = 12, {'buro': 1}  # cuadros por segundo, y cuántos se queda quieto al principio, mientras la cámara acaba de llegar (5; el buró empieza a oscuras, así que ahí suena luego luego)
PEGA = 14  # qué tan suave es la orilla del pedazo que se pega
os.makedirs(os.path.join(A, 'cortos'), exist_ok=True)
sale = json.load(open(DATOS)) if os.path.exists(DATOS) else {}


def abre(ruta, tam=None):
    im = Image.open(ruta).convert('RGB')
    if tam and im.size != tam: im = im.resize(tam, Image.LANCZOS)
    return np.asarray(im).astype('f4') / 255


total = 0
for l in IDS:
    for forma, fin in (('alta', '-alto'), ('ancha', '')):
        d = os.path.join(DE, l + fin + '-corto')
        if not os.path.exists(d + '/corto.json'):
            print(l, forma, 'todavía no'); continue
        J = json.load(open(d + '/corto.json')); W, H = J['w'], J['h']
        final = abre(os.path.join(DE, l + fin, 'foto.png'), (W, H)) if os.path.exists(os.path.join(DE, l + fin, 'foto.png')) else None
        apagado = abre(d + '/apagado.png') if os.path.exists(d + '/apagado.png') else None
        prendido = final if final is not None else abre(d + '/prendido.png') if apagado is not None else None
        ests = {}
        def estado(n):
            if n not in ests:
                if len(ests) > 6: ests.pop(next(iter(ests)))
                ests[n] = abre(f'{d}/e-{n:03d}.png')
            return ests[n]
        N, luz, que = len(J['orden']), J.get('luz') or [1] * len(J['orden']), J.get('que') or [''] * len(J['orden'])
        mascaras, cuadros, limpio, encima = {}, [], None, J.get('sobre') == 'anterior'  # `encima`: cada estado se pega sobre el de antes, no sobre el fondo
        for i, n in enumerate(J['orden']):
            r = J['region'][n]; e = estado(n)
            if not r or (r[2] - r[0], r[3] - r[1]) == (W, H): im = e.copy()
            else:
                im = (limpio if encima else prendido if luz[i] else apagado).copy(); x0, y0, x1, y1 = r
                y0, x1 = y1 - e.shape[0], x0 + e.shape[1]  # si salió con un renglón de menos, le falta arriba
                k = (x1 - x0, y1 - y0, x0 > 0, y0 > 0, x1 < W, y1 < H)
                if k not in mascaras:
                    yy, xx = np.mgrid[0:y1 - y0, 0:x1 - x0].astype('f4'); g = np.full(yy.shape, 9e3, 'f4')
                    if x0 > 0: g = np.minimum(g, xx + .5)
                    if y0 > 0: g = np.minimum(g, yy + .5)
                    if x1 < W: g = np.minimum(g, x1 - x0 - xx - .5)
                    if y1 < H: g = np.minimum(g, y1 - y0 - yy - .5)
                    g = np.clip(g / PEGA, 0, 1); mascaras[k] = (g * g * (3 - 2 * g))[..., None]
                im[y0:y1, x0:x1] += (e - im[y0:y1, x0:x1]) * mascaras[k]
            if encima: limpio = im.copy()
            # lo que se lee en el celular mientras todavía no contesta solo
            v = J['vidrios'][n] if J.get('vidrios') else None
            if v:
                if l == 'taqueria' and que[i].startswith('m') and luz[i]: pantalla(im, 'taqueria-' + que[i], v)
                elif l == 'buro' and que[i].startswith('n'): pantalla(im, 'buro-' + que[i], v)
                elif l == 'barberia' and i < J['enciende']: pantalla(im, f"barberia-b{min(3, int(4 * i / J['enciende']))}", v)
                elif l == 'cel': pantalla(im, 'cel-1' if i >= J['cae'] - 7 else 'cel-0', v, tapa=True)
            cuadros.append(im)
        if final is not None and l not in ('libreta', 'cel'): cuadros[-1] = final.copy()
        espera = ESPERA.get(l, 5); cuadros = [cuadros[0]] * espera + cuadros
        w, h = W // 2 * 2, H // 2 * 2
        f = os.path.join(A, 'cortos', l + ('-alta' if fin else '') + '.mp4')
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', str(CPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-crf', os.environ.get('CRF', '19'), '-preset', 'veryslow', '-g', '96', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', f], stdin=subprocess.PIPE)
        for im in cuadros: p.stdin.write((np.clip(im[:h, :w], 0, 1) * 255 + .5).astype('u1').tobytes())
        p.stdin.close(); assert p.wait() == 0
        q = sale.setdefault(l, {})[forma] = {'dura': round(len(cuadros) / CPS, 3), 'enciende': round((espera + J.get('enciende', J.get('cae', 0))) / CPS, 3)}
        if 'lineas' in J: q['lineas'] = J['lineas']
        total += os.path.getsize(f)
        print(l, forma, f'{w}x{h}', len(cuadros), 'cuadros,', q['dura'], 's,', os.path.getsize(f) // 1024, 'KB', flush=True)
json.dump(sale, open(DATOS, 'w'), separators=(',', ':'))
print('todo', total // 1024, 'KB')

"""Alista el 1, 2 y 3 para la página: apagados, prendidos (con su resplandor y el celular con su pantalla), el orden en
que prende cada foco y qué tan lejos está cada cosa.

    python pasos_hojas.py <carpeta con pasos-ancha/ y pasos-alta/> public/web/pasos src/web/pasos.json"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter, label

DE, A, DATOS = sys.argv[1:4]
os.makedirs(A, exist_ok=True)
sale = json.load(open(DATOS)) if os.path.exists(DATOS) else {}


def homografia(de, a):
    """Los ocho números que llevan cuatro puntos a otros cuatro, como los pide Pillow."""
    m = []
    for (x, y), (u, v) in zip(a, de): m += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
    return np.linalg.solve(np.array(m, 'f8'), np.array(de, 'f8').reshape(8))


def pantalla(foto, im, esq):
    """`im` puesta en la pantalla del celular, encima de sus reflejos: así sale del color que es."""
    k, (w, h) = 3, foto.size
    x0, y0 = [int(min(p[i] for p in esq)) - 4 for i in (0, 1)]; x1, y1 = [int(max(p[i] for p in esq)) + 5 for i in (0, 1)]
    a = [((x - x0) * k, (y - y0) * k) for x, y in esq]; de = [(0, 0), (im.width, 0), (im.width, im.height), (0, im.height)]
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), im.width * 0.115, fill=255)
    q = homografia(de, a); tam = ((x1 - x0) * k, (y1 - y0) * k); fin = (x1 - x0, y1 - y0)
    p, m = [z.transform(tam, Image.PERSPECTIVE, q, Image.BICUBIC).resize(fin, Image.LANCZOS) for z in (im, m)]
    trozo = foto.crop((x0, y0, x1, y1)); foto = foto.copy()
    foto.paste(Image.composite(ImageChops.screen(trozo.point(lambda v: int(v * 0.30)), p), trozo, m), (x0, y0))
    return foto


def dora(foto, focos, numeros, hondo):
    """La luz del cuarto deja pálida la cara de los números: aquí toma el dorado de sus focos, más cargado hacia la orilla.
    `hondo`: qué tanto se oscurece todo lo demás (1, nada)."""
    a = np.asarray(foto).astype('f4') / 255; H, W = a.shape[:2]
    clara = (a[..., 0] > 0.60) & (a[..., 0] >= a[..., 1]) & (a[..., 1] >= a[..., 2] * 0.97) & (a[..., 1] > 0.50)
    # la cara es lo claro que está pegado a un foco y adentro de su número: así las tazas se quedan blancas
    dentro = np.zeros((H, W), bool)
    for x0, x1, y0, y1 in numeros: dentro[int(y0 * H) - 2:int(y1 * H) + 3, int(x0 * W) - 2:int(x1 * W)] = True
    clara &= dentro
    q, _ = label(clara); p = np.array([(int(y * H), int(x * W)) for _, x, y, _ in focos]); suyas = sorted({int(q[y, x]) for y, x in p} - {0})
    m = gaussian_filter(np.isin(q, suyas).astype('f4'), 1.1)[..., None]
    lejos = np.ones((H, W), bool); lejos[p[:, 0], p[:, 1]] = False
    paso = np.median([np.sort(np.hypot(*(p - k).T))[1] for k in p]); t = np.exp(-(distance_transform_edt(lejos) / (0.62 * paso)) ** 2)[..., None]
    tono = np.array((0.97, 0.865, 0.68), 'f4') * (1 - t) + np.array((1.0, 0.955, 0.81), 'f4') * t
    foco = np.clip((a.min(2, keepdims=True) - 0.84) / 0.08, 0, 1)
    return Image.fromarray((np.clip(a ** hondo * (1 - m) + a * (tono * (1 - foco) + foco) * m, 0, 1) * 255).round().astype('u1'))


for cual, fin in (('ancha', ''), ('alta', '-alta')):
    d = os.path.join(DE, 'pasos-' + cual)
    if not os.path.exists(d + '/prendida.png'): continue
    q, r = json.load(open(d + '/set.json')), json.load(open(d + '/set-p.json'))['prof']
    no, si = Image.open(d + '/apagada.png').convert('RGB'), Image.open(d + '/prendida.png').convert('RGB')
    W, H = no.size
    esq = [(x * W, y * H) for x, y in q['pantalla']]
    si = pantalla(dora(si, q['focos'], q['numeros'], 1.28 if cual == 'ancha' else 1.0), Image.open(d + '/demo.png').convert('RGB'), esq)
    # apagado, el vidrio no refleja nada
    m = Image.new('L', no.size, 0); ImageDraw.Draw(m).polygon(esq, fill=255)
    no = Image.composite(no.point(lambda v: int(v * 0.16)), no, m.filter(ImageFilter.GaussianBlur(1.5)))
    # el resplandor que deja un foco en una foto de verdad: nada más lo de cada número, no lo blanco de las tazas
    a = np.asarray(si).astype('f4') / 255
    yy, xx = np.mgrid[0:H, 0:W].astype('f4')
    cerca = np.zeros((H, W), 'f4'); R = 0.052 * (q['numeros'][0][3] - q['numeros'][0][2]) * H
    for _, x, y, _ in q['focos']:
        cx, cy = x * W, y * H; b = (slice(max(0, int(cy - 3 * R)), int(cy + 3 * R)), slice(max(0, int(cx - 3 * R)), int(cx + 3 * R)))
        cerca[b] = np.maximum(cerca[b], np.exp(-(((xx[b] - cx) ** 2 + (yy[b] - cy) ** 2) / R ** 2) ** 2))
    hi = np.clip((a.max(2) - 0.80) / 0.20, 0, 1)[..., None] * cerca[..., None] * a * np.array((1.0, 0.72, 0.42))
    halo = np.zeros_like(a); alto = (q['numeros'][0][3] - q['numeros'][0][2]) * H
    for radio, fuerza in ((0.016, 0.16), (0.065, 0.12), (0.21, 0.09)):
        halo = halo + fuerza * np.asarray(Image.fromarray((np.clip(hi, 0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(radio * alto))).astype('f4') / 255
    si = Image.fromarray((np.clip(1 - (1 - a) * (1 - np.clip(halo, 0, 0.9)), 0, 1) * 255).round().astype('u1'))
    # rojo: a qué hora le llega la luz. Azul: qué tan de golpe (junto a un foco, de un jalón; en la pared, conforme se van
    # juntando todos). Verde: de qué número es: 0 del 1, la mitad del 2, todo del 3
    w, h = W // 8, H // 8
    f = np.array([[n, x * w, y * h, o] for n, x, y, o in q['focos']], 'f4')
    yy, xx = np.mgrid[0:h, 0:w].astype('f4') + 0.5
    e = 1 / ((xx[..., None] - f[:, 1]) ** 2 + (yy[..., None] - f[:, 2]) ** 2 + 1.0) ** 1.45
    t, de_quien = e.sum(2), (f[:, 0] - 1) / 2
    hora = (e * f[:, 3]).sum(2) / t; abre = np.sqrt(np.maximum((e * f[:, 3] ** 2).sum(2) / t - hora ** 2, 0))
    Image.fromarray((np.clip(np.stack([hora, (e * de_quien).sum(2) / t, abre * 2.5], 2), 0, 1) * 255).round().astype('u1')).save(f'{A}/orden{fin}.webp', lossless=True, method=6)
    no.save(f'{A}/apagada{fin}.webp', quality=74, method=6)
    si.save(f'{A}/prendida{fin}.webp', quality=82, method=6)
    p = Image.open(d + '/apagada-p.png').convert('L'); p.save(f'{A}/prof{fin}.webp', lossless=True, method=6)
    # lo que no se mueve son los números; la pared, atrás, sí
    n0 = q['numeros'][1]; foco = float(np.percentile(np.asarray(p).astype('f4')[int(n0[2] * p.height):int(n0[3] * p.height), int(n0[0] * p.width):int(n0[1] * p.width)], 80)) / 255
    sale[cual] = {'w': W, 'h': H, 'foco': round(foco, 4), 'numeros': [[round(v, 4) for v in n] for n in q['numeros']], **({'texto': 0.405} if cual == 'alta' else {})}
    for n in ('apagada', 'prendida', 'orden', 'prof'): print(cual, n, os.path.getsize(f'{A}/{n}{fin}.webp') // 1024, 'KB')
json.dump(sale, open(DATOS, 'w'), separators=(',', ':'))
print(sale)

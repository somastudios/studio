"""Las letras del ticket: Archivo en seis versiones (angosta, normal y ancha, por delgada y gorda), con los
mismos puntos en el mismo orden. La página las mezcla en vivo y dibuja cada letra con el ancho que quiera.

    python cinetica.py <archivo variable .woff2> public/web/letras.json"""
import json
import sys

from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

DE, A = sys.argv[1:3]
LETRAS = "abcdefghijklmnopqrstuvwxyzáéíóúüñABCDEFGHIJKLMNOPQRSTUVWXYZÁÉÍÓÚÜÑ0123456789&'.,-/!¡¿?+#°"
ANCHOS, PESOS = (62, 100, 125), (400, 900)
masters = []
for w in PESOS:
    for a in ANCHOS:
        f = instantiateVariableFont(TTFont(DE), {'wdth': a, 'wght': w}, overlap=False)
        gs, cm = f.getGlyphSet(), f.getBestCmap()
        d = {}
        for l in LETRAS:
            if ord(l) not in cm:
                continue
            p = DecomposingRecordingPen(gs)
            gs[cm[ord(l)]].draw(p)
            op, n = '', []
            for q, args in p.value:
                if q == 'moveTo':
                    op += 'M'; n += args[0]; antes = args[0]
                elif q == 'lineTo':
                    op += 'L'; n += args[0]
                elif q == 'qCurveTo':
                    # puntos implícitos: cada par de controles seguidos tiene uno a la mitad
                    c = list(args)
                    if c[-1] is None:
                        raise SystemExit('contorno sin puntos fijos: ' + l)
                    for i, q0 in enumerate(c[:-1]):
                        fin = c[-1] if i == len(c) - 2 else ((q0[0] + c[i + 1][0]) / 2, (q0[1] + c[i + 1][1]) / 2)
                        op += 'Q'; n += [*q0, *fin]
                elif q == 'curveTo':
                    op += 'C'
                    for x in args: n += x
                elif q in ('closePath', 'endPath'):
                    op += 'Z'
            d[l] = (op, [round(v) for v in n], gs[cm[ord(l)]].width)
        masters.append(d)
EM = f['head'].unitsPerEm
sale = {'em': EM, 'anchos': ANCHOS, 'pesos': PESOS, 'l': {}}
for l in masters[0]:
    op = masters[0][l][0]
    assert all(m[l][0] == op and len(m[l][1]) == len(masters[0][l][1]) for m in masters), 'no casan: ' + l
    b = masters[1][l][1]
    # la normal delgada va completa y las demás, lo que les cambia: así comprime mejor
    sale['l'][l] = [op, [round(m[l][2]) for m in masters], b, *[[x - y for x, y in zip(m[l][1], b)] for i, m in enumerate(masters) if i != 1]]
json.dump(sale, open(A, 'w'), separators=(',', ':'), ensure_ascii=False)
import gzip, os
print(len(sale['l']), 'letras ·', os.path.getsize(A) // 1024, 'KB ·', len(gzip.compress(open(A, 'rb').read())) // 1024, 'KB comprimido · em', EM)

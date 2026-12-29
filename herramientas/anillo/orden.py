"""En qué orden van las 59 pantallas alrededor del planeta: por color, para que el anillo sea un
degradado y no confeti. Las blancas y las negras se alternan, como teclas de piano."""
import colorsys
import json
import os


def llave(x):
    r, g, b = (int(x['color'][i:i + 2], 16) / 255 for i in (1, 3, 5))
    h, sa, v = colorsys.rgb_to_hsv(r, g, b)
    return (h if sa > 0.15 and v > 0.2 else (2 if v > 0.5 else 3), -v)


def orden(carpeta):
    l = sorted(json.load(open(os.path.join(carpeta, 'lista.json'))), key=llave)
    blancos, negros = [x for x in l if llave(x)[0] == 2], [x for x in l if llave(x)[0] == 3]
    teclas = []
    while blancos or negros:
        n = 2 if len(blancos) > len(negros) else 1
        teclas += blancos[:n] + negros[:1]
        blancos, negros = blancos[n:], negros[1:]
    return [x for x in l if llave(x)[0] < 2] + teclas

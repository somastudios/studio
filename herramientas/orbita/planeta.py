"""Las nubes del planeta azul: ruido arrastrado por remolinos, sobre una esfera, sin costura.

    python planeta.py <salida.webp> [ancho]

R: qué tanta nube hay · G: qué tan alta y gruesa · B: el tono del mar."""
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

SALE, W = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 2048
H = W // 2
rng = np.random.default_rng(12)
N = 48
CUBOS = [rng.standard_normal((N, N, N)).astype('f4') for _ in range(6)]
from scipy.ndimage import spline_filter
LISOS = [spline_filter(c, order=3, mode='grid-wrap').astype('f4') for c in CUBOS]  # una vez, no en cada muestra


def ruido(p, k, cual=0, orden=3):
    """Ruido suave en 3D, para no tener costura ni polos aplastados."""
    c = (LISOS if orden == 3 else CUBOS)[cual % len(CUBOS)]
    q = [((x * k) + 7.3 * (cual + 1)) % N for x in p]
    return map_coordinates(c, q, order=orden, mode='grid-wrap', prefilter=False).astype('f4')


def fbm(p, k, capas, cual=0, cae=0.55, liso=True):
    s, a, t = 0, 1, 0
    for i in range(capas):
        s = s + a * ruido(p, k * 2.03 ** i, cual + i, 3 if liso or i < 2 else 1)
        t += a * a
        a *= cae
    return s / np.sqrt(t)


lon = (np.arange(W, dtype='f4') + 0.5) / W * 2 * np.pi
lat = (0.5 - (np.arange(H, dtype='f4') + 0.5) / H) * np.pi
lon, lat = np.meshgrid(lon, lat)
P = np.stack([np.cos(lat) * np.cos(lon), np.sin(lat), np.cos(lat) * np.sin(lon)])


def corriente(p):
    """Remolinos (el rotacional de un ruido) y vientos que van por franjas, como en un planeta de verdad."""
    e = 0.03
    psi = lambda q: 0.70 * ruido(q, 1.5, 0) + 0.26 * ruido(q, 3.4, 1)
    b = psi(p)
    g = np.stack([(psi(p + e * np.eye(3, dtype='f4')[i][:, None, None]) - b) / e for i in range(3)])
    v = np.cross(p, g, axis=0) * 0.045
    franja = np.sin(p[1] * 7.5) * 0.5 * np.sqrt(np.clip(1 - p[1] ** 2, 0, 1))
    v[0] += -p[2] * franja * 0.55
    v[2] += p[0] * franja * 0.55
    return v


# la corriente se calcula en chico y se estira: es suave, no hace falta más
q = P.copy()
for _ in range(11):  # hacia atrás en el tiempo: de dónde venía cada pedazo de nube
    v = corriente(q[:, ::4, ::4])
    v = np.stack([np.asarray(Image.fromarray(x).resize((W, H), Image.BICUBIC)) for x in v])
    q = q - v * 0.36
    q /= np.sqrt((q ** 2).sum(0))

grande = fbm(q, 2.1, 5, 0, 0.58)
medio = fbm(q, 7.5, 4, 2, 0.60)
fino = fbm(0.55 * q + 0.45 * P, 24, 4, 3, 0.64, False)
borrego = fbm(P + 0.10 * (q - P), 62, 2, 4, 0.6, False)
zona = 0.34 * np.cos(P[1] * 8.4) + 0.22 * ruido(P, 1.0, 5)  # franjas nubladas y franjas limpias
suave = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
d = 0.86 * grande + zona + 0.38 * medio + 0.17 * fino
denso = suave(d, 0.02, 1.35)  # el corazón de cada sistema
velo = 0.46 * suave(d, -0.85, 0.75) * suave(0.6 * medio + 0.7 * fino, -0.9, 1.6)  # lo que se deshilacha alrededor
hueco = suave(d, -1.1, 0.1) * (1 - denso)
borregos = 0.34 * hueco * suave(borrego + 0.8 * fino + 0.5 * medio, 1.2, 3.0)
cubre = np.clip(denso * (0.90 + 0.10 * np.clip(fino, -1, 1)) + velo * (1 - denso) + borregos, 0, 1)
alta = np.clip(0.58 * gaussian_filter(denso, 2.2, mode=['nearest', 'wrap']) + cubre * (0.30 + 0.13 * np.clip(fino, -1.5, 1.5) + 0.10 * np.clip(borrego, -1.5, 1.5)), 0, 1)
mar = np.clip(0.5 + 0.17 * fbm(P, 2.6, 4, 3), 0, 1)
im = np.stack([cubre, alta, mar], -1)
Image.fromarray((im * 255 + 0.5).astype('u1')).save(SALE, quality=82, method=6)
import os
print(SALE, W, H, os.path.getsize(SALE) // 1024, 'KB')

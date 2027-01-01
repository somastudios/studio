"""«Sueño», la cobija de tigre: primero la cola la escribe, luego duermen los dos, suena el celular y abre el ojo. video_tigre.py <sale.mp4>"""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import subprocess
import sys

import numpy as np
from PIL import Image

D = AQUI_R
W, H = 1080, 1350
import os
im = lambda f: np.asarray(Image.open(D + (f'vt2/{f:03d}.png' if os.path.exists(D + f'vt2/{f:03d}.png') else f'vt/{f:03d}.png')).convert('RGB').resize((W, H), Image.LANCZOS), np.uint8)
L = {f: im(f) for f in range(0, 48, 2)}
G = {f: im(f) for f in range(100, 128, 2)}
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-c:v', 'libx264', '-crf', '17', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', sys.argv[1]], stdin=subprocess.PIPE)
q = np.random.default_rng(2)
suave = lambda t: t * t * (3 - 2 * t)


def manda(X, z=1.0, cx=0.5, cy=0.62, n=1):
    """Una cámara que se acerca: `z` es cuánto."""
    if z > 1.001:
        w, h = W / z, H / z
        x, y = (W - w) * cx, (H - h) * cy
        X = np.asarray(Image.fromarray(X).resize((W, H), Image.BICUBIC, box=(x, y, x + w, y + h)))
    for _ in range(n):
        p.stdin.write(X.tobytes())


# duermen: dos respiraciones, y la cámara se acerca despacito
for k in range(96):
    f = (k // 2 * 2) % 48
    z = 1 + 0.10 * suave(k / 95)
    manda(L[f], z, 0.5, 0.60, 2)
# suena: brinca la cámara a la cara
for k in range(0, 28, 1):
    f = 100 + k // 2 * 2
    z = 1.10 + 0.62 * suave(min(1, k / 7))
    cx, cy = 0.5 - 0.05 * suave(min(1, k / 7)), 0.60 - 0.07 * suave(min(1, k / 7))
    X = G[f]
    if k < 4:
        X = np.roll(X, (0, 7 if k % 2 else -7), (0, 1))
    manda(X, z, cx, cy, 3 if f >= 104 else 2)
# se vuelve a dormir
for k in range(48):
    f = (32 + k // 2 * 2) % 48
    z = 1.72 - 0.72 * suave(k / 47)
    manda(L[f], z, 0.45 + 0.05 * suave(k / 47), 0.53 + 0.07 * suave(k / 47), 2)
p.stdin.close(); p.wait(); print('video listo')

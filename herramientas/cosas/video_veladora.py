"""«Paciencia»: arde, le soplan, se queda a oscuras y se vuelve a prender sola. video_veladora.py <sale.mp4>"""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import subprocess
import sys

import numpy as np
from PIL import Image

D = AQUI_R
W, H = 1080, 1350
im = lambda f: np.asarray(Image.open(D + f'vp/{f:03d}.png').convert('RGB').resize((W, H), Image.LANCZOS), np.uint8)
L = {f: im(f) for f in list(range(0, 48, 2)) + [100, 101, 102, 103, 104, 106, 120, 121, 122, 123, 124, 126, 128, 130]}
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-c:v', 'libx264', '-crf', '17', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', sys.argv[1]], stdin=subprocess.PIPE)
suave = lambda t: t * t * (3 - 2 * t)
N = [f for _ in range(2) for f in range(0, 48, 2) for _ in range(4)]
N += [f for f in (100, 101, 102, 103) for _ in range(2)] + [104] * 20 + [106] * 16 + [f for f in (121, 122, 123, 124) for _ in range(2)] + [f for f in (126, 128, 130) for _ in range(4)]
N += [f for f in range(36, 48, 2) for _ in range(4)] + [f for f in range(0, 30, 2) for _ in range(4)]
for k, f in enumerate(N):
    a = suave(min(1, k / 190))
    b = suave(max(0, min(1, (k - 262) / 70)))
    z = 1 + 0.62 * a - 0.62 * b
    w, h = W / z, H / z
    x, y = (W - w) * 0.5, (H - h) * (0.5 - 0.36 * a + 0.36 * b)
    X = L[f] if z < 1.002 else np.asarray(Image.fromarray(L[f]).resize((W, H), Image.BICUBIC, box=(x, y, min(W, x + w), min(H, y + h))))
    p.stdin.write(X.tobytes())
p.stdin.close(); p.wait(); print('video listo', len(N) / 24)

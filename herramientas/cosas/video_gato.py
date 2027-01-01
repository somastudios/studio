"""«Ya, ya»: revela los cuadros del gato y los junta a 12 por segundo. video_gato.py revela <parte> <de cuántas> | arma <sale.mp4> [vueltas]"""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import os
import subprocess
import sys
import time

import numpy as np
from PIL import Image

D = AQUI_R
N, W, H = 116, 1080, 1350
os.makedirs(D + 'gy', exist_ok=True)
if sys.argv[1] == 'revela':
    sys.path.insert(0, D)
    import revelado as R
    base = R.lee(D + '3d/gysale/base-000.exr')  # la pared y el reloj no se mueven: lo de abajo se pega encima
    for f in range(int(sys.argv[2]), N, int(sys.argv[3])):
        s, e = D + f'gy/{f:03d}.png', D + f'3d/gysale/gy-{f:03d}.exr'
        if not os.path.exists(s) and os.path.exists(e) and time.time() - os.path.getmtime(e) > 4:
            k, p = {n: v.copy() for n, v in base.items()}, R.lee(e)
            h = p['Z'].shape[0]
            for n in k:
                k[n][-h:] = p[n][-h:]
            R.guarda(R.revela(R.crece(k, W), 0, foco=None, vin=0.6), s)
else:
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', sys.argv[2]], stdin=subprocess.PIPE)
    for _ in range(int(sys.argv[3]) if len(sys.argv) > 3 else 1):
        for f in range(N):
            b = np.asarray(Image.open(D + f'gy/{f:03d}.png').convert('RGB').resize((W, H), Image.LANCZOS)).tobytes()
            p.stdin.write(b * 2)
    p.stdin.close()
    p.wait()
    print('video', round(N / 12, 1), 's')

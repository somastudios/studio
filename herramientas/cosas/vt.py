# vt.py prefijo carpeta parte efectos…   le pone su orilla a cada cuadro, repartido en tres
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import glob
import os
import subprocess
import sys
pre, car, parte, ef = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4:]
D = AQUI_R
os.makedirs(D + car, exist_ok=True)
for f in sorted(glob.glob(D + f'3d/sale/{pre}-*.exr'))[parte::3]:
    s = D + f'{car}/{f[-7:-4]}.png'
    if not os.path.exists(s):
        subprocess.run(['python3', D + 'recorta.py', f[:-4], '1080', s, '1.0', *ef], check=True)

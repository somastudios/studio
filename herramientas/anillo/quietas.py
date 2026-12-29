"""Pasa a WebP lo que saca quietas.cjs:  python quietas.py <carpeta de los PNG> <public/web>"""
import glob
import os
import sys

from PIL import Image

DE, A = sys.argv[1:3]
for f in sorted(glob.glob(os.path.join(DE, '*.png'))):
    n = os.path.basename(f)[:-4]
    im = Image.open(f)
    if n == 'tarjeta':
        s = os.path.join(A, 'tarjeta.jpg')
        im.convert('RGB').save(s, quality=88, optimize=True, progressive=True)
    else:
        s = os.path.join(A, n + '.webp')
        if n.startswith('sistema'):
            im = im.crop(im.getbbox())
        im.save(s, quality=80, method=6)
    print(n, im.size, os.path.getsize(s) // 1024, 'KB')

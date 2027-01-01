"""El cuerpo del celular: la foto de Blender con su orilla de papel por fuera. cuerpo.py fondo | 0,1,2…"""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import sys
sys.path.insert(0, AQUI_R)
import cv2
import numpy as np
import recorta
from PIL import Image
D = AQUI_R
q = sys.argv[1]
if q == 'fondo':
    Image.open(D + '3d/sale/cel-fondo.png').convert('RGB').resize((1850, 1500), Image.LANCZOS).save(D + 'celu/i/pared.webp', quality=84)
else:
    for f in map(int, q.split(',')):
        im = np.asarray(Image.open(D + f'3d/sale/cel-{f}.png').convert('RGBA').resize((992, 1536), Image.LANCZOS), np.float32) / 255
        a = im[..., 3]
        al = np.zeros((1536, 992), np.float32)
        X = im[..., :3]
        ids = (a > 0.5).astype(int)
        N = recorta.orilla(np.zeros_like(X) * 1.0 + X, ids, 0.92, ((1,),))
        B = recorta.orilla(np.where(a[..., None] > 0.5, X, 1.0), ids, 0.92, ((1,),))
        N0 = recorta.orilla(np.where(a[..., None] > 0.5, X, 0.0), ids, 0.92, ((1,),))
        al = np.clip(1 - (B - N0).mean(2), 0, 1)
        rgb = np.where(al[..., None] > 0.01, N0 / np.maximum(al, 0.01)[..., None], 0)
        Image.fromarray((np.dstack([rgb, al]) * 255).clip(0, 255).astype(np.uint8)).save(D + f'celu/i/cuerpo-{f}.webp', quality=86)

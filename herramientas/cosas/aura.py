"""Lo que lleva el celular alrededor: su aura de papel rasgado, su cinta y el grano del papel."""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import math, os, shutil
import numpy as np
from PIL import Image
import siluetas as S
from decorado import BERM, CIRUELA, MOSTAZA, PAPEL, ROSA, VINO, DURAZNO
R = AQUI_R; D = R + 'celu/i/'
def saca(w, h, f, n, q=86):
    S.W, S.H = w, h; r = []
    for c in (0, 255):
        X = np.zeros((h, w, 3), np.float32) + c; f(X); r.append(X)
    ne, bl = r; al = np.clip(1 - (bl - ne).mean(2) / 255, 0, 1)
    rgb = np.where(al[..., None] > 0.01, ne / np.maximum(al, 0.01)[..., None], 0)
    Image.fromarray(np.dstack([rgb, al * 255]).clip(0, 255).astype(np.uint8)).save(D + n + '.webp', quality=q)
N = 900
def onda(Rr, picos, hondo, g):
    return [(N / 2 + Rr * (1 + (hondo if i % 2 else -hondo)) * math.cos(g + math.pi * i / picos), N / 2 + Rr * 1.18 * (1 + (hondo if i % 2 else -hondo)) * math.sin(g + math.pi * i / picos)) for i in range(picos * 2)]
AZ = [((120, 176, 255), 1), ((28, 104, 255), 2), ((18, 62, 176), 3)]
for (c, k), (ca, _) in zip(((MOSTAZA, 1), (BERM, 2), (VINO, 3)), AZ):
    Rr, p, h = {1: (256, 13, 0.085), 2: (306, 17, 0.095), 3: (354, 21, 0.085)}[k]
    for n, co in (('aura', c), ('azul', ca)):
        saca(N, N, lambda X: S.pieza(X, [onda(Rr, p, h, k * 0.4)], color=co, s=900 + k, letra=0.20, orilla=0.9), f'{n}-{k}', 84)
def cinta(X):
    S.pieza(X, [[(20, 92), (196, 14), (222, 66), (44, 148)]], color=(238, 208, 134), s=940, letra=0, orilla=0.05)
saca(240, 170, cinta, 'cinta', 88)
q = np.random.default_rng(4); g = q.normal(size=(320, 320)).astype(np.float32)
import cv2
t = np.tile(g, (3, 3)); t = cv2.GaussianBlur(t, (0, 0), 0.9) * 1.6 + cv2.GaussianBlur(t, (0, 0), 5) * 5; t = t[320:640, 320:640]
Image.fromarray((244 + t * 9).clip(200, 255).astype(np.uint8)).convert('RGB').save(D + 'papel.webp', quality=80)
Image.open(R + '3d/deco/plato.png').convert('RGB').resize((520, 520), Image.LANCZOS).save(D + 'plato.webp', quality=88)
f = Image.open(R + '3d/deco/familia.png').convert('RGBA'); b = Image.new('RGBA', f.size, (112, 28, 42, 255)); b.alpha_composite(f); b.convert('RGB').crop((40, 40, 600, 480)).save(D + 'familia.webp', quality=86)
for i, n in enumerate(('dormido', 'despierto')):
    Image.open(R + f'3d/deco/{n}.png').convert('RGBA').save(D + f'gato-{i}.webp', quality=86)
L = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', ''); C = R + 'celu/'
shutil.copy(L + 'src/web/letra/soma-orbita.woff2', C); shutil.copy(L + 'node_modules/@fontsource-variable/jost/files/jost-latin-wght-normal.woff2', C + 'jost.woff2')
F = R + 'letras/node_modules/@fontsource/'; shutil.copy(F + 'homemade-apple/files/homemade-apple-latin-400-normal.woff2', C + 'homemade.woff2'); shutil.copy(F + 'abril-fatface/files/abril-fatface-latin-400-normal.woff2', C + 'abril.woff2')
print('aura lista', os.listdir(D))

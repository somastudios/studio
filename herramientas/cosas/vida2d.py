"""El trajín de todo lo de papel: dobleces, dedos marcados y despintado, en un cuadro que se repite sin costura. Sale a picos/web/g/vida.webp"""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import cv2
import numpy as np
from PIL import Image

D = AQUI_R
q = np.random.default_rng(11)
su = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))

# ── el trajín del papel: dobleces (rojo, 128 es plano), dedos y mugre (verde), despintado (azul) ──
N = 512
r = np.random.default_rng(4)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)


def teja(c):
    k = max(2, round(N / c)); g = r.uniform(-1, 1, (k, k)).astype(np.float32); g = np.pad(g, ((3, 3), (3, 3)), 'wrap')
    z = N / k; G = cv2.resize(g, None, fx=z, fy=z, interpolation=cv2.INTER_CUBIC); m = round(3 * z)
    return G[m:m + N, m:m + N]


al = np.zeros((N, N), np.float32)
for _ in range(15):  # arrugas que dan la vuelta en la orilla, para que empaten
    a = r.integers(0, 4) * np.pi / 4 + r.choice([0, np.arctan(0.5), np.arctan(2)]); nx, ny = np.round(np.cos(a) * 2), np.round(np.sin(a) * 2)
    f = (xx * nx + yy * ny) / N + r.uniform(0, 1); d = np.abs((f % 1) - 0.5) * N / max(1, np.hypot(nx, ny))
    al += np.maximum(0, 1 - (d + 9 * teja(70)) / r.uniform(5, 15)) * r.uniform(0.25, 1) * np.clip(teja(110) * 1.5 + 0.1, 0, 1)
al = cv2.GaussianBlur(al, (0, 0), 0.8) + 0.5 * teja(46) + 0.12 * teja(9)
re = np.clip((np.roll(al, 1, 0) - np.roll(al, -1, 0)) * 0.9 + (np.roll(al, 1, 1) - np.roll(al, -1, 1)) * 0.6, -1, 1)
mu = np.zeros((N, N), np.float32)
for _ in range(9):  # huellas de plumón
    a, b, rr, g = r.uniform(0, N), r.uniform(0, N), r.uniform(13, 21), r.uniform(0, np.pi)
    dx, dy = (xx - a + N / 2) % N - N / 2, (yy - b + N / 2) % N - N / 2
    u, v = dx * np.cos(g) + dy * np.sin(g), (-dx * np.sin(g) + dy * np.cos(g)) * 0.72
    d = np.hypot(u, v); mu = np.maximum(mu, su(rr, rr * 0.5, d) * (0.5 + 0.5 * np.cos(np.hypot(u + 4, v + 7) * 2.05 + teja(30) * 1.3)) * r.uniform(0.35, 1) * np.clip(teja(24) + 0.75, 0, 1))
mu = np.maximum(mu, 0.5 * su(0.45, 0.95, teja(64) * 0.7 + teja(20) * 0.4))
de = np.maximum(su(0.62, 0.95, teja(7) * 0.7 + teja(40) * 0.6), 0.8 * su(0.35, 0.9, np.maximum(0, al) * 0.6 + teja(5) * 0.3 - 0.1))
Image.fromarray((np.clip(np.dstack([0.5 + 0.5 * re, mu, de]), 0, 1) * 255).astype(np.uint8)).save(D + 'picos/web/g/vida.webp', quality=80, method=6)

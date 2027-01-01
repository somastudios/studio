"""Enseña el billete: los dos lados, y de cerca. Salen en entrega/."""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import cv2
import numpy as np
from PIL import Image

R = AQUI_R
S = R + '3d/deco/bill/'
lee = lambda n: np.asarray(Image.open(S + n + '.png').convert('RGB'), np.float32) / 255
su = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def contraluz(F, T, cx, cy, r, c=(1.0, 0.80, 0.48), fuerza=1.35):
    h, w = T.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    g = np.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / (2 * r * r)))[..., None]
    L = (0.20 + 0.95 * g) * np.array(c, np.float32) * fuerza
    return np.clip(F * np.array((0.30, 0.20, 0.22), np.float32) + T ** 1.55 * L * (0.55 + 0.45 * F), 0, 1)


if __name__ == '__main__':
    F, Q, T = lee('frente-maestro'), lee('reverso-maestro'), cv2.resize(lee('luz'), (2600, 5280), interpolation=cv2.INTER_CUBIC)
    W, H = 2400, 2560
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    X = np.array((58, 20, 50), np.float32)[None, None] / 255 * (1.35 - 0.75 * np.hypot((x - W * 0.45) / W, (y - H * 0.35) / H))[..., None]
    q = np.random.default_rng(2)
    X = X * (1 + 0.05 * cv2.resize(q.normal(size=(H // 2, W // 2)).astype(np.float32), (W, H)))[..., None]
    for im, cx, cy, g in ((Q, 1720, 1300, 4.5), (F, 690, 1262, -3.2)):
        k = 2200 / im.shape[0]
        M = cv2.getRotationMatrix2D((im.shape[1] / 2, im.shape[0] / 2), -g, k)
        M[:, 2] += np.array((cx, cy)) - np.array((im.shape[1] / 2, im.shape[0] / 2))
        b = cv2.GaussianBlur(im, (0, 0), 0.9)
        a = cv2.warpAffine(np.ones(im.shape[:2], np.float32), M, (W, H), flags=cv2.INTER_LINEAR)
        w = cv2.warpAffine(b, M, (W, H), flags=cv2.INTER_LINEAR)
        for d, s, f in (((8, 12), 9, 0.55), ((30, 46), 42, 0.55)):
            X *= 1 - f * cv2.GaussianBlur(np.roll(a, d[::-1], (0, 1)), (0, 0), s)[..., None]
        luz = 1.03 - 0.16 * ((x - cx) * 0.3 + (y - cy)) / 1100 * 0.5
        X = X * (1 - a[..., None]) + w * luz[..., None] * a[..., None]
    Image.fromarray((X * 255).clip(0, 255).astype(np.uint8)).save(R + 'entrega/billete-de-cien.png')
    n = 1190
    C = contraluz(F, T, 1750, 1160, 1000)
    cajas = [F[2050:2050 + n, 800:800 + n], C[570:570 + 1190 * 1, 1180:1180 + n], F[3250:3250 + n, 1330:1330 + n], F[3900:3900 + 720, 120:120 + 720], Q[1700:1700 + 1700, 380:380 + 1700], F[300:300 + 1190, 60:60 + 1190]]
    g = 20
    o = np.ones((n * 2 + g * 3, n * 3 + g * 4, 3), np.float32) * np.array((44, 17, 42), np.float32) / 255
    for i, c in enumerate(cajas):
        a, b = g + (i // 3) * (n + g), g + (i % 3) * (n + g)
        o[a:a + n, b:b + n] = cv2.resize(c, (n, n), interpolation=cv2.INTER_AREA if c.shape[0] > n else cv2.INTER_CUBIC)
    Image.fromarray((o * 255).clip(0, 255).astype(np.uint8)).save(R + 'entrega/billete-con-lupa.png')
    print('listo')

"""Imprime el cuadro como estampa: papel con fibra, veta de la tabla en la tinta, piquitos donde no agarró, el rojo un pelo corrido
y el papel hundido donde entró la plancha. estampa.py <ss>"""
import math
import sys

import cv2
import numpy as np

PAPEL, ROJO, NEGRO = (np.array(c, np.float32) / 255 for c in ((243, 237, 224), (203, 34, 27), (24, 20, 22)))


def nube(h, w, s, sem, kx=1.0):
    r = np.random.default_rng(sem)
    a = r.normal(0, 1, (int(h / s) + 4, int(w / (s * kx)) + 4)).astype(np.float32)
    return cv2.resize(a, (w, h), interpolation=cv2.INTER_CUBIC)


def linea1d(u, paso, sem):
    r = np.random.default_rng(sem)
    a = r.normal(0, 1, 4096).astype(np.float32)
    x = u / paso
    i = np.floor(x).astype(np.int32)
    f = x - i
    f = f * f * (3 - 2 * f)
    return a[i % 4096] * (1 - f) + a[(i + 1) % 4096] * f


def papel(h, w, k, sem=3):
    """Fibras largas de las de a de veras, unas encima y otras abajo."""
    r = np.random.default_rng(sem)
    alto = np.zeros((h, w), np.float32)
    for n, gr, lar, pes in ((int(1500), 2.2, 300, 1.0), (4200, 1.2, 150, 0.6)):
        for sg in (1, -1):
            m = np.zeros((h, w), np.uint8)
            for _ in range(n // 2):
                x, y, a = r.uniform(-50, w), r.uniform(-50, h), r.uniform(0, math.pi)
                L = lar * k * r.uniform(0.4, 1.5)
                t = np.linspace(0, 1, 12)
                c = r.normal(0, 0.9)
                d = a + c * (t - 0.5)
                p = np.c_[x + np.cumsum(np.cos(d)) * L / 12, y + np.cumsum(np.sin(d)) * L / 12]
                cv2.polylines(m, [(p * 8).astype(np.int32)], False, int(r.uniform(70, 230)), max(1, round(gr * k * r.uniform(0.6, 1.2))), cv2.LINE_AA, 3)
            alto += sg * pes * cv2.GaussianBlur(m, (0, 0), 0.7 * k).astype(np.float32) / 255
    alto += 0.16 * nube(h, w, 1.6 * k, 5) + 0.14 * nube(h, w, 5 * k, 6)
    tono = 1 + 0.010 * nube(h, w, 340 * k, 7) + 0.008 * nube(h, w, 60 * k, 8) + 0.016 * alto
    return alto, tono


def imprime(rojo, negro, viento, k, corre=(1.7, -1.3)):
    h, w = rojo.shape
    alto, tono = papel(h, w, k)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    X, Y = xx / k, yy / k
    # la orilla del corte no es perfecta, y el rojo entra un pelo corrido
    dx, dy = (0.75 * nube(h, w, 7 * k, s) + 0.5 * nube(h, w, 19 * k, s + 1) for s in (11, 21))
    negro = cv2.remap(negro, xx + dx * k * 0.5, yy + dy * k * 0.5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    rojo = cv2.remap(rojo, xx - dy * k * 0.55 - corre[0] * k, yy + dx * k * 0.55 - corre[1] * k, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    # la veta: aros alargados, como sale de una tabla cortada a lo largo
    u = np.hypot(X - 1420 + 26 * nube(h, w, 420 * k, 31) + 5 * nube(h, w, 90 * k, 32), (Y - 2080) * 0.115)
    veta = 0.60 * linea1d(u, 9.5, 41) + 0.45 * linea1d(u, 3.6, 42) + 0.35 * linea1d(X + 2.5 * nube(h, w, 200 * k, 33), 1.7, 43)
    u2 = np.hypot(X - 300 + 22 * nube(h, w, 380 * k, 34), (Y - 900) * 0.10)
    veta2 = 0.6 * linea1d(u2, 11, 44) + 0.4 * linea1d(u2, 4.1, 45)
    # el baren: vueltas de la mano al tallar
    br = np.zeros((h, w), np.float32)
    r = np.random.default_rng(9)
    m = np.zeros((h // 4, w // 4), np.float32)
    for _ in range(70):
        c = (int(r.uniform(0, w / 4)), int(r.uniform(0, h / 4)))
        cv2.circle(m, c, int(r.uniform(60, 190) * k / 4 * 1.6), float(r.normal(0, 1)), max(1, int(7 * k / 4)), cv2.LINE_AA)
    br = cv2.resize(cv2.GaussianBlur(m, (0, 0), 2.2), (w, h))
    fino = nube(h, w, 1.15 * k, 51) + 0.55 * nube(h, w, 2.6 * k, 52) + 0.5 * alto
    presion = 0.5 * nube(h, w, 260 * k, 53) + 0.35 * nube(h, w, 80 * k, 54) + 0.5 * br
    pica = lambda corte: 1 / (1 + np.exp(-(fino + 0.45 * presion + corte) * 4.2))
    Dr = rojo * (0.945 + 0.060 * veta + 0.030 * presion) * (0.30 + 0.70 * pica(2.35 + 0.35 * veta))
    Dk = negro * (0.972 + 0.018 * veta2 + 0.012 * presion) * (0.25 + 0.75 * pica(2.75 + 0.25 * veta2))
    # en la orilla la tinta se junta
    for D_, a in ((Dr, 0.10), (Dk, 0.05)):
        b = cv2.GaussianBlur(D_, (0, 0), 2.4 * k)
        D_ += a * D_ * np.clip((D_ - b) * 2.2, 0, 1)
    Dr, Dk = Dr.clip(0, 1.04), Dk.clip(0, 1)
    o = PAPEL * tono[..., None]
    o = o * (1 - Dr[..., None] * (1 - ROJO / PAPEL)) * (1 - Dk[..., None] * (1 - NEGRO / PAPEL))
    # el relieve: la plancha hunde el papel; el viento va prensado sin tinta
    tin = cv2.GaussianBlur(np.maximum(rojo * (rojo > 0.5), negro), (0, 0), 1.5 * k)
    libre = 1 - cv2.GaussianBlur(np.maximum(rojo, negro), (0, 0), 6 * k)
    v = cv2.GaussianBlur(viento, (0, 0), 1.7 * k) * np.clip(libre * 1.4 - 0.25, 0, 1)
    H = 0.20 * alto - 1.0 * tin - 2.3 * v
    return o.clip(0, 1), H, Dk


def luz(o, H, k, ang=128, alza=0.30, f=0.030):
    """Luz rasante: saca la fibra, el golpe de la plancha y lo que va prensado."""
    gx, gy = cv2.Sobel(H, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(H, cv2.CV_32F, 0, 1, ksize=3) / 8
    a = math.radians(ang)
    s = -(gx * math.cos(a) - gy * math.sin(a)) * k
    return o * (1 + (s * alza).clip(-0.28, 0.28))[..., None] + f * np.maximum(0, s * alza)[..., None]


if __name__ == '__main__':
    import time
    t = time.time()
    ss = int(sys.argv[1])
    lee = lambda n: cv2.imread(f'pl-{n}-{ss}.png', 0).astype(np.float32) / 255
    o, H, Dk = imprime(lee('rojo'), lee('negro'), lee('viento'), ss)
    np.save(f'alto-{ss}.npy', H.astype(np.float16))
    cv2.imwrite(f'color-{ss}.png', (o[..., ::-1] * 255).round().astype(np.uint8))
    l = luz(o, H, ss)
    cv2.imwrite(f'estampa-{ss}.png', (l[..., ::-1] * 255).clip(0, 255).round().astype(np.uint8))
    print('impreso', round(time.time() - t, 1), 's')

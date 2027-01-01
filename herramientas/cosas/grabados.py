"""Los grabados del billete: el señor por delante y el gato por detrás. Salen en 3d/deco/grab-*.png (negro = tinta)."""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import sys

sys.path.insert(0, AQUI_R)
import buril as B
import cv2
import numpy as np
from PIL import Image

D = (AQUI_R + '3d/')
guarda = lambda ink, n: Image.fromarray(((1 - ink) * 255).clip(0, 255).astype(np.uint8)).save(D + f'deco/grab-{n}.png')


def bigote(w, h, cx, cy, k, q):
    """De manubrio, pelo por pelo: cada uno sale del centro, baja y se enrosca en la punta."""
    T, H = B.Trazos(w, h), B.Trazos(w, h)
    for s in (-1, 1):
        eje = B.curva([(4, -6), (70, 6), (150, 44), (232, 50), (300, 6), (322, -48), (296, -84), (262, -72), (262, -44)])
        u = np.linspace(0, 1, len(eje))
        an = np.interp(u, (0, 0.10, 0.30, 0.50, 0.68, 0.85, 1), (20, 52, 62, 44, 21, 11, 4))
        d = np.gradient(eje, axis=0)
        n = np.c_[-d[:, 1], d[:, 0]] / np.linalg.norm(d, axis=1)[:, None]
        pon = lambda p: np.c_[cx + s * p[:, 0] * k, cy + p[:, 1] * k]
        T.poli(pon(np.vstack([eje + n * an[:, None], (eje - n * an[:, None])[::-1]])))
        for v in np.linspace(-0.90, 0.90, 17):  # la luz entre pelo y pelo
            a, b = q.uniform(0.03, 0.16), q.uniform(0.50, 0.86)
            i = slice(int(a * len(eje)), int(b * len(eje)))
            luz = 0.55 + 3.4 * np.exp(-((v + 0.40) / 0.26) ** 2) * np.exp(-((u[i] - 0.27) / 0.15) ** 2) + 1.2 * np.exp(-((v - 0.5) / 0.3) ** 2) * np.exp(-((u[i] - 0.5) / 0.1) ** 2)
            H.pelo(pon(eje[i] + n[i] * (an[i] * (v + 0.05 * np.sin(u[i] * 9 + v * 7)))[:, None]), luz * k * 2.0)
        for _ in range(9):  # los que se le salen
            a = q.uniform(0.10, 0.55)
            i = slice(int(a * len(eje)), int((a + 0.16) * len(eje)))
            g = np.linspace(0.9, 1.34, len(eje[i]))
            T.pelo(pon(eje[i] + n[i] * (an[i] * g * q.choice((-1, 1)))[:, None]), 4.4 * k)
    return T.sale() * (1 - H.sale())


def ceja(w, h, x0, y0, x1, y1, k, q):
    T = B.Trazos(w, h)
    for t in np.linspace(0, 1, 44):
        x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - 15 * k * np.sin(t * np.pi)
        a = np.radians(-62 + 104 * t + q.normal(0, 7)) if x1 > x0 else np.radians(-118 - 104 * t + q.normal(0, 7))
        l = k * (30 + 22 * np.sin(t * np.pi)) * q.uniform(0.8, 1.15)
        p = np.linspace(-0.55, 0.5, 9)
        T.pelo(np.c_[x + np.cos(a) * l * p, y + np.sin(a) * l * p + 5 * k * p ** 2], 5.4 * k)
    return T.sale()


def senor():
    b, c = B.lee(D + 'grabado/senor-barro.exr'), B.lee(D + 'grabado/senor-color.exr')
    ID, P, L = c['ID'].copy(), c['P'].copy(), cv2.resize(b['C'].mean(2), c['ID'].shape[::-1], interpolation=cv2.INTER_CUBIC)
    h, w = ID.shape
    L = np.clip(L / np.percentile(L[ID > 0], 98.5), 0, 1) ** (1 / 1.9)
    q = np.random.default_rng(4)
    cin = P[ID == 3]
    cx, cy = np.median(cin[:, 0]), cin[:, 1].mean() + 0.45
    r = np.hypot(P[..., 0] - cx, P[..., 1] - cy)
    ID[(ID == 2) & (P[..., 2] < np.percentile(cin[:, 2], 30)) & (r > 0.90)] = 11  # el ala
    P[ID == 11] = np.dstack([r, r * 0, r * 0])[ID == 11]  # en el ala las líneas van en redondo
    for i, s in ((1, 26), (9, 12)):
        P = B.alisa(P, ID == i, s)
    propio = {1: 1.0, 2: 0.50, 11: 0.46, 3: 0.86, 6: 0.72, 7: 0.60, 9: 0.94, 10: 0.80}
    T = L.copy()
    for i, k in propio.items():
        T[ID == i] = L[ID == i] * k + (0.10 if i in (2, 7, 11) else 0)
    T[ID == 1] = 0.30 + 0.70 * T[ID == 1]
    T = np.clip(T, 0, 1)
    p = 0.0265  # cada cuánto va una línea, en medidas del muñeco
    capas = {
        1: [((0.10, -0.36, 0.93), p * 0.92, 1.03, 0.30, 0.62), ((0.80, -0.20, 0.56), p * 0.92, 0.70, 0.28, 0.40), ((-0.7, -0.2, 0.68), p * 0.92, 0.46, 0.15, 0.36)],
        2: [((0.06, 0.34, 0.94), p * 0.86, 1.0, 0.20, 0.84), ((1.0, 0.10, 0.10), p * 0.95, 0.60, 0.10, 0.70), ((0.7, 0.3, 0.7), p * 0.9, 0.36, 0.0, 0.7)],
        11: [((1, 0, 0), p * 1.15, 1.0, 0.12, 0.90)],
        3: [((1.0, 0.25, 0.10), p * 0.72, 1.0, 0.25, 0.62)],
        6: [((1.0, 0.2, 0.45), p * 0.80, 1.0, 0.22, 0.74), ((-0.6, 0.2, 1.0), p * 0.9, 0.5, 0.0, 0.7)],
        7: [((0.62, 0.10, 0.90), p * 0.95, 1.0, 0.20, 0.78), ((-0.62, 0.10, 0.90), p * 0.95, 0.62, 0.05, 0.66)],
        9: [((0.30, 0.55, 0.80), p * 1.05, 1.02, 0.22, 0.74), ((0.9, 0.2, 0.4), p * 1.05, 0.55, 0.05, 0.64)],
    }
    ink = B.graba(T, P, ID, capas, q, enteras=(11, 3))
    J = np.where(ID == 10, 1, ID)
    ink = 1 - (1 - ink) * (1 - B.filos(np.where(J > 0, c['Z'], 60), J, c['N'], 2.6, 0.10) * 0.92)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    n, l, st, ce = cv2.connectedComponentsWithStats((ID == 10).astype(np.uint8))
    for k in range(1, n):  # los cachetes, en espiral
        if st[k, 4] > 2000:
            d = np.hypot((x - ce[k][0]) / (st[k, 2] / 2), (y - ce[k][1]) / (st[k, 3] / 2))
            f = d * st[k, 2] / 2 / 11 + np.arctan2(y - ce[k][1], x - ce[k][0]) / (2 * np.pi)
            g = np.full_like(f, 1 / 11)
            ink = np.where(l == k, B.lineas(f, 0.46 * B.su(1.0, 0.55, d), g), ink)
    aro = cv2.GaussianBlur((ID == 8).astype(np.float32), (0, 0), 0.7)
    ink = np.maximum(ink * (ID != 8), aro)
    ojos = []
    n, l, st, ce = cv2.connectedComponentsWithStats((ID == 5).astype(np.uint8))
    for k in range(1, n):  # el ojo va lleno, con su brillo y la luz de abajo a rayitas
        if st[k, 4] < 2000:
            continue
        a, e = st[k, 2:4]
        ox, oy = st[k, 0] + a / 2, st[k, 1] + e / 2
        ojos.append((ox, oy, a))
        d = np.hypot((x - ox) / (a / 2), (y - oy) / (e / 2))
        ojo = np.clip((1 - d) * a / 2 + 0.5, 0, 1)
        b1 = np.hypot((x - ox + a * 0.17) / (a * 0.13), (y - oy + e * 0.19) / (e * 0.15))
        b2 = np.hypot((x - ox - a * 0.17) / (a * 0.06), (y - oy - e * 0.20) / (e * 0.06))
        bri = np.maximum(np.clip((1 - b1) * a * 0.13 + 0.5, 0, 1), np.clip((1 - b2) * a * 0.06 + 0.5, 0, 1))
        luna = B.lineas((y - oy) / 9.0, 0.55 * B.su(0.60, 0.92, d) * B.su(-0.2, 0.6, (y - oy) / e + (x - ox) / a))
        ink = np.where(ojo > 0, np.maximum(ink * (1 - ojo), ojo * (1 - bri) * (1 - luna)), ink)
    ojos.sort()
    (x0, y0, a0), (x1, y1, a1) = ojos
    k = (x1 - x0) / 330
    mx, my = (x0 + x1) / 2 + 8 * k, (y0 + y1) / 2 + 226 * k
    som = np.exp(-(((x - mx) / (230 * k)) ** 2 + ((y - my - 62 * k) / (38 * k)) ** 2))  # la sombrita de abajo del bigote
    ink = np.where(ID == 1, np.maximum(ink, B.lineas((y + 0.10 * x) / (10 * k), 0.62 * som)), ink)
    for t in (bigote(w, h, mx, my, k * 0.80, q), ceja(w, h, x0 - 112 * k, y0 - 168 * k, x0 + 92 * k, y0 - 190 * k, k, q), ceja(w, h, x1 + 108 * k, y1 - 162 * k, x1 - 84 * k, y1 - 190 * k, k, q)):
        cubre = cv2.GaussianBlur(cv2.dilate((t > 0.5).astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 1)
        t2 = np.where(ID == 8, 0, t)
        ink = np.where(ID == 8, ink, np.maximum(ink * (1 - cubre), t2))
    ink = cv2.GaussianBlur(ink, (0, 0), 0.45)
    guarda(ink, 'senor')
    guarda(1 - (ID > 0), 'senor-m')
    print('señor', ink.shape, round(float(ink[ID > 0].mean()), 2), 'ojos', [(round(a), round(b)) for a, b, _ in ojos])


def gato(n='dormido'):
    """El gato, a pelo: cada mechón es un trazo que sigue la dirección en que está peinado."""
    k = B.lee(D + f'grabado/gato-{n}.exr')
    ID, L = k['ID'], k['C'].mean(2) / (k['A'].mean(2) + 0.02)
    alb = k['A'].mean(2)
    m = ID == 8
    cla = m & (alb > 0.45)  # los cortes claros, los bigotes y los párpados quedan en blanco
    ros = m & (k['A'][..., 0] > 0.45) & (k['A'][..., 2] < 0.35)
    L = np.clip(L / np.percentile(L[m & ~cla], 97), 0, 1)
    to = np.clip(alb / 0.16, 0, 1)  # las rayas de tigre
    T = np.clip(0.10 + 0.62 * cv2.GaussianBlur(L, (0, 0), 1.4) ** 0.8 * (0.34 + 0.66 * cv2.GaussianBlur(to, (0, 0), 1.2)), 0, 1)
    lejos = cv2.distanceTransform((~(cla | ros)).astype(np.uint8), cv2.DIST_L2, 5)
    T *= 0.25 + 0.75 * B.su(3, 20, lejos)  # alrededor de los ojos y la nariz, negro limpio
    h, w = ID.shape
    # hacia dónde va el pelo: donde cambia menos la luz
    g = cv2.GaussianBlur(T, (0, 0), 1.0)
    gx, gy = cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1)
    a, b, c = (cv2.GaussianBlur(v, (0, 0), 9) for v in (gx * gx, gx * gy, gy * gy))
    an = 0.5 * np.arctan2(2 * b, a - c) + np.pi / 2
    q = np.random.default_rng(6)
    F, O = B.Trazos(w, h, 2), B.Trazos(w, h, 2)
    F.m[:] = cv2.resize((m & ~cla & ~ros).astype(np.uint8) * 255, (w * 2, h * 2), interpolation=cv2.INTER_LINEAR)
    ys, xs = np.where(m & ~cla & ~ros)
    for i in q.choice(len(ys), 15000, replace=False):  # luz a puro pelo sobre negro
        y, x = ys[i], xs[i]
        t = T[y, x]
        if q.random() > t * 1.35:
            continue
        l, pts = 15 + 26 * t, []
        px, py, s = float(x), float(y), None
        for _ in range(7):
            if not (0 <= int(py) < h and 0 <= int(px) < w):
                break
            pts.append((px, py))
            v = an[int(py), int(px)]
            dx, dy = np.cos(v), np.sin(v)
            if s is not None and dx * s[0] + dy * s[1] < 0:
                dx, dy = -dx, -dy
            s = (dx, dy)
            px, py = px + dx * l / 6, py + dy * l / 6
        if len(pts) > 4:
            O.pelo(pts, 1.2 + 2.7 * t)
    ink = F.sale() * (1 - O.sale() * 0.96)
    ink[cla] = 0
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    ink = np.where(ros, B.lineas((y - 0.5 * x) / 8, 0.38), ink)
    M = (ID == 8).astype(np.uint8)
    f = B.filos(np.where(M > 0, k['Z'], 60), np.where(ID == 9, 0, ID), k['N'], 2.2, 0.03)
    ink = np.maximum(ink, f * (cv2.dilate(cla.astype(np.uint8), np.ones((3, 3))) > 0) * 0.8)
    ink = np.maximum(ink, np.clip(2.2 - cv2.distanceTransform(1 - M, cv2.DIST_L2, 5), 0, 1) * (M == 0))
    guarda(ink, f'gato-{n}')
    guarda(1 - M.astype(np.float32), f'gato-{n}-m')
    Image.fromarray(((ID == 9) * 255).astype(np.uint8)).save(D + f'deco/grab-gato-{n}-b.png')
    Image.fromarray((np.clip(cv2.GaussianBlur(T + cla * 0.9 + ros * 0.5, (0, 0), 1.5), 0, 1) * 255 * m).astype(np.uint8)).save(D + f'deco/grab-gato-{n}-luz.png')
    print('gato', n, ink.shape)


def pillo():
    gato('pillo')


if __name__ == '__main__':
    for n in sys.argv[1:] or ['senor']:
        globals()[n]()

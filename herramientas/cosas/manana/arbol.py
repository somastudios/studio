"""El árbol del cuadro de «mañana». Las ramas gruesas van puestas a mano; las demás crecen de ellas, buscando su hueco:
ninguna se encima con otra más que a propósito, y por eso se ve dibujado y no regado."""
import math
from collections import defaultdict

import cv2
import numpy as np

W, H = 2000, 3200
SOL = (1065.0, 1235.0, 625.0)
CEL = 24


def suave(p, v=2):
    """Redondea las esquinas poquito: que la rama quiebre, como las de ciruelo."""
    p = np.asarray(p, float)
    for _ in range(v):
        q, r = p[:-1] * 0.78 + p[1:] * 0.22, p[:-1] * 0.22 + p[1:] * 0.78
        p = np.vstack([p[:1], np.stack([q, r], 1).reshape(-1, p.shape[1])[1:-1], p[-1:]])
    return p


def a_paso(p, paso):
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(p[:, :2], axis=0).T))]
    u = np.linspace(0, d[-1], max(3, int(d[-1] / paso) + 1))
    return np.stack([np.interp(u, d, p[:, k]) for k in range(p.shape[1])], 1), u


def tiras(q, n=14):
    """Parte un trazo (x, y, ancho) en cintas cortas que se enciman tantito: así las vueltas no dejan hoyos."""
    g = np.gradient(q[:, :2], axis=0)
    g = g / (np.hypot(*g.T)[:, None] + 1e-9)
    m = np.c_[-g[:, 1], g[:, 0]] * q[:, 2:3] / 2
    a, b = q[:, :2] + m, q[:, :2] - m
    return [np.vstack([a[i:i + n + 2], b[i:i + n + 2][::-1]]) for i in range(0, len(q) - 1, n)]


def ruido(u, r, paso, lineal=True):
    """Ruido de navaja: tramos rectos entre golpe y golpe."""
    n = max(2, int(u[-1] / paso) + 2)
    return np.interp(u, np.linspace(0, u[-1] + 1e-6, n), r.normal(0, 1, n).clip(-1.8, 1.8))


def borroso(c, s):
    k = int(max(1, 3 * s))
    x = np.exp(-(np.arange(-k, k + 1) / max(s, 1e-3)) ** 2 / 2)
    x /= x.sum()
    n = len(c)
    i = np.arange(-k, n + k)
    e = np.where((i < 0)[:, None], 2 * c[0] - c[np.clip(-i, 0, n - 1)], np.where((i >= n)[:, None], 2 * c[-1] - c[np.clip(2 * (n - 1) - i, 0, n - 1)], c[np.clip(i, 0, n - 1)]))
    return np.stack([np.convolve(e[:, j], x, 'valid') for j in range(c.shape[1])], 1)


class Arbol:
    def __init__(s, semilla=7):
        s.r = np.random.default_rng(semilla)
        s.ramas, s.celdas, s.n = [], defaultdict(list), 0

    # ── quién está cerca ──
    def apunta(s, p, w, i):
        q, _ = a_paso(np.c_[p, w], 9)
        for x, y, a in q:
            s.celdas[(int(x // CEL), int(y // CEL))].append((x, y, a / 2, i))

    def hueco(s, p, fuera, tope=90):
        m, k = tope, int(tope // CEL) + 1
        cx, cy = int(p[0] // CEL), int(p[1] // CEL)
        for a in range(cx - k, cx + k + 1):
            for b in range(cy - k, cy + k + 1):
                for x, y, w, i in s.celdas.get((a, b), ()):
                    if i not in fuera:
                        d = math.hypot(x - p[0], y - p[1]) - w
                        if d < m:
                            m = d
        return m

    # ── las de a mano ──
    def mano(s, pts, nivel=0, punta=False):
        """pts: (x, y, ancho). Se le agrega su nudo en cada quiebre."""
        p = np.asarray(pts, float)
        i = s.n
        s.n += 1
        s.ramas.append(dict(p=p, i=i, nivel=nivel, punta=punta))
        q = suave(p)
        s.apunta(q[:, :2], q[:, 2], i)
        return i

    # ── las que crecen ──
    def crece(s, semillas, holgura, limite=7000, reserva=None, tope=None):
        """semillas: dict(p, a, L, w, nivel, de). Primero las gruesas."""
        r, cola = s.r, list(semillas)
        while cola and s.n < limite:
            cola.sort(key=lambda q: -q['w'])
            q = cola.pop(0)
            lev, w, L = q['nivel'], q['w'], q['L']
            if w < 1.6 or L < 20:
                continue
            seg = float(np.clip(w * 2.7, 25, 74)) * r.uniform(0.85, 1.25)
            p, a, lado = np.array(q['p'], float), q['a'], q.get('lado', 1 if r.random() < 0.5 else -1)
            P, A, hijos, fuera = [p.copy()], [w], [], {s.n, q['de']}
            n = max(2, int(L / seg))
            cruza = r.random() < q.get('cruza', 0.05)
            for k in range(n):
                t = (k + 1) / n
                sube = math.atan2(-math.cos(a), 0) if False else 0
                mejor, mv = None, -1e9
                for g in (0, 9, -9, 20, -20, 33, -33, 48, -48):
                    b = a + math.radians(lado * (r.uniform(6, 23) if w > 8 else r.uniform(2, 11)) + g + r.normal(0, 3 if w > 8 else 2))
                    b += q.get('trop', 0.05) * math.sin(-math.pi / 2 - b) * (1 if w < 14 else 0.4)  # poquito para arriba
                    e = p + seg * np.array((math.cos(b), math.sin(b)))
                    if not (-60 < e[0] < W + 60 and -80 < e[1] < H):
                        continue
                    h = min(s.hueco((p + e) / 2 if k else e, fuera), s.hueco(e, fuera))
                    need = holgura(e, w, lev)
                    if reserva is not None and reserva(e, w):
                        continue
                    if h < need * (0.25 if cruza else 1):
                        continue
                    v = min(h, need * 2.6) / need - abs(g) * 0.030
                    if v > mv:
                        mv, mejor = v, (b, e)
                if mejor is None:
                    break
                a, p = mejor
                wi = w * (1 - t * 0.62) if lev < 5 else w * (1 - 0.55 * t)
                P.append(p.copy())
                A.append(max(1.5, wi))
                # de cada quiebre sale otra, del lado de afuera
                if r.random() < q.get('hijos', 0.86):
                    la = -lado if r.random() < 0.82 else lado
                    hijos.append(dict(p=p.copy(), a=a + math.radians(la * (r.uniform(34, 66) if wi > 8 else r.uniform(24, 50))), L=L * (1 - 0.55 * t) * r.uniform(0.42, 0.92), w=max(1.6, wi * r.uniform(0.50, 0.76)), nivel=lev + 1, de=s.n, lado=-la,
                                      trop=q.get('trop', 0.05), hijos=q.get('hijos', 0.86), cruza=q.get('cruza', 0.05)))
                lado = -lado
            if len(P) < 2 or (len(P) < 3 and lev < 3):
                continue
            P, A = np.array(P), np.array(A)
            A[-1] = min(A[-1], max(1.4, A[-1] * 0.5))
            i = s.n
            s.n += 1
            s.ramas.append(dict(p=np.c_[P, A], i=i, nivel=lev, punta=True))
            s.apunta(P, A, i)
            for h in hijos:
                h['de'] = i
            cola += hijos

    # ── el trazo ──
    def contorno(s, b):
        p = b['p']
        r = np.random.default_rng(1000 + b['i'])
        w0 = p[:, 2].max()
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(p[:, :2], axis=0).T))]
        q = suave(p, 2 if w0 > 9 else 1)
        q, u = a_paso(q, float(np.clip(w0 * 0.10, 1.6, 6)))
        c, w = q[:, :2], q[:, 2]
        pa = u[1] - u[0]
        if w0 > 44:  # lo grueso se dobla redondo; lo delgado, quebrado
            c = borroso(c, 0.34 * w0 / pa)
        g = np.gradient(borroso(c, 0.30 * w0 / pa) if w0 > 20 else c, axis=0)
        g = g / (np.hypot(*g.T)[:, None] + 1e-9)
        m = np.c_[-g[:, 1], g[:, 0]]
        if w0 > 7:  # nudos donde quiebra
            uu = np.array([u[np.argmin(np.hypot(*(c - k).T))] for k in p[1:-1, :2]]) if len(p) > 2 else []
            for x in uu:
                a = np.interp(x, u, w)
                w = w + a * r.uniform(0.10, 0.30) * np.exp(-((u - x) / (a * r.uniform(0.38, 0.7))) ** 2)
            w = w * (1 + 0.06 * ruido(u, r, w0 * 1.9))
        if b.get('nace', True):  # donde nace se ensancha, como de verdad
            w = w * (1 + 0.55 * np.exp(-u / max(4, w0 * 0.55)))
        fil = 0.055 if w0 > 12 else 0.10
        i_, d_ = (w / 2 * (1 + 0) + w * fil * ruido(u, r, max(5, w0 * 0.42)) for _ in range(2))
        if b['punta']:
            k = np.clip((u[-1] - u) / max(6, w0 * 1.6), 0, 1) ** 0.6
            i_, d_ = i_ * k, d_ * k
        return np.vstack([c + m * i_[:, None], (c - m * d_[:, None])[::-1]]), (c, m, w, u)


def corteza(A, r):
    """Los cortes de la gubia en lo grueso. Van en carriles que nunca se cruzan: ondulan juntos, se abren al llegar a un nudo,
    y se cortan más seguido del lado de la sombra. Lo que mira al sol lleva más luz."""
    S = []
    for b in A.ramas:
        if b['p'][:, 2].max() < 40 or b.get('lisa'):
            continue
        _, (c, m, w, u) = A.contorno(b)
        ok = (w > 24) & (c[:, 1] < 2720)
        if ok.sum() < 20:
            continue
        fin = u[ok][-1]
        wm = float(w[ok].max())
        nud = []
        for _ in range(40):
            a, v = r.uniform(0.04, 0.96) * fin, r.uniform(-0.30, 0.42)
            if np.interp(a, u, w) > 62 and all(abs(a - q[0]) > 340 for q in nud) and r.random() < 0.35:
                nud.append((a, v))
        fase = r.uniform(0, 6, 4)
        carr = np.linspace(-0.93, 0.93, int(np.clip(wm / 9.5, 5, 27)))
        sol = np.c_[SOL[0] - c[:, 0], SOL[1] - c[:, 1]]
        sol = sol / (np.hypot(*sol.T)[:, None] + 1e-6)
        lado = (m * sol).sum(1)
        for k, v0 in enumerate(carr):
            a0 = r.uniform(0, 60)
            while a0 < fin:
                wa = float(np.interp(a0, u, w))
                luz = v0 * float(np.interp(a0, u, lado))
                L = wa * r.uniform(0.25, 0.9) * (1 + 1.7 * max(0, luz)) + 14
                if r.random() < 0.16 + 0.80 * np.clip(luz + 0.10, 0, 1) and wa > 26:
                    uu = np.arange(a0, min(fin, a0 + L), 3.0)
                    if len(uu) > 6:
                        f = uu / 150
                        vv = v0 + 0.050 * np.sin(f + fase[0] + v0) + 0.030 * np.sin(2.3 * f + fase[1] + 1.4 * v0)
                        for ka, kv in nud:
                            wk = np.interp(ka, u, w)
                            vv = vv + 0.30 * np.exp(-((uu - ka) / (0.34 * wk)) ** 2) * np.tanh((v0 - kv) / 0.10) * np.exp(-abs(v0 - kv) / 0.42)
                        W_ = np.interp(uu, u, w)
                        P = np.stack([np.interp(uu, u, c[:, q]) + np.interp(uu, u, m[:, q]) * np.clip(vv, -0.94, 0.94) * W_ / 2 for q in (0, 1)], 1)
                        g = np.sin(np.linspace(0.06, math.pi - 0.02, len(uu))) ** 0.75 * (1.5 + 3.3 * max(0, luz) + r.uniform(0, 0.8)) * np.clip(wa / 150, 0.55, 1.25)
                        S.append((P, np.maximum(0.45, g)))
                a0 += L + wa * r.uniform(0.10, 0.45)
        for ka, kv in nud:  # el nudo: un ojo, con su ceja
            wa = np.interp(ka, u, w)
            o = np.array([np.interp(ka, u, c[:, q]) + np.interp(ka, u, m[:, q]) * kv * wa / 2 for q in (0, 1)])
            g = math.atan2(np.interp(ka, u, m[:, 0]), -np.interp(ka, u, m[:, 1]))
            for q, t0, t1, an in ((0.150, 0.4, 5.3, 1.0), (0.092, 2.6, 7.6, 0.8), (0.036, 0, 6.3, 0.7)):
                t = np.linspace(t0, t1, 44)
                e = np.c_[np.cos(t) * q * 1.7, np.sin(t) * q * 0.86] * min(wa, 170)
                S.append((np.c_[o[0] + e[:, 0] * math.cos(g) - e[:, 1] * math.sin(g), o[1] + e[:, 0] * math.sin(g) + e[:, 1] * math.cos(g)], np.sin(np.linspace(0.08, math.pi - 0.08, len(t))) ** 0.7 * 3.6 * an + 0.5))
    return S


def pinta(polis, ss=2, w=W, h=H):
    im = np.zeros((h * ss, w * ss), np.uint8)
    for p in polis:
        cv2.fillPoly(im, [(p * ss * 16).round().astype(np.int32)], 255, cv2.LINE_AA, 4)
    return im


# ── las ramas de a mano: el tronco sale de la orilla, una rama pasa por arriba del sol y otra lo detiene por abajo ──
TRONCO = [(246, 2860, 330), (262, 2700, 276), (196, 2480, 236), (338, 2235, 214), (396, 2060, 190), (262, 1840, 206), (402, 1590, 184), (306, 1300, 150), (428, 1010, 126), (330, 772, 86), (446, 540, 60), (380, 352, 40), (474, 168, 25), (436, -40, 15)]
ABAJO = [(372, 1600, 150), (560, 1735, 122), (770, 1690, 102), (985, 1802, 88), (1215, 1738, 72), (1420, 1822, 56), (1610, 1752, 42), (1775, 1812, 28), (1925, 1752, 17), (2040, 1778, 10)]
ARRIBA = [(408, 1030, 112), (592, 852, 96), (800, 838, 82), (985, 716, 70), (1210, 742, 58), (1395, 628, 46), (1600, 660, 35), (1760, 560, 25), (1910, 588, 16), (2040, 520, 9)]
OTRAS = [
    [(276, 1870, 104), (140, 1745, 78), (40, 1770, 58), (-60, 1690, 44)],
    [(330, 1270, 88), (200, 1130, 66), (120, 1160, 52), (-50, 1010, 36)],
    [(350, 800, 62), (480, 640, 46), (640, 610, 36), (760, 480, 26), (930, 462, 18), (1040, 350, 11)],
    [(690, 850, 54), (790, 985, 44), (960, 1016, 38), (1130, 1000, 33), (1290, 1022, 26), (1420, 985, 18), (1540, 1010, 10)],   # donde se duerme el gato
    [(216, 2450, 84), (110, 2330, 58), (56, 2390, 42), (-50, 2330, 28)],
    [(1215, 742, 40), (1290, 560, 30), (1250, 420, 22), (1340, 280, 15), (1310, 150, 9)],
    [(392, 2110, 66), (520, 2035, 48), (604, 2080, 35), (716, 2004, 24), (800, 2040, 14)],
]
# raíces: se agarran del cerro
RAICES = [[(250, 2740, 150), (420, 2800, 92), (520, 2778, 60), (660, 2830, 34), (780, 2822, 16)], [(230, 2700, 130), (90, 2790, 90), (-40, 2800, 60)], [(262, 2760, 120), (330, 2860, 80), (470, 2900, 50)]]


def semillas(A, r):
    S = []
    for b in A.ramas:
        p = b['p']
        for k in range(1, len(p) - (0 if b['i'] else 0)):
            x, y, w = p[min(k, len(p) - 1)]
            a = math.atan2(*(p[min(k + 1, len(p) - 1)] - p[k - 1])[[1, 0]])
            if y > 2560:
                continue
            for la in ((1, -1) if w < 60 else (1, -1)):
                if r.random() < 0.94:
                    S.append(dict(p=(x + r.uniform(-0.2, 0.2) * w, y), a=a + math.radians(la * r.uniform(38, 76)), L=r.uniform(230, 520) * (1.0 if w < 120 else 0.85), w=float(np.clip(w * r.uniform(0.30, 0.52), 6, 34)), nivel=1, de=b['i'], lado=-la))
            if k == len(p) - 1:
                S.append(dict(p=(x, y), a=a, L=260, w=max(3, w * 0.8), nivel=2, de=b['i']))
    return S


PALABRA = None  # por dónde va el hilo: las ramitas se abren solas a su paso


def reserva(e, w):
    x, y = e
    if PALABRA is not None and w < 40:
        d = np.min(np.hypot(PALABRA[:, 0] - x, PALABRA[:, 1] - y))
        if d < 30 + 34 * (0.5 + 0.5 * math.sin(x * 0.021 + y * 0.013)):
            return True
    # arriba a la derecha y abajo a la derecha, puro cielo
    a = math.hypot((x - 1990) / 640, (y - 150) / 470)
    b = math.hypot((x - 1500) / 760, (y - 2560) / 430)
    n = 0.10 * math.sin(x * 0.017 + 1.3) + 0.10 * math.sin(y * 0.023)
    return a + n < 1 or b + n < 1


def holgura(e, w, lev):
    x, y = e
    en_sol = math.hypot(x - SOL[0], y - SOL[1]) < SOL[2] + 10
    nube = 0.5 + 0.5 * math.sin(x * 0.0061 + 0.8) * math.sin(y * 0.0078 + 2.1)  # apretado aquí, abierto allá
    k = (1.45 if en_sol else 0.80) * (1 + 0.9 * nube ** 2)
    if y > 2080:
        k *= 1.35
    return (15 if lev <= 2 else 10.5) * k + w * 0.45


def hazlo(semilla=7):
    A = Arbol(semilla)
    A.mano(TRONCO)
    for q in (ABAJO, ARRIBA):
        A.mano(q)
    for q in OTRAS:
        A.mano(q, 1, True)
    A.ramas[0]['nace'] = False
    for q in RAICES:
        A.ramas[A.mano(q, 1, True)]['lisa'] = True
    A.crece(semillas(A, A.r), holgura, reserva=reserva)
    return A


if __name__ == '__main__':
    import sys
    import time
    t = time.time()
    A = hazlo(int(sys.argv[1]) if len(sys.argv) > 1 else 7)
    print(len(A.ramas), 'ramas', round(time.time() - t, 1), 's')
    im = pinta([A.contorno(b)[0] for b in A.ramas], 1)
    o = np.full((H, W, 3), (236, 241, 244), np.uint8)
    cv2.circle(o, (int(SOL[0]), int(SOL[1])), int(SOL[2]), (38, 46, 208), -1, cv2.LINE_AA)
    k = im[..., None] / 255
    o = (o * (1 - k) + np.array((24, 20, 20)) * k).astype(np.uint8)
    cv2.imwrite('a1.png', cv2.resize(o, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA))
    print(round(time.time() - t, 1), 's')

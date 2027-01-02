"""El acabado: toma un cuadro separado por capas y lo «revela» con cuatro tintas de periódico.
Cada paso se puede prender o apagar, para el desglose. revelado.py <x.exr> <estado 0-3> <sale.png> [pasos]"""
import sys

import cv2
import numpy as np

lum = lambda a: a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722
su = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mez = lambda a, b, t: a + (b - a) * t
C_ = lambda *c: np.array(c, np.float32) / 255
CIRUELA, PAPEL = C_(40, 14, 38), C_(255, 244, 220)
TODOS = ('textura', 'luz', 'cel', 'orilla', 'tinta', 'puntos', 'color', 'brillo', 'grano')


def lee(f):
    import OpenEXR
    k = {}
    for p in OpenEXR.File(f).parts:
        for n, v in p.channels.items():
            k[n.split('.', 1)[1]] = np.nan_to_num(v.pixels.astype(np.float32))
    N = np.dstack([k['Normal.X'], k['Normal.Y'], k['Normal.Z']])
    return dict(C=k['Combined'][..., :3], A=np.maximum(k['Diffuse Color'], 0), E=np.maximum(k['Emission'], 0), N=N, Z=k['Depth.Z'], ID=np.round(k['Object Index.X']).astype(np.int32))


# ── ruido fijo: el papel es el mismo en todos los cuadros ──
class Papel:
    def __init__(s, W, H):
        q = np.random.default_rng(5)
        s.W, s.H = W, H
        def n(celda):
            g = q.uniform(-1, 1, (int(H / celda) + 3, int(W / celda) + 3)).astype(np.float32)
            return cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC)
        s.fino, s.medio, s.grande = n(1.6), n(5), n(60)
        fib = q.normal(size=(H, W)).astype(np.float32)
        k = np.zeros((15, 15), np.float32); cv2.line(k, (1, 4), (13, 10), 1, 1)
        s.fibra = cv2.filter2D(fib, -1, k / k.sum()); s.fibra /= s.fibra.std()
        # la hoja donde está impreso todo trae sus dobleces
        alto = np.zeros((H, W), np.float32)
        y, x = np.mgrid[0:H, 0:W].astype(np.float32)
        for _ in range(26):
            a, d = q.uniform(0, np.pi), q.uniform(-0.1, 1.1)
            l = x * np.cos(a) + y * np.sin(a) - d * (W * abs(np.cos(a)) + H * abs(np.sin(a)))
            alto += np.maximum(0, 1 - np.abs(l + 26 * s.grande) / q.uniform(18, 60)) * q.uniform(0.15, 0.7) * (0.5 + 0.5 * n(140))
        alto = cv2.GaussianBlur(alto, (0, 0), 1.2) + 0.10 * s.medio + 0.05 * s.fino
        s.relieve = np.clip((np.roll(alto, 2, 1) - np.roll(alto, -2, 1)) * 0.5 + (np.roll(alto, 2, 0) - np.roll(alto, -2, 0)) * 0.5, -0.5, 0.5)
        g = (x + 0.0) * 0.7071 + y * 0.7071, -(x) * 0.7071 + y * 0.7071
        p = 6.4 * W / 585
        s.trama = 0.5 + 0.25 * (np.cos(2 * np.pi * g[0] / p) + np.cos(2 * np.pi * g[1] / p))
        s.x, s.y = x, y


_P = {}


def crece(k, W):
    """Las capas se agrandan antes de revelar: así la línea, los puntos y el papel salen nítidos aunque Blender haya trabajado en chiquito."""
    h, w = k['Z'].shape
    if w == W:
        return k
    t = (W, round(h * W / w))
    r = {n: cv2.resize(np.clip(k[n], 0, 60), t, interpolation=cv2.INTER_CUBIC).clip(0) for n in 'CAE'}
    r['N'], r['Z'] = cv2.resize(k['N'], t, interpolation=cv2.INTER_LINEAR), cv2.resize(k['Z'], t, interpolation=cv2.INTER_LINEAR)
    ids = [i for i in np.unique(k['ID']) if i]  # las orillas de cada cosa, sin escalones
    m, mejor = np.full(t[::-1], 0.5, np.float32), np.zeros(t[::-1], np.int32)
    for i in ids:
        g = cv2.resize(cv2.GaussianBlur((k['ID'] == i).astype(np.float32), (0, 0), 0.6), t, interpolation=cv2.INTER_CUBIC)
        mejor, m = np.where(g > m, i, mejor), np.maximum(m, g)
    r['ID'] = mejor
    return r


def oklab(c):
    c = np.clip(c, 0, 1) ** 2.2
    M1 = np.array([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]], np.float32)
    M2 = np.array([[0.2104542553, 0.7936177850, -0.0040720468], [1.9779984951, -2.4285922050, 0.4505937099], [0.0259040371, 0.7827717662, -0.8086757660]], np.float32)
    return np.cbrt(c @ M1.T) @ M2.T


def rgb(l):
    m1 = np.array([[1, 0.3963377774, 0.2158037573], [1, -0.1055613458, -0.0638541728], [1, -0.0894841775, -1.2914855480]], np.float32)
    m2 = np.array([[4.0767416621, -3.3077115913, 0.2309699292], [-1.2684380046, 2.6097574011, -0.3413193965], [-0.0041960863, -0.7034186147, 1.7076147010]], np.float32)
    return np.clip((l @ m1.T) ** 3 @ m2.T, 0, 1) ** (1 / 2.2)


TINTAS = [oklab(C_(*c)[None, None])[0, 0] for c in ((214, 54, 30), (232, 166, 54), (34, 104, 88), (112, 28, 62), (240, 142, 122))]
# por estado: sombra, medio, luz, orilla
RAMPA = [((0.45, 0.30, 0.40), (0.86, 0.74, 0.64), (1.08, 1.04, 0.94), (1.0, 0.93, 0.70)), ((0.45, 0.28, 0.38), (0.88, 0.72, 0.60), (1.09, 1.03, 0.90), (1.0, 0.88, 0.60)), ((0.45, 0.25, 0.36), (0.90, 0.68, 0.56), (1.11, 1.01, 0.86), (1.0, 0.80, 0.50)), ((0.43, 0.21, 0.33), (0.90, 0.62, 0.52), (1.13, 1.0, 0.83), (1.0, 0.76, 0.46))]


def revela(k, est, pasos=TODOS, foco=(0.47, 0.095), ref=1.35, vin=1.0, halo=0.0, marco=None):
    """`marco`: (ancho, alto, x, y) de la foto completa, cuando lo que se revela es nomás un pedazo de ella."""
    C, A, E, N, Z, ID = (k[n] for n in 'C A E N Z ID'.split())
    H, W = Z.shape
    P = _P.setdefault((W, H), Papel(W, H)) if (W, H) in _P else _P.setdefault((W, H), Papel(W, H))
    MW, MH, MX, MY = marco or (W, H, 0, 0)
    e = MW / 585
    emi = np.clip(lum(E) * 3, 0, 1)[..., None]
    # cuánta luz le llega a cada punto, sin su color
    L = lum(np.maximum(C - E, 0)) / (lum(A) + 0.02)
    L = cv2.medianBlur(L, 5)
    L = cv2.bilateralFilter(L, 9, 0.35, 5)
    s = L / (L + ref)
    s = s + 0.085 * ((ID == 1) | (ID == 2)) * (1 - s)  # a la gente siempre se le ve la cara
    alb = np.clip(A, 0, 1) ** (1 / 2.2)
    met = (su(0.0035, 0.0008, lum(A)) * su(0.0, 0.04, lum(np.maximum(C - E, 0))))[..., None]  # el metal no tiene color propio: puro reflejo
    Cm = (np.maximum(C, 0) / (1 + np.maximum(C, 0) * 0.35)) ** (1 / 2.2)
    if 'textura' not in pasos:
        v = np.clip(0.16 + 1.05 * s, 0, 1)
        return np.repeat(v[..., None], 3, 2) * C_(236, 232, 226)
    if 'luz' not in pasos:
        return alb * (1 - emi) + np.clip(E, 0, 1) ** (1 / 2.2) * emi
    som, med, luz, ori = (np.array(c, np.float32) for c in RAMPA[est])
    q = s + 0.018 * P.medio + 0.008 * P.fino
    s1, s2 = 0.27, 0.45
    cont = mez(som, med, su(0.10, s1 + 0.06, s)[..., None]) * 1.0
    cont = mez(cont, luz, su(s1, 0.66, s)[..., None])
    if 'cel' in pasos:
        a, b = su(s1 - 0.018, s1 + 0.018, q)[..., None], su(s2 - 0.018, s2 + 0.018, q)[..., None]
        esc = mez(mez(som, med, a), luz, b)
        fac = mez(esc, cont, 0.38)
    else:
        fac = cont
    if 'color' not in pasos:  # todavía sin gradar: la luz es gris
        g = fac.mean(2, keepdims=True)
        fac = mez(g * np.array((1.03, 1.0, 0.95), np.float32), fac, 0.25)
    # la quinta tinta: el azul de Soma no pasa por las otras cuatro
    soma = (su(0.10, 0.30, alb[..., 2] - alb[..., 0]) * su(0.55, 0.75, alb[..., 2]))[..., None]
    fac = mez(fac, mez(np.array((0.55, 0.66, 0.86), np.float32), np.array((1.04, 1.06, 1.10), np.float32), su(0.18, 0.55, s)[..., None]), soma)
    X = alb * fac * (1 - met) + np.clip(Cm, 0, 1) * met
    if 'puntos' in pasos:  # el medio tono no es un color: son puntitos de tinta
        cub = (1 - su(s1 + 0.02, 0.50, s)) * 0.92
        peso = (1 - soma[..., 0]) * np.where(ID == 0, 1.0, np.where(ID == 5, 0.0, 0.42))
        pun = su(-0.10, 0.10, cub * 0.86 - P.trama) * peso * (1 - su(0.55, 0.9, 1 - s))
        X = X * mez(1.0, np.array((0.66, 0.44, 0.52), np.float32), (pun * 0.52)[..., None])
    grupos = [i for i in np.unique(ID) if i > 0]
    if 'tinta' in pasos:  # la línea, y la orilla blanca del recorte
        dz = cv2.Laplacian(cv2.GaussianBlur(Z, (0, 0), 0.8 * e), cv2.CV_32F)
        ng = sum(np.abs(cv2.Sobel(N[..., i], cv2.CV_32F, 1, 0)) + np.abs(cv2.Sobel(N[..., i], cv2.CV_32F, 0, 1)) for i in range(3))
        lin = np.maximum(su(0.05, 0.30, np.abs(dz)), 0.55 * su(1.6, 3.6, ng))
        lin = cv2.GaussianBlur(lin, (0, 0), 0.7 * e) * (0.72 + 0.5 * P.medio).clip(0, 1)
        X = mez(X, CIRUELA, np.clip(lin * 0.80, 0, 0.86)[..., None] * (1 - emi))
        for i in sorted(grupos, key=lambda i: -Z[ID == i].mean()):
            m = (ID == i).astype(np.float32)
            if m.sum() < 60 or i == 5 or i >= 20:  # lo que ya trae su orilla de papel no lleva otra
                continue
            zg = cv2.erode(np.where(m > 0, Z, 1e3).astype(np.float32), np.ones((13, 13)))
            atras = Z > zg + 0.02
            d = cv2.distanceTransform((m < 0.5).astype(np.uint8), cv2.DIST_L2, 5)
            an = (2.5 + 0.9 * P.medio + 0.7 * P.fino) * e
            anillo = su(0.9, -0.3, d - an) * (m < 0.5) * atras
            so = cv2.GaussianBlur(np.roll((d < 4 * e).astype(np.float32), (int(9 * e), int(5 * e)), (0, 1)), (0, 0), 6 * e)
            X = X * mez(1.0, np.array((0.50, 0.30, 0.44), np.float32), (so * (m < 0.5) * atras * 0.62)[..., None])
            X = mez(X, C_(250, 240, 218) * mez(som, luz, su(0.15, 0.5, cv2.blur(s, (9, 9)))[..., None]), anillo[..., None])
    if 'orilla' in pasos:  # la luz de atrás les dibuja el filo
        for i in grupos:
            if i in (5, 20):
                continue
            m = (ID == i).astype(np.float32)
            for dx, dy, f in ((-3.0, 2.2, 0.62), (2.6, 2.2, 0.40)):
                c = cv2.warpAffine(m, np.float32([[1, 0, dx * e], [0, 1, dy * e]]), (W, H))
                r = cv2.GaussianBlur(np.clip(m - c, 0, 1), (0, 0), 0.9 * e) * m
                X = mez(X, np.clip(X * 1.15 + ori * 0.55, 0, 1), (r * f * su(0.05, 0.9, N[..., 2] * 0.5 + 0.6))[..., None])
    X = X * (1 - emi) + np.clip(E, 0, 1) ** (1 / 2.2) * emi
    if 'color' in pasos:
        # todos a la misma casa: cada color se jala hacia la tinta que le queda más cerca
        o = oklab(X)
        ch = np.hypot(o[..., 1], o[..., 2]); h = np.arctan2(o[..., 2], o[..., 1])
        mejor, dif = np.zeros_like(h), np.full_like(h, 9)
        for t in TINTAS:
            d = (np.arctan2(t[2], t[1]) - h + np.pi) % (2 * np.pi) - np.pi
            k_ = np.abs(d) < np.abs(dif)
            dif = np.where(k_, d, dif)
        h2 = h + dif * 0.34 * su(0.02, 0.08, ch) * (1 - soma[..., 0])
        l = o[..., 0]
        ch2 = ch * (1 + (0.12 + 0.14 * su(0.35, 0.6, l)) * (1 - su(0.09, 0.17, ch)) - 0.30 * su(0.82, 0.98, l))  # lo que ya es color vivo no se fuerza
        l2 = mez(l, su(0.02, 1.0, l), 0.34)
        X = rgb(np.dstack([l2, ch2 * np.cos(h2), ch2 * np.sin(h2)]).astype(np.float32))
        # nunca hay negro: lo más oscuro es ciruela; nunca hay blanco: lo más claro es papel
        w = (1 - X.max(2, keepdims=True)) ** 1.7
        X = X * PAPEL + CIRUELA * 0.95 * w
        vx, vy = ((P.x - MX) / MW - 0.5) * 1.05, ((P.y - MY) / MH - 0.44) * 1.55
        v = su(0.42, 1.10, np.hypot(vx, vy) * 1.15)[..., None]
        X = X * mez(1.0, np.array((0.58, 0.38, 0.48), np.float32) if est else np.array((0.68, 0.50, 0.56), np.float32), v * vin)
        # la tinta nunca cae exacta
        for c, dx, dy in ((1, 0.6, 0.0), (2, -0.6, 0.5)):
            X[..., c] = cv2.warpAffine(X[..., c], np.float32([[1, 0, dx * e], [0, 1, dy * e]]), (W, H), borderMode=cv2.BORDER_REPLICATE)
    if 'brillo' in pasos:
        b = np.clip(lum(E), 0, 1.4) * 0.9 + 0.20 * su(0.74, 0.92, s) * (ID != 4)
        g = sum(cv2.GaussianBlur(b, (0, 0), d * e) * f for d, f in ((6, 0.50), (22, 0.55), (70, 0.85)))
        X = 1 - (1 - np.clip(X, 0, 1)) * (1 - np.clip(g[..., None] * np.array((1.0, 0.56, 0.30), np.float32) * 0.62, 0, 0.92))
        if halo:  # foquitos chicos: cada uno con su bolita de luz
            b = np.clip(lum(E), 0, 8) / 8
            g = sum(cv2.GaussianBlur(b, (0, 0), d * e) * f for d, f in ((3.2, 1.3), (9, 2.6), (26, 3.4)))
            X = 1 - (1 - np.clip(X, 0, 1)) * (1 - np.clip(g[..., None] * np.array((1.0, 0.66, 0.30), np.float32) * halo, 0, 0.94))
        # el cono del foco
        if foco is None:
            foco, apaga = (0.5, 0.0), 0.0
        else:
            apaga = 1.0
        fx, fy = foco[0] * MW + MX, foco[1] * MH + MY
        dy = np.maximum(P.y - fy, 0) / MH
        cono = np.exp(-((P.x - fx) / (MW * (0.16 + 0.95 * dy))) ** 2 * 2.0) * np.exp(-dy * 3.2) * (P.y > fy)
        X = 1 - (1 - X) * (1 - (cono * 0.17 * apaga)[..., None] * np.array((1.0, 0.78, 0.48), np.float32))
    if 'grano' in pasos:
        X = X * (1 + 0.36 * P.relieve[..., None]) * (1 + 0.016 * P.fibra[..., None] + 0.030 * P.fino[..., None])
        mot = su(0.97, 1.03, P.medio * 0.6 + P.fino * 0.5)[..., None]
        X = mez(X, C_(255, 246, 226), mot * 0.22)
    return np.clip(X, 0, 1)


def alfa(k):
    """La silueta con todo y su contorno de papel, para recortar a alguien del fondo."""
    m = (k['ID'] > 0).astype(np.float32)
    H, W = m.shape
    P = _P.setdefault((W, H), Papel(W, H)) if (W, H) not in _P else _P[(W, H)]
    e = W / 585
    d = cv2.distanceTransform((m < 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    return cv2.GaussianBlur(np.maximum(m, su(0.9, -0.3, d - (2.5 + 0.9 * P.medio + 0.7 * P.fino) * e)), (0, 0), 0.6)


def guarda(X, f):
    cv2.imwrite(f, (np.clip(X, 0, 1)[..., ::-1] * 255 + 0.5).astype(np.uint8))


if __name__ == '__main__':
    guarda(revela(lee(sys.argv[1]), int(sys.argv[2]), TODOS if len(sys.argv) < 5 else sys.argv[4].split(',')), sys.argv[3])

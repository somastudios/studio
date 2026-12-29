"""La letra a mano, como recorrido de pluma.

Una fuente dice cómo es la orilla de cada letra; para que se vea escribir hace falta saber por dónde
pasó la pluma. Aquí se adelgaza cada letra hasta dejar su puro centro, se siguen los cruces por donde
iba derecho y se guarda como curvas suaves: así se escribe de verdad y con el grueso que se quiera.

    python mano.py <fuente.woff2> <salida.js> [hoja.png]
"""
import json
import math
import sys

import numpy as np
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from skimage.morphology import skeletonize

LETRAS = "abcdefghijklmnñopqrstuvwxyzáéíóúüABCDEFGHIJLMNOPQRSTUVYZ0123456789.,¿?¡!'"
ALTO = 560  # pixeles por em al adelgazar


class Pluma(BasePen):
    """Junta los contornos de una letra ya hechos puntos."""

    def __init__(self, gs):
        super().__init__(gs)
        self.cs = []

    def _moveTo(self, p):
        self.cs.append([p])

    def _lineTo(self, p):
        self.cs[-1].append(p)

    def _curveToOne(self, a, b, c):
        p = self.cs[-1][-1]
        for i in range(1, 9):
            t = i / 8
            u = 1 - t
            self.cs[-1].append(tuple(u**3 * p[j] + 3 * u * u * t * a[j] + 3 * u * t * t * b[j] + t**3 * c[j] for j in (0, 1)))


def pinta(cs, em, x0, y1, W, H):
    """Relleno por regla del número de vueltas: los contornos que se enciman suman."""
    n = np.zeros((H, W), 'i2')
    k = ALTO / em
    for c in cs:
        q = [((x - x0) * k, (y1 - y) * k) for x, y in c]
        im = Image.new('1', (W, H))
        ImageDraw.Draw(im).polygon(q, fill=1)
        area = sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q)))
        n += np.asarray(im).astype('i2') * (1 if area > 0 else -1)
    return n != 0


VEC = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def tramos(sk):
    """Los tramos del centro entre cruce y cruce."""
    ys, xs = np.nonzero(sk)
    P = set(zip(ys.tolist(), xs.tolist()))
    ve = {p: [(p[0] + a, p[1] + b) for a, b in VEC if (p[0] + a, p[1] + b) in P] for p in P}
    # un vecino en diagonal no cuenta si ya se llega por un lado
    for p, l in ve.items():
        ve[p] = [q for q in l if q[0] == p[0] or q[1] == p[1] or not ((p[0], q[1]) in P or (q[0], p[1]) in P)]
    nudos = {p for p, l in ve.items() if len(l) != 2}
    vistos, T = set(), []
    for n in nudos:
        for q in ve[n]:
            if (n, q) in vistos:
                continue
            c = [n, q]
            vistos.add((n, q))
            while c[-1] not in nudos:
                s = [r for r in ve[c[-1]] if r != c[-2]]
                if not s:
                    break
                c.append(s[0])
            vistos.add((c[-1], c[-2]))
            T.append(c)
    # vueltas completas, sin ningún cruce
    usados = {p for c in T for p in c} | nudos
    for p in P - usados:
        if p in usados:
            continue
        c = [p]
        usados.add(p)
        q = ve[p][0] if ve[p] else None
        while q and q != p and q not in usados:
            c.append(q)
            usados.add(q)
            s = [r for r in ve[q] if r not in usados]
            q = s[0] if s else None
        T.append(c + [p])
    solos = [p for p in nudos if not ve[p]]
    return [np.array(c, float)[:, ::-1] for c in T] + [np.array([p, p], float)[:, ::-1] for p in solos]


def largo(c):
    return float(np.hypot(*np.diff(c, axis=0).T).sum()) if len(c) > 1 else 0.0


def rumbo(c, d):
    """Hacia dónde sale un tramo de su punta, visto a `d` pixeles."""
    s, i = 0.0, 0
    while i < len(c) - 1 and s < d:
        s += math.hypot(*(c[i + 1] - c[i]))
        i += 1
    v = c[i] - c[0]
    return v / (np.hypot(*v) or 1)


def une(T, g):
    """Junta los tramos en los cruces por donde la pluma siguió más derecho. `g` es el grueso del trazo."""
    pts = []

    def nudo(p):
        for i, q in enumerate(pts):
            if np.hypot(*(q - p)) < g * 0.62:
                return i
        pts.append(np.array(p))
        return len(pts) - 1

    L = []
    for c in T:
        a, b = nudo(c[0]), nudo(c[-1])
        l = largo(c)
        if a == b and l < g * 1.4 and len(T) > 1:
            continue  # un pedacito adentro de un cruce
        L.append([a, b, c])
    # las barbitas que deja el adelgazado
    cuenta = lambda n: sum((x[0] == n) + (x[1] == n) for x in L)
    L = [x for x in L if not (largo(x[2]) < g * 0.8 and (cuenta(x[0]) == 1) != (cuenta(x[1]) == 1) and len(L) > 1)]
    puntas = {}
    for i, (a, b, c) in enumerate(L):
        puntas.setdefault(a, []).append((i, 0))
        puntas.setdefault(b, []).append((i, 1))
    par = {}
    for n, ps in puntas.items():
        d = {p: rumbo(L[p[0]][2] if p[1] == 0 else L[p[0]][2][::-1], g * 1.5) for p in ps}
        ops = sorted((float(d[p] @ d[q]), p, q) for k, p in enumerate(ps) for q in ps[k + 1:])
        libres = set(ps)
        for v, p, q in ops:
            if p in libres and q in libres and (v < -0.25 or len(ps) == 2):
                par[p], par[q] = q, p
                libres -= {p, q}
    hechos, R = set(), []

    def sigue(i, lado):
        c = []
        while i not in hechos:
            hechos.add(i)
            t = L[i][2] if lado == 0 else L[i][2][::-1]
            c.append(t)
            s = par.get((i, 1 - lado))
            if s is None:
                break
            i, lado = s
        return np.concatenate(c)

    ini = sorted(((L[i][2][0 if l == 0 else -1][0] + 0.6 * L[i][2][0 if l == 0 else -1][1], i, l) for i in range(len(L)) for l in (0, 1) if (i, l) not in par))
    for _, i, l in ini:
        if i not in hechos:
            R.append(sigue(i, l))
    for i in range(len(L)):
        if i not in hechos:
            R.append(sigue(i, 0))
    return R


def suaviza(c, g):
    """A pasos iguales y sin temblor, sin mover las puntas."""
    l = largo(c)
    if l < 2:
        return c[:1].repeat(2, 0)
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]
    n = max(4, int(l / 3))
    t = np.linspace(0, l, n)
    q = np.stack([np.interp(t, s, c[:, j]) for j in (0, 1)], 1)
    cierra = np.hypot(*(c[0] - c[-1])) < 2
    sig = min(g * 0.42, l / 12) / 3
    if sig > 0.4:
        if cierra:
            q = np.stack([nd.gaussian_filter1d(q[:-1, j], sig, mode='wrap') for j in (0, 1)], 1)
            q = np.r_[q, q[:1]]
        else:
            # se refleja por la punta, para que no se encoja
            m = min(n - 1, int(sig * 4) + 1)
            e = np.r_[2 * q[0] - q[m:0:-1], q, 2 * q[-1] - q[-2:-m - 2:-1]]
            q = np.stack([nd.gaussian_filter1d(e[:, j], sig) for j in (0, 1)], 1)[m : m + n]
    return q


def curvas(q, tol):
    """De muchos puntos a pocas curvas: se parte donde la curva ya no alcanza."""
    out = []

    def ajusta(a, b):
        P = q[a : b + 1]
        s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
        l = s[-1] or 1
        u = s / l
        ta = q[min(a + 2, b)] - q[max(a - 2, 0)]
        tb = q[max(b - 2, a)] - q[min(b + 2, len(q) - 1)]
        ta, tb = ta / (np.hypot(*ta) or 1), tb / (np.hypot(*tb) or 1)
        B = np.stack([(1 - u) ** 3, 3 * u * (1 - u) ** 2, 3 * u * u * (1 - u), u**3], 1)
        A1, A2 = B[:, 1:2] * ta, B[:, 2:3] * tb
        X = P - (B[:, :1] + B[:, 1:2]) * P[0] - (B[:, 2:3] + B[:, 3:]) * P[-1]
        M = np.array([[(A1 * A1).sum(), (A1 * A2).sum()], [(A1 * A2).sum(), (A2 * A2).sum()]])
        try:
            al = np.linalg.solve(M, [(A1 * X).sum(), (A2 * X).sum()])
        except np.linalg.LinAlgError:
            al = np.array([l / 3, l / 3])
        if min(al) < l * 0.05:
            al = np.array([l / 3, l / 3])
        C = np.stack([P[0], P[0] + ta * al[0], P[-1] + tb * al[1], P[-1]])
        e = np.hypot(*(B @ C - P).T)
        if e.max() <= tol or b - a < 4:
            out.append(C)
        else:
            m = a + min(max(int(e.argmax()), 2), b - a - 2)
            ajusta(a, m)
            ajusta(m, b)

    ajusta(0, len(q) - 1)
    return out


def main(fuente, salida, hoja=None):
    f = TTFont(fuente)
    em, cm, gs, hm = f['head'].unitsPerEm, f.getBestCmap(), f.getGlyphSet(), f['hmtx']
    k = ALTO / em
    G, gruesos, faltan = {}, [], []
    for ch in LETRAS:
        if ord(ch) not in cm:
            faltan.append(ch)
            continue
        n = cm[ord(ch)]
        p = Pluma(gs)
        gs[n].draw(p)
        if not p.cs:
            continue
        a = np.array([q for c in p.cs for q in c])
        x0, y1 = a[:, 0].min() - 30 / k, a[:, 1].max() + 30 / k
        W, H = int((a[:, 0].max() - x0) * k + 30), int((y1 - a[:, 1].min()) * k + 30)
        m = pinta(p.cs, em, x0, y1, W, H)
        # la orilla de la fuente está mordida: se empareja antes de adelgazar
        m = nd.gaussian_filter(m.astype('f4'), 2.6) > 0.5
        dt = nd.distance_transform_edt(m)
        sk = skeletonize(m)
        g = float(np.median(dt[sk]) * 2)
        gruesos.append(g / ALTO)
        R = une(tramos(sk), g)
        # los puntos, los acentos y el palito de la t van al final, como se escriben
        alto = np.ptp(np.concatenate(R)[:, 1])
        raya = lambda c: ch in 'tTFHA47' and np.ptp(c[:, 1]) < 0.3 * np.ptp(c[:, 0]) and np.ptp(c[:, 1]) < 0.3 * alto
        techo = np.concatenate(R)[:, 1].min()
        R.sort(key=lambda c: largo(c) < g * 2.2 or raya(c) or (ch in 'áéíóúñü' and c[:, 1].max() < techo + 0.3 * alto))
        T = []
        for c in R:
            q = suaviza(c, g)
            a_em = lambda p: [round(float((p[0] / k + x0) / em * 1000)), round(float((p[1] / k - y1) / em * 1000))]
            if largo(q) < g * 0.5:
                o = a_em(q.mean(0))
                T.append([o, []])
                continue
            cs = curvas(q, g * 0.05)
            T.append([a_em(cs[0][0]), [v for C in cs for p_ in C[1:] for v in a_em(p_)]])
        G[ch] = [round(hm[n][0] / em * 1000), T]
    # el par de letras que la fuente junta o separa
    med = float(np.median(gruesos))
    esp = round(hm[cm[32]][0] / em * 1000)
    with open(salida, 'w') as s:
        s.write('// Sale de herramientas/anillo/mano.py: por dónde pasa la pluma en cada letra, en milésimas de em.\n')
        s.write('// Cada una es [cuánto avanza, [trazo, …]], y cada trazo [punto donde empieza, curvas].\n')
        s.write(f'export const GRUESO = {med * 1000:.0f}, ESPACIO = {esp}\nexport const LETRAS = {json.dumps(G, ensure_ascii=False, separators=(",", ":"))}\n')
    print(f'{len(G)} letras, grueso {med:.3f} em, espacio {esp}; no están: {"".join(faltan) or "ninguna"}')
    if hoja:
        e = 0.17
        cols, C = 14, 190
        im = Image.new('RGB', (cols * C, math.ceil(len(G) / cols) * C), (12, 12, 14))
        d = ImageDraw.Draw(im)
        col = [(255, 100, 40), (90, 170, 255), (120, 230, 140), (250, 210, 70), (230, 120, 250)]
        for i, (ch, (av, T)) in enumerate(G.items()):
            ox, oy = (i % cols) * C + 45, (i // cols) * C + 125
            for j, (p, cs) in enumerate(T):
                pts = [np.array(p, float)]
                for b in range(0, len(cs), 6):
                    a0, a1, a2, a3 = pts[-1], *(np.array(cs[b + z : b + z + 2], float) for z in (0, 2, 4))
                    pts += [(1 - t) ** 3 * a0 + 3 * t * (1 - t) ** 2 * a1 + 3 * t * t * (1 - t) * a2 + t**3 * a3 for t in np.linspace(0.1, 1, 10)]
                q = [(ox + x * e, oy + y * e) for x, y in pts]
                if len(q) > 1:
                    d.line(q, fill=col[j % 5], width=8, joint='curve')
                d.ellipse([q[0][0] - 5, q[0][1] - 5, q[0][0] + 5, q[0][1] + 5], fill=(255, 255, 255))
        im.save(hoja)


main(*sys.argv[1:])

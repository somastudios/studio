"""Las piezas del cuadro para la página que contesta al dedo: cada cosa que se mueve va por su lado, y los caminos del hilo en números.
piezas.py <parte> : tintas | figuras | datos"""
import os
AQUI_R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + os.sep
import json
import math
import sys

import cv2
import numpy as np

import cuadro as Q
import estampa as E
from arbol import H, SOL, W, a_paso
from figura import N, P, R, Figura

D = (AQUI_R + 'manana/web/')
K = 0.5
F = Q.F
C = Q.C


def webp(n, a, q=82, sin=False):
    cv2.imwrite(D + 'i/' + n + '.webp', a, [cv2.IMWRITE_WEBP_QUALITY, 101 if sin else q])


def tinta_impresa(m, sem, k=1.0):
    """La misma cubierta de la estampa: veta y piquitos."""
    h, w = m.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    X, Y = xx / K, yy / K
    u = np.hypot(X - 1420 + 26 * E.nube(h, w, 420 * K, sem), (Y - 2080) * 0.115)
    v = 0.60 * E.linea1d(u, 9.5, sem + 1) + 0.45 * E.linea1d(u, 3.6, sem + 2) + 0.35 * E.linea1d(X, 1.7, sem + 3)
    f = E.nube(h, w, 1.05, sem + 4) + 0.55 * E.nube(h, w, 2.2, sem + 5)
    p = 1 / (1 + np.exp(-(f + 2.25 + 0.35 * v) * 4.2))
    return (m * (0.945 + 0.055 * v * k) * (0.35 + 0.65 * p)).clip(0, 1)


def flexible(T, w, h, e):
    """Cuánto se mece cada punto: el tronco nada, las puntitas mucho. Cada rama hereda lo que se mueve la de donde nació."""
    ra = T.ramas
    num, den, fas = (np.zeros((h, w), np.float32) for _ in range(3))
    vals = {}
    pts = {}
    for b in ra:
        p = b['p']
        q, u = a_paso(p, 10)
        nace = 0.0
        if b['nivel'] > 0 or b['i'] > 0:
            mejor = 1e9
            for j, (qq, vv) in pts.items():
                if j >= b['i'] and j != b.get('de', -1):
                    continue
                d = np.hypot(qq[:, 0] - q[0, 0], qq[:, 1] - q[0, 1])
                i = int(np.argmin(d))
                if d[i] < mejor:
                    mejor, nace = d[i], float(vv[i])
                if mejor < 6:
                    break
        sig = u / max(u[-1], 1)
        gana = u[-1] / (60 + 26 * np.maximum(q[:, 2], 2)) * 1.1
        v = nace + gana * sig ** 1.4 * (0 if b['p'][:, 2].max() > 180 else 1)
        v = np.minimum(v, 9.0)
        pts[b['i']] = (q, v)
        vals[b['i']] = v
        for (x, y, a), z in zip(q, v):
            c = (int(x * e), int(y * e))
            r_ = max(1, int(a * e / 2 + 1))
            cv2.circle(num, c, r_, float(z), -1)
            cv2.circle(den, c, r_, 1.0, -1)
    return num, den, pts


if __name__ == '__main__':
    parte = sys.argv[1]
    if parte == 'tintas':
        L = Q.compon(1)
        # sin sol, sin cola, sin gato, sin señor y sin hilo
        cero = np.zeros((H, W), np.float32)
        tres = np.zeros((3, H, W), np.float32)
        S = dict(L, sol=cero, cola=tres, gato=tres, senor=tres, hilo=cero, varillas=cero)
        rojo, negro = Q.tintas(S)
        v = Q.Capa(1)
        for p in Q.viento():
            v.linea(p, np.interp(np.linspace(0, 1, len(p)), (0, 0.25, 0.8, 1), (2, 15, 14, 6)))
        chico = lambda a: cv2.resize(a, None, fx=K, fy=K, interpolation=cv2.INTER_AREA)
        u8 = lambda a: (a * 255).clip(0, 255).round().astype(np.uint8)
        webp('negro', u8(tinta_impresa(chico(negro), 61, 0.5)), 80)
        webp('rojo', u8(tinta_impresa(chico(rojo), 31)), 78)
        webp('viento', u8(cv2.resize(cv2.GaussianBlur(v.f(), (0, 0), 1.6), None, fx=K, fy=K, interpolation=cv2.INTER_AREA)), 76)
        # por dónde el hilo se pinta de blanco: lo grueso
        webp('grueso', u8(cv2.resize(cv2.GaussianBlur(L['grueso'], (0, 0), 1.0), None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA)), 80)
        e = 0.125
        num, den, pts = flexible(L['T'], int(W * e), int(H * e), e)
        # el pasto también se mece
        c = a_paso(Q.cerro(), 4)[0]
        yy, xx = np.mgrid[0:int(H * e), 0:int(W * e)].astype(np.float32) / e
        orilla = np.interp(xx[0], c[:, 0], c[:, 1])[None]
        al = np.clip((orilla - yy) / 120, 0, 1)
        past = (al > 0) & (orilla - yy < 150)
        num = np.where((den == 0) & past, al * 5.0, num)
        den = np.where((den == 0) & past, 0.7, den)
        suelo = (yy > orilla).astype(np.float32)
        num, den = num * (1 - suelo), np.maximum(den, suelo)
        s = 3.0
        cam = cv2.GaussianBlur(num, (0, 0), s) / (cv2.GaussianBlur(den, (0, 0), s) + 0.02)
        cam = cv2.GaussianBlur(cam, (0, 0), 1.2)
        fase = E.nube(int(H * e), int(W * e), 34, 5) * 0.18 + 0.5
        webp('campo', np.dstack([u8(fase * 0), u8(fase), u8(cam / 9.0)]), 88)
        # dónde van las flores
        r = np.random.default_rng(21)
        fl = []
        orden = list(pts.items())
        for i, (q, vv) in orden:
            b = L['T'].ramas[i]
            if b['p'][:, 2].max() > 30 or b['nivel'] < 1:
                continue
            for _ in range(1 + (len(q) > 9)):
                j = int(r.integers(max(1, len(q) // 3), len(q)))
                x, y = q[j, :2]
                if 20 < x < W - 20 and 30 < y < 2560 and r.random() < 0.40 and all((x - a[0]) ** 2 + (y - a[1]) ** 2 > 44 ** 2 for a in fl):
                    fl.append([round(float(x), 1), round(float(y), 1), round(float(vv[j]), 2), round(float(r.uniform(0.62, 1.15)), 2), int(r.choice([0, 0, 1, 1, 2, 3], 1)[0]), round(float(r.uniform(0, 6.28)), 2)])
        json.dump(fl, open(D + 'flores.json', 'w'), separators=(',', ':'))
        print('tintas', len(fl), 'flores')
    elif parte == 'figuras':
        col = [Q.PAPEL, Q.ROJO, Q.NEGRO]
        def rgba(f, k, contorno=0.0, im=None):
            c = f.c
            a = np.clip(c.sum(0), 0, 1)
            if contorno:
                rr = contorno * f.ss
                m = cv2.dilate((a > 0.5).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(2 * rr) + 1,) * 2))
                m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.5 * f.ss)
                ex = np.clip(m - a, 0, 1)
            else:
                ex = 0 * a
            o = sum(c[i][..., None] * col[i] for i in range(3)) + ex[..., None] * np.array((0.985, 0.955, 0.89), np.float32)
            a2 = np.clip(a + ex, 0, 1)
            o = o / np.maximum(a2, 1e-3)[..., None]
            o = np.dstack([o[..., ::-1], a2]).clip(0, 1)
            o[..., :3] *= o[..., 3:]
            o = cv2.resize(o, (round(f.w * k), round(f.h * k)), interpolation=cv2.INTER_AREA)
            o[..., :3] /= np.maximum(o[..., 3:], 1e-3)
            return (o * 255).clip(0, 255).round().astype(np.uint8)
        # el sol, con su veta, sus varillas y de papel
        n = 1320
        yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
        x, y = xx - n / 2 + SOL[0], yy - n / 2 + SOL[1]
        d = np.hypot(x - SOL[0], y - SOL[1])
        u = np.hypot(x - 1420 + 26 * E.nube(n, n, 420, 31), (y - 2080) * 0.115)
        v = 0.60 * E.linea1d(u, 9.5, 41) + 0.45 * E.linea1d(u, 3.6, 42) + 0.35 * E.linea1d(x, 1.7, 43)
        f = E.nube(n, n, 2.1, 51) + 0.55 * E.nube(n, n, 4.4, 52)
        den = (0.945 + 0.058 * v) * (0.35 + 0.65 / (1 + np.exp(-(f + 2.35 + 0.35 * v) * 4.2)))
        va = np.zeros((n, n), np.uint8)
        for a in (0.62, 0.62 + math.pi / 2):
            t = np.linspace(-1, 1, 60)[:, None]
            dd = np.array((math.cos(a), math.sin(a))) * 617
            nn = np.array((-dd[1], dd[0])) / 617
            cv2.polylines(va, [((dd * t + nn * 16 * (1 - t ** 2) + n / 2) * 16).astype(np.int32)], False, 255, 6, cv2.LINE_AA, 4)
        den = (den * (1 - 0.13 * va / 255.0)).clip(0, 1)[..., None]
        o = Q.PAPEL * (1 - den) + Q.ROJO * den
        al = np.clip(SOL[2] - d + 0.5, 0, 1)
        o = np.dstack([o[..., ::-1], al]).clip(0, 1).astype(np.float32)
        o = cv2.resize(o, (704, 704), interpolation=cv2.INTER_AREA)
        webp('sol', (o * 255).round().astype(np.uint8), 86)
        # el gato sin cola: dormido y con un ojo
        import cuadro
        base = Q.gato()
        cola = Figura((820, 740, 1460, 1240), 4)
        q_, w_ = Q.tilde()
        tapa = cola.linea(N, q_, np.interp(np.linspace(0, 1, len(q_)), np.linspace(0, 1, len(w_)), w_ + 4)).c[N]
        cu = Figura((820, 740, 1460, 1240), 4)
        Pz = {n_: Q.pon_gato(c_) for n_, c_, _ in F.piezas()}
        cu.poli(N, Pz['cuerpo'], Pz['anca'], Pz['pie'])
        quita = np.clip(tapa - cu.c[N], 0, 1)
        base.c *= 1 - quita
        abre = Figura((820, 740, 1460, 1240), 4)
        abre.c[:] = base.c
        oj = Q.pon_gato(F.OJO)
        pa = Q.pon_gato(Q.curva(F.PARPADOS[0]))
        abre.linea(N, pa, 11)
        abre.poli(P, oj)
        ce = oj.mean(0)
        abre.poli(N, F.elipse(ce[0] + 2, ce[1] - 5, 5.2, 11))
        g = [rgba(f_, 0.62) for f_ in (base, abre)]
        webp('gato', np.hstack(g), 88)
        # el señor: ocho de patalear y ocho de volar
        caja = (1420, 2230, 1900, 2800)
        M = (1600.0, 2290.0)
        filas = []
        for modo in (0, 1):
            fila = []
            for i in range(8):
                t = 2 * math.pi * i / 8
                if modo == 0:
                    pat = ((-26 + 44 * math.sin(t), -34 + 40 * math.sin(t - 1.1)), (26 + 44 * math.sin(t + math.pi), -20 + 40 * math.sin(t + math.pi - 1.1)))
                    s = Q.senor(manos=M, echa=0, patas=pat, mira=(-0.55, 0.75), cabecea=8 + 2.5 * math.sin(t), caja=caja)
                else:
                    pat = ((-44 + 10 * math.sin(t), -66 + 14 * math.sin(t - 0.8)), (8 + 10 * math.sin(t + 2.2), -40 + 14 * math.sin(t + 1.4)))
                    s = Q.senor(manos=M, echa=0, patas=pat, mira=(0.1, 0.95), cabecea=2 + 3 * math.sin(t), caja=caja, feliz=True)
                fila.append(rgba(s, 0.62, 0.0 if modo == 0 else 6.0))
            filas.append(np.hstack(fila))
        webp('senor', np.vstack(filas), 88)
        print('señor', filas[0].shape)
        # los moños y las flores
        r = np.random.default_rng(3)
        mo = []
        for i in range(3):
            f_ = Figura((0, 0, 170, 170), 4)
            M_ = Q.mono((85, 80), 0, 58, r)
            for m_ in M_:
                f_.linea(P, m_, 5, True)
            f_.poli(R, *M_)
            for z in (0, 2):
                m_ = M_[z]
                c_ = np.array((85, 80))
                f_.linea(P, [c_ * 0.72 + m_.mean(0) * 0.28, c_ * 0.05 + m_.mean(0) * 0.95], 2.6)
            mo.append(rgba(f_, 0.62))
        fl = []
        for tipo in range(4):
            f_ = Figura((0, 0, 120, 120), 5)
            ce = np.array((60.0, 60.0))
            t_, bo = (P, N) if tipo in (0, 2) else (R, P)
            if tipo < 2 or tipo == 3:
                for i in range(5):
                    a = i * 2 * math.pi / 5 - math.pi / 2
                    d_ = np.array((math.cos(a), math.sin(a)))
                    n_ = np.array((-d_[1], d_[0]))
                    e_ = ce + d_ * 24
                    pe = np.array([e_ + d_ * 20 * math.cos(z) + n_ * 19 * math.sin(z) * (1 - 0.10 * (abs(z) < 0.25)) for z in np.linspace(0, 2 * math.pi, 40)])
                    f_.linea(bo, pe, 5.5, True)
                for i in range(5):
                    a = i * 2 * math.pi / 5 - math.pi / 2
                    d_ = np.array((math.cos(a), math.sin(a)))
                    n_ = np.array((-d_[1], d_[0]))
                    e_ = ce + d_ * 24
                    f_.poli(t_, np.array([e_ + d_ * 20 * math.cos(z) + n_ * 19 * math.sin(z) for z in np.linspace(0, 2 * math.pi, 40)]))
                for i in range(10):
                    a = i * 2 * math.pi / 10 + 0.2
                    d_ = np.array((math.cos(a), math.sin(a)))
                    f_.linea(R if t_ == P else P, [ce + d_ * 5, ce + d_ * 19], 2.0)
                    f_.poli(N if t_ == P else P, F.elipse(*(ce + d_ * 21), 2.9, 2.9))
            else:  # botón
                f_.linea(N, F.elipse(60, 58, 17, 19), 5, True).poli(R, F.elipse(60, 58, 17, 19))
                f_.linea(P, [(54, 50), (57, 62)], 3)
            fl.append(rgba(f_, 0.62))
        h_ = max(a.shape[0] for a in mo + fl)
        pad = lambda a: cv2.copyMakeBorder(a, 0, h_ - a.shape[0], 0, 0, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0))
        webp('chicos', np.hstack([pad(a) for a in mo + fl]), 90)
        print('moños', mo[0].shape, 'flores', fl[0].shape)
    else:
        an, pal, sale = Q.hilo()
        M = np.array(Q.MANOS)
        red = lambda p, n: a_paso(np.asarray(p, float), 1)[0][np.linspace(0, len(a_paso(np.asarray(p, float), 1)[0]) - 1, n).astype(int)]
        wp = Q.pincel(pal)
        q, u = a_paso(np.c_[pal, wp], 1)
        i = np.linspace(0, len(q) - 1, 230).astype(int)
        # en qué punto del camino se acaba cada letra
        p0, _, _ = C.palabra('mañana')
        an_l = np.cumsum([C.L[c][0] for c in 'mañana'])
        ho, _, wh = C.palabra('ho')
        # la cola de la «y» no da vuelta: baja derecho, se sale del sol y es el hilo del que cuelga el señor
        y_ = F.tramo(np.array([(0.14, 0.60), (0.24, 1.00), (0.20, 0.50), (0.32, 0.10), (0.56, 0.02), (0.78, 0.30), (0.89, 1.00), (0.87, 0.30), (0.83, -0.50), (0.82, -1.40), (0.84, -2.26)]) + (wh, 0), 24)
        un = F.tramo(np.array([ho[-1], (wh - 0.02, 0.80), (wh + 0.08, 0.50), y_[0]]), 10)
        ph = np.vstack([ho, un[1:], y_])
        EH = 224.0
        hoy = np.c_[(ph[:, 0] - 1.72) * EH, 52 - ph[:, 1] * EH]
        wh_ = Q.pincel(hoy, 17, 33) * np.interp(np.arange(len(hoy)), (0, len(hoy) - 70, len(hoy) - 1), (1, 1, 0.34))
        qh, _ = a_paso(np.c_[hoy, wh_], 1)
        ih = np.linspace(0, len(qh) - 1, 200).astype(int)
        cq, cw = Q.tilde()
        r1 = lambda a: [round(float(v), 1) for v in np.asarray(a).ravel()]
        json.dump(dict(antes=r1(red(an, 70)), palabra=r1(q[i]), sale=r1(red(sale, 70)), atoro=Q.ATORO, manos=Q.MANOS, sol=SOL, hoy=r1(qh[ih]), cuelga=[round(float(v), 1) for v in hoy[-1]], cola=r1(red(Q.curva(Q.COLA, 20), 26)),
                       tilde=r1(np.c_[a_paso(np.c_[cq, np.interp(np.linspace(0, 1, len(cq)), np.linspace(0, 1, len(cw)), cw)], 1)[0]][::6]), gato=[820, 740, 640, 500], letras=[round(float(Q.X0 + a * Q.E), 1) for a in an_l]), open(D + 'caminos.json', 'w'), separators=(',', ':'))
        print('caminos', len(i), len(ih))

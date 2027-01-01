"""Revela «El ratero»: la tienda con su acabado de papel, y encima los billetes con su grabado a todo detalle.
ratero2d.py <carpeta con .exr y .json> <salida> <ancho> f1,f2,…"""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import json
import os
import sys

sys.path.insert(0, AQUI_R)
import cv2
import numpy as np
from PIL import Image

import revelado as R

D = AQUI_R
S = D + '3d/deco/bill/'
HOL = (2130 / 2600, 3560 / 5280)
su, mez = R.su, R.mez
abre = lambda n: np.asarray(Image.open(S + n + '.png').convert('RGB'), np.float32) / 255
_T, _H = {}, []


def piramide(n):
    """El grabado en varios tamaños: se usa el que le toca a cada distancia, y así las líneas no hormiguean."""
    if n not in _T:
        m = S + n + '-maestro.png'
        a = abre(n + '-maestro' if os.path.exists(m) else n)
        k0 = a.shape[1] / 2600
        _T[n] = [(k, cv2.resize(a, None, fx=k / k0, fy=k / k0, interpolation=cv2.INTER_AREA) if k < k0 else a) for k in (1.0, 0.7, 0.5, 0.36, 0.25, 0.18, 0.13, 0.09, 0.06) if k <= k0]
    return _T[n]


def muestra(n, U, V, paso):
    k, a = min(piramide(n), key=lambda q: abs(np.log(q[0] * paso * 0.92)))
    h, w = a.shape[:2]
    return cv2.remap(a, (U * w - 0.5).astype(np.float32), ((1 - V) * h - 0.5).astype(np.float32), cv2.INTER_CUBIC if k * paso < 1.2 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).clip(0, 1)


def lee(f):
    import OpenEXR
    k = {}
    for p in OpenEXR.File(f).parts:
        for n, v in p.channels.items():
            k[n.split('.', 1)[1]] = np.nan_to_num(v.pixels.astype(np.float32))
    u = [n for n in k if n.startswith('UV')]
    uv = k['UV'] if 'UV' in k else np.dstack([k[n] for n in sorted(u, key=lambda n: 'UVA'.index(n[-1]) if n[-1] in 'UVA' else 'XYZ'.index(n[-1]))])
    return dict(C=k['Combined'][..., :3], A=np.maximum(k['Diffuse Color'], 0), E=np.maximum(k['Emission'], 0), N=np.dstack([k['Normal.X'], k['Normal.Y'], k['Normal.Z']]), Z=k['Depth.Z'], ID=np.round(k['Object Index.X']).astype(np.int32)), uv


def rellena(a, m, s=5):
    """Extiende lo de adentro tantito hacia afuera, para que la orilla no jale basura."""
    w = cv2.GaussianBlur(m, (0, 0), s) + 1e-5
    b = cv2.GaussianBlur(a * (m if a.ndim == 2 else m[..., None]), (0, 0), s)
    b = b / (w if a.ndim == 2 else w[..., None])
    return np.where((m if a.ndim == 2 else m[..., None]) > 0.5, a, b)


def holograma(t):
    if not _H:
        _H.extend(np.asarray(Image.open(S + f'holo-{k:02d}.png').convert('RGB'), np.float32) / 255 for k in range(16))
    t = float(np.clip(t, 0, 1)) * 15
    i = min(int(t), 14)
    return _H[i] * (1 - t + i) + _H[i + 1] * (t - i)


def billetes(k, uv, W, d, X):
    h0, w0 = k['Z'].shape
    H = round(h0 * W / w0)
    e = W / 1080
    L = R.lum(np.maximum(k['C'] - k['E'], 0)) / (R.lum(k['A']) + 0.02)
    P = R._P[(W, H)]
    for i in sorted({10, 11, 12, 30} & set(np.unique(k['ID'])), key=lambda i: -k['Z'][k['ID'] == i].mean()):
        m = (k['ID'] == i).astype(np.float32)
        if m.sum() < 12:
            continue
        ys, xs = np.where(m > 0)
        a, b, c, r = max(ys.min() - 8, 0), min(ys.max() + 9, h0), max(xs.min() - 8, 0), min(xs.max() + 9, w0)
        mm = m[a:b, c:r]
        y0, y1, x0, x1 = round(a * W / w0), round(b * W / w0), round(c * W / w0), round(r * W / w0)
        t = (x1 - x0, y1 - y0)
        sube = lambda q, f=cv2.INTER_CUBIC: cv2.resize(q, t, interpolation=f)
        U, V = (sube(rellena(uv[a:b, c:r, j], mm)) for j in (0, 1))
        al = su(0.38, 0.62, sube(cv2.GaussianBlur(mm, (0, 0), 0.55)))
        U = cv2.GaussianBlur(U, (0, 0), 1.1 * W / w0)
        V = cv2.GaussianBlur(V, (0, 0), 1.1 * W / w0)
        ux, uy, vx, vy = np.gradient(U, axis=1), np.gradient(U, axis=0), np.gradient(V, axis=1), np.gradient(V, axis=0)
        J = ux * vy - uy * vx
        fr = J < 0  # de frente o por atrás
        ad = al > 0.5
        paso = float(np.median(np.sqrt(np.abs(J[ad])) * np.sqrt(2600 * 5280))) if ad.any() else 1
        paso = max(paso, 0.2)
        F = muestra('frente-%d' % (i - 9 if i < 30 else 3), U, V, paso) if (fr & ad).any() else np.zeros((*U.shape, 3), np.float32)
        ho = d['holo'][i - 10] if isinstance(d['holo'], list) else d['holo']
        if (fr & ad).any():
            tin = muestra('tintas', U, V, paso)
            # el cien cambia de cobre a verde, con un brillo que lo cruza
            q = np.clip(ho * 1.5 + (U - 0.25) * 0.9 - 0.35, 0, 1)[..., None]
            ban = np.exp(-((U * 1.3 + V * 0.6 - ho * 2.0 + 0.10) / 0.10) ** 2)[..., None]
            F = mez(F, np.clip(F * mez(np.array((1.05, 1.0, 0.95), np.float32), np.array((0.68, 1.12, 0.88), np.float32), q) + ban * np.array((0.55, 0.46, 0.25), np.float32), 0, 1), tin[..., :1])
            pu, pv = (U - HOL[0]) * 2600 / 460 + 0.5, (1 - V - HOL[1]) * 5280 / 460 + 0.5
            hg = holograma(ho)
            n = max(24, round(460 / paso))
            hg = cv2.resize(hg, (n, n), interpolation=cv2.INTER_AREA) if n < 520 else hg
            hc = cv2.remap(hg, (pu * hg.shape[1] - 0.5).astype(np.float32), (pv * hg.shape[0] - 0.5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            F = mez(F, hc, tin[..., 1:2])
        if (~fr & ad).any():
            F = np.where(fr[..., None], F, muestra('reverso', 1 - U, V, paso))
        ll = cv2.bilateralFilter(cv2.medianBlur(rellena(L[a:b, c:r], mm), 3), 7, 0.4, 4)
        s = sube(ll, cv2.INTER_LINEAR)
        s = s / (s + 1.1)
        ce = d.get('cerca', [0] * 3)[i - 10] if i < 30 else 0
        s = mez(s, 0.47 + 0.08 * (V - U * 0.4), ce)  # pegado a la cámara le da la luz de lleno
        N = sube(rellena(k['N'][a:b, c:r], mm), cv2.INTER_LINEAR)
        som, med, luz = (np.array(v, np.float32) for v in R.RAMPA[0][:3])
        fac = mez(mez(som, med, su(0.06, 0.34, s)[..., None]), luz * 0.93, su(0.26, 0.66, s)[..., None])
        br = np.exp(-((N[..., 0] * 0.35 - N[..., 2] * 0.55 - 0.20 + N[..., 1] * 0.30 + 0.32) / 0.10) ** 2)[..., None]
        Y = F * fac * (1 + 0.10 * br) + 0.05 * br
        if ce > 0.5:  # el brillo que lo cruza
            Y = Y + 0.11 * (ce - 0.5) * 2 * np.exp(-((U + 0.45 * V - 2.6 * ho + 0.62) / 0.13) ** 2)[..., None]
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        if 'luz' in d:  # a contraluz: lo que pasa a través del papel
            T = muestra('luz', U, V, paso)[..., :1]
            if d['guino']:
                T = mez(T, muestra('luz-guino', U, V, paso)[..., :1], 1.0 if d['guino'] == 2 else 0.55)
            z = d['ancho'] * W / 4.2
            fx, fy = d['foco'][0] * W, d['foco'][1] * H
            g = np.exp(-(((xx - fx) ** 2 + (yy - fy) ** 2) / (2 * (1.85 * z) ** 2)))[..., None]
            g2 = np.exp(-(((xx - fx) ** 2 + (yy - fy) ** 2) / (2 * (0.72 * z) ** 2)))[..., None]
            dedos = np.zeros_like(xx)
            for sg, (hx, hy, _) in zip((-1, 1), d['manos']):
                for j in range(3):
                    cx, cy = hx * W - sg * 0.15 * 2.15 * z, hy * H - (0.24 - 0.155 * j) * 2.15 * z
                    dx = np.maximum(np.abs(xx - cx) - 0.15 * 2.15 * z, 0)
                    dedos = np.maximum(dedos, su(0.085 * 2.15 * z, 0.045 * 2.15 * z, np.hypot(dx, yy - cy)))
            T = T * (1 - 0.62 * cv2.GaussianBlur(dedos, (0, 0), 9 * e)[..., None])
            lu = d['luz'] * ((0.16 + 1.10 * g) * np.array((1.0, 0.55, 0.17), np.float32) + 0.46 * g2 * np.array((1.0, 0.76, 0.40), np.float32)) * 2.10
            Y = F * fac * np.array((0.40, 0.27, 0.30), np.float32) * (1 - 0.35 * g) + 1 - np.exp(-1.15 * np.clip(T, 0, 1) ** 1.75 * lu * (0.55 + 0.45 * F))
        Y = Y * (1 + 0.016 * P.fino[y0:y1, x0:x1] + 0.012 * P.fibra[y0:y1, x0:x1])[..., None]
        v = su(0.42, 1.10, np.hypot((xx / W - 0.5) * 1.05, (yy / H - 0.44) * 1.55) * 1.15)[..., None]
        Y = np.clip(Y * mez(1.0, np.array((0.68, 0.50, 0.56), np.float32), v * 0.6), 0, 1)
        X[y0:y1, x0:x1] = X[y0:y1, x0:x1] * (1 - al[..., None]) + Y * al[..., None]
    if 'luz' in d:  # el resplandor se sale del papel
        y, x = np.mgrid[0:H, 0:W].astype(np.float32)
        z = d['ancho'] * W / 4.2
        r2 = (x - d['foco'][0] * W) ** 2 + (y - d['foco'][1] * H) ** 2
        ve = float(np.clip(R.lum(k['E']).clip(0, 1).sum() * (W / w0) ** 2 / (3.1 * (0.9 * z) ** 2), 0, 1))  # qué tanto del foco quedó pelón
        h1 = (0.50 * np.exp(-r2 / (2 * (1.15 * z) ** 2)) + 0.24 * np.exp(-r2 / (2 * (2.6 * z) ** 2))) * ve
        X = 1 - (1 - X) * (1 - h1[..., None] * np.array((1.0, 0.68, 0.34), np.float32))
        b = np.clip(X.min(2) - 0.62, 0, 1)
        gl = sum(cv2.GaussianBlur(b, (0, 0), s * e) * f for s, f in ((8, 0.35), (34, 0.45), (110, 0.55)))
        X = 1 - (1 - X) * (1 - np.clip(gl[..., None] * np.array((1.0, 0.70, 0.36), np.float32), 0, 0.85))
    return X


def cuadro(base, W):
    k, uv = lee(base + '.exr')
    d = json.load(open(base + '.json'))
    q = R.crece(dict(k, ID=np.where(k['ID'] == 30, 24, k['ID'])), W)
    X = R.revela(q, 0, foco=None, vin=0.6)
    return billetes(k, uv, W, d, X.astype(np.float32))


if __name__ == '__main__':
    ent, sal, W = sys.argv[1], sys.argv[2], int(sys.argv[3])
    os.makedirs(os.path.dirname(sal) or '.', exist_ok=True)
    for f in map(int, sys.argv[4].split(',')):
        s = f'{sal}-{f:03d}.png'
        if os.environ.get('SIGUE') and os.path.exists(s):
            continue
        R.guarda(cuadro(f'{ent}-{f:03d}', W), s)

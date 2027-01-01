"""Figuras en tres tintas: se pintan de atrás para adelante y cada cosa tapa lo que trae abajo."""
import cv2
import numpy as np

from arbol import a_paso, tiras

P, R, N = 0, 1, 2  # papel, rojo, negro


class Figura:
    def __init__(s, caja, ss=4):
        s.x, s.y, x1, y1 = (int(round(v)) for v in caja)
        s.w, s.h, s.ss = x1 - s.x, y1 - s.y, ss
        s.c = np.zeros((3, s.h * ss, s.w * ss), np.float32)

    def _m(s):
        return np.zeros((s.h * s.ss, s.w * s.ss), np.uint8)

    def _p(s, p):
        return ((np.asarray(p, float) - (s.x, s.y)) * s.ss * 16).round().astype(np.int32)

    def _mete(s, m, t, k=1.0):
        m = m.astype(np.float32) / 255 * k
        s.c *= 1 - m
        if t is not None:
            s.c[t] += m

    def poli(s, t, *ps):
        m = s._m()
        for p in ps:
            cv2.fillPoly(m, [s._p(p)], 255, cv2.LINE_AA, 4)
        s._mete(m, t)
        return s

    def linea(s, t, p, w, cierra=False):
        m = s._m()
        p = np.asarray(p, float)
        if cierra:
            p = np.vstack([p, p[:1]])
        w = np.interp(np.linspace(0, 1, len(p)), np.linspace(0, 1, np.size(w)), np.ravel(w)) if np.size(w) not in (1, len(p)) else np.broadcast_to(w, len(p))
        q, _ = a_paso(np.c_[p, w], 1.2)
        for t_ in tiras(q, 2):
            cv2.fillPoly(m, [s._p(t_)], 255, cv2.LINE_AA, 4)
        for x, y, a in (q[0], q[-1]) if not cierra else (q[0],):
            cv2.circle(m, tuple(int(v) for v in s._p((x, y))), max(6, round(a * s.ss * 8)), 255, -1, cv2.LINE_AA, 4)
        s._mete(m, t)
        return s

    def dentro(s, t, trazos, p):
        """Rayitas que solo se ven adentro de una forma."""
        a, b = s._m(), s._m()
        cv2.fillPoly(a, [s._p(p)], 255, cv2.LINE_AA, 4)
        for q, w in trazos:
            cv2.polylines(b, [s._p(q)], False, 255, max(1, round(w * s.ss)), cv2.LINE_AA, 4)
        s._mete(cv2.min(a, b), t)
        return s

    def capas(s, W, H, ss=1):
        """Las tres tintas, puestas en su lugar del cuadro."""
        o = np.zeros((3, H * ss, W * ss), np.float32)
        x0, y0 = s.x * ss, s.y * ss
        for k in range(3):
            a = cv2.resize(s.c[k], (s.w * ss, s.h * ss), interpolation=cv2.INTER_AREA)
            u0, v0, u1, v1 = max(0, -x0), max(0, -y0), min(a.shape[1], W * ss - x0), min(a.shape[0], H * ss - y0)
            o[k, y0 + v0:y0 + v1, x0 + u0:x0 + u1] = a[v0:v1, u0:u1]
        return o

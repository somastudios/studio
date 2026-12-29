"""El recorrido del cable que forma el cerebro: una sola línea que se dobla sobre sí misma hasta cubrirlo.

Cada hemisferio nace como un aro chico pegado a la forma del cerebro. Se le va dando más cable poco a poco; como sus
vueltas se empujan entre sí y no se pueden salir de la superficie, se arruga solo, igual que un cerebro de verdad.

    python cerebro_curva.py cerebro_curva.npz"""
import sys

import numpy as np
from scipy.spatial import cKDTree

GRUESO = 0.112  # lo que mide el cable de ancho; el cerebro mide 1.8 de largo


def bola(p, c, r):
    q = (p - c) / r
    k = np.linalg.norm(q, axis=1)
    return (k - 1) * np.min(r)


def junta(a, b, k):  # unión suave
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def corta(a, b, k):
    return -junta(-a, -b, k)


def hemisferio(p):
    """Qué tan lejos está cada punto de la superficie del hemisferio de l > 0. Ejes: enfrente, a un lado, arriba."""
    a, l, s = p.T
    ancho = 1 - 0.13 * a - 0.05 * a * a
    q = np.stack([a, l / ancho, s - 0.05 * np.cos(a * 1.5)], 1)
    f = bola(q, np.array([0.0, 0.0, 0.0]), np.array([0.90, 0.72, 0.62]))
    f = corta(f, -(s + 0.34 + 0.05 * a), 0.12)  # plano por abajo
    f = corta(f, 0.045 - l, 0.10)  # y por en medio, donde está la rajada
    t = bola(q, np.array([0.14, 0.46, -0.31]), np.array([0.52, 0.235, 0.225]))  # el lóbulo de abajo, el de la sien
    return junta(f, t, 0.035)


def pega(p, f, veces=3):
    """Regresa cada punto a la superficie."""
    for _ in range(veces):
        d, e = f(p), 1e-3
        g = np.stack([(f(p + np.eye(3)[i] * e) - f(p - np.eye(3)[i] * e)) / (2 * e) for i in range(3)], 1)
        p = p - (d / np.maximum(1e-6, (g * g).sum(1)))[:, None] * g
    return p


def crece(f, centro, largo, semilla, paso=0.036):
    """Un aro que se arruga sobre la superficie `f` hasta medir `largo`."""
    az = np.random.default_rng(semilla)
    n = 40
    t = np.linspace(0, 2 * np.pi, n, endpoint=False)
    eje = np.array([[1.0, 0, 0], [0, 0.25, 1.0]])
    p = pega(centro + 0.23 * (np.cos(t)[:, None] * eje[0] + np.sin(t)[:, None] * eje[1]), f, 8)
    d, crecer, quietas = GRUESO, True, 0
    for vuelta in range(5000):
        sig, ant = np.roll(p, -1, 0), np.roll(p, 1, 0)
        # se estira o se encoge para que los puntos vayan parejos
        v = sig - p
        L = np.linalg.norm(v, axis=1)
        total = L.sum()
        jala = (v / L[:, None]) * ((L - paso) * 0.42)[:, None]
        m = jala - np.roll(jala, 1, 0)
        # no se dobla de más: un cable grueso no hace esquinas
        m += ((sig + ant) / 2 - p) * 0.30
        lejos2, lejos_2 = np.roll(p, -3, 0), np.roll(p, 3, 0)
        m += ((lejos2 + lejos_2) / 2 - p) * 0.05
        # y sus vueltas se empujan entre sí
        ij = cKDTree(p).query_pairs(d * 1.22, output_type='ndarray')
        if len(ij):
            sep = np.abs(ij[:, 0] - ij[:, 1])
            sep = np.minimum(sep, len(p) - sep)
            ij = ij[sep * paso > d * 1.5]
            w = p[ij[:, 0]] - p[ij[:, 1]]
            q = np.linalg.norm(w, axis=1)
            fz = (w / q[:, None]) * (np.clip(d * 1.22 - q, 0, None) * 0.34)[:, None]
            np.add.at(m, ij[:, 0], fz)
            np.add.at(m, ij[:, 1], -fz)
        n = np.linalg.norm(m, axis=1)
        m *= np.minimum(1, 0.02 / np.maximum(n, 1e-9))[:, None]
        p = pega(p + m + az.normal(0, 0.0007 if crecer else 0, p.shape), f, 1)
        crecer = total < largo
        if crecer:
            # más cable, repartido al azar
            k = max(1, int(len(p) * 0.0055))
            donde = np.unique(az.integers(0, len(p), k))
            p = np.insert(p, donde + 1, (p[donde] + np.roll(p, -1, 0)[donde]) / 2, axis=0)
        else:
            quietas += 1
            if quietas > 420:
                break
    ij = cKDTree(p).query(p, 12)
    return p, total, vuelta


def empareja(p, paso):
    """La misma línea, con puntos a la misma distancia."""
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    t = np.linspace(0, s[-1], max(2, int(s[-1] / paso)))
    return np.stack([np.interp(t, s, p[:, i]) for i in range(3)], 1)


def curva(a, ta, b, tb, n=40):
    """De un punto a otro, saliendo y llegando en su dirección."""
    t = np.linspace(0, 1, n)[:, None]
    return (2 * t**3 - 3 * t**2 + 1) * a + (t**3 - 2 * t**2 + t) * ta + (-2 * t**3 + 3 * t**2) * b + (t**3 - t**2) * tb


def suaviza(p, veces):
    for _ in range(veces):
        q = p.copy()
        q[1:-1] = p[1:-1] * 0.5 + (p[:-2] + p[2:]) * 0.25
        p = q
    return p


if __name__ == '__main__':
    from skimage.measure import marching_cubes, mesh_surface_area
    g = np.linspace(-1.1, 1.1, 111)
    A, B, C = np.meshgrid(g, g, g, indexing='ij')
    v, c, *_ = marching_cubes(hemisferio(np.stack([A, B, C], -1).reshape(-1, 3)).reshape(A.shape), 0, spacing=(g[1] - g[0],) * 3)
    area = mesh_surface_area(v, c)
    largo = area / GRUESO * 0.965
    print('superficie', round(area, 2), 'cable por hemisferio', round(largo, 1))
    lados = []
    for semilla, lado in ((int(sys.argv[2]) if len(sys.argv) > 2 else 7, 1), (int(sys.argv[3]) if len(sys.argv) > 3 else 12, -1)):
        p, total, vueltas = crece(hemisferio, np.array([0.1, 0.7, 0.12]), largo, semilla)
        print('lado', lado, 'largo', round(total, 1), 'puntos', len(p), 'vueltas', vueltas)
        lados.append(p * np.array([1, lado, 1]))
    np.savez(sys.argv[1], izq=lados[0], der=lados[1], grueso=GRUESO)

"""El reloj de «El ratero»: qué hace cada cosa en cada cuadro, a 24 por segundo. Puro numpy, sin Blender.
Nada llega en seco: las llaves dicen a dónde va, y un resorte decide cómo llega."""
import math

import numpy as np

import gato_forma as F
import modelo as MO
from modelo import brazo  # noqa: F401 · los brazos salen de la hoja de modelo

TOMAS = (('A', 76), ('B', 68), ('C', 72), ('D', 108))
N = sum(n for _, n in TOMAS)
INI = dict(zip((t for t, _ in TOMAS), np.cumsum([0] + [n for _, n in TOMAS])[:-1]))

lin = lambda p: p
sua = lambda p: p * p * (3 - 2 * p)
fre = lambda p: 1 - (1 - p) ** 3
ace = lambda p: p ** 3
pas = lambda p: 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2  # se pasa y regresa


def K(f, *p):
    f = np.asarray(f, float)
    v = [np.asarray(q[1], float) for q in p]
    s = np.zeros(f.shape + v[0].shape) + v[0]
    for a, b, va, vb in zip(p, p[1:], v, v[1:]):
        w = (b[2] if len(b) > 2 else sua)(np.clip((f - a[0]) / (b[0] - a[0]), 0, 1))
        m = f >= a[0]
        w = w.reshape(w.shape + (1,) * va.ndim)
        s = np.where(m.reshape(w.shape), va + (vb - va) * w, s)
    return s


def resorte(x, hz=3.0, z=0.45, r=0.0, v0=None):
    """Sigue a `x` como si colgara de él: `hz`, qué tan tieso; `z`, qué tanto tarda en calmarse; `r` positivo se adelanta."""
    x = np.asarray(x, float)
    k1, k2, k3 = z / (math.pi * hz), 1 / (2 * math.pi * hz) ** 2, r * z / (2 * math.pi * hz)
    y, v, s, dt, xa = x[0].copy() if x.ndim > 1 else float(x[0]), x[0] * 0.0 if v0 is None else v0, [], 1 / 24 / 10, x[0]
    for i in range(len(x)):
        for j in range(10):
            xx = xa + (x[i] - xa) * (j + 1) / 10
            dx = (x[i] - xa) * 24
            y = y + dt * v
            v = v + dt * (xx + k3 * dx - y - k1 * v) / k2
        xa = x[i]
        s.append(y)
    return np.array(s)


def golpes(f, *g, largo=2.0):
    return sum(a * np.exp(-((f - c) / largo) ** 2) for c, a in g)


CUELGA = (4.0, -2.62, -90.0, 0.05)
ASOMA = (2.50, 2.34, 2.05)  # cuánto cuelga cada billete


def toma_a():
    """El señor pasa agachado, el gato abre un ojo y esconde los billetes de un manotazo. Uno se le escapa."""
    f = np.arange(76)
    T = {}
    # él: tres pasos pesados, se frena, y busca para un lado y para el otro
    p = np.clip((f - 6) / 10.5, 0, 3)
    i, q = np.minimum(np.floor(p), 2), p - np.minimum(np.floor(p), 2)
    T['hx'] = resorte(2.9 + (-1.74 - 2.9) * (i + 0.30 * q + 0.70 * sua(q)) / 3, 5, 0.75)
    anda = (p > 0) & (p < 3)
    T['hz'] = resorte(-0.80 + np.where(anda, 0.17 * np.sin(math.pi * q) - 0.05, 0), 6, 0.5)
    T['lean'] = resorte(np.where(anda, 5.5 * np.sin(math.pi * p), 0) - 3.0 * anda, 3.2, 0.32)
    T['cab'] = np.c_[resorte(K(f, (38, 0), (42, -5), (50, 5), (60, 0)), 3, 0.5), resorte(K(f, (36, 6), (42, 12), (58, 8)), 3, 0.5), resorte(K(f, (30, -14), (38, -32, fre), (47, -32), (54, 30), (66, 30), (74, 6)), 3.4, 0.55)]
    # el gato
    T['aire'] = np.sin(2 * math.pi * f / 62) * K(f, (28, 1), (32, 0.15), (76, 0.15))
    T['ojo'] = np.select([f < 30, f < 32], [0, 1], 2)
    T['pupila'] = resorte(K(f, (30, (0.0, 0.0)), (36, (0.10, -0.06)), (44, (0.14, -0.10)), (58, (0.16, -0.08)), (66, (0.22, -0.16))), 6, 0.7)
    T['orejas'] = np.c_[resorte(K(f, (24, 0), (27, -12), (48, -12), (58, -4), (64, -20)), 5, 0.35), resorte(K(f, (3, 0), (4, 15), (6, 0), (8, 11), (10, 0), (22, 0), (25, 20, fre), (58, 20), (64, 4)), 6, 0.35)]
    T['cabg'] = resorte(K(f, (28, 0), (32, -3.4, fre), (44, -2.4), (48, -5.0), (53, 1.5, ace), (60, -2.5), (66, 2.8)), 4, 0.45)
    me = 0.34 * np.sin(2 * math.pi * f / 78) + K(f, (30, 0), (35, 0.65), (41, -0.55), (47, 0.5), (52, -0.8), (58, 0.5), (66, 1.25), (76, 1.1))
    T['cola'] = np.stack([resorte(me, 4.2 - 0.55 * k, 0.42) for k in range(5)], 1)
    # la mano: se echa para atrás, barre en arco, empuja hacia arriba y rebota; luego se avienta por el que se cae
    px = K(f, (41, 4.0), (48, 3.45), (52, 5.15, ace), (55, 5.95, lin), (58, 6.10, fre), (61, 5.80), (63, 6.1), (68, 8.35, ace), (71, 8.75, fre), (76, 8.55))
    pz = K(f, (41, -2.62), (48, -2.30), (51, -2.25), (54, -1.35, lin), (57, -0.30, fre), (60, -0.62), (63, -1.0), (68, -2.05, ace), (71, -2.50, fre), (76, -2.30))
    an = K(f, (41, -90), (48, -122), (52, -38, ace), (57, 46, fre), (61, 20), (64, -4), (68, -24), (71, -46, fre), (76, -40))
    co = K(f, (41, 0.05), (48, -0.22), (53, 0.30), (57, 0.34), (63, 0.10), (69, 0.12), (76, 0.20))
    M = np.c_[resorte(px, 7, 0.62), resorte(pz, 7, 0.60), resorte(an, 5, 0.42), resorte(co, 5, 0.5)]
    M[:42] = np.c_[4.0 + 0.10 * np.sin(2 * math.pi * f[:42] / 70), np.full(42, -2.62), -90 + 3 * np.sin(2 * math.pi * f[:42] / 70), np.full(42, 0.05)]
    T['mano'] = M
    T['lejos'] = K(f, (46, 0), (50, 2.0), (59, 2.0), (62, 1.2), (69, 2.2))
    # los billetes: [cuánto asoma, cuánto se arruga al empujarlo, ladeo, curva]
    B = np.zeros((76, 3, 4))
    ola = lambda k: 0.10 * np.sin(2 * math.pi * f / 47 + k * 1.9)
    B[:, 0, 0] = K(f, (52, ASOMA[0]), (55, 1.62, lin), (58, 0.0, fre))
    B[:, 1, 0] = K(f, (53, ASOMA[1]), (56, 1.45, lin), (59, 0.0, fre))
    B[:, 2, 0] = K(f, (54, ASOMA[2]), (57, 1.35, lin), (59, 1.60), (64, 2.5, ace), (67, MO.LB - 0.02, ace))
    B[:, 0, 1] = golpes(f, (55, 0.30), largo=1.7)
    B[:, 1, 1] = golpes(f, (56, 0.32), largo=1.7)
    B[:, 2, 1] = golpes(f, (56.5, 0.24), largo=1.8)
    for k, (g0, c) in enumerate(((-5, 53.5), (9, 54.5), (21, 55.5))):
        B[:, k, 2] = resorte(g0 + np.where(f > c, 1, 0) * K(f, (c, 0), (c + 2, 9), (c + 6, 0)) + (K(f, (58, 0), (63, 9), (67, 24)) if k == 2 else 0), 2.6, 0.22)
        B[:, k, 3] = resorte(0.10 + ola(k) + golpes(f, (c, 0.9), largo=2) + (K(f, (58, 0), (62, 0.5), (67, -0.3)) if k == 2 else 0), 3.0, 0.22)
    T['bil'] = B
    T['suelto'] = f >= 67
    T['eriza'] = resorte(K(f, (66, 0), (69, 0.55, fre), (76, 0.45)), 6, 0.5)
    return T


def toma_b():
    """Cae planeando, se viene a la cámara, le queda encima de la cara, y lo cacha."""
    f = np.arange(68)
    T = {}
    T['hx'] = np.full(68, -1.74)
    T['hz'] = resorte(K(f, (0, -0.42), (12, 0.0, fre), (40, 0), (45, -0.10), (50, 0.02), (58, 0), (66, 0.10)), 3.5, 0.4)
    T['lean'] = resorte(K(f, (0, 2), (8, 4), (20, 0), (40, 0), (44, -2), (50, 0)), 3, 0.4)
    T['cab'] = np.c_[resorte(K(f, (0, 0), (9, 7), (22, 0), (40, 0)), 3, 0.5), resorte(K(f, (0, 2), (6, -9), (22, -2), (34, 3), (43, 12), (56, 10), (62, -12)), 3, 0.5), resorte(K(f, (0, 8), (9, 20), (22, 0), (40, 0)), 3, 0.5)]
    T['ojos'] = resorte(K(f, (0, (0.3, 0.9)), (8, (0.95, 0.5)), (16, (0.3, 0.3)), (22, (0, 0)), (34, (0, -0.3)), (41, (0, -0.95)), (56, (0, -0.9)), (62, (0, 0.9))), 7, 0.7)
    T['abre'] = np.where((f >= 46) & (f < 49), 0.12, K(f, (40, 1.0), (50, 1.0), (54, 1.22)))
    T['cejas'] = resorte(K(f, (0, (2, 0.10)), (40, (2, 0.10)), (50, (3, 0.20))), 4, 0.4)
    # las manos: entran por abajo, truena el aplauso, lo estiran y lo suben
    ab = K(f, (34, 1.6), (40, 1.10), (43.5, 0.44, ace), (46, 0.52), (50, 0.49))
    hz = K(f, (34, 0.4), (41, 1.88, fre), (50, 1.98), (57, 1.86), (66, 3.9, ace))
    T['manos'] = np.c_[resorte(ab, 8, 0.6), resorte(hz, 6, 0.6)]
    # el papel suelto: (x, z en el plano del señor, qué tan cerca, giro en la pantalla, cabeceo, vuelta, curva, torcido)
    L = np.array([K(f, (0, -1.10), (8, -0.35, fre), (21, -1.66), (31, -1.72), (38, -2.35), (43, -1.74)),
                  K(f, (0, 3.45), (6, 3.35), (12, 3.62), (21, 3.05), (31, 2.98), (38, 2.55), (43, 2.08)),
                  K(f, (0, 0.028), (6, 0.16), (21, 1.0, lambda p: p ** 1.6 * (1.9 - 0.9 * p)), (30, 1.0), (40, 0.10, lambda p: 1 - (1 - p) ** 2.2), (43, 0.05)),
                  K(f, (0, -26), (8, 34, fre), (15, 10), (21, -3), (31, 2), (37, 26), (43, 0)),
                  K(f, (0, 20), (7, -38), (14, 26), (21, 2), (31, -4), (36, -52), (43, 0)),
                  K(f, (0, 0), (6, 60), (13, 180, lin), (20, 360, fre), (31, 364), (43, 360)),
                  K(f, (0, 0.5), (6, -0.9), (12, 0.8), (18, -0.35), (24, 0.22), (31, -0.15), (36, 1.1), (42, -0.3), (44, 0.9), (48, 0)),
                  K(f, (0, 10), (8, -24), (15, 20), (22, 3), (31, -4), (37, 26), (43, 0))]).T
    for c, (h, z) in enumerate(((4, 0.6), (4, 0.6), (9, 0.9), (4, 0.45), (4, 0.45), (7, 0.8), (4.5, 0.25), (4, 0.3))):
        L[:, c] = resorte(L[:, c], h, z)
    T['vuelo'] = L
    T['prende'] = K(f, (42, 0), (44, 1, lin))  # ya lo trae en las manos
    T['tiembla'] = golpes(f, (44, 1.0), largo=1.5) + np.where(f > 44, np.exp(-(f - 44) / 5.0) * np.cos((f - 44) * 2.1), 0) * 0.5
    # el gato se queda tieso con la mano estirada, y se hace el dormido
    T['aire'] = K(f, (0, 0.15), (40, 0.15), (60, 1))
    T['ojo'] = np.select([f < 45, f < 47], [2, 1], 0)
    T['pupila'] = resorte(K(f, (0, (0.22, -0.16)), (10, (0.26, -0.10)), (22, (0.10, -0.16)), (40, (0.14, -0.20))), 6, 0.7)
    T['orejas'] = np.c_[resorte(K(f, (0, -20), (30, -20), (48, 0)), 5, 0.4), resorte(K(f, (0, 4), (30, 8), (48, 0)), 5, 0.4)]
    T['cabg'] = resorte(K(f, (0, 2.8), (34, 2.0), (46, 0)), 3, 0.5)
    me = K(f, (0, 1.1), (14, 0.9), (30, 0.2), (46, -0.3), (60, 0.2), (68, 0.3))
    T['cola'] = np.stack([resorte(me, 4.2 - 0.55 * k, 0.42) for k in range(5)], 1)
    px, pz = K(f, (0, 8.55), (12, 8.2), (30, 7.2), (42, 4.3), (46, 4.0)), K(f, (0, -2.3), (12, -2.1), (30, -1.5), (42, -2.3), (46, -2.62))
    an, co = K(f, (0, -40), (14, -30), (30, -30), (42, -80), (46, -90)), K(f, (0, 0.2), (30, 0.2), (46, 0.05))
    T['mano'] = np.c_[resorte(px, 4, 0.6), resorte(pz, 4, 0.55), resorte(an, 3.5, 0.45), resorte(co, 4, 0.6)]
    T['lejos'] = K(f, (0, 2.2), (36, 1.0), (46, 0))
    T['eriza'] = resorte(K(f, (0, 0.45), (30, 0.3), (46, 0)), 4, 0.6)
    T['camz'] = resorte(K(f, (0, 0.0), (20, 0.05), (44, -0.06), (58, -0.06), (68, 0.28, ace)), 3, 0.9)
    T['zoom'] = K(f, (0, 1.0), (44, 1.0), (62, 1.07))
    return T


def toma_c():
    """A contraluz."""
    f = np.arange(72)
    T = {}
    T['sube'] = resorte(K(f, (0, -2.6), (11, 0.10, fre), (18, 0), (60, 0.02), (64, 0.16), (71, -4.2, ace)), 4, 0.55)
    T['lado'] = resorte(K(f, (0, 0.25), (12, -0.05), (24, 0.03), (40, -0.03), (60, 0)), 2.4, 0.5) + 0.006 * np.sin(f * 0.9)
    T['giro'] = resorte(K(f, (0, 7), (11, -3.5), (20, 1.0), (60, -0.6), (71, 5)), 3, 0.35) + 0.16 * np.sin(f * 1.1)
    T['curva'] = resorte(K(f, (0, -0.30), (10, 0.16), (18, 0.03), (60, 0.03), (70, 0.35)), 4, 0.3) + 0.008 * np.sin(f * 0.8)
    T['luz'] = resorte(K(f, (6, 0.05), (15, 1.06, fre), (22, 1), (62, 1), (70, 0.2)), 5, 0.6)
    T['zoom'] = K(f, (16, 1.0), (40, 1.72), (62, 1.84))
    T['guino'] = np.select([(f >= 45) & (f < 47), (f >= 47) & (f < 53), (f >= 53) & (f < 55)], [1, 2, 1], 0)
    return T


def toma_d():
    """Ya, ya. Y de paso, con permiso."""
    f = np.arange(108)
    T = {}
    T['hx'] = np.full(108, -1.74)
    T['hz'] = resorte(K(f, (0, -0.24), (70, -0.24), (84, -0.24), (96, -1.1), (104, -2.6, ace)) - golpes(f, (27, 0.14), (35, 0.14), (46, 0.12), largo=1.4), 5, 0.45)
    T['lean'] = resorte(K(f, (0, -1), (52, -1), (57, 3), (64, 0), (92, 0)), 3, 0.35)
    T['cab'] = np.c_[resorte(K(f, (0, -3), (52, -3), (58, 6), (72, 6), (82, 0)), 3, 0.45), resorte(K(f, (0, -15), (10, -15), (14, 8), (19, 8), (23, -15), (26, -6), (52, -4), (60, 6), (88, 12)) + golpes(f, (27, 9), (35, 9), largo=1.6), 4, 0.4), resorte(K(f, (0, -6), (10, -6), (14, 16), (19, 16), (23, -6), (50, -4), (57, 13), (74, 13), (82, 0)), 4, 0.5)]
    T['ojos'] = resorte(K(f, (0, (-0.15, 1.0)), (9, (-0.15, 1.0)), (12, (0.85, -0.2)), (18, (0.85, -0.2)), (21, (-0.15, 1.0)), (44, (0, 0.9)), (50, (0.6, 0.4)), (54, (0.9, 0.3)), (58, (0.35, 0.0)), (61, (0.2, 0.15)), (64, (0.1, 0.9)), (69, (0.9, -0.2)), (77, (0.9, -0.2)), (81, (0, 0)), (90, (0, -0.5))), 8, 0.7)
    T['abre'] = np.where(np.isin(f, (27, 28, 35, 36, 46, 47, 71, 72, 76, 77, 84, 85)), 0.12, K(f, (54, 1), (58, 1.25), (78, 1.2), (86, 0.85)))
    T['cejas'] = resorte(K(f, (0, (-9, 0.02)), (20, (-12, 0.0)), (27, (0, 0.10)), (54, (2, 0.10)), (58, (4, 0.24)), (78, (4, 0.2)), (86, (12, 0.10))), 5, 0.45)
    # su mano con el billete, del lado derecho
    T['manod'] = np.c_[resorte(K(f, (0, 1.36), (52, 1.36), (57, 1.86, fre), (90, 1.70)), 4, 0.5), resorte(K(f, (0, 2.84), (30, 2.84), (42, 2.98), (52, 2.98), (55, 3.06, fre), (60, 3.0), (69, 2.46), (78, 2.40), (90, 1.5)), 5, 0.35)]
    # el gato: dormidísimo
    T['aire'] = 1.35 * np.sin(2 * math.pi * (f - 4) / 46) * K(f, (0, 1), (46, 1), (52, 0.4), (70, 0.6), (80, 1))
    T['ojo'] = np.select([(f >= 47) & (f < 49), (f >= 49) & (f < 67), (f >= 67) & (f < 69)], [1, 2, 1], 0)
    T['pupila'] = resorte(K(f, (46, (0.10, -0.1)), (50, (0.24, -0.12)), (58, (0.16, -0.06))), 7, 0.7)
    T['orejas'] = np.c_[resorte(K(f, (44, 0), (48, -10), (60, -10), (66, 0)), 5, 0.35), resorte(K(f, (44, 0), (47, 16), (58, 16), (64, 0)), 5, 0.35)]
    T['cabg'] = resorte(K(f, (20, 0), (27, 1.2), (31, 0), (35, 1.2), (44, -2), (55, -3.5), (62, 2), (68, 0)), 4, 0.4)
    T['cola'] = np.zeros((108, 5))
    # la cola se asoma por arriba del billete, lo engancha y se lo lleva a la panza. Cada coyuntura llega tantito después
    cuelga = np.stack([MO.angulos(F.eje_cola(tuple(0.30 * np.sin(2 * math.pi * (i - 3 * k) / 56) for k in range(5)))) for i in f])
    asoma, gancho, mete, ya = (np.array(v, float) for v in ((-40, -64, -128, -176, -196, -150), (-64, -78, -122, -160, -104, -22), (-84, -138, -186, -228, -258, -196), (-88, -112, -112, -84, -44, 0)))
    w = lambda *p: np.stack([K(f - 0.7 * k, *p) for k in range(6)], 1)
    a = cuelga + (asoma - cuelga) * w((26, 0), (41, 1))
    a = a + (gancho - a) * w((41, 0), (47, 1, fre))
    a = a + np.array((3, 5, 4, 0, -6, -10)) * w((49, 0), (52, 1), (54, 0))  # aprieta y toma vuelo
    pasea = np.array((-75, -98, -133, -165, -110, -30), float) + np.array((0, -2, -4, -6, -4, 4)) * (np.clip(f - 56, 0, 6) / 6)[:, None]  # se lo pasa por enfrente de los lentes
    a = a + (pasea - a) * w((52, 0), (56.5, 1))
    a = a + (mete - a) * w((61, 0), (65, 1, ace))
    a = a + (ya - a) * w((72, 0), (79, 1))
    a = a + (cuelga - a) * w((77, 0), (91, 1))
    T['colaj'] = np.stack([resorte(a[:, k], 8.5 - 0.6 * k, 0.55) for k in range(6)], 1)
    T['colac'] = K(f, (39, 0), (41, 1), (64.2, 1), (66, 0))  # ya por enfrente del billete
    # ya, ya: dos palmaditas; luego la mano se va resbalando hasta el billete, lo engancha y se lo lleva
    T['toque'] = K(f, (14, 0), (20, 0.55), (23, 0.85), (27, 1.0, ace), (30, 0.82, fre), (32, 0.84), (35, 1.0, ace), (38, 0.86, fre), (42, 0.84), (46, 1.0, ace), (50, 1.0), (57, 0.84), (61, 0.55), (68, 0))  # 0 cuelga, 1 en el sombrero. La tercera es para que no volteé
    T['jala'] = K(f, (52, 0), (57, 0.5, fre), (60.5, 0.6), (65, 1.0, ace))  # de su mano, por enfrente de él, a la panza
    T['traga'] = K(f, (67, 0), (74, 1, sua))  # y para adentro, como boleto
    T['eriza'] = np.zeros(108)
    B = np.zeros((108, 3, 4))
    for k, (c, l, g0) in enumerate(((84, ASOMA[0], -5), (90, ASOMA[1], 9), (97, ASOMA[2], 21))):  # se le vuelven a salir
        B[:, k, 0] = resorte(K(f, (c, 0), (c + 4, l * 1.10, ace), (c + 7, l)), 7, 0.45)
        B[:, k, 2] = resorte(K(f, (c, g0), (c + 4, g0 + 8), (c + 8, g0)), 2.6, 0.2)
        B[:, k, 3] = resorte(0.10 + golpes(f, (c + 4, 1.3), largo=2), 2.6, 0.2)
    T['bil'] = B
    T['camz'] = resorte(K(f, (0, 0.0), (76, 0.0), (100, 0.34)), 1.5, 0.9)
    T['zoom'] = K(f, (0, 1.05), (60, 1.0), (108, 1.10))
    return T


TOMA = {'A': toma_a, 'B': toma_b, 'C': toma_c, 'D': toma_d}


def donde(f):
    """En qué toma cae el cuadro f, y cuál es adentro de ella."""
    for t, n in TOMAS:
        if f < INI[t] + n:
            return t, f - INI[t]


if __name__ == '__main__':
    for t, _ in TOMAS:
        T = TOMA[t]()
        print(t, {k: (v.shape, round(float(np.min(v)), 2), round(float(np.max(v)), 2)) for k, v in T.items()})
    print('total', N, 'cuadros', round(N / 24, 1), 's')

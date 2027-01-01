"""El gato de la tienda, de papel cortado: cada pieza es una hoja abombada, y encima lleva el pelo mechón por mechón,
como si alguien se hubiera echado la noche con unas tijeras. Está dormido sobre los 300 que le faltan a la caja."""
import math
import os

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.geometry import delaunay_2d_cdt
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve

import gato_forma as F
from muneco import en, vacio
from objetos import imagen_mat
from papel import lineal, malla

CREMA = lineal(250, 238, 212)
TONOS = [(35, 13, 34), (50, 21, 48), (69, 30, 64), (92, 43, 84), (122, 62, 106)]


def denso(p, paso, cerrado=True):
    q = np.vstack([p, p[:1]]) if cerrado else np.asarray(p, float)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    t = np.linspace(0, d[-1], max(8, int(d[-1] / paso)), endpoint=not cerrado)
    return np.c_[np.interp(t, d, q[:, 0]), np.interp(t, d, q[:, 1])]


def dentro(p, q):
    a, b = p, np.roll(p, -1, 0)
    s = np.zeros(len(q), bool)
    for i in range(0, len(q), 4000):
        x, z = q[i:i + 4000, 0][:, None], q[i:i + 4000, 1][:, None]
        c = ((a[:, 1] > z) != (b[:, 1] > z)) & (x < (b[:, 0] - a[:, 0]) * (z - a[:, 1]) / (b[:, 1] - a[:, 1] + 1e-12) + a[:, 0])
        s[i:i + 4000] = c.sum(1) % 2 == 1
    return s


class Hoja:
    """Un contorno que se infla como almohadita. `fondo`: qué tan atrás va; `alto`: cuánto sale; `extra`: bultos."""
    def __init__(s, cont, fondo, alto, extra=None, res=0.06):
        s.c = denso(np.asarray(cont, float), 0.05)
        s.res, m = res, 0.7
        s.o = s.c.min(0) - m
        nx, nz = ((s.c.max(0) + m - s.o) / res).astype(int) + 1
        X, Z = np.meshgrid(s.o[0] + np.arange(nx) * res, s.o[1] + np.arange(nz) * res)
        q = np.c_[X.ravel(), Z.ravel()]
        M = dentro(s.c, q).reshape(nz, nx)
        # se infla: es la forma que toma una membrana con aire
        id_ = -np.ones(M.shape, int)
        id_[M] = np.arange(M.sum())
        n = M.sum()
        fi, co, va = [np.arange(n)], [np.arange(n)], [np.full(n, 4.0)]
        for dz, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            v = np.roll(id_, (-dz, -dx), (0, 1))[M]
            k = v >= 0
            fi.append(np.arange(n)[k]); co.append(v[k]); va.append(np.full(k.sum(), -1.0))
        u = np.zeros(M.shape)
        u[M] = spsolve(coo_matrix((np.concatenate(va), (np.concatenate(fi), np.concatenate(co))), (n, n)).tocsc(), np.ones(n))
        h = alto * np.sqrt(np.clip(u / u.max(), 0, 1))
        if extra:
            h = h + (extra(q).reshape(M.shape) * np.clip(u / u.max() * 6, 0, 1))
        s.h = gaussian_filter(h, 0.8)
        s.fondo = fondo if callable(fondo) else (lambda q, f=fondo: np.full(len(q), float(f)))

    def y(s, q):
        p = (np.asarray(q, float) - s.o) / s.res
        return s.fondo(q) - map_coordinates(s.h, [p[:, 1], p[:, 0]], order=1, mode='nearest')

    def a3(s, q, alza=0.0):
        return np.c_[q[:, 0], s.y(q) - alza, q[:, 1]]

    def puntos(s, paso, r, margen=0.10):
        """Raíces repartidas parejo, sin formar cuadrícula."""
        a, b = s.c.min(0), s.c.max(0)
        g = np.array([(x + (k % 2) * paso / 2, z) for k, z in enumerate(np.arange(a[1], b[1], paso * 0.86)) for x in np.arange(a[0], b[0], paso)])
        g = g + r.uniform(-0.30, 0.30, g.shape) * paso
        d = np.min(np.linalg.norm(g[:, None] - s.c[None, ::3], axis=2), axis=1)
        return g[dentro(s.c, g) & (d > margen)]


class Cinta:
    """Un tubo aplastado que sigue un eje: la cola y el brazo. Se puede volver a trazar en cada cuadro."""
    def __init__(s, eje, anchos, fondo, alto):
        s.anchos, s.fondo, s.alto = np.asarray(anchos, float), fondo, alto
        s.L = s.cerca = None
        s.traza(eje)

    def traza(s, eje):
        t = np.vstack([F.tramo(eje, 16), np.array(eje[-1], float)])
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(t, axis=0), axis=1))]
        s.L = s.L or d[-1]
        if d[-1] > s.L * 1.12:
            raise ValueError(f'fuera de modelo: mide {d[-1] / s.L:.2f} veces su largo')
        u = np.linspace(0, d[-1], 140)
        s.T = np.c_[np.interp(u, d, t[:, 0]), np.interp(u, d, t[:, 1])]
        g = gaussian_filter(np.gradient(s.T, axis=0), (3, 0))
        s.D = g / np.linalg.norm(g, axis=1)[:, None]
        s.M = np.c_[-s.D[:, 1], s.D[:, 0]]

    def w(s, u):
        return np.interp(u, np.linspace(0, 1, len(s.anchos)), s.anchos) / 2

    def a3(s, q, alza=0.0):
        u = q[:, 0] / s.L
        i = np.clip(u, 0, 1) * (len(s.T) - 1)
        e = lambda A: np.c_[np.interp(i, np.arange(len(A)), A[:, 0]), np.interp(i, np.arange(len(A)), A[:, 1])]
        p = e(s.T) + e(s.M) * q[:, 1][:, None] + e(s.D) * (np.maximum(u - 1, 0) * s.L)[:, None]
        w = np.maximum(s.w(np.clip(u, 0, 1)), 0.03)
        h = s.alto * w * np.sqrt(np.clip(1 - (q[:, 1] / w) ** 2, 0, 1)) * (u < 1)
        v = np.c_[p[:, 0], s.fondo(p) - h - alza, p[:, 1]]
        if s.cerca is not None:  # pasa enfrente de algo sin verse más grande: se viene derecho a la cámara
            c, k = s.cerca
            v = v + (c - v) * k(p, np.clip(u, 0, 1))[:, None]
        return v

    def puntos(s, paso, r, margen=0.05):
        g = []
        for k, a in enumerate(np.arange(0.06, s.L - 0.1, paso * 0.86)):
            w = s.w(a / s.L) * 0.94
            m = max(2, int(2 * w / paso) + 1)
            g += [(a + r.uniform(-0.3, 0.3) * paso, v + r.uniform(-0.25, 0.25) * paso) for v in np.linspace(-w, w, m) + (k % 2 - 0.5) * paso * 0.4]
        return np.array(g)


def mechones(q, ang, largo, ancho, alza, r, picos=4, filas=6, crece=0.0, baja=0.0):
    """Cada mechón es una tirita con flecos. Da los puntos en el plano de la pieza, cuánto se levantan y sus caras."""
    V, A, C, D, U = [], [], [], [], []
    s = np.linspace(0, 1, filas)
    for i in range(len(q)):
        t = np.array((math.cos(ang[i]), math.sin(ang[i])))
        b = np.array((-t[1], t[0]))
        of = r.uniform(0, 1, 2)
        m = picos
        for j in range(m):
            uj = ((j + 0.5) / m - 0.5) * ancho[i]
            L = largo[i] * r.uniform(0.74, 1.10) * (1 - 0.30 * (2 * uj / ancho[i]) ** 2) + crece
            hw = ancho[i] / m / 2 * 1.14 * np.where(s < 0.32, 1, 1 - ((s - 0.32) / 0.68).clip(0) ** 1.35) + crece * 0.8
            hw[-1] = 0.004 + crece * 0.25
            c = uj * (1 - 0.22 * s ** 2) + r.normal() * 0.10 * largo[i] * s ** 2
            e = q[i] + t * (s * L)[:, None] + b * c[:, None]
            n = len(V) and sum(len(v) for v in V)
            V.append(np.vstack([e - b * hw[:, None], e + b * hw[:, None]]))
            al = 0.015 + alza[i] * s ** 1.6 * r.uniform(0.75, 1.25) - baja
            A.append(np.r_[al, al])
            U.append(V[-1] * 0.11 + of)
            C += [(n + k, n + filas + k, n + filas + k + 1, n + k + 1) for k in range(filas - 1)]
            D += [i] * (filas - 1)
    return np.vstack(V), np.concatenate(A), np.array(C), np.array(D), np.vstack(U), np.repeat(np.arange(len(q)), picos * 2 * filas)


class Grupo:
    """Lo que se arme adentro se mueve junto, desde ese punto."""
    def __init__(s, nombre, piv):
        s.n, s.p = nombre, piv

    def __enter__(s):
        s.a = set(bpy.data.objects)
        return s

    def __exit__(s, *_):
        s.v = vacio(s.n, None, s.p)
        for o in set(bpy.data.objects) - s.a - {s.v}:
            if o.parent is None:
                o.parent = s.v
                o.matrix_parent_inverse = Matrix.Translation(-Vector(s.p))


class Gato:
    def __init__(s, S, G, pos, k, semilla=4, fino=1.0):
        s.S, s.G, s.r = S, G, np.random.default_rng(semilla)
        s.col = S.s.collection
        s.E = vacio('gato', None, pos)
        s.E.scale = (k, k, k)
        s.vivos, s.pelos, s.lejos = [], [], 0.0  # lo que se vuelve a trazar en cada cuadro
        s.fino = fino
        s.mats = [G.pap('i3', (0.05, 0.1, 0.75, 0.6), tono=1.0, arruga=0.35, color=lineal(*c), clara=0.45) for c in TONOS]
        s.piel = G.pap('i3', (0.3, 0.2, 0.9, 0.7), tono=1.0, arruga=0.35, color=lineal(*TONOS[2]), clara=0.86)  # la cara casi sin letra
        s.crema = S.mat('gato-crema', CREMA, rug=0.85, relieve=(9, 0.10))
        s.rosa = S.mat('gato-rosa', lineal(238, 128, 112), rug=0.75, relieve=(9, 0.10))
        with en(s.E) as q:
            s.arma()
        s.todo = q.son

    # ── cómo se hace cada cosa ──
    def obj(s, n, V, C, mats, cual=None, uv=None, liso=True):
        me = bpy.data.meshes.new(n)
        me.from_pydata(np.asarray(V).tolist(), [], [tuple(int(i) for i in c) for c in C])
        for m in mats:
            me.materials.append(m)
        if cual is not None:
            me.polygons.foreach_set('material_index', np.asarray(cual, np.int32))
        me.polygons.foreach_set('use_smooth', [liso] * len(me.polygons))
        if uv is not None:
            lo = np.zeros(len(me.loops), np.int32)
            me.loops.foreach_get('vertex_index', lo)
            me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.asarray(uv, np.float32)[lo].ravel())
        o = bpy.data.objects.new(n, me)
        s.col.objects.link(o)
        return o

    def hoja(s, n, h, mat, paso=0.17, orilla=0.06, atras=0.03, solo=None):
        """La hoja abombada, y atrás su orilla clara, como papel entintado de un solo lado."""
        b = denso(h.c, 0.08)
        g = h.puntos(paso, s.r, 0.07)
        p = np.vstack([b, g])
        v, _, c, *_ = delaunay_2d_cdt([Vector(x) for x in p], [], [list(range(len(b)))], 1, 1e-5)
        v = np.array([tuple(x) for x in v])
        o = s.obj(n, h.a3(v), c, [mat], uv=v * 0.10)
        if orilla:
            d = np.roll(b, -1, 0) - np.roll(b, 1, 0)
            m = np.c_[d[:, 1], -d[:, 0]] / (np.linalg.norm(d, axis=1)[:, None] + 1e-9)
            if np.sum(b[:, 0] * np.roll(b[:, 1], -1) - np.roll(b[:, 0], -1) * b[:, 1]) < 0:
                m = -m
            k = len(b)
            an = orilla * (1 + 0.28 * np.interp(np.arange(k), np.linspace(0, k, 90), s.r.uniform(-1, 1, 90)))[:, None]
            if solo:  # en qué parte de la orilla se ve el corte
                an = an * np.clip(solo(b), 0, 1)[:, None] - 0.03 * (1 - np.clip(solo(b), 0, 1))[:, None]
            V = np.vstack([h.a3(b - m * 0.05, -atras), np.c_[(b + m * an)[:, 0], h.fondo(b) + atras, (b + m * an)[:, 1]]])
            s.obj(n + '-orilla', V, [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], [s.crema])
        return o

    def pelo(s, n, sup, q, ang, largo, ancho, alza, tono, picos=4):
        m = len(q)
        f = lambda v: np.broadcast_to(np.asarray(v, float), (m,)) * s.r.uniform(0.85, 1.18, m)
        la, an, al = f(largo), f(ancho), f(alza)
        est = s.r.bit_generator.state
        V, A, C, D, U, Q = mechones(q, ang, la, an, al, s.r, picos)
        o = s.obj(n, sup.a3(V, A), C, s.mats, np.clip(np.round(tono), 0, 4)[D], U)
        s.pelos.append((o.data, sup, V, A, Q, [(s.r.normal(size=m), s.r.normal(size=(m, 2))) for _ in range(3)], (A / A.max())[:, None] ** 2))

    def cinta(s, n, c, mat, orilla=0.06):
        N, K = 70, 13
        u = np.linspace(0, 1, N) ** 0.92
        for nombre, m, mas, atras in ((n, mat, 0, 0), (n + '-orilla', s.crema, orilla, 0.05)):
            q = np.array([(a * (c.L + mas), v * (max(c.w(a), 0.02) + mas)) for a in u for v in np.linspace(-1, 1, K)])
            al = np.full(len(q), -atras)
            if mas:  # plana, atrás
                f = lambda q, al, c=c: np.c_[c.a3(q)[:, 0], c.fondo(c.a3(q)[:, [0, 2]]) - al, c.a3(q)[:, 2]]
            i = np.arange(N * K).reshape(N, K)
            C = np.dstack([i[1:, :-1], i[1:, 1:], i[:-1, 1:], i[:-1, :-1]]).reshape(-1, 4)
            o = s.obj(nombre, f(q, al) if mas else c.a3(q), C, [m], uv=q * 0.10)
            s.vivos.append((o.data, c, q, al if mas else np.zeros(len(q)), bool(mas)))

    def raya(s, n, sup, eje, grueso, mat, alza=0.03, punta=0.14):
        """Un corte de tijera: gordo en medio y delgado en las puntas, pegado a la pieza."""
        t = np.vstack([F.tramo(eje, 14), np.array(eje[-1], float)])
        w = grueso * np.sin(np.linspace(punta, math.pi - punta, len(t))) ** 0.7 / 2
        d = np.gradient(t, axis=0)
        m = np.c_[-d[:, 1], d[:, 0]] / np.linalg.norm(d, axis=1)[:, None]
        k = len(t)
        V = np.vstack([sup.a3(t - m * w[:, None], alza), sup.a3(t, alza + grueso * 0.22), sup.a3(t + m * w[:, None], alza)])
        C = [(i, i + 1, k + i + 1, k + i) for i in range(k - 1)] + [(k + i, k + i + 1, 2 * k + i + 1, 2 * k + i) for i in range(k - 1)]
        return s.obj(n, V, C, [mat])

    def bigote(s, p, g=0.024):
        cu = bpy.data.curves.new('bigote', 'CURVE')
        cu.dimensions, cu.bevel_depth, cu.bevel_resolution = '3D', g, 2
        sp = cu.splines.new('NURBS')
        sp.points.add(len(p) - 1)
        for i, v in enumerate(p):
            sp.points[i].co = (*v, 1)
            sp.points[i].radius = (1.25, 1.1, 0.8, 0.35)[i] if len(p) == 4 else 1
        sp.use_endpoint_u, sp.order_u = True, 4
        cu.materials.append(s.crema)
        o = bpy.data.objects.new('bigote', cu)
        s.col.objects.link(o)
        return o

    # ── el gato ──
    def arma(s):
        r, rad = s.r, math.radians
        P = {n: c for n, c, _ in F.piezas()}
        raya = lambda v, paso, g: (np.cos(v * 2 * math.pi / paso) > g)  # las rayas del tigre, ciruela sobre ciruela
        D = 0.27 / s.fino
        gp = Grupo('panza', (5.6, 1.75, 0))
        gp.__enter__()
        # el cuerpo: el pelo va por el lomo, de la nuca a la cola
        cu = s.cuerpo = Hoja(P['cuerpo'], 1.75, 1.05)
        s.hoja('cuerpo', cu, s.mats[0])
        q = cu.puntos(D, r)
        q = q[~((q[:, 0] < 3.6) & (q[:, 1] < 2.2))]
        v = q - (5.4, -1.8)
        an = np.arctan2(-v[:, 0], v[:, 1]) + r.normal(0, 0.10, len(q))
        arco = np.arctan2(v[:, 0], v[:, 1]) * 5.2
        t = 1.75 + 0.60 * (q[:, 1] - 2.4) + r.normal(0, 0.45, len(q)) - 2.3 * raya(arco + 0.25 * np.sin(q[:, 1] * 3), 1.30, 0.30)
        s.pelo('cuerpo-pelo', cu, q, an, 0.66, 0.36, 0.13, t)
        gp.__exit__()
        # la cola cuelga
        atras = lambda p: np.interp(p[:, 1], (-4, -0.35, 0.15, 0.9, 2), (-0.22, -0.20, -0.05, 0.75, 1.1))
        co = s.cola = Cinta(F.eje_cola(), F.ANCHO_COLA, atras, 0.95)
        s.cinta('cola', co, s.mats[1])
        q = co.puntos(D * 0.92, r)
        w = co.w(q[:, 0] / co.L)
        an = q[:, 1] / w * 0.42 + r.normal(0, 0.08, len(q))
        t = 2.3 - 0.9 * (q[:, 1] / w) ** 2 + r.normal(0, 0.4, len(q)) - 2.2 * raya(q[:, 0], 1.02, 0.15)
        s.pelo('cola-pelo', co, q, an, 0.58, 0.30, 0.10, t)
        g2 = Grupo('panza2', (5.6, 1.75, 0))
        g2.__enter__()
        # el anca
        ac = s.anca = Hoja(F.anca_fleco(r), 0.42, 0.95)
        s.hoja('anca', ac, s.mats[1], solo=lambda b: (8.05 - b[:, 0]) / 0.5)
        q = ac.puntos(D, r)
        v = q - (7.0, 0.1)
        an = np.arctan2(-v[:, 0], v[:, 1]) + r.normal(0, 0.10, len(q))
        t = 2.5 + 0.5 * (q[:, 1] - 1.9) + r.normal(0, 0.45, len(q)) - 2.2 * raya(np.linalg.norm(v, axis=1) + 0.3 * np.sin(q[:, 0] * 2), 1.20, 0.30)
        s.pelo('anca-pelo', ac, q, an, 0.62, 0.36, 0.13, t)
        # el pie, con sus deditos
        pi = s.pie = Hoja(P['pie'], -0.22, 0.62)
        s.hoja('pie', pi, s.piel)
        q = pi.puntos(D * 0.80, r)
        q = q[q[:, 0] > 5.75]
        s.pelo('pie-pelo', pi, q, np.full(len(q), math.pi) + r.normal(0, 0.12, len(q)) + (q[:, 1] - 0.4) * -0.3, 0.50, 0.26, 0.10, 2.0 + 2.0 * (q[:, 1] - 0.35) + r.normal(0, 0.5, len(q)) - 1.6 * raya(q[:, 0] + 0.3, 1.1, 0.45), 3)
        q = np.c_[r.uniform(7.95, 8.60, 34), r.uniform(-0.02, 1.15, 34)]  # el talón se pierde en el pelo del anca
        s.pelo('talon', pi, q, math.pi * (1.08 + 0.10 * (q[:, 1] - 0.5)) + r.normal(0, 0.12, 34), 0.85, 0.36, 0.20, r.normal(1.3, 0.6, 34))
        for x in (5.06, 5.34):
            s.raya('dedo-p', pi, [(x + 0.14, 0.08), (x - 0.02, 0.36), (x + 0.15, 0.66)], 0.085, s.crema, 0.03)
        g2.__exit__()
        s.panza = (gp.v, g2.v)
        # el brazo cuelga
        frente = lambda p: np.interp(p[:, 1], (-4, -0.35, 0.0, 0.32, 2), (-0.24, -0.22, -0.05, 0.72, 1.0))
        br = s.brazo = Cinta(F.BRAZO['cuelga'], F.ANCHO_BRAZO, frente, 0.85)
        s.cinta('brazo', br, s.mats[2])
        q = br.puntos(D * 0.88, r)
        q = q[q[:, 0] < br.L - 0.62]
        w = br.w(q[:, 0] / br.L)
        s.pelo('brazo-pelo', br, q, q[:, 1] / w * 0.30 + r.normal(0, 0.08, len(q)), 0.48, 0.28, 0.08, 2.5 - 0.8 * (q[:, 1] / w) ** 2 + r.normal(0, 0.4, len(q)) - 2.0 * raya(q[:, 0], 1.0, 0.35), 3)
        s.dedos = []
        for i in range(4):
            v = (i - 1.5) * 0.285
            e = F.elipse(br.L - 0.36 - 0.05 * abs(i - 1.5) ** 2, v, 0.34, 0.165)
            s.dedo(br, e, 0.19, s.mats[3])
        gc = Grupo('cabeza-g', (2.4, 0.1, 0.1))
        gc.__enter__()
        # la cabeza
        bulto = lambda x, z, a, b, h: (lambda q: h * np.exp(-((q[:, 0] - x) / a) ** 2 - ((q[:, 1] - z) / b) ** 2))
        bu = [bulto(1.86, 0.80, 0.42, 0.34, 0.30), bulto(2.64, 0.80, 0.42, 0.34, 0.30), bulto(1.36, 1.66, 0.46, 0.30, 0.13), bulto(3.12, 1.62, 0.46, 0.30, 0.13), bulto(2.25, 0.42, 0.40, 0.22, 0.12), bulto(2.25, 1.35, 0.30, 0.42, 0.10)]
        ca = s.cab = Hoja(F.cabeza_fleco(r), 0.10, 0.98, lambda q: sum(f(q) for f in bu))
        for lado, (e, i, g) in F.orejas().items():
            oe = Hoja(e, 0.02, 0.30)
            go = Grupo('oreja-giro', (g[0], 0.02, g[1]))
            go.__enter__()
            s.hoja('oreja', oe, s.mats[1], orilla=0.085)
            s.hoja('oreja-rosa', Hoja(i, lambda q, oe=oe: oe.y(q) + 0.02, 0.06), s.rosa, 0.12, 0, 0)
            m = np.array(e).mean(0)
            b = denso(oe.c, 0.17)
            d = b - m
            up = np.array(e)[np.argmax(np.array(e)[:, 1])] - m
            s.pelo('oreja-pelo', oe, b - d * 0.34, np.full(len(b), math.atan2(up[1], up[0])) + r.normal(0, 0.15, len(b)), 0.34, 0.20, 0.05, r.normal(1.7, 0.5, len(b)), 3)
            go.__exit__()
            setattr(s, 'oreja_' + lado, go.v)
        s.hoja('cabeza', ca, s.piel, 0.12)
        q = ca.puntos(D * 0.80, r, 0.05)
        v = q - (2.25, 0.95)
        e = np.sqrt((v[:, 0] / 1.62) ** 2 + (v[:, 1] / 1.02) ** 2)
        k = e > 1.06
        q, v, e = q[k], v[k], e[k]
        an = np.arctan2(v[:, 1] * 1.15, v[:, 0]) + r.normal(0, 0.10, len(q))
        t = 2.45 + 0.35 * (q[:, 1] - 1.6) + r.normal(0, 0.42, len(q))
        M = (q[:, 1] > 2.0) & (np.abs(np.abs(q[:, 0] - 2.25) - 0.34) < 0.14) | (q[:, 1] > 2.1) & (np.abs(q[:, 0] - 2.25) < 0.10)
        s.pelo('cabeza-pelo', ca, q, an, 0.22 + 0.16 * (e - 1), 0.23, 0.07, t, 3)
        # las rayas de la frente y los cachetes: tigre, pero de a de veras chiquito
        for e, g in (([(2.25, 2.98), (2.27, 2.62), (2.25, 2.22)], 0.20), ([(1.70, 2.94), (1.76, 2.66), (1.90, 2.34)], 0.17), ([(2.80, 2.92), (2.74, 2.64), (2.60, 2.34)], 0.17),
                     ([(0.26, 1.86), (0.60, 1.80), (0.90, 1.64)], 0.13), ([(0.16, 1.42), (0.50, 1.40), (0.80, 1.32)], 0.13), ([(4.22, 1.84), (3.92, 1.78), (3.66, 1.62)], 0.13), ([(4.30, 1.40), (4.00, 1.38), (3.72, 1.30)], 0.13)):
            s.raya('raya', ca, e, g, s.mats[0], 0.075)
        # la cara
        s.cerrados = [s.raya('parpado', ca, e, 0.125, s.crema, 0.03) for e in F.PARPADOS]
        s.hoja('nariz', Hoja(F.NARIZ, lambda q: ca.y(q) - 0.0, 0.10), s.rosa, 0.06, 0, 0)
        for e in F.BOCA:
            s.raya('boca', ca, e, 0.075, s.crema, 0.02)
        for x in (1.62, 1.80, 1.66, 2.88, 2.70, 2.84):
            i = (1.62, 1.80, 1.66, 2.88, 2.70, 2.84).index(x)
            s.raya('punto', ca, [(x - 0.03, 0.92 - 0.11 * (i % 3)), (x + 0.03, 0.92 - 0.11 * (i % 3))], 0.05, s.crema, 0.02, 0.7)
        s.bigotes = []
        for g in (-1, 1):
            for z, c, l in ((0.94, 0.34, 1.75), (0.82, 0.02, 1.95), (0.70, -0.34, 1.75)):
                a = np.array((2.25 + g * 0.60, z))
                y = ca.y(a[None])[0]
                s.bigotes.append(s.bigote([(a[0], y + 0.02, a[1]), (a[0] + g * l * 0.38, y - 0.42, a[1] + c * 0.5), (a[0] + g * l * 0.72, y - 0.40, a[1] + c * 0.75), (a[0] + g * l, y - 0.20, a[1] + c * 0.55 - 0.10)]))
        # el ojo, por si lo cachan
        s.abiertos = []
        antes = set(bpy.data.objects)
        go = Grupo('ojo-g', (1.40, 0, 1.66))
        go.__enter__()
        oj = Hoja(F.OJO, lambda q: ca.y(q) - 0.01, 0.10)
        s.hoja('ojo', oj, s.S.mat('gato-ojo', lineal(250, 196, 60), rug=0.25), 0.07, 0.05, 0.0)
        s.pupila = s.raya('pupila', oj, [(1.55, 1.22), (1.56, 1.50), (1.54, 1.78)], 0.20, s.S.mat('gato-pupila', lineal(30, 10, 28), rug=0.3), 0.02, 0.5)
        s.raya('parpado-alto', ca, [(0.76, 1.80), (1.38, 1.86), (2.00, 1.68)], 0.15, s.crema, 0.07)
        s.raya('brillo', oj, [(1.26, 1.60), (1.32, 1.62)], 0.09, s.crema, 0.04, 0.7)
        s.abiertos = list(set(bpy.data.objects) - antes)
        go.__exit__()
        s.ojo_g = go.v
        gc.__exit__()
        s.cabeza = gc.v
        # los tres que le faltan a la caja
        s.bill = [s.billete(*b) for b in ((5.42, -5, 1.98), (6.42, 9, 1.86), (7.34, 21, 1.62))]
        s.pon()

    def dedo(s, sup, e, alto, mat):
        """Un dedito sobre una cinta: va y viene con ella."""
        c = e.mean(0)
        N, K = 7, 22
        for nombre, m, mas, baja in (('dedo', mat, 0, 0), ('dedo-orilla', s.crema, 0.045, 0.03)):
            t = np.linspace(0, 2 * math.pi, K, endpoint=False)
            a, b = np.ptp(e[:, 0]) / 2 + mas, np.ptp(e[:, 1]) / 2 + mas
            q = np.vstack([[c]] + [np.c_[c[0] + a * f * np.cos(t), c[1] + b * f * np.sin(t)] for f in np.linspace(0, 1, N)[1:]])
            al = np.r_[alto, np.repeat(alto * np.sqrt(1 - np.linspace(0, 1, N)[1:] ** 2), K)] * (0 if mas else 1) - baja + 0.02
            C = [(0, 1 + i, 1 + (i + 1) % K) for i in range(K)] + [(1 + (j - 1) * K + i, 1 + j * K + i, 1 + j * K + (i + 1) % K, 1 + (j - 1) * K + (i + 1) % K) for j in range(1, N - 1) for i in range(K)]
            o = s.obj(nombre, sup.a3(q, al), C, [m], uv=q * 0.1)
            s.vivos.append((o.data, sup, q, al, False))

    def billete(s, x, g, fuera, L=3.0, w=1.42):
        o = malla('billete', np.zeros((26, 9, 3)), imagen_mat(s.S, 'billete', alfa=False, rug=0.8), s.col)
        return [o, x, g, fuera, L, w]

    def pon_billete(s, b, mete=0.0, aire=0.0):
        o, x, g, fuera, L, w = b
        fuera = fuera * (1 - mete)
        g = math.radians(g + aire)
        l, c = np.meshgrid(np.linspace(0, L, 26), np.linspace(-w / 2, w / 2, 9), indexing='ij')
        e = l - (L - fuera)  # cuánto pasó de la orilla de la repisa
        R = 0.10
        a = np.clip(e / R, 0, math.pi / 2)
        b_ = np.maximum(0, e - R * math.pi / 2)
        y = np.where(e < 0, -e, 0) - 0.10 - R * np.sin(a) - 0.06 * b_ ** 2 + 0.05 * np.cos(c * 2.6) * np.clip(b_, 0, 1) - 0.012 * s.bill.index(b) if hasattr(s, 'bill') else 0 * e
        ba = R * (1 - np.cos(a)) + b_
        X = x + c * math.cos(g) + ba * math.sin(g)
        Z = 0.05 - ba * math.cos(g) + c * math.sin(g) * np.clip(ba * 3, 0, 1)
        o.data.vertices.foreach_set('co', np.dstack([X, y, Z]).astype(np.float32).ravel())
        o.data.update()

    def pon(s, aire=0.0, mece=0.0, ojo=0, brazo=None, lejos=0.0, orejas=(0, 0), mete=(0, 0, 0), eriza=0.0, hierve=0, cab=0.0, pupila=(0.0, 0.0), billetes=True, camara=None, cola=None, lejosc=0.0):
        """`aire` -1 a 1, la respiración; `mece`, la cola; `ojo`, si lo cacharon; `brazo`, su eje; `mete`, cuánto escondió de cada
        billete; `eriza`, los pelos de punta; `hierve` 0-2, cuál de los tres peinados."""
        ojo_ = Vector(camara) if camara is not None else Vector((0, -25, 0))
        c = np.array((ojo_ - s.E.location) / s.E.scale.x)
        s.brazo.cerca = (c, lambda p, u: lejos / abs(c[1]) * np.clip((0.30 - p[:, 1]) / 0.55, 0, 1)) if lejos else None
        s.cola.cerca = (c, lambda p, u: lejosc / abs(c[1]) * np.clip((u - 0.60) / 0.16, 0, 1)) if lejosc else None
        s.cola.traza(F.eje_cola(mece) if cola is None else cola)
        s.brazo.traza(F.BRAZO['cuelga'] if brazo is None else brazo)
        for me, sup, q, al, plana in s.vivos:
            p = sup.a3(q, 0 if plana else al)
            if plana:
                p[:, 1] = sup.fondo(p[:, [0, 2]]) - al
            me.vertices.foreach_set('co', p.astype(np.float32).ravel())
            me.update()
        for me, sup, q, al, Q, peinados, punta in s.pelos:
            a, d = peinados[hierve % 3]
            p = sup.a3(q + d[Q] * punta * 0.022, al * (1 + 0.16 * a[Q]).clip(0.5, 1.6) * (1 + 2.5 * eriza))
            me.vertices.foreach_set('co', p.astype(np.float32).ravel())
            me.update()
        for v in s.panza:
            v.scale = (1 + 0.004 * aire, 1 + 0.05 * aire, 1 + 0.022 * aire)
        s.cabeza.rotation_euler = (0, math.radians(cab - 0.7 * aire), 0)
        s.cabeza.location.z = 0.1 + 0.02 * aire
        for o in s.cerrados[:1]:
            o.hide_render = bool(ojo)
        for o in s.abiertos:
            o.hide_render = not ojo
        s.ojo_g.scale = (1, 1, 0.42 if ojo == 1 and ojo is not True else 1)
        s.pupila.location = (pupila[0], 0, pupila[1])
        s.oreja_izq.rotation_euler = (0, math.radians(orejas[0]), 0)
        s.oreja_der.rotation_euler = (0, math.radians(orejas[1]), 0)
        for b, m in zip(s.bill, mete if billetes else ()):
            s.pon_billete(b, m, aire * 1.2)

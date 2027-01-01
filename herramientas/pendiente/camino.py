"""La cámara que se mueve: de una toma a otra, cuadro por cuadro. Lo que ya está hecho no se repite."""
import math
import os

from mathutils import Vector

suave = lambda p: p * p * (3 - 2 * p)
entra = lambda p: p ** 2.2
sale = lambda p: 1 - (1 - p) ** 2.2
parejo = lambda p: p


def entre(A, B, u):
    """Un punto del camino. La distancia cambia en razón (se siente parejo) y el blanco se acerca con ella."""
    (pa, ha, la), (pb, hb, lb) = A, B
    pa, ha, pb, hb = Vector(pa), Vector(ha), Vector(pb), Vector(hb)
    da, db = (pa - hb).length, (pb - hb).length
    d = math.exp((1 - u) * math.log(da) + u * math.log(db))
    w = (d - db) / (da - db) if abs(da - db) > 1e-6 else 1 - u
    return pb + (pa - pb) * w, hb + (ha - hb) * w, lb + (la - lb) * w


def corre(S, tomas, pide):
    """`tomas`: nombre -> una cámara (foto fija) o (A, B, cuántos, curva). `pide`: cuáles, separadas por comas."""
    for n in pide.split(','):
        t = tomas[n]
        if len(t) == 3:
            if not os.path.exists(os.path.join(S.dir, n + '.png')):
                S.camara(*t)
                S.foto(n)
            continue
        A, B, cuantos, curva = t
        for i in range(cuantos):
            f = f'{n}-{i:02d}'
            if not os.path.exists(os.path.join(S.dir, f + '.png')):
                S.camara(*entre(A, B, curva(i / (cuantos - 1))))
                S.foto(f)

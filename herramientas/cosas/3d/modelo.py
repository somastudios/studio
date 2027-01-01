"""La hoja de modelo: lo que mide cada quien, igual en todas las tomas. El que se pase, truena aquí y no en la pantalla.
Si algo queda lejos, se acerca el cuerpo o se usa otra parte. Nadie se estira."""
import math

import numpy as np

ESTIRA = 1.06   # lo más que puede dar un brazo o una cola de un cuadro a otro
BILLETE = 1.55  # el mismo tamaño en la repisa, en el aire y en la mano
LB, WB = 2.97 * BILLETE, 1.463 * BILLETE  # en medidas del gato

HOMBRO = [(3.05, 1.5), (3.92, 0.74)]
MANO, ANTE = 0.85, 1.80  # de la muñeca a la punta, y de la repisa a la muñeca


def brazo(px, pz, an, comba=0.05):
    """El eje del brazo del gato, desde la punta de la mano. Mide siempre lo mismo: si queda cerca, dobla el codo; si queda lejos, no llega."""
    a = math.radians(an)
    u = np.array((math.cos(a), math.sin(a)))
    m = np.array((px, pz)) - MANO * u
    h = np.array((4.14 + 0.03 * (np.clip(px, 2, 7) - 4), 0.02 + 0.03 * max(0, min(1.5, pz + 1))))
    d = m - h
    l = np.linalg.norm(d) + 1e-6
    tope = ANTE * ESTIRA / (1 + 8 / 3 * comba * comba)  # si va en arco, la punta llega menos lejos
    if l > tope:
        m = h + d / l * tope
        d, l = m - h, tope
    n = np.array((-d[1], d[0])) / l
    dobla = math.sqrt(max(0.0, 3 / 8 * (ANTE / l - 1)))  # el arco que mide ANTE entre dos puntos más juntos
    c = math.copysign(max(abs(comba), min(0.62, dobla)), comba if abs(comba) > 1e-3 else 1)
    return np.array(HOMBRO + [h, (h + m) / 2 + n * c * l, m, m + MANO * u])


RAIZ = [(8.5, 1.45), (9.25, 1.0), (9.60, 0.12)]
TRAMOS = (1.12, 1.056, 0.865, 0.776, 0.718, 0.674)


def angulos(eje):
    d = np.diff(np.asarray(eje, float)[2:9], axis=0)
    return np.degrees(np.unwrap(np.arctan2(d[:, 1], d[:, 0])))


def cola(ang):
    """La cola por coyunturas: seis tramos que siempre miden lo mismo; lo que cambia es hacia dónde apuntan."""
    p = [np.array(RAIZ[-1])]
    for l, a in zip(TRAMOS, np.radians(ang)):
        p.append(p[-1] + l * np.array((math.cos(a), math.sin(a))))
    return np.array(RAIZ[:-1] + p)


def largo(p):
    return float(np.linalg.norm(np.diff(np.asarray(p, float), axis=0), axis=1).sum())

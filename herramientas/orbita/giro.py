"""El satélite que da la vuelta con el dedo: de espaldas, oro; de frente, pantalla.

    python giro.py <ancha|alta> [cuadros] [desde-hasta] [--prueba]

De cada cuadro salen dos imágenes: la foto (con la pantalla apagada) y por dónde se ve el vidrio. En la
página la pantalla se prende con el sistema de verdad, así que con una sola película salen todos.
También deja `planos.json`: las cuatro esquinas del vidrio en cada cuadro."""
import json
import math
import os
import sys
import time

import bpy
from mathutils import Euler, Vector

import satelite as S
import taller as T

a = [x for x in sys.argv[1:] if not x.startswith('--')]
FORMA = a[0]
N = int(a[1]) if len(a) > 1 else 64
DE, A = (int(x) for x in a[2].split('-')) if len(a) > 2 else (0, N)
PRUEBA = '--prueba' in sys.argv
ALTA = FORMA == 'alta'
W, H = (900, 1080) if ALTA else (1280, 840)
D = os.path.join(T.SALIDA, 'giro-' + FORMA)
os.makedirs(D, exist_ok=True)

T.nueva(*((W // 3, H // 3) if PRUEBA else (W, H)), 12 if PRUEBA else 44)
suave = lambda x: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, x)))
frena = lambda x, n: 1 - (1 - max(0, min(1, x))) ** n

g = S.satelite(ALTA, None, nombre='s', numero='14')
bpy.data.materials['pantalla-s'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0
T.sol(rumbo=65, altura=28, fuerza=5.4)
T.camara(0, 0, 10.5, (0.06, 0, 0.10 if ALTA else 0.12), 0.0 or (105 if ALTA else 108))
alas = [o for o in bpy.data.objects if o.name.startswith('panel')]
vidrio = next(o for o in bpy.data.objects if o.name.startswith('vidrio'))
VW, VH = S.ALTA if ALTA else S.ANCHA


def pon(k):
    """k de 0 a 1: entra de espaldas, da la vuelta y se queda casi de frente, meciéndose."""
    e = frena(k / 0.92, 2.0)
    d = max(0, k - 0.72) / 0.28
    yaw = 212 + (-15 - 212) * e + 9 * suave(d)
    g.rotation_euler = [math.radians(x) for x in (17 * (1 - e) + 3.5 - 2 * suave(d), -21 * (1 - e) + 1.5, yaw)]
    # la pantalla ve a -y; girar sobre z hacia la derecha la enseña de lado
    ab = suave((k - 0.10) / 0.46)
    for o in alas:
        sx = -1 if o.parent.location.x < 0 else 1
        o.rotation_euler = (0, 0, math.radians(sx * 26 * ab + sx * 118 * (1 - ab)))
    bpy.context.view_layer.update()


def planos():
    q = [T.px(vidrio.matrix_world @ Vector((x * VW / 2, 0, z * VH / 2))) for x, z in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
    n = (vidrio.matrix_world.to_3x3() @ Vector((0, -1, 0))).normalized()
    f = n.dot((T.CAM.location - vidrio.matrix_world.translation).normalized())
    return [round(c, 5) for p in q for c in p[:2]] + [round(f, 4)]


def mascara(ruta):
    """Blanco donde se ve el vidrio, negro lo demás."""
    s = T.s
    bl, ne = T.foco('m-si', (1, 1, 1), 1), T.foco('m-no', (0, 0, 0), 0)
    ne.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
    bl.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
    antes = {}
    for o in s.objects:
        if o.type == 'MESH':
            antes[o] = list(o.data.materials)
            for i in range(len(o.data.materials)):
                o.data.materials[i] = bl if o is vidrio else ne
    luces = [o for o in s.objects if o.type == 'LIGHT']
    for o in luces:
        o.hide_render = True
    f = s.world.node_tree.nodes['Background'].inputs[1]
    v = (f.default_value, s.view_settings.view_transform, s.view_settings.look, s.cycles.use_denoising, s.cycles.samples, s.cycles.max_bounces)
    f.default_value = 0
    s.view_settings.look = 'None'
    s.view_settings.view_transform = 'Raw'
    s.cycles.use_denoising, s.cycles.max_bounces = False, 0
    T.rinde(ruta, 12)
    f.default_value, s.view_settings.view_transform, _, s.cycles.use_denoising, s.cycles.samples, s.cycles.max_bounces = v
    s.view_settings.look = v[2]
    for o in luces:
        o.hide_render = False
    for o, ms in antes.items():
        for i, m in enumerate(ms):
            o.data.materials[i] = m


if __name__ == '__main__':
    P = []
    for i in range(N):
        pon(i / (N - 1))
        P.append(planos())
    json.dump(dict(w=W, h=H, n=N, planos=P), open(os.path.join(D, 'planos.json'), 'w'))
    pasos = [round(x * (N - 1) / 7) for x in range(8)] if PRUEBA else range(DE, A)
    for i in pasos:
        r = os.path.join(D, f"{'p' if PRUEBA else ''}{i:03d}")
        if not PRUEBA and os.path.exists(r + '-m.png'):
            continue
        t = time.time()
        pon(i / (N - 1))
        T.rinde(r + '.png')
        if P[i][8] > 0.02 or PRUEBA:
            mascara(r + '-m.png')
        else:
            open(r + '-m.png', 'wb').close()
        print(f'{FORMA} {i} {time.time() - t:.1f} s', flush=True)

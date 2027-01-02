"""La tienda cuando le escriben, sin los letreros: esos van en vivo.
picos3d.py <escala> <muestras> <salida> pose,pose,…     con ANCHO=1.7 sale apaisada, para laptop; con PEDAZO=s o t, nomás el señor o nomás el teléfono."""
import json
import math
import os
import sys

R = os.path.dirname(os.path.abspath(__file__)) + os.sep
A = sys.argv[:]
sys.argv = ['gag5.py', 'picos', A[1], A[2], A[3], A[4]]
g5 = {'__name__': 'gag5', '__file__': R + 'gag5.py'}
t = open(R + 'gag5.py').read()
exec(compile(t[:t.index("if os.environ.get('PEDAZO'):  # en movimiento")], R + 'gag5.py', 'exec'), g5)
S, Z, MAN, rad = g5['S'], g5['Z'], g5['MAN'], math.radians
g5['capas']()
ANCHO = float(os.environ.get('ANCHO', 0))
if ANCHO:
    import bpy
    d = S.s.camera.data
    alto = float(os.environ.get('ALTO', 1))  # de todo lo alto del celular, cuánto sale
    S.W = round(S.H * ANCHO)
    S.s.render.resolution_x = round(S.s.render.resolution_y * ANCHO)
    d.sensor_fit, d.sensor_height, d.shift_y = 'VERTICAL', 36 * alto, (1 - alto) / 2 / alto

IZQ, DER = (-1.02, -1.32, 0.95), (1.02, -1.32, 0.95)
X = -0.62
cuerpo = dict(x=X, lentes='ojos', sombrero='cabeza', llaves=0, gestos=('puno', 'puno'), manos=(IZQ, DER), boca='nada')
ALA = ((-1.16, -0.72, 3.98), (1.16, -0.72, 3.98))
MESA = lambda a=1.30, z=-0.34: ((X - a, -1.20, z, 1), (X + a, -1.20, z, 1))
P = {
    # ya te ibas: las llaves en alto, viendo para la puerta
    'va0': dict(lean=-3, cab=(-4, 0, -16), ojos=(-0.9, 0), cejas=(0, 0.13), manos=((-1.50, -1.15, 2.60), DER), swing=18),
    'va1': dict(lean=-3, cab=(-4, 0, -16), ojos=(-0.9, 0), cejas=(0, 0.13), manos=((-1.50, -1.15, 2.60), DER), swing=-4),
    'va2': dict(lean=-3, cab=(-4, 0, -16), ojos=(-0.9, 0), cejas=(0, 0.13), manos=((-1.50, -1.15, 2.60), DER), swing=-19),
    'va3': dict(lean=-3, cab=(-4, 0, -16), ojos=(-0.9, 0), cejas=(0, 0.13), manos=((-1.50, -1.15, 2.60), DER), swing=-4, abre=0.1),
    # 1: volteó
    'a0': dict(cab=(-5, -5, 22), ojos=(1, 0.8), cejas=(9, 0.13), bob=-0.20, swing=6),
    'a1': dict(cab=(-4, -3, 22), ojos=(1, 0.3), cejas=(9, 0.11), bob=-0.24, swing=-6, abre=0.1),
    'a2': dict(cab=(-7, -9, 24), ojos=(1, 1), cejas=(4, 0.21), bob=0.10, sq=1.06, swing=24, abre=1.3, boca='o', sombrero=1),
    # 2: se agarra el sombrero
    'b0': dict(cab=(4, -7, 16), ojos=(0.9, 0.9), cejas=(15, 0.15), bob=-0.95, manos=ALA, nivel=1, llaves=None, boca='o', sgiro=(0, 2, 0)),
    'b1': dict(cab=(-4, -7, -18), ojos=(-0.9, 0.9), cejas=(15, 0.15), bob=-1.00, manos=ALA, nivel=1, llaves=None, boca='o', sgiro=(0, -2, 0)),
    'b2': dict(cab=(0, -10, 8), ojos=(0.2, 1), cejas=(8, 0.22), bob=-0.66, sq=1.05, manos=ALA, nivel=1, llaves=None, boca='o', abre=1.3, sgiro=(-6, 0, 0)),
    # 3: ya nomás de medio cuerpo para arriba, con el sombrero hasta los lentes
    'c0': dict(cab=(6, 3, 14), ojos=(0.8, 1), cejas=(20, 0.12), bob=-1.95, manos=((-1.10, -0.80, 3.80), (1.10, -0.80, 3.80)), nivel=2, llaves=None, sgiro=(5, 3, 0), lentes='chuecos'),
    'c1': dict(cab=(-6, 3, -14), ojos=(-0.8, 1), cejas=(20, 0.12), bob=-2.00, manos=((-1.10, -0.80, 3.80), (1.10, -0.80, 3.80)), nivel=2, llaves=None, sgiro=(5, -3, 0), lentes='chuecos'),
    'c2': dict(cab=(0, -6, 0), ojos=(0, 1), cejas=(10, 0.20), bob=-1.72, sq=1.05, manos=((-1.10, -0.80, 3.80), (1.10, -0.80, 3.80)), nivel=2, llaves=None, sgiro=(0, 0, 0), lentes='chuecos', boca='o', abre=1.3),
    # 4: escondido atrás del mostrador, nomás los ojos
    'd0': dict(cab=(0, -6, 12), ojos=(0.9, 1), cejas=(20, 0.13), bob=-2.66, manos=MESA(), nivel=3, llaves=None, gestos=('abierta', 'abierta')),
    'd1': dict(cab=(0, -6, -12), ojos=(-0.9, 1), cejas=(20, 0.13), bob=-2.70, manos=MESA(), nivel=3, llaves=None, gestos=('abierta', 'abierta')),
    'd2': dict(cab=(0, 0, 0), ojos=(0, 0.5), cejas=(22, 0.08), bob=-3.02, manos=MESA(z=-0.30), nivel=3, llaves=None, gestos=('abierta', 'abierta'), abre=0.1),
    'e1': dict(cab=(0, 3, 10), ojos=(0.75, -0.8), cejas=(-4, 0.16), bob=-2.58, manos=MESA(), nivel=2, llaves=None, gestos=('abierta', 'abierta')),  # ve caer el papelito
    # ahora sí: se acomoda el sombrero y se va
    'f0': dict(cab=(3, 2, 4), ojos=(0.1, 0), cejas=(-6, 0.15), lean=2, manos=((-1.50, -1.15, 2.60), (1.12, -0.95, 3.98)), swing=16, boca='sonrisa'),
    'f1': dict(cab=(3, 2, 4), ojos=(0.1, 0), cejas=(-6, 0.17), lean=2, manos=((-1.50, -1.15, 2.60), (1.12, -0.95, 3.98)), swing=-4, boca='sonrisa'),
    'f3': dict(cab=(3, 2, 4), ojos=(0.1, 0), cejas=(-6, 0.17), lean=2, manos=((-1.50, -1.15, 2.60), (1.12, -0.95, 3.98)), swing=-4, boca='sonrisa', abre=0.1),
    'f2': dict(cab=(-3, 2, -6), ojos=(-0.2, 0), cejas=(-6, 0.16), lean=-2, manos=((-1.50, -1.15, 2.60), (1.12, -0.95, 3.98)), swing=-18, boca='sonrisa'),
}
GATO = {  # lo despierta el silencio: entreabre, voltea para arriba, sigue al papelito y se vuelve a dormir
    'g1': dict(ojo=1, pupila=(0.0, 0.02), orejas=(-6, 13)),
    'g2': dict(ojo=True, pupila=(0.03, 0.13), orejas=(-12, 20)),
    'g3': dict(ojo=True, pupila=(0.05, 0.0), orejas=(-9, 16)),
    'g4': dict(ojo=True, pupila=(0.13, -0.15), orejas=(-4, 9)),
    # habla dormido: nomás mueve las orejas
    'h1': dict(ojo=0, orejas=(-17, 5)),
    'h2': dict(ojo=0, orejas=(-5, 21), cab=-1.5),
    'h3': dict(ojo=0, orejas=(9, -9), cab=1.0),
}
TEL = {'t0': (0, 0), 't1': (-7, 0.20), 't2': (6, 0.12)}
CAJA = {'s': (-2.95, 1.27, -0.35, 5.62), 't': (1.27, 3.90, -0.42, 4.45)}


def pon(n):
    g5['escena'](47)
    MAN[0].rotation_euler, MAN[1].rotation_euler = (0, rad(20.085 % 12 * 30), 0), (0, rad(20.085 % 1 * 360), 0)
    for q, *_ in g5['GLO']:
        for o in q.children:
            o.hide_render = True
    gi, sube = TEL.get(n, (0, 0))
    for v in (g5['TEL'], g5['TEL3']):
        for o in v.son:
            o.hide_render = False
        v.v.rotation_euler, v.v.location.z = (0, rad(gi * (1 if v is g5['TEL'] else 0.5)), 0), sube
    for o in g5['TEL2'].son:
        o.hide_render = True
    for o in g5['BOL']:
        o.hide_render = True
    p = {**cuerpo, **P.get(n, P['va0'])}
    if p['sombrero'] == 1:  # del susto se le despega
        p['sombrero'] = 'cabeza'
        Z.pon(**p)
        p['sombrero'] = tuple(Z.S.matrix_world.translation + g5['Vector']((0.05, 0, 0.34)))
        p['sgiro'] = (-14, 8, 0)
    Z.pon(**p)
    if n in GATO or n == 'noche':
        g5['GATO'].pon(**GATO.get(n, GATO['g3']))
    if n in GATO:
        Z.pon(**{**cuerpo, **P['d0']})
    if n == 'noche':
        noche()


def noche():
    """Ya se fue: apagó el foco. Nomás queda la veladora, el celular y lo que entra de la calle."""
    import bpy
    Z.ve(False)
    c = g5['lineal']
    for l in S.s.objects:
        if l.type == 'LIGHT':
            l.data.energy *= {'foquito': 0.0, 'pasillo': 0.055, 'frente-luz': 0.10, 'contra': 0.05, 'contra2': 0.05, 'gato-c': 0.25, 'cobija-l': 0.05}.get(l.name.split('.')[0], 0.05)
            l.data.color = c(120, 130, 220)
    for m in bpy.data.materials:  # el vidrio del foco y su pantalla por dentro, apagados
        if m.name.split('.')[0] in ('bulbo', 'adentro'):
            for q in m.node_tree.nodes:
                if q.type == 'EMISSION':
                    q.inputs['Strength'].default_value = 0.05
                if q.type == 'BSDF_PRINCIPLED':
                    q.inputs['Emission Strength'].default_value = 0.05
    w = S.s.world.node_tree.nodes['Background']
    w.inputs[1].default_value *= 0.16
    w.inputs[0].default_value = (*c(90, 90, 190), 1)
    for x, z, y, e, t, k in ((3.06, 5.35, 2.1, 46, 0.12, (255, 160, 70)), (2.66, 1.55, -2.7, 30, 0.5, (190, 205, 255))):
        d = bpy.data.lights.new('solita', 'POINT')
        d.energy, d.color, d.shadow_soft_size = e, c(*k), t
        o = bpy.data.objects.new('solita', d)
        o.location = (x, y, z)
        S.s.collection.objects.link(o)


if __name__ == '__main__':
    pe = os.environ.get('PEDAZO')
    for n in A[4].split(','):
        r = os.path.join(S.dir, f'{A[3]}-{n}.exr')
        if os.environ.get('SIGUE') and os.path.exists(r):
            continue
        pon(n)
        re = g5['region']([CAJA[pe]], 0) if pe in CAJA else None
        if pe == 'g':  # la cabeza del gato, en medidas de la foto del celular
            e = S.H / 2337
            re = [round(((S.W / e - 1080) / 2 + v) * e) if i % 2 == 0 else round(v * e) for i, v in enumerate((-60, 640, 250, 880))]
        if re:
            json.dump(dict(r=re, W=S.W, H=S.H), open(os.path.join(S.dir, f'{A[3]}-{pe}.json'), 'w'))
        S._render(r, g5['MU'], re)
    print('listas', flush=True)

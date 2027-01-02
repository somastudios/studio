"""El retrato del gato, para su caja de texto: la pura cabeza, en cinco caras. cara3d.py <escala> <muestras>"""
import os
import sys

R = os.path.dirname(os.path.abspath(__file__)) + os.sep
os.environ['SOMA_3D'] = R + 'cara'
os.environ.setdefault('PELOS', '300')
sys.path.insert(0, R)
ESC, MU = sys.argv[1], int(sys.argv[2])
sys.argv = ['gag5.py', 'cara', ESC, str(MU), 'x', '0']
src = open(R + 'gag5.py').read()
g = {'__name__': '__main__', '__file__': R + 'gag5.py'}
exec(compile(src[:src.index("if os.environ.get('PEDAZO'):")], R + 'gag5.py', 'exec'), g)
S, bpy = g['S'], g['bpy']
g['capas']()
g['corto'](0)
CABEZA = ('cabeza', 'oreja', 'ojo', 'pupila', 'bigote', 'nariz', 'boca', 'parpado', 'trufa', 'iris', 'frente', 'raya', 'cachete', 'brillo', 'hocico', 'punto', 'ceja')
todo = set(g['GATO'].todo)
cab = set()
def baja(o):
    for h in o.children:
        cab.add(h); baja(h)
baja(g['GATO'].cabeza)
fuera = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE', 'CURVES') and (o not in cab or o.name.startswith(('cabeza-orilla', 'oreja-orilla')))]  # la orilla de papel se la pone cara2d
nombres = sorted({o.name.split('.')[0] for o in cab})
print('cabeza:', nombres, flush=True)
S.s.cycles.use_denoising = True
CARAS = {
    'ojo': dict(ojo=True, pupila=(0.0, 0.0), orejas=(-4, 8), cab=-5),
    'lado': dict(ojo=True, pupila=(0.11, 0.09), orejas=(-9, 15), cab=-2),
    'abajo': dict(ojo=True, pupila=(0.12, -0.11), orejas=(-2, 10), cab=-7),
    'medio': dict(ojo=1, pupila=(0.0, 0.0), orejas=(-2, 4), cab=-5),
    'duerme': dict(ojo=0, orejas=(3, -2), cab=-8),
    'oreja': dict(ojo=True, pupila=(0.0, 0.0), orejas=(-24, 18), cab=-5),
}
for n in (os.environ.get('CUAL') or ','.join(CARAS)).split(','):
    g['GATO'].pon(**CARAS[n])
    for o in fuera:
        o.hide_render = True
    re = [0, round(S.H * 0.18), round(S.W * 0.72), round(S.H * 0.80)]
    S._render(os.path.join(S.dir, f'cara-{n}.exr'), MU, re)
    print(n, flush=True)

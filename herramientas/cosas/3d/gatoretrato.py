"""El gato para el reverso y para la marca de agua: forma, luz y color. Sale de la misma tienda. gatoretrato.py"""
import os
import sys

R = os.path.dirname(os.path.abspath(__file__)) + os.sep
os.environ['SOMA_3D'] = R + 'grabado'
os.environ.setdefault('PELOS', '300')
sys.path.insert(0, R)
ARG = sys.argv[:]
sys.argv = ['gag5.py', 'gato', '1.5', '20', 'x', '0']
src = open(R + 'gag5.py').read()
g = {'__name__': '__main__', '__file__': R + 'gag5.py'}
exec(compile(src[:src.index("if os.environ.get('PEDAZO'):")], R + 'gag5.py', 'exec'), g)
S, bpy = g['S'], g['bpy']
g['capas']()
vl = S.s.view_layers[0]
vl.use_pass_position = True
i = S.s.render.image_settings
i.color_depth, i.exr_codec = '32', 'ZIP'
for n, f in (('dormido', 0), ('pillo', 50)):
    g['corto'](f)
    for o in bpy.data.objects:
        if not o.name.startswith('bigotes') and o.pass_index not in (8, 9) and o.type in ('MESH', 'CURVE', 'CURVES'):
            o.hide_render = True
    S.s.cycles.use_denoising = True
    S._render(os.path.join(S.dir, f'gato-{n}.exr'), 14, [0, round(S.H * 0.30), S.W, round(S.H * 0.93)])
print('gato listo')

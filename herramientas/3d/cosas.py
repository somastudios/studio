"""La utilería: objetos que se usan en varios sets, cada uno hecho con código. `utileria(S, r)` los deja listos para
ese set y devuelve cómo ponerlos: `c.campana(x, y)`, `c.taza(x, y)`…  Una unidad son 10 cm."""
import math
import os
from types import SimpleNamespace

import bpy
from mathutils import Vector


def utileria(S, r):
    # ── Materiales ──
    negro = S.mat('plastico', (0.020, 0.020, 0.024), rug=0.40, relieve=(60, 0.05))
    brillante = S.mat('tapa', (0.012, 0.012, 0.015), rug=0.14)
    acero = S.mat('acero', (0.78, 0.78, 0.79), metal=1, rug=0.19)
    cepillado = S.mat('cepillado', (0.70, 0.70, 0.71), metal=1, rug=0.34, relieve=(9, 0.05, (0.3, 22, 1)))
    laton = S.mat('laton', (0.90, 0.62, 0.25), metal=1, rug=0.16, relieve=(2.2, 0.012))
    loza = S.mat('loza', (0.86, 0.85, 0.82), rug=0.15, Coat_Weight=0.6)
    hueco = S.mat('hueco', (0.004, 0.004, 0.004), rug=1)


    def piel(m):
        """Atajos para darle a un material lo que tiene de cerca: poros, manchas, vetas. Todo sale de la forma misma."""
        nt = m.node_tree; N, L, b = nt.nodes.new, nt.links.new, nt.nodes['Principled BSDF']
        co = N('ShaderNodeTexCoord').outputs['Object']
        q = SimpleNamespace(n=None, m=m)
        def mapa(est):
            if est == 1: return co
            mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = est; L(co, mp.inputs['Vector']); return mp.outputs['Vector']
        def ruido(esc, det=4, asp=0.5, est=1):
            n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Roughness'].default_value = esc, det, asp; L(mapa(est), n.inputs['Vector']); return n.outputs[0]
        def celdas(esc, est=1):
            n = N('ShaderNodeTexVoronoi'); n.inputs['Scale'].default_value = esc; L(mapa(est), n.inputs['Vector']); return n.outputs['Distance']
        def rampa(x, *ps):
            n = N('ShaderNodeValToRGB'); e = n.color_ramp.elements
            e[0].position, e[1].position = ps[0][0], ps[-1][0]
            for p, _ in ps[1:-1]: e.new(p)
            for k, (_, v) in zip(e, ps): k.color = (*(v if isinstance(v, tuple) else (v, v, v)), 1)
            L(x, n.inputs['Fac']); return n.outputs['Color']
        def por(a, b_, modo='MULTIPLY'):
            n = N('ShaderNodeMath'); n.operation = modo; L(a, n.inputs[0])
            if hasattr(b_, 'links'): L(b_, n.inputs[1])
            else: n.inputs[1].default_value = b_
            return n.outputs[0]
        def relieve(x, fuerza, hondo=0.02):
            n = N('ShaderNodeBump'); n.inputs['Strength'].default_value, n.inputs['Distance'].default_value = fuerza, hondo; L(x, n.inputs['Height'])
            if q.n: L(q.n, n.inputs['Normal'])
            q.n = n.outputs['Normal']; L(q.n, b.inputs['Normal'])
        def imagen(ruta, datos=False):
            n = N('ShaderNodeTexImage'); n.image = bpy.data.images.load(ruta)
            if datos: n.image.colorspace_settings.name = 'Non-Color'
            return n.outputs['Color']
        q.ruido, q.celdas, q.rampa, q.por, q.relieve, q.imagen = ruido, celdas, rampa, por, relieve, imagen
        q.color, q.brillo = (lambda x: L(x, b.inputs['Base Color'])), (lambda x: L(x, b.inputs['Roughness']))
        return q

    def curva(ps, n=8):
        """Los mismos puntos, unidos con una curva y no con rectas: así no se le notan las esquinas al torno."""
        sale = []
        for i in range(len(ps) - 1):
            a, b, c_, d = ps[max(0, i - 1)], ps[i], ps[i + 1], ps[min(len(ps) - 1, i + 2)]
            for j in range(n):
                t = j / n
                sale.append(tuple(0.5 * (2 * b[k] + (c_[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c_[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c_[k] + d[k]) * t ** 3) for k in (0, 1)))
        return [(max(0.0001, x), z) for x, z in sale + [ps[-1]]]

    def chueco(o, fuerza, tam):
        """Que no salga perfecto, como lo hecho a mano."""
        t = bpy.data.textures.new('chueco', 'CLOUDS'); t.noise_scale = tam
        m = o.modifiers.new('chueco', 'DISPLACE'); m.texture, m.strength, m.mid_level, m.texture_coords = t, fuerza, 0.5, 'GLOBAL'
        return o

    def bola(nombre, fn, mat, n=72, m=48, pos=(0, 0, 0), giro=(0, 0, 0)):
        """Una bola deforme: `fn(t, a)` da (radio, altura) con `t` de polo a polo y `a` alrededor."""
        v = []
        for j in range(m + 1):
            for i in range(n):
                a = 2 * math.pi * i / n; q, h = fn(math.pi * j / m, a); v.append((q * math.cos(a), q * math.sin(a), h))
        me = bpy.data.meshes.new(nombre); me.from_pydata(v, [], [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(m) for i in range(n)])
        for p in me.polygons: p.use_smooth = True
        return S._pon(nombre, me, mat, pos, giro)


    # ── Formas que faltan en el taller ──
    def recorte(nombre, puntos, grueso, mat, pos, giro=(0, 0, 0), bisel=0.02, hoyos=()):
        """Una figura plana con grueso, como cortada de una lámina. `hoyos`: contornos que se le quitan."""
        c = bpy.data.curves.new(nombre, 'CURVE')
        c.dimensions, c.fill_mode = '2D', 'BOTH'
        c.extrude, c.bevel_depth, c.bevel_resolution = max(0.001, grueso / 2 - bisel), bisel, 3
        for ps in (puntos, *hoyos):
            s = c.splines.new('POLY')
            s.points.add(len(ps) - 1)
            for p, (x, y) in zip(s.points, ps):
                p.co = (x, y, 0, 1)
            s.use_cyclic_u = True
        return S._pon(nombre, c, mat, pos, giro)


    def alambre(nombre, puntos, radio, mat, pos=(0, 0, 0), giro=(0, 0, 0), cierra=False, radios=None):
        """Un tubo que pasa por los puntos."""
        c = bpy.data.curves.new(nombre, 'CURVE')
        c.dimensions = '3D'
        c.bevel_depth, c.bevel_resolution, c.resolution_u, c.use_fill_caps = radio, 6, 24, True
        s = c.splines.new('NURBS')
        s.points.add(len(puntos) - 1)
        for i, (p, q) in enumerate(zip(s.points, puntos)):
            p.co = (*q, 1)
            p.radius = radios[i] if radios else 1
        s.use_cyclic_u, s.use_endpoint_u, s.order_u = cierra, not cierra, 4
        return S._pon(nombre, c, mat, pos, giro)


    def arco(cx, cy, rx, ry, a0, a1, n=16):
        return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


    grupos = {}  # lo que se ha puesto, por nombre: con esto se anima

    def junta(nombre, piezas, pos, giro):
        """Amarra varias piezas para moverlas como una."""
        o = bpy.data.objects.new(nombre, None)
        S.s.collection.objects.link(o)
        grupos.setdefault(nombre, []).append(o)
        for p in piezas:
            p.parent = o
        o.location, o.rotation_euler = pos, [math.radians(g) for g in giro]
        return o


    def mundo(o, *ps):
        """Dónde quedaron en el mundo esos puntos de un objeto."""
        bpy.context.view_layer.update()
        return [tuple(o.matrix_world @ Vector(p)) for p in ps]


    # ── La campana ──
    def campana(x, y, k=1):
        domo = [(1.16, 0.40), (1.19, 0.43), (1.17, 0.47), (1.13, 0.50)] + [(1.10 * math.cos(a), 0.52 + 0.84 * math.sin(a)) for a in [math.pi / 2 * i / 18 for i in range(1, 18)]] + [(0.10, 1.362), (0.0001, 1.365)]
        ps = [S.torno('campana', domo, laton), S.cilindro('camp-base', 1.02, 0.17, (0, 0, 0), S.mat('base', (0.02, 0.02, 0.02), rug=0.3), bisel=0.05), S.cilindro('camp-cuello', 0.42, 0.34, (0, 0, 0.15), cepillado, bisel=0.05),
              S.torno('perilla', [(0.0001, 1.34), (0.10, 1.34), (0.10, 1.50), (0.22, 1.53), (0.245, 1.58), (0.22, 1.64), (0.12, 1.67), (0.0001, 1.675)], cepillado)]
        o = junta('g-campana', ps, (x, y, 0), (0, 0, 0)); o.scale = (k, k, k)

    # ── Limones, y uno partido ──
    cascara = S.mat('limon', (0.11, 0.30, 0.022), rug=0.34, Subsurface_Weight=0.12, Subsurface_Scale=0.05, Coat_Weight=0.25, Coat_Roughness=0.22)
    _p = piel(cascara)
    _p.color(_p.rampa(_p.ruido(2.6, 5, 0.6), (0.30, (0.040, 0.150, 0.012)), (0.52, (0.095, 0.255, 0.020)), (0.74, (0.30, 0.40, 0.035))))
    _p.relieve(_p.rampa(_p.celdas(21), (0.04, 0.0), (0.42, 1.0)), 0.34, 0.012)
    _p.relieve(_p.ruido(7, 3), 0.10, 0.03)
    def limon(x, y, giro, k=1.25, z=None):
        """`giro`: el tallito apunta hacia arriba; se acuesta con el primer número."""
        f = r.uniform(0, 6.28)
        def fn(t, a):
            q = 0.42 * math.sin(t) * (1 + 0.014 * math.cos(3 * a + f) + 0.011 * math.cos(5 * a + 2 * f) * math.sin(t))
            return q, 0.452 * math.cos(t) - 0.060 * math.exp(-((math.pi - t) / 0.19) ** 2) - 0.022 * math.exp(-(t / 0.20) ** 2)
        tallo = S.mat('tallito', (0.24, 0.22, 0.085), rug=0.75)
        ps = [bola('limon', fn, cascara, 80, 60), S.torno('tallito', [(0.0001, 0.424), (0.050, 0.424), (0.056, 0.436), (0.040, 0.446), (0.022, 0.440), (0.0001, 0.438)], tallo, pasos=10)]
        o = junta('g-limon', ps, (x, y, z if z is not None else 0.42 * k), giro); o.scale = (k, k, k)
    def medio(x, y, giro, k=1.3):
        """Recién partido: gajos disparejos, sus hebras, la piel blanca y el jugo."""
        import numpy as np
        from PIL import Image
        f, g_ = os.path.join(S.dir, 'gajo.png'), os.path.join(S.dir, 'gajo-r.png')
        N, g = 1100, np.random.default_rng(11)
        yy, xx = np.mgrid[0:N, 0:N].astype('f4'); xx, yy = (xx - N / 2) / (N / 2), (yy - N / 2) / (N / 2)
        ro, an = np.hypot(xx, yy), np.arctan2(yy, xx)
        def tela(u, v, semilla):  # ruido suave en cualquier par de coordenadas
            t = np.random.default_rng(semilla).random((64, 512)); a, b = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = u - a, v - b
            fu, fv = fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv)
            q = lambda i, j: t[i % 64, j % 512]
            return (q(a, b) * (1 - fu) + q(a + 1, b) * fu) * (1 - fv) + (q(a, b + 1) * (1 - fu) + q(a + 1, b + 1) * fu) * fv
        # dónde cae cada pared entre gajos
        n = 10; cortes = np.sort((np.arange(n) + g.uniform(-0.16, 0.16, n)) / n * 2 * math.pi)
        giro_ = an + math.pi + 0.05 * np.sin(5 * ro + 1.3)
        d = np.min([np.abs((giro_ - k_ + math.pi) % (2 * math.pi) - math.pi) for k_ in cortes], axis=0) * ro  # qué tan lejos está la pared más cercana
        orilla = 0.845 + 0.012 * np.sin(4 * an) + 0.008 * np.sin(9 * an + 1)
        dentro = np.clip((d - 0.010) / 0.022, 0, 1) * np.clip((orilla - ro) / 0.022, 0, 1) * np.clip((ro - 0.085) / 0.05, 0, 1)
        redondo = np.clip(d / 0.085, 0, 1) ** 0.5 * np.clip((orilla - ro) / 0.10, 0, 1) ** 0.5
        hebra = tela(ro * 7 + 3 * tela(an * 9 + 40, ro * 3, 5), (an + math.pi) * 27, 3); fina = tela(ro * 16, (an + math.pi) * 62, 8)
        hh = np.clip(0.62 * hebra + 0.38 * fina, 0, 1)
        claro, hondo_, piel_, verde = (np.array(q_, 'f4') for q_ in ((214, 228, 128), (150, 186, 52), (238, 240, 206), (58, 104, 22)))
        pulpa_ = hondo_ + (claro - hondo_) * np.clip((hh - 0.22) * 1.7, 0, 1)[..., None]
        col = piel_ + (pulpa_ - piel_) * dentro[..., None]
        col = col + (verde - col) * np.clip((ro - 0.952) / 0.020, 0, 1)[..., None]
        Image.fromarray(np.clip(col, 0, 255).astype('u1')).save(f)
        alto_ = np.clip(0.55 * dentro * redondo + 0.42 * dentro * hh + 0.10 * (1 - dentro), 0, 1)
        Image.fromarray((alto_ * 255).astype('u1')).save(g_)
        pulpa = S.mat('pulpa', (1, 1, 1), rug=0.20, Subsurface_Weight=0.45, Subsurface_Scale=0.07, Coat_Weight=1.0, Coat_Roughness=0.05)
        p = piel(pulpa); p.color(p.imagen(f)); p.relieve(p.imagen(g_, True), 0.55, 0.035)
        m = curva([(0.0001, -0.512), (0.045, -0.500), (0.10, -0.452), (0.24, -0.366), (0.36, -0.215), (0.412, -0.080), (0.415, 0.0)], 8)
        me = bpy.data.meshes.new('cara'); nn = 80
        v = [(0.415 * math.cos(2 * math.pi * i / nn), 0.415 * math.sin(2 * math.pi * i / nn), 0.0) for i in range(nn)]
        me.from_pydata(v, [], [tuple(range(nn))]); uv = me.uv_layers.new()
        for li, vi in zip(me.polygons[0].loop_indices, me.polygons[0].vertices): uv.data[li].uv = (0.5 + v[vi][0] / 0.832, 0.5 + v[vi][1] / 0.832)
        o = junta('g-medio', [S.torno('mitad', m, cascara, pasos=80), S._pon('cara', me, pulpa)], (x, y, 0.40 * k), giro); o.scale = (k, k, k)

    # ── Tijeras de barbero ──
    def tijeras(x, y, giro, k=1):
        ps = []
        for l in (1, -1):
            hoja = [(-0.10, -0.12), (0.13, -0.10), (0.10, 1.0), (0.015, 2.75), (-0.02, 2.75), (-0.13, 1.0)]
            hoja = [(q[0] * l, q[1]) for q in hoja]
            a = recorte('filo', hoja, 0.075, acero, (0, 0, 0.05 * l), (0, 0, 9 * l), bisel=0.022)
            t = math.radians(9 * l)
            cx, cy = -0.52 * l * math.cos(t) + 1.62 * math.sin(t), -0.52 * l * math.sin(t) - 1.62 * math.cos(t)
            b = alambre('mango', [(0.0, 0.05, 0.05 * l), (-0.06 * l, -0.4, 0.04 * l), (-0.22 * l, -0.85, 0.02 * l), (-0.30 * l, -1.18, 0)], 0.085, acero, giro=(0, 0, 9 * l))
            aro = alambre('aro', [(cx + 0.30 * math.cos(q), cy + 0.40 * math.sin(q), 0) for q in [2 * math.pi * i / 12 for i in range(12)]], 0.085, acero, cierra=True)
            ps += [a, b, aro]
        ps.append(S.cilindro('eje', 0.13, 0.16, (0, 0.12, -0.05), laton, bisel=0.03))
        o = junta('g-tijeras', ps, (x, y, 0.12 * k), giro); o.scale = (k, k, k)

    def peine(x, y, giro, k=1):
        m = S.mat('carey', (0.012, 0.010, 0.010), rug=0.16, Coat_Weight=0.5)
        ps = [S.caja('lomo', (3.0, 0.26, 0.11), (0, 0.32, 0), m, radio=0.05)]
        for i in range(38):
            ps.append(S.caja('d', (0.034 if i > 18 else 0.05, 0.62, 0.075), (-1.42 + i * 0.0765, -0.06, 0), m, radio=0.012, pasos=2))
        o = junta('g-peine', ps, (x, y, 0.07), giro); o.scale = (k, k, k)

    # ── La mancuerna, y el globo amarrado a ella ──
    def mancuerna(x, y, giro, k=1):
        hule = S.mat('hule', (0.86, 0.10, 0.012), rug=0.42, relieve=(40, 0.04))
        ps = []
        for l in (1, -1):
            hexa = [(0.78 * math.cos(math.radians(60 * i + 30)), 0.78 * math.sin(math.radians(60 * i + 30))) for i in range(6)]
            ps.append(recorte('disco', hexa, 0.95, hule, (1.28 * l, 0, 0), (0, 90, 0), bisel=0.13))
            ps.append(S.cilindro('tapa', 0.36, 0.07, (1.28 * l + (0.45 if l > 0 else -0.52), 0, 0), cepillado, bisel=0.02, giro=(0, 90, 0)))
        ps.append(S.cilindro('barra', 0.175, 1.9, (-0.95, 0, 0), S.mat('moleteado', (0.72, 0.72, 0.73), metal=1, rug=0.26, relieve=(95, 0.35)), bisel=0.02, giro=(0, 90, 0)))
        o = junta('g-mancuerna', ps, (x, y, 0.675 * k), giro); o.scale = (k, k, k)

    def globo(x, y, z, hasta, color=(0.95, 0.16, 0.30), k=1):
        latex = S.mat('latex', color, rug=0.10, Subsurface_Weight=0.25, Subsurface_Scale=0.5, Coat_Weight=0.8, Coat_Roughness=0.03)
        p = [(0.0001, -1.42), (0.05, -1.41), (0.10, -1.36)] + [(1.22 * math.sin(a) * (1 - 0.10 * (1 + math.cos(a))), -1.32 * math.cos(a) + (0.05 if a > 1.6 else 0)) for a in [math.pi * j / 34 for j in range(2, 34)]] + [(0.0001, 1.37)]
        ps = [S.torno('globo', p, latex, pasos=96), S.torno('nudo', [(0.0001, -1.62), (0.16, -1.60), (0.10, -1.50), (0.05, -1.42), (0.05, -1.38)], latex, pasos=32)]
        o = junta('g-globo', ps, (x, y, z), (4, -6, 0)); o.scale = (k, k, k)
        a, b = Vector((x - 0.12, y, z - 1.55 * k)), Vector(hasta)
        alambre('hilo', [tuple(a.lerp(b, t) + Vector((0.28 * math.sin(t * 5.2), 0.1 * math.sin(t * 4), 0))) for t in [i / 9 for i in range(10)]], 0.014, S.mat('hilo', (0.85, 0.84, 0.80), rug=0.8))

    # ── La taza ──
    def taza(x, y, k=1):
        cafe = S.mat('cafe', (0.045, 0.016, 0.006), rug=0.06)
        ps = [S.torno('plato', [(0.0001, 0.02), (0.6, 0.02), (0.72, 0.05), (1.32, 0.19), (1.36, 0.225), (1.31, 0.235), (0.72, 0.11), (0.0001, 0.10)], loza),
              S.torno('taza', [(0.0001, 0.12), (0.42, 0.12), (0.47, 0.16), (0.62, 0.36), (0.80, 0.74), (0.86, 1.08), (0.875, 1.115), (0.855, 1.13), (0.83, 1.10), (0.77, 0.76), (0.58, 0.40), (0.0001, 0.30)], loza),
              S.torno('cafe', [(0.0001, 0.985), (0.815, 0.985)], cafe),
              alambre('asa', [(0.76, 0, 0.92), (1.02, 0, 1.0), (1.26, 0, 0.86), (1.22, 0, 0.60), (0.98, 0, 0.46), (0.66, 0, 0.44)], 0.068, loza)]
        o = junta('g-taza', ps, (x, y, 0), (0, 0, -38)); o.scale = (k, k, k)

    # ── Los lentes ──
    def lentes(x, y, giro, k=1):
        pasta = S.mat('pasta', (0.014, 0.012, 0.012), rug=0.13, Coat_Weight=0.6)
        mica = S.vidrio('mica', (0.97, 0.99, 1.0), ior=1.15)
        ps = []
        for l in (1, -1):
            c = [(1.02 * l + 0.80 * (abs(math.cos(a)) ** 0.72) * math.copysign(1, math.cos(a)), 0.58 * (abs(math.sin(a)) ** 0.78) * math.copysign(1, math.sin(a)) + 0.06 * math.cos(a) * l) for a in [2 * math.pi * i / 28 for i in range(28)]]
            ps.append(alambre('aro', [(px, 0, pz) for px, pz in c], 0.088, pasta, cierra=True))
            ps.append(recorte('mica', c, 0.03, mica, (0, 0, 0), (90, 0, 0), bisel=0.004))
            ps.append(alambre('pata', [(1.80 * l, 0.02, 0.26), (1.90 * l, 0.5, 0.27), (1.84 * l, 1.7, 0.24), (1.74 * l, 2.5, 0.10), (1.68 * l, 2.95, -0.32)], 0.062, pasta))
        ps.append(alambre('puente', [(-0.25, 0, 0.16), (-0.1, -0.03, 0.27), (0.1, -0.03, 0.27), (0.25, 0, 0.16)], 0.082, pasta))
        o = junta('g-lentes', ps, (x, y, 0.60 * k), giro); o.scale = (k, k, k)

    # ── La llave del hotel ──
    def llave(x, y, giro, k=1):
        diente = [(0.0, -0.09), (1.75, -0.09), (1.75, -0.36), (1.58, -0.36), (1.58, -0.24), (1.42, -0.24), (1.42, -0.40), (1.22, -0.40), (1.22, -0.09), (1.95, -0.09), (1.95, 0.09), (0.0, 0.09)]
        ps = [recorte('cana', diente, 0.13, laton, (0, 0, 0.08), bisel=0.03), alambre('ojo', [(-0.42 + 0.44 * math.cos(q), 0.38 * math.sin(q), 0.08) for q in [2 * math.pi * i / 12 for i in range(12)]], 0.085, laton, cierra=True),
              alambre('argolla', [(-0.98 + 0.26 * math.cos(q), 0.26 * math.sin(q), 0.10 + 0.05 * math.sin(q)) for q in [2 * math.pi * i / 12 for i in range(12)]], 0.028, acero, cierra=True)]
        rojo = S.mat('acrilico', (0.62, 0.010, 0.028), rug=0.08, Coat_Weight=0.7, Transmission_Weight=0.25)
        rombo = arco(-2.55, 0, 0.62, 0.62, 45, 315, 26) + [(-1.36, -0.16)] + arco(-1.30, 0, 0.16, 0.16, -90, 90, 8) + [(-1.36, 0.16)]
        ps.append(recorte('placa', rombo, 0.14, rojo, (0, 0, 0.08), bisel=0.035))
        f = bpy.data.curves.new('12', 'FONT'); f.body, f.size, f.extrude, f.align_x, f.align_y = '12', 0.72, 0.008, 'CENTER', 'CENTER'
        ps.append(S._pon('num', f, S.mat('blanco', (0.95, 0.93, 0.88), rug=0.5), (-2.55, 0, 0.158), (0, 0, 0)))
        o = junta('g-llave', ps, (x, y, 0.02), giro); o.scale = (k, k, k)

    # ── La llave de tuercas ──
    def inglesa(x, y, giro, k=1):
        fuera = [(-1.7, -0.17), (1.35, -0.20)] + arco(1.95, 0, 0.60, 0.58, 215, 325, 10) + [(2.42, -0.20), (2.02, -0.24), (1.84, 0.0), (2.02, 0.24), (2.42, 0.20)] + arco(1.95, 0, 0.60, 0.58, 35, 145, 10) + [(1.35, 0.20), (-1.7, 0.17)] + arco(-2.02, 0, 0.50, 0.50, 25, 335, 22)
        dentro = [(-2.02 + 0.27 * math.cos(math.radians(30 * i)) * (1 if i % 2 else 0.86), 0.27 * math.sin(math.radians(30 * i)) * (1 if i % 2 else 0.86)) for i in range(12)]
        o = recorte('inglesa', fuera, 0.24, acero, (x, y, 0.13 * k), giro, bisel=0.045, hoyos=[dentro]); o.scale = (k, k, k)

    # ── El frasco de la farmacia ──
    def frasco(x, y, k=1):
        ambar = S.vidrio('ambar', (1.0, 0.36, 0.04), rug=0.04, ior=1.25)
        ps = [S.torno('frasco', [(0.0001, 0.0), (0.56, 0.0), (0.62, 0.05), (0.62, 1.62), (0.52, 1.74), (0.50, 1.80), (0.455, 1.80), (0.47, 1.72), (0.57, 1.58), (0.57, 0.09), (0.0001, 0.07)], ambar),
              S.cilindro('tapa', 0.60, 0.42, (0, 0, 1.74), loza, bisel=0.05), S.cilindro('etiqueta', 0.628, 0.92, (0, 0, 0.36), S.mat('etiqueta', (0.93, 0.92, 0.88), rug=0.6), bisel=0.002)]
        p1, p2 = S.mat('pildora', (0.93, 0.92, 0.90), rug=0.3), S.mat('pildora2', (0.02, 0.32, 0.55), rug=0.25, Coat_Weight=0.4)
        for i in range(34):
            a, q = r.random() * 6.28, 0.40 * math.sqrt(r.random())
            S_ = S.torno('pil', [(0.0001, -0.07), (0.09, -0.06), (0.12, 0), (0.09, 0.06), (0.0001, 0.07)], p1 if i % 3 else p2, (q * math.cos(a), q * math.sin(a), 0.16 + 0.036 * i), 20, (r.uniform(0, 180), r.uniform(0, 180), 0)); ps.append(S_)
        o = junta('g-frasco', ps, (x, y, 0), (0, 0, 20)); o.scale = (k, k, k)
        for dx, dy, g, m in ((-1.05, -0.55, 20, p1), (-0.78, -0.98, 70, p2)):
            S.torno('suelta', [(0.0001, -0.08), (0.12, -0.065), (0.155, 0), (0.12, 0.065), (0.0001, 0.08)], m, (x + dx * k, y + dy * k, 0.08), 32, (0, 0, g))

    # ── La pelota del perro ──
    def pelota(x, y, giro=(24, 18, 40), k=1):
        """De tenis: el fieltro son pelitos de verdad y la costura es la curva de siempre."""
        import numpy as np
        g = np.random.default_rng(12); R = 0.84
        t = np.linspace(0, 2 * np.pi, 400, endpoint=False)
        cost = np.stack([0.75 * np.cos(t) + 0.25 * np.cos(3 * t), 0.75 * np.sin(t) - 0.25 * np.sin(3 * t), 0.866 * np.sin(2 * t)], 1)
        n = 34000; p = g.normal(size=(n, 3)); p /= np.linalg.norm(p, axis=1, keepdims=True)
        cerca = np.concatenate([np.min(np.linalg.norm(q[:, None] - cost[None, ::4], axis=2), axis=1) for q in np.array_split(p, 40)])
        p = p[cerca > 0.075]; n = len(p)
        tan = np.cross(p, g.normal(size=(n, 3))); tan /= np.linalg.norm(tan, axis=1, keepdims=True); otro = np.cross(p, tan)
        largo = g.uniform(0.022, 0.062, (n, 1)); punta = p * (R + largo * 0.55) + otro * largo * g.uniform(0.3, 1.2, (n, 1)); base = p * (R - 0.012)
        v = np.stack([base - tan * 0.0075, base + tan * 0.0075, punta], 1).reshape(-1, 3)
        me = bpy.data.meshes.new('fieltro'); me.from_pydata(v.tolist(), [], np.arange(3 * n).reshape(-1, 3).tolist())
        ps = [S._pon('fieltro', me, S.mat('fieltro', (0.60, 0.74, 0.055), rug=0.95, Subsurface_Weight=0.25, Subsurface_Scale=0.03)),
              bola('pelota', lambda a, _: ((R - 0.004) * math.sin(a), (R - 0.004) * math.cos(a)), S.mat('pelota', (0.46, 0.60, 0.04), rug=0.95), 72, 48),
              alambre('costura', [tuple(q * (R - 0.006)) for q in cost[::10]], 0.030, S.mat('costura', (0.84, 0.84, 0.80), rug=0.7), cierra=True)]
        o = junta('g-pelota', ps, (x, y, R * k), giro); o.scale = (k, k, k)

    # ── Latas de la tienda ──
    def lata(x, y, z, color, k=1, g=0):
        ps = [S.torno('lata', [(0.0001, 0.03), (0.70, 0.03), (0.74, 0.0), (0.79, 0.02), (0.79, 0.07), (0.755, 0.10), (0.755, 1.86), (0.79, 1.89), (0.79, 1.94), (0.74, 1.96), (0.70, 1.91), (0.0001, 1.90)], acero),
              S.torno('papel', [(0.762, 0.20), (0.764, 1.76)], S.mat('etq', color, rug=0.35, Coat_Weight=0.3)), S.torno('franja', [(0.767, 0.82), (0.767, 1.16)], S.mat('franja', (0.94, 0.92, 0.86), rug=0.4))]
        o = junta('g-lata', ps, (x, y, z), (0, 0, g)); o.scale = (k, k, k)

    # ── Un vaso con lápices, un pincel y un cepillo de dientes ──
    def vaso(x, y, k=1):
        ps = [S.torno('vaso', [(0.0001, 0), (0.60, 0), (0.64, 0.04), (0.72, 1.62), (0.715, 1.65), (0.69, 1.65), (0.61, 0.09), (0.0001, 0.08)], S.mat('peltre', (0.90, 0.89, 0.86), rug=0.12, Coat_Weight=0.8)),
              S.torno('filo', [(0.722, 1.60), (0.728, 1.66), (0.705, 1.675), (0.684, 1.655)], S.mat('azulito', (0.01, 0.05, 0.42), rug=0.15))]
        madera = S.mat('madera', (0.66, 0.40, 0.19), rug=0.6)
        for (a, inc, col, h) in ((200, 13, (0.72, 0.018, 0.012), 2.7), (300, 11, (0.015, 0.30, 0.14), 2.45), (70, 9, (0.03, 0.03, 0.035), 2.9)):
            hexa = [(0.095 * math.cos(math.radians(60 * i)), 0.095 * math.sin(math.radians(60 * i))) for i in range(6)]
            q = [recorte('lapiz', hexa, h, S.mat('laca', col, rug=0.2, Coat_Weight=0.5), (0, 0, h / 2), bisel=0.008), S.torno('punta', [(0.092, h), (0.026, h + 0.27)], madera, pasos=24), S.torno('mina', [(0.027, h + 0.268), (0.0001, h + 0.36)], S.mat('mina', col, rug=0.4), pasos=16)]
            ps.append(junta('l', q, (0.30 * math.cos(math.radians(a)), 0.30 * math.sin(math.radians(a)), 0.12), (inc * math.sin(math.radians(a)) * -1, inc * math.cos(math.radians(a)), 0)))
        c = S.mat('cepillo', (0.02, 0.55, 0.62), rug=0.18, Coat_Weight=0.4)
        q = [alambre('mango', [(0, 0, 0), (0, 0, 1.2), (0.03, 0, 2.2), (0.0, 0, 3.0), (0.0, 0, 3.35)], 0.075, c, radios=[1.1, 1.3, 0.75, 1.0, 1.0])]
        for i in range(6):
            for j in (-1, 0, 1): q.append(S.cilindro('cerda', 0.026, 0.28, (0.05, j * 0.052, 2.86 + i * 0.088), loza if (i + j) % 2 else S.mat('cerdaz', (0.05, 0.30, 0.9), rug=0.5), bisel=0.004, giro=(0, 90, 0), pasos=10))
        ps.append(junta('cd', q, (-0.24, 0.05, 0.1), (3, -9, 24)))
        o = junta('g-vaso', ps, (x, y, 0), (0, 0, 0)); o.scale = (k, k, k)

    # ── Piedras del spa ──
    def piedras(x, y, k=1):
        m = S.mat('piedra', (0.050, 0.052, 0.058), rug=0.5, varia=0.35, relieve=(7, 0.06))
        z = 0
        for (a, b, c, dx, g) in ((0.95, 0.78, 0.30, 0, 10), (0.72, 0.60, 0.25, 0.06, 60), (0.48, 0.42, 0.20, -0.04, 120)):
            o = S.torno('piedra', [(0.0001, -1)] + [(math.sin(t) ** 0.86, -math.cos(t)) for t in [math.pi * i / 24 for i in range(1, 24)]] + [(0.0001, 1)], m, (x + dx * k, y, z + c * k), 64, (0, 0, g)); o.scale = (a * k, b * k, c * k); z += 2 * c * k * 0.97
    # ── El celular: el mismo modelo que en la página (src/web/motor/formas.js), con la pantalla apagada ──
    MM = 0.025  # un milímetro, a la escala de los demás objetos
    def formas():
        import re
        t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'web', 'motor', 'formas.js')).read()
        n = lambda q, k: float(re.search(k + r': ([\d.]+)', q).group(1))
        d = {}
        for m, q in re.findall(r'^  (\w+): \{ (.*?) \},$', t, re.M):
            d[m] = {k: n(q, k) for k in ('w', 'h', 'g', 'esq', 'bis', 'aro', 'rp')}
            d[m]['bisel'] = [float(v) for v in re.search(r'bisel: \[(.*?)\]', q).group(1).split(',')]
        return d
    def redondo(w, h, rr, n=10):
        ps = []
        for sx, sy, a in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
            ps += arco(sx * (w / 2 - rr), sy * (h / 2 - rr), rr, rr, a, a + 90, n)
        return ps
    def celular(modelo, x, y, recarga=14, gira=0, marco=(0.03, 0.03, 0.034), brilla=(1, 1, 1), fuerza=60, z=0):
        """De pie, recargado hacia atrás. Devuelve las cuatro esquinas de su pantalla. `brilla`: el color que echa."""
        q = formas()[modelo]
        w, h, g = q['w'] * MM, q['h'] * MM, q['g'] * MM
        cuerpo = recorte('cel-marco', redondo(w, h, q['esq'] * MM), g, S.mat('cel-metal', marco, metal=1, rug=0.30), (0, 0, 0), (90, 0, 0), bisel=min(q['bis'], q['g'] * 0.49) * MM)
        a = q['aro'] * MM
        vidrio = recorte('cel-vidrio', redondo(w - 2 * a, h - 2 * a, (q['esq'] - q['aro']) * MM), 0.012, S.mat('cel-vidrio', (0.0015, 0.0015, 0.002), rug=0.035, Coat_Weight=0.4, Coat_Roughness=0.02), (0, -g / 2 - 0.004, 0), (90, 0, 0), bisel=0.005)
        ps = [cuerpo, vidrio]
        for zz, l, lado in ((h * 0.13, 0.42, 1), (h * 0.17, 0.25, -1), (h * 0.08, 0.25, -1)):
            ps.append(S.caja('cel-boton', (0.022, 0.11, l), (lado * (w / 2 + 0.006), 0, zz), S.mat('cel-metal2', marco, metal=1, rug=0.30), radio=0.01, pasos=3))
        o = bpy.data.objects.new('g-celular', None)
        S.s.collection.objects.link(o)
        grupos.setdefault('g-celular', []).append(o)
        for p in ps: p.parent = o
        t = math.radians(recarga)
        o.rotation_euler = (-t, 0, math.radians(gira))
        yaw = math.radians(gira)
        atras = math.sin(t) * h / 2 + math.cos(t) * g / 2
        o.location = (x - math.sin(yaw) * atras, y + math.cos(yaw) * atras, z + math.cos(t) * h / 2 + math.sin(t) * g / 2)
        bpy.context.view_layer.update()
        b, m = q['bisel'], o.matrix_world
        x0, z1, z0 = w / 2 - a - b[0] * MM, h / 2 - a - b[1] * MM, -h / 2 + a + b[2] * MM
        f = -g / 2 - 0.0115
        esquinas = [tuple(m @ Vector(p)) for p in ((-x0, f, z1), (x0, f, z1), (x0, f, z0), (-x0, f, z0))]
        # la luz que echa la pantalla: se nota en la mesa y en lo que tiene cerca
        if fuerza:
            c = m @ Vector((0, f - 0.03, (z0 + z1) / 2))
            d = bpy.data.lights.new('pantalla', 'AREA')
            d.shape, d.size, d.size_y, d.energy, d.color = 'RECTANGLE', 2 * x0, z1 - z0, fuerza, brilla
            l = bpy.data.objects.new('pantalla', d)
            S.s.collection.objects.link(l)
            l.location = c
            l.rotation_euler = (c - (m @ Vector((0, 0, (z0 + z1) / 2)))).to_track_quat('-Z', 'Y').to_euler()
            l.visible_camera = False
        return esquinas

    # ── Letras de verdad en las etiquetas ──
    def orbita():
        """La letra de Soma, en el formato que entiende Blender."""
        ruta = os.path.join(S.dir, '..', 'soma-orbita.ttf')
        if not os.path.exists(ruta):
            from fontTools.ttLib import TTFont
            ft = TTFont(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'web', 'letra', 'soma-orbita.woff2'))
            ft.flavor = None
            ft.save(ruta)
        return ruta
    def letrero(t, tam, mat, pos, giro=(90, 0, 0), grueso=0.004, al='CENTER'):
        c = bpy.data.curves.new('letrero', 'FONT')
        c.body, c.size, c.extrude, c.align_x, c.align_y = t, tam, grueso, al, 'CENTER'
        c.font = bpy.data.fonts.load(orbita(), check_existing=True)
        return S._pon('letrero', c, mat, pos, giro)

    # ── Taquería ──
    def servilletero(x, y, gira=0, k=1):
        metal = S.mat('serv', (0.80, 0.80, 0.81), metal=1, rug=0.22, relieve=(3, 0.02))
        blanco = S.mat('servilleta', (0.90, 0.89, 0.86), rug=0.85, Subsurface_Weight=0.2, Subsurface_Scale=0.05)
        ps = [S.caja('serv', (2.9, 1.5, 3.5), (0, 0, 1.78), metal, radio=0.16, pasos=6), S.caja('serv-hueco', (2.2, 0.2, 2.5), (0, -0.70, 1.85), hueco, radio=0.12)]
        for i in range(5): ps.append(S.hoja('serv-h', [[(-1.06 + 2.12 * u / 8, -0.80 - i * 0.022 - 0.10 * math.sin(math.pi * v / 8) * (0.4 + 0.2 * i), 0.72 + 2.3 * v / 8) for u in range(9)] for v in range(9)], blanco))
        o = junta('g-serv', ps, (x, y, 0), (0, 0, gira)); o.scale = (k, k, k)
    def molcajete(x, y, k=1, salsa=(0.42, 0.035, 0.008)):
        """De piedra volcánica: porosa, dispareja y con polvito en lo alto."""
        import numpy as np
        piedra = S.mat('volcan', (0.05, 0.047, 0.045), rug=0.94)
        p = piel(piedra)
        hoyos = p.rampa(p.celdas(11), (0.13, 0.0), (0.27, 1.0)); hoyitos = p.rampa(p.celdas(31), (0.10, 0.0), (0.30, 1.0))
        p.color(p.rampa(p.por(p.ruido(6, 8, 0.75), p.por(hoyos, hoyitos, 'MINIMUM')), (0.05, (0.010, 0.009, 0.009)), (0.38, (0.052, 0.049, 0.047)), (0.72, (0.155, 0.148, 0.142))))
        p.relieve(p.ruido(9, 8, 0.72), 0.75, 0.05); p.relieve(hoyos, 0.85, 0.045); p.relieve(hoyitos, 0.6, 0.018)
        ps = [chueco(S.torno('molca', curva([(0.0001, 0.40), (0.50, 0.42), (0.92, 0.60), (1.26, 0.98), (1.42, 1.38), (1.45, 1.52), (1.39, 1.60), (1.27, 1.57), (1.16, 1.42), (0.96, 1.05), (0.55, 0.80), (0.0001, 0.74)], 7), piedra, pasos=144), 0.075, 0.55)]
        for i in range(3):
            a = math.radians(120 * i + 250)
            ps.append(chueco(S.torno('pata', curva([(0.0001, 0), (0.17, 0.0), (0.23, 0.05), (0.28, 0.32), (0.40, 0.66), (0.0001, 0.80)], 6), piedra, (0.62 * math.cos(a), 0.62 * math.sin(a), 0), 48), 0.05, 0.4))
        # la salsa, con sus grumos, sus semillas y lo tatemado
        n, g = 80, np.random.default_rng(4)
        bultos = [(g.uniform(-1, 1), g.uniform(-1, 1), g.uniform(0.05, 0.17), g.uniform(0.02, 0.055)) for _ in range(120)]
        alto_ = lambda u, w: 1.36 + sum(al * math.exp(-((u - a) ** 2 + (w - b) ** 2) / (ra * ra)) for a, b, ra, al in bultos) + 0.05 * max(0, math.hypot(u, w) - 0.9)
        v = []
        for j in range(n + 1):
            for i in range(n + 1):
                u, w = -1.2 + 2.4 * i / n, -1.2 + 2.4 * j / n
                kk = 1.16 / max(1.16, math.hypot(u, w)); u, w = u * kk, w * kk
                v.append((u, w, alto_(u, w)))
        me = bpy.data.meshes.new('salsa'); me.from_pydata(v, [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)])
        for q in me.polygons: q.use_smooth = True
        sal = S.mat('salsa', salsa, rug=0.20, Subsurface_Weight=0.4, Subsurface_Scale=0.08, Coat_Weight=0.8, Coat_Roughness=0.06)
        p = piel(sal); p.color(p.rampa(p.ruido(7, 6, 0.65), (0.32, (0.20, 0.010, 0.004)), (0.52, salsa), (0.72, (0.62, 0.12, 0.016)))); p.relieve(p.ruido(16, 6, 0.6), 0.45, 0.04)
        ps.append(S._pon('salsa', me, sal))
        semilla, quemado = S.mat('semi', (0.80, 0.60, 0.26), rug=0.35, Subsurface_Weight=0.4, Subsurface_Scale=0.02, Coat_Weight=0.6), S.mat('tatemado', (0.018, 0.010, 0.007), rug=0.4, Coat_Weight=0.5)
        for i in range(46):
            a, q = g.uniform(0, 6.28), 1.02 * math.sqrt(g.uniform(0, 1)); u, w = q * math.cos(a), q * math.sin(a)
            if i < 20: o = bola('semilla', lambda t, a_: (0.030 * math.sin(t) * (1 + 0.25 * math.cos(a_)), 0.0075 * math.cos(t)), semilla, 14, 8, (u, w, alto_(u, w) + 0.004), (g.uniform(-22, 22), g.uniform(-22, 22), g.uniform(0, 360)))
            else: o = S.hoja('tatemado', [[(0.035 * g.uniform(0.5, 1.5) * (i_ - 1), 0.03 * g.uniform(0.5, 1.5) * (j_ - 1), 0.008 * g.uniform(-1, 1)) for i_ in range(3)] for j_ in range(3)], quemado, (u, w, alto_(u, w) + 0.006), (0, 0, g.uniform(0, 360)))
            ps.append(o)
        o = junta('g-molca', ps, (x, y, 0), (0, 0, 0)); o.scale = (k, k, k)
    def salsera(x, y, color=(0.62, 0.012, 0.008), k=1, gira=0):
        plas = S.mat('salsera', color, rug=0.30, Subsurface_Weight=0.25, Subsurface_Scale=0.10, Coat_Weight=0.2)
        ps = [S.torno('salsera', [(0.0001, 0), (0.62, 0), (0.70, 0.06), (0.72, 0.4), (0.70, 1.0), (0.72, 1.6), (0.72, 2.25), (0.62, 2.55), (0.50, 2.66), (0.0001, 2.66)], plas, pasos=72),
              S.torno('salsera-t', [(0.0001, 2.60), (0.56, 2.60), (0.57, 2.78), (0.50, 2.86), (0.30, 3.05), (0.13, 3.85), (0.085, 3.92), (0.0001, 3.92)], plas, pasos=72)]
        o = junta('g-salsera', ps, (x, y, 0), (0, 0, gira)); o.scale = (k, k, k)
    def cebolla(x, y, k=1):
        """El platito de cebolla con cilantro."""
        ps = [S.torno('tazon', [(0.0001, 0.05), (0.40, 0.05), (0.44, 0.0), (0.50, 0.02), (0.52, 0.10), (0.86, 0.36), (1.06, 0.72), (1.10, 0.80), (1.05, 0.82), (0.98, 0.72), (0.76, 0.42), (0.40, 0.20), (0.0001, 0.18)], S.mat('tazon', (0.86, 0.85, 0.82), rug=0.14, Coat_Weight=0.7), pasos=80)]
        ce = S.mat('cebolla', (0.90, 0.885, 0.84), rug=0.16, Subsurface_Weight=0.75, Subsurface_Scale=0.07, Coat_Weight=0.45, Coat_Roughness=0.08)
        p = piel(ce); p.color(p.rampa(p.ruido(5, 3), (0.35, (0.80, 0.84, 0.70)), (0.60, (0.93, 0.915, 0.88)))); p.relieve(p.ruido(9, 2, 0.5, (0.4, 6, 1)), 0.25, 0.01)
        ci = S.mat('cilantro', (0.055, 0.20, 0.014), rug=0.42, varia=0.35, Subsurface_Weight=0.15, Subsurface_Scale=0.02)
        # doce pedacitos distintos, picados a cuchillo: ninguno es un cubo
        trozos = []
        for _ in range(12):
            t = (r.uniform(0.055, 0.095), r.uniform(0.045, 0.080), r.uniform(0.022, 0.050))
            me = bpy.data.meshes.new('trocito'); v = [(sx * t[0] * r.uniform(0.72, 1.15), sy * t[1] * r.uniform(0.72, 1.15), sz * t[2] * r.uniform(0.75, 1.2) + 0.25 * t[2] * sx * sx) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
            me.from_pydata(v, [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); trozos.append(me)
        for i in range(330):
            a, q = r.random() * 6.28, 0.86 * math.sqrt(r.random()); z = 0.66 + 0.32 * (1 - (q / 0.92) ** 2) + r.uniform(-0.05, 0.05)
            pos, gira = (q * math.cos(a), q * math.sin(a), z), (r.uniform(-50, 50), r.uniform(-50, 50), r.uniform(0, 360))
            if i % 10 < 7:
                o = S._pon('trocito', trozos[i % 12], ce, pos, gira); m = o.modifiers.new('b', 'BEVEL'); m.width, m.segments = 0.007, 2
            elif i % 10 < 9:
                l, f_ = r.uniform(0.055, 0.10), r.uniform(0, 6)
                pts = [[(l * (0.15 + 0.85 * j / 5) * (1 + 0.30 * math.cos(3 * th + f_) + 0.22 * math.cos(7 * th)) * math.cos(th), l * (0.15 + 0.85 * j / 5) * (1 + 0.30 * math.cos(3 * th + f_) + 0.22 * math.cos(7 * th)) * math.sin(th), 0.35 * l * (j / 5) ** 2 * math.cos(2 * th + f_)) for th in [2 * math.pi * h / 22 for h in range(23)]] for j in range(6)]
                o = S.hoja('cilantro', pts, ci, pos, (gira[0] * 0.7, gira[1] * 0.7, gira[2]))
            else: o = S.cilindro('tallo', 0.012, r.uniform(0.14, 0.26), pos, ci, bisel=0.004, giro=(gira[0] + 90, 0, gira[2]))
            ps.append(o)
        o = junta('g-cebolla', ps, (x, y, 0), (0, 0, 0)); o.scale = (k, k, k)

    # ── Barbería ──
    def poste(x, y, k=1):
        from PIL import Image, ImageDraw
        f = os.path.join(S.dir, 'franjas.png')
        im = Image.new('RGB', (600, 1200), (238, 236, 230)); d = ImageDraw.Draw(im)
        for i in range(-6, 14):
            y0 = i * 200
            d.polygon([(0, y0), (600, y0 - 200), (600, y0 - 200 + 62), (0, y0 + 62)], fill=(196, 16, 24)); d.polygon([(0, y0 + 100), (600, y0 - 100), (600, y0 - 100 + 62), (0, y0 + 162)], fill=(12, 44, 150))
        im.save(f)
        tela = S.textura(S.mat('franjas', (1, 1, 1), rug=0.4), f)
        n = 72; me = bpy.data.meshes.new('cil'); v = [(0.46 * math.cos(2 * math.pi * i / n), 0.46 * math.sin(2 * math.pi * i / n), z) for z in (0.95, 3.9) for i in range(n + 1)]
        me.from_pydata(v, [], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)]); uv = me.uv_layers.new()
        for p in me.polygons:
            p.use_smooth = True
            for li, vi in zip(p.loop_indices, p.vertices): uv.data[li].uv = ((vi % (n + 1)) / n, vi // (n + 1))
        cromo = S.mat('cromo', (0.86, 0.86, 0.87), metal=1, rug=0.07)
        tapa = [(0.0001, 0), (0.74, 0), (0.78, 0.05), (0.78, 0.22), (0.66, 0.34), (0.60, 0.62), (0.66, 0.78), (0.70, 0.90), (0.68, 0.98), (0.0001, 0.98)]
        ps = [S._pon('franjas', me, tela), S.torno('vid', [(0.572, 0.945), (0.585, 0.955), (0.585, 0.97), (0.585, 3.88), (0.585, 3.895), (0.572, 3.905), (0.56, 3.895), (0.56, 3.88), (0.56, 0.97), (0.56, 0.955), (0.572, 0.945)], S.vidrio('vid', (0.98, 1, 1), ior=1.2), pasos=72), S.torno('base', tapa, cromo, pasos=72),
              S.torno('arriba', [(0.0001, 3.86), (0.68, 3.86), (0.70, 3.94), (0.66, 4.06), (0.60, 4.20), (0.66, 4.36), (0.62, 4.52), (0.40, 4.78), (0.0001, 4.88)], cromo, pasos=72), S.torno('bola', [(0.0001, 4.82)] + [(0.27 * math.sin(a), 5.08 - 0.27 * math.cos(a)) for a in [math.pi * j / 16 for j in range(2, 16)]] + [(0.0001, 5.35)], cromo, pasos=48)]
        o = junta('g-poste', ps, (x, y, 0), (0, 0, 40)); o.scale = (k, k, k)
        # su vidrio, de frente a la cámara: abajo izq, abajo der, arriba der, arriba izq
        return [(x + s * 0.585 * k, y - 0.08 * s * 0.585 * k, z * k) for s, z in ((-1, 0.95), (1, 0.95), (1, 3.90), (-1, 3.90))]
    def brocha(x, y, giro=(0, 0, 0), k=1, z=0):
        """De tejón: tres mil pelos, claros en la raíz, con su franja negra y la punta blanca."""
        import numpy as np
        mango = S.mat('mango', (0.012, 0.012, 0.014), rug=0.10, Coat_Weight=0.8)
        ps = [S.torno('mango', curva([(0.0001, 0), (0.36, 0), (0.45, 0.04), (0.45, 0.14), (0.32, 0.34), (0.245, 0.55), (0.30, 0.80), (0.41, 1.02), (0.44, 1.14), (0.41, 1.25), (0.0001, 1.27)], 6), mango, pasos=72), S.torno('aro', [(0.40, 1.19), (0.43, 1.21), (0.435, 1.36), (0.40, 1.39), (0.30, 1.39)], cepillado, pasos=72)]
        g = np.random.default_rng(6); n, tr_ = 3400, 7; q = np.sqrt(g.random(n)); a = g.random(n) * 2 * np.pi
        V, F, col = [], [], []
        for i in range(n):
            ro, an, dx, dy, corto = q[i], a[i], *g.normal(0, 0.022, 2), g.uniform(-0.06, 0.05)
            c0, s0, u0 = math.cos(an), math.sin(an), len(V)
            for j in range(tr_ + 1):
                t = j / tr_
                rad = ro * (0.37 + 0.27 * math.sin(math.pi * min(1, t * 0.80)) ** 1.2) * (1 - 0.10 * t ** 4)
                zz = 1.34 + (1.66 - 0.74 * ro ** 2.6 + corto) * t; w = 0.0088 * (1 - 0.80 * t ** 3)
                cx, cy = rad * c0 + dx * t * t, rad * s0 + dy * t * t
                for h in range(3): V.append((cx + w * math.cos(an + h * 2.094), cy + w * math.sin(an + h * 2.094), zz)); col.append(t)
            for j in range(tr_):
                for h in range(3): b0, b1 = u0 + j * 3 + h, u0 + j * 3 + (h + 1) % 3; F.append((b0, b1, b1 + 3, b0 + 3))
        me = bpy.data.meshes.new('pelo'); me.from_pydata(V, [], F)
        for p in me.polygons: p.use_smooth = True
        t = np.array(col); claro, negro_, blanco = np.array((0.52, 0.41, 0.27)), np.array((0.030, 0.022, 0.018)), np.array((0.86, 0.82, 0.74))
        e1, e2 = np.clip((t - 0.30) / 0.16, 0, 1)[:, None], np.clip((t - 0.62) / 0.16, 0, 1)[:, None]
        cc = claro + (negro_ - claro) * e1; cc = cc + (blanco - cc) * e2
        at = me.color_attributes.new('pelo', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([cc, np.ones((len(cc), 1))], 1).astype('f4').ravel())
        m = S.mat('pelo', (0.8, 0.7, 0.6), rug=0.42, Subsurface_Weight=0.2, Subsurface_Scale=0.02); nt = m.node_tree
        no = nt.nodes.new('ShaderNodeAttribute'); no.attribute_name = 'pelo'; nt.links.new(no.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
        ps.append(S._pon('pelo', me, m))
        o = junta('g-brocha', ps, (x, y, z), giro); o.scale = (k, k, k)
    def jabonera(x, y, k=1):
        """El tazón con la espuma ya batida."""
        ps = [S.torno('taz', [(0.0001, 0.06), (0.46, 0.06), (0.50, 0.0), (0.58, 0.02), (0.60, 0.12), (0.98, 0.40), (1.14, 0.90), (1.16, 1.12), (1.11, 1.13), (1.04, 0.90), (0.88, 0.50), (0.0001, 0.24)], S.mat('taz', (0.86, 0.85, 0.82), rug=0.13, Coat_Weight=0.8), pasos=80)]
        import numpy as np
        g = np.random.default_rng(9); n = 60; bul = [(g.uniform(-0.8, 0.8), g.uniform(-0.8, 0.8), g.uniform(0.22, 0.45), g.uniform(0.08, 0.26)) for _ in range(20)]
        v = []
        for j in range(n + 1):
            for i in range(n + 1):
                u, w = -1.05 + 2.1 * i / n, -1.05 + 2.1 * j / n; q = math.hypot(u, w); kk = 1.03 / max(1.03, q); u, w = u * kk, w * kk
                z = 0.96 + (0.34 + sum(al * math.exp(-((u - a) ** 2 + (w - b) ** 2) / (ra * ra)) for a, b, ra, al in bul)) * max(0, 1 - (min(1, q / 1.03)) ** 3)
                t = math.atan2(w, u); z += 0.05 * math.sin(3 * t + q * 9) * max(0, 1 - q)
                v.append((u, w, z))
        espuma = S.mat('espuma', (0.94, 0.94, 0.93), rug=0.62, Subsurface_Weight=0.7, Subsurface_Scale=0.10); p = piel(espuma)
        p.relieve(p.rampa(p.celdas(34), (0.10, 0.0), (0.45, 1.0)), 0.30, 0.012); p.relieve(p.rampa(p.celdas(80), (0.05, 0.0), (0.40, 1.0)), 0.30, 0.006); p.relieve(p.ruido(3.2, 6, 0.6, (1, 1, 2.4)), 0.35, 0.05)
        me = bpy.data.meshes.new('espuma'); me.from_pydata(v, [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)])
        for p in me.polygons: p.use_smooth = True
        ps.append(S._pon('espuma', me, espuma))
        o = junta('g-jab', ps, (x, y, 0), (0, 0, 0)); o.scale = (k, k, k)
    def locion(x, y, k=1, color=(0.02, 0.62, 0.40), dice='loción', gira=0):
        v = S.vidrio('locion', color, rug=0.02, ior=1.35)
        ps = [S.torno('loc', [(0.0001, 0.0), (0.68, 0.0), (0.76, 0.07), (0.76, 2.0), (0.70, 2.24), (0.44, 2.50), (0.27, 2.62), (0.27, 3.0), (0.20, 3.0), (0.20, 2.60), (0.62, 2.16), (0.67, 1.96), (0.67, 0.14), (0.0001, 0.12)], v, pasos=80), S.cilindro('loc-tapa', 0.33, 0.62, (0, 0, 2.86), cepillado, bisel=0.05),
              S.torno('loc-et', [(0.768, 0.55), (0.768, 1.62)], S.mat('loc-et', (0.93, 0.91, 0.86), rug=0.55), pasos=80), S.torno('loc-r', [(0.772, 0.66), (0.772, 0.78)], S.mat('loc-r', (0.62, 0.02, 0.03), rug=0.5), pasos=80)]
        o = junta('g-loc', ps, (x, y, 0), (0, 0, gira)); o.scale = (k, k, k)

    # ── Abarrotes ──
    def charola(x, y, giro, quedan, k=1, fil=4, col=5, z=0.02):
        """La charola del huevo; `quedan`: en qué hoyos todavía hay. El primero es el que se queda al final."""
        import numpy as np
        P, q = 1.12, 14
        carton = S.mat('carton', (0.36, 0.33, 0.29), rug=0.92, varia=0.1, relieve=(17, 0.5))
        nx, ny = col * q, fil * q; v = []
        for j in range(ny + 1):
            for i in range(nx + 1):
                u, w = i / q, j / q
                z = 0.34 + 0.30 * math.cos(2 * math.pi * u) * 0.5 + 0.30 * math.cos(2 * math.pi * w) * 0.5
                z = 0.30 + 0.33 * math.tanh((z - 0.34) * 5.2)
                o_ = min(i, nx - i, j, ny - j) / q
                v.append(((u - col / 2) * P, (w - fil / 2) * P, z if o_ > 0.02 else 0.42))
        me = bpy.data.meshes.new('charola'); me.from_pydata(v, [], [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)])
        for p in me.polygons: p.use_smooth = True
        c = S._pon('charola', me, carton); m = c.modifiers.new('g', 'SOLIDIFY'); m.thickness = 0.05
        ps = [c]
        huevo = [(0.0001, -0.60)] + [((0.44 + 0.03 * math.cos(a)) * math.sin(a), -0.60 * math.cos(a) if a < 1.57 else -0.70 * math.cos(a)) for a in [math.pi * i / 28 for i in range(1, 28)]] + [(0.0001, 0.70)]
        mh = S.mat('huevo', (0.70, 0.40, 0.24), rug=0.46, Subsurface_Weight=0.25, Subsurface_Scale=0.08); p = piel(mh)
        p.color(p.rampa(p.por(p.ruido(3, 4), p.rampa(p.celdas(15), (0.05, 0.0), (0.10, 1.0))), (0.0, (0.36, 0.15, 0.07)), (0.12, (0.60, 0.31, 0.17)), (0.60, (0.74, 0.44, 0.27)))); p.relieve(p.celdas(70), 0.10, 0.006)
        for i, j in quedan: ps.append(S.torno('huevo', huevo, mh, ((i + 0.5 - col / 2) * P, (j + 0.5 - fil / 2) * P, 0.66), 64, (r.uniform(-6, 6), r.uniform(-6, 6), 0)))
        o = junta('g-charola', ps, (x, y, z), giro); o.scale = (k, k, k)
        (i, j) = quedan[0]; q = ((i + 0.5 - col / 2) * P, (j + 0.5 - fil / 2) * P)
        # el huevo: izquierda, derecha, punta y asiento
        return mundo(o, (q[0] - 0.47, q[1], 0.66), (q[0] + 0.47, q[1], 0.66), (q[0], q[1], 1.36), (q[0], q[1], 0.10))
    def leche(x, y, gira=0, k=1, color=(0.012, 0.10, 0.62), dice='leche'):
        papel, tono = S.mat('leche', (0.92, 0.92, 0.90), rug=0.36, Coat_Weight=0.25), S.mat('leche-c', color, rug=0.36, Coat_Weight=0.25)
        a, h = 0.86, 3.2
        v = [(-a, -a, 0), (a, -a, 0), (a, a, 0), (-a, a, 0), (-a, -a, h), (a, -a, h), (a, a, h), (-a, a, h), (-a, -0.05, h + 0.86), (a, -0.05, h + 0.86), (a, 0.05, h + 0.86), (-a, 0.05, h + 0.86), (-a, -0.05, h + 1.22), (a, -0.05, h + 1.22), (a, 0.05, h + 1.22), (-a, 0.05, h + 1.22), (-a + 0.42, 0, h + 0.62), (a - 0.42, 0, h + 0.62)]
        f = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 9, 8), (6, 7, 11, 10), (8, 9, 13, 12), (10, 11, 15, 14), (9, 10, 14, 13), (11, 8, 12, 15), (12, 13, 14, 15), (5, 6, 17), (5, 17, 9), (17, 6, 10), (17, 10, 9), (7, 4, 16), (4, 8, 16), (16, 11, 7), (16, 8, 11), (3, 2, 1, 0)]
        me = bpy.data.meshes.new('leche'); me.from_pydata(v, [], f)
        c = S._pon('leche', me, papel); b = c.modifiers.new('b', 'BEVEL'); b.width, b.segments = 0.028, 3
        ps = [c, S.caja('franja', (2 * a + 0.012, 2 * a + 0.012, 0.95), (0, 0, 0.62), tono, radio=0.03, pasos=3), letrero(dice, 0.86, tono, (0, -a - 0.008, 1.92)), letrero(dice, 0.86, tono, (a + 0.008, 0, 1.92), (90, 0, 90))]
        o = junta('g-leche', ps, (x, y, 0), (0, 0, gira)); o.scale = (k, k, k)
    def jitomate(x, y, giro=(0, 0, 0), k=1, z=0):
        """Con sus gajos apenas marcados, su hoyito arriba y su rabito verde."""
        n, m, v = 96, 56, []
        for j in range(m + 1):
            t = math.pi * j / m
            for i in range(n):
                a = 2 * math.pi * i / n
                gajo = 1 + 0.045 * math.cos(5 * a + 0.4) * math.sin(t) ** 2 + 0.02 * math.cos(3 * a + 1.7) * math.sin(t)
                q = 0.66 * math.sin(t) * gajo
                h = 0.54 * math.cos(t) - 0.17 * math.exp(-(q / 0.20) ** 2) * (1 if t < 1.57 else -0.35)
                v.append((q * math.cos(a), q * math.sin(a), h))
        f = [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(m) for i in range(n)]
        me = bpy.data.meshes.new('jitomate'); me.from_pydata(v, [], f)
        for p in me.polygons: p.use_smooth = True
        verde = S.mat('rabito', (0.075, 0.20, 0.025), rug=0.55, Subsurface_Weight=0.2, Subsurface_Scale=0.03)
        mj = S.mat('jitomate', (0.66, 0.016, 0.008), rug=0.30, Subsurface_Weight=0.35, Subsurface_Scale=0.10, Coat_Weight=0.35, Coat_Roughness=0.10); p = piel(mj)
        nt = mj.node_tree; cerca = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(nt.nodes['Texture Coordinate'].outputs['Object'], cerca.inputs[0])
        alto_ = p.por(p.por(cerca.outputs['Z'], 1.35), p.por(p.ruido(2.4, 4), 0.42), 'ADD')
        pecas = p.rampa(p.celdas(24), (0.05, 0.0), (0.11, 1.0))
        p.color(p.rampa(p.por(p.por(alto_, -1, 'MULTIPLY'), 1.0, 'ADD'), (0.12, (0.62, 0.17, 0.018)), (0.34, (0.60, 0.030, 0.008)), (0.80, (0.56, 0.010, 0.006)))); p.relieve(p.ruido(5, 3), 0.06, 0.04); p.relieve(pecas, 0.05, 0.006)
        ps = [S._pon('jitomate', me, mj)]
        for h in range(5):
            a = 2 * math.pi * h / 5 + r.uniform(-0.2, 0.2); l = r.uniform(0.36, 0.50); sube = r.uniform(0.02, 0.12)
            pts = [[((0.05 + l * u / 7) * math.cos(a) - w * 0.085 * math.sin(math.pi * min(1, 0.12 + u / 7.6)) * math.sin(a), (0.05 + l * u / 7) * math.sin(a) + w * 0.085 * math.sin(math.pi * min(1, 0.12 + u / 7.6)) * math.cos(a), 0.395 + 0.12 * math.sin(math.pi * u / 8) + sube * (u / 7) ** 3 - 0.02 * abs(w)) for w in (-1, -0.5, 0, 0.5, 1)] for u in range(8)]
            ps.append(S.hoja('hojita', pts, verde))
        ps.append(alambre('rabo', [(0, 0, 0.36), (0.01, 0, 0.50), (0.05, 0.02, 0.62), (0.12, 0.03, 0.70)], 0.042, verde, radios=[1.3, 0.9, 0.85, 1.1]))
        o = junta('g-jito', ps, (x, y, z + 0.52 * k), giro); o.scale = (k, k, k)
    def bolsa(x, y, gira=0, k=1, dice='café', color=(0.020, 0.018, 0.018), letra=(0.92, 0.88, 0.80)):
        n, m, v = 28, 34, []
        for j in range(m + 1):
            t = j / m; z = 3.5 * t; g = 0.52 * (1 - max(0, (t - 0.55) / 0.45) ** 1.5) + 0.04
            for i in range(n):
                a = 2 * math.pi * i / n; c, s_ = math.cos(a), math.sin(a)
                u = 0.98 * math.copysign(abs(c) ** 0.45, c); w = g * math.copysign(abs(s_) ** 0.55, s_)
                ar = 0.03 * math.sin(5 * z + 3 * u) * (0.3 + t) + 0.02 * math.sin(11 * z - 4 * a)
                v.append((u * (1 + 0.02 * math.sin(3 * z)), w + ar, z))
        f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m) for i in range(n)] + [tuple(range(n - 1, -1, -1))]
        me = bpy.data.meshes.new('bolsa'); me.from_pydata(v, [], f)
        for p in me.polygons: p.use_smooth = True
        ps = [S._pon('bolsa', me, S.mat('bolsa', color, rug=0.34, relieve=(3, 0.25))), S.caja('doblez', (1.98, 0.16, 0.42), (0, 0, 3.62), S.mat('doblez', color, rug=0.34, relieve=(3, 0.2)), radio=0.04, giro=(6, 0, 0)), S.caja('et', (1.42, 0.02, 1.30), (0, -0.645, 1.55), S.mat('et', letra, rug=0.6), radio=0.008), letrero(dice, 0.62, S.mat('et-l', color, rug=0.6), (0, -0.662, 1.60))]
        o = junta('g-bolsa', ps, (x, y, 0), (0, 0, gira)); o.scale = (k, k, k)

    # ── La caja ──
    def moneda(x, y, z, k=1, giro=(0, 0, 0), dos=True, cara=False):
        """Canto estriado; de cara, sus cuentitas y su número."""
        if not hasattr(moneda, 'mallas'):
            moneda.mats = [S.mat('oro', (0.83, 0.56, 0.22), metal=1, rug=0.27), S.mat('plata', (0.70, 0.70, 0.71), metal=1, rug=0.27)]
            for m in moneda.mats: p = piel(m); p.relieve(p.ruido(24, 6, 0.7), 0.10, 0.01); p.brillo(p.rampa(p.ruido(5, 6, 0.7), (0.3, 0.20), (0.7, 0.40)))
            n, v, f = 180, [], []
            for q, h, raya in ((0.38, 0.002, 0), (0.575, 0.0, 0), (0.598, 0.014, 1), (0.598, 0.092, 1), (0.575, 0.106, 0), (0.555, 0.106, 0), (0.540, 0.090, 0), (0.38, 0.090, 0)):
                v += [((q - raya * 0.011 * (i % 2)) * math.cos(2 * math.pi * i / n), (q - raya * 0.011 * (i % 2)) * math.sin(2 * math.pi * i / n), h) for i in range(n)]
            f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(7) for i in range(n)]
            moneda.mallas = bpy.data.meshes.new('mon'); moneda.mallas.from_pydata(v, [], f)
        a, b = moneda.mats if dos else moneda.mats[1:] * 2
        ps = [S._pon('mon', moneda.mallas, a), S.torno('mon-c', [(0.0001, 0.004), (0.382, 0.004), (0.382, 0.094), (0.366, 0.098), (0.35, 0.088), (0.0001, 0.086)], b, pasos=64)]
        if cara:
            ps += [bola('cuenta', lambda t, _: (0.013 * math.sin(t), 0.010 * math.cos(t)), a, 8, 6, (0.515 * math.cos(q), 0.515 * math.sin(q), 0.091)) for q in [2 * math.pi * i / 44 for i in range(44)]]
            ps += [letrero('10', 0.46, b, (0, 0, 0.088), (0, 0, 0), 0.016), S.torno('filete', [(0.425, 0.088), (0.430, 0.097), (0.440, 0.097), (0.445, 0.088)], a, pasos=64)]
        o = junta('g-moneda', ps, (x, y, z), giro); o.scale = (k, k, k)
    def pila(x, y, n, k=1, dos=True):
        for i in range(n): moneda(x + r.uniform(-0.03, 0.03), y + r.uniform(-0.03, 0.03), i * 0.107 * k, k, (0, 0, r.uniform(-30, 30) if i == n - 1 else r.uniform(0, 360)), dos, i == n - 1)
    def rollo(x, y, giro=(0, 0, 0), k=1, z=0):
        """Un rollo de billetes con su liga. El dibujo es inventado: rayitas, marcos y un doscientos."""
        from PIL import Image, ImageDraw, ImageFilter, ImageFont
        import numpy as np
        f = os.path.join(S.dir, 'billete.png'); W, H = 2600, 900
        yy, xx = np.mgrid[0:H, 0:W].astype('f4'); lin = 0
        for a_, b_, c1, d_ in ((0.0062, 0.055, 26, 0.9), (0.0041, 0.071, 34, 0.7), (0.0090, 0.043, 18, 0.55)): lin = np.maximum(lin, d_ * (np.abs(np.sin((yy + c1 * np.sin(xx * a_)) * b_ * 3.2)) < 0.24))
        fondo_, tinta = np.array((196, 210, 178), 'f4'), np.array((44, 104, 74), 'f4')
        tono = 0.5 + 0.5 * np.sin(xx / W * 9 + 1); im = fondo_ + (np.array((150, 196, 170), 'f4') - fondo_) * tono[..., None]
        im = im + (tinta - im) * (0.62 * lin)[..., None]; im = Image.fromarray(np.clip(im, 0, 255).astype('u1')); d = ImageDraw.Draw(im)
        letra = ImageFont.truetype(orbita(), 250)
        for q in range(0, W, 1300):
            d.rectangle((q + 26, 40, q + 1274, H - 40), outline=(30, 82, 58), width=9); d.rectangle((q + 48, 62, q + 1252, H - 62), outline=(30, 82, 58), width=3)
            d.ellipse((q + 90, 160, q + 660, 740), fill=(214, 222, 196), outline=(30, 82, 58), width=6)
            for e in range(18, 280, 11): d.ellipse((q + 90 + e, 160 + e, q + 660 - e, 740 - e), outline=(96, 150, 118), width=2)
            d.text((q + 720, 330), '200', font=letra, fill=(24, 74, 52)); d.rectangle((q + 730, 640, q + 1190, 668), fill=(40, 98, 70))
        im.filter(ImageFilter.GaussianBlur(1.1)).save(f)
        pap = S.mat('billete', (0.6, 0.7, 0.6), rug=0.72, Subsurface_Weight=0.08, Subsurface_Scale=0.02); p = piel(pap); p.color(p.imagen(f)); p.relieve(p.ruido(6, 5, 0.6), 0.25, 0.03)
        n, vueltas, v = 420, 6.2, []
        for i in range(n + 1):
            a = 2 * math.pi * vueltas * i / n; q = 0.16 + 0.052 * a / (2 * math.pi) + 0.006 * math.sin(3.1 * a) * (i / n)
            v += [(q * math.cos(a), q * math.sin(a), 0.012 * math.sin(a * 1.7)), (q * math.cos(a), q * math.sin(a), 1.66 + 0.02 * math.sin(a * 1.3 + 1))]
        me = bpy.data.meshes.new('rollo'); me.from_pydata(v, [], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)]); uv = me.uv_layers.new()
        largo = [0.0]
        for i in range(n): largo.append(largo[-1] + math.dist(v[2 * i][:2], v[2 * i + 2][:2]))
        for p_ in me.polygons:
            p_.use_smooth = True
            for li, vi in zip(p_.loop_indices, p_.vertices): uv.data[li].uv = (largo[vi // 2] / (1.66 * W / H) + 0.31, vi % 2)
        c = S._pon('rollo', me, pap); m = c.modifiers.new('g', 'SOLIDIFY'); m.thickness = 0.016; ps = [c]
        for zz in (0.80, 0.90): ps.append(alambre('liga', [(0.505 * math.cos(q), 0.505 * math.sin(q), zz + 0.02 * math.sin(3 * q)) for q in [2 * math.pi * i / 14 for i in range(14)]], 0.032, S.mat('liga', (0.80, 0.42, 0.16), rug=0.5, Subsurface_Weight=0.3, Subsurface_Scale=0.03), cierra=True))
        o = junta('g-rollo', ps, (x, y, z), giro); o.scale = (k, k, k)
    def clavo(x, y, k=1, n=13):
        """Los recibos ensartados en su clavo."""
        ps = [S.torno('clavo-b', [(0.0001, 0), (0.86, 0), (0.92, 0.05), (0.90, 0.13), (0.72, 0.18), (0.0001, 0.20)], S.mat('clavo-b', (0.03, 0.03, 0.034), rug=0.3, metal=0.4), pasos=72), S.torno('clavo-p', [(0.045, 0.1), (0.045, 3.6), (0.0001, 3.95)], acero, pasos=24)]
        for i in range(n):
            w, h, z, a = r.uniform(1.5, 1.9), r.uniform(2.0, 2.9), 0.30 + i * 0.125 + r.uniform(0, 0.03), r.uniform(-38, 38)
            al = (r.uniform(0.02, 0.12), r.uniform(0.04, 0.22))
            pts = [[(-w / 2 + w * u / 8, -h / 2 + h * q / 10, al[0] * (2 * u / 8 - 1) ** 2 + al[1] * (2 * q / 10 - 1) ** 2 * (1 if q > 5 else 0.6)) for u in range(9)] for q in range(11)]
            ps.append(S.hoja('recibo', pts, S.mat('recibo', (0.92, 0.91, 0.87) if i % 4 else (0.98, 0.80, 0.22), rug=0.75, Subsurface_Weight=0.1, Subsurface_Scale=0.03), (0, 0, z), (0, 0, a)))
        o = junta('g-clavo', ps, (x, y, 0), (0, 0, 0)); o.scale = (k, k, k)
    def calculadora(x, y, gira=0, k=1, dice='7,480', parada=None):
        """`parada`: recargada en algo, con esos grados."""
        cu, te, tg, tr = S.mat('calc', (0.72, 0.70, 0.65), rug=0.42), S.mat('tecla', (0.90, 0.89, 0.85), rug=0.36), S.mat('tecla-g', (0.10, 0.10, 0.11), rug=0.36), S.mat('tecla-r', (0.85, 0.16, 0.02), rug=0.36)
        ps = [S.caja('calc', (2.7, 3.7, 0.46), (0, 0, 0), cu, radio=0.14, pasos=6), S.caja('calc-p', (2.26, 0.78, 0.05), (0, 1.22, 0.225), S.mat('calc-p', (0.02, 0.02, 0.02), rug=0.1), radio=0.02), S.caja('calc-l', (2.06, 0.60, 0.03), (0, 1.22, 0.245), S.mat('lcd', (0.42, 0.50, 0.36), rug=0.3), radio=0.01), letrero(dice, 0.52, S.mat('lcd-n', (0.03, 0.04, 0.03), rug=0.5), (0.94, 1.21, 0.263), (0, 0, 0), 0.001, 'RIGHT')]
        for j, fila in enumerate(('789/', '456x', '123-', '0.=+')):
            for i, t in enumerate(fila):
                p = (-0.87 + i * 0.58, 0.42 - j * 0.58, 0.27)
                m = tr if t == '=' else tg if i == 3 else te
                n_ = len(ps); ps.append(S.caja('t', (0.47, 0.46, 0.15), p, m, radio=0.055, pasos=4)); ps += [S.caja('ig', (0.17, 0.035, 0.006), (p[0], p[1] + s_, 0.348), te, radio=0.002, pasos=2) for s_ in (-0.045, 0.045)] if t == '=' else [letrero(t, 0.27, te if m is not te else tg, (p[0], p[1], 0.348), (0, 0, 0), 0.001)]
                for q in ps[n_:]: q['tecla'] = t
        o = junta('g-calc', ps, (x, y, 0.62 * k if parada is None else 0.23 * k + 1.85 * k * math.sin(math.radians(parada))), (13 if parada is None else parada, 0, gira)); o.scale = (k, k, k)
        if parada is None: S.caja('calc-pie', (2.4 * k, 0.3 * k, 0.75 * k), (x - math.sin(math.radians(gira)) * 1.35 * k, y + math.cos(math.radians(gira)) * 1.35 * k, 0.375 * k), cu, radio=0.05, giro=(0, 0, gira))
    def pluma(x, y, giro, k=1, color=(0.012, 0.08, 0.62), z=0.17):
        ps = [S.torno('pluma', [(0.0001, 0), (0.05, 0.02), (0.13, 0.42), (0.155, 0.46), (0.155, 3.1), (0.12, 3.16), (0.0001, 3.16)], S.mat('pluma', color, rug=0.22, Coat_Weight=0.4), pasos=40), S.torno('punta', [(0.0001, -0.14), (0.022, -0.12), (0.05, 0.03)], laton, pasos=24)]
        o = junta('g-pluma', ps, (x, y, z), giro); o.scale = (k, k, k)

    # ── El buró ──
    def lampara(x, y, k=1, color=(1.0, 0.62, 0.30), fuerza=420, esmalte=None):
        base = [(0.0001, 0), (1.05, 0), (1.10, 0.05), (1.06, 0.14), (0.60, 0.26), (0.30, 0.44), (0.22, 0.80), (0.42, 1.25), (0.56, 1.70), (0.46, 2.20), (0.20, 2.62), (0.12, 2.90), (0.12, 3.5), (0.0001, 3.5)]
        if esmalte:
            # de lámina esmaltada, blanca por dentro: la luz sale nada más para abajo
            fuera, dentro = S.mat('pantalla-e', esmalte, rug=0.24, relieve=(5, 0.03), Coat_Weight=0.7, Coat_Roughness=0.08), S.mat('pantalla-i', (0.95, 0.88, 0.76), rug=0.45)
            campana = [(2.10, 3.20), (2.06, 3.34), (1.86, 3.95), (1.52, 4.62), (1.05, 5.14), (0.52, 5.42), (0.0001, 5.50)]
            ps = [S.torno('lamp-b', base, laton, pasos=80), S.torno('lamp-pe', campana, fuera, pasos=120), S.torno('lamp-pi', [(max(0.0001, a - 0.05), b - 0.02) for a, b in campana], dentro, pasos=120)]
            ps.append(alambre('lamp-o', [(2.10 * math.cos(a), 2.10 * math.sin(a), 3.2) for a in [2 * math.pi * i / 40 for i in range(40)]], 0.04, laton, cierra=True))
            o = junta('g-lamp', ps, (x, y, 0), (0, 0, 0)); o.scale = (k, k, k)
            S.foco('foco-l', (x, y, 4.1 * k), fuerza, color, 0.32)
            return
        tela = S.mat('pantalla-l', (0.94, 0.86, 0.72), rug=0.9, relieve=(70, 0.15), Transmission_Weight=0.0, Subsurface_Weight=0.5, Subsurface_Scale=0.2)
        n = tela.node_tree; b = n.nodes['Principled BSDF']
        # la tela deja pasar la luz del foco
        t = n.nodes.new('ShaderNodeBsdfTranslucent'); t.inputs[0].default_value = (1.0, 0.80, 0.55, 1)
        mz = n.nodes.new('ShaderNodeMixShader'); mz.inputs[0].default_value = 0.62
        sal = n.nodes['Material Output']; n.links.new(b.outputs[0], mz.inputs[1]); n.links.new(t.outputs[0], mz.inputs[2]); n.links.new(mz.outputs[0], sal.inputs[0])
        ps = [S.torno('lamp-b', base, laton, pasos=80), S.torno('lamp-p', [(2.05, 3.2), (1.35, 5.9)], tela, pasos=96)]
        for q, z in ((2.05, 3.2), (1.35, 5.9)): ps.append(alambre('lamp-o', [(q * math.cos(a), q * math.sin(a), z) for a in [2 * math.pi * i / 24 for i in range(24)]], 0.035, laton, cierra=True))
        o = junta('g-lamp', ps, (x, y, 0), (0, 0, 0)); o.scale = (k, k, k)
        S.foco('foco-l', (x, y, 4.4 * k), fuerza, color, 0.32)
    def despertador(x, y, gira=0, k=1, hora=(10, 30), color=(0.60, 0.02, 0.018)):
        esm, cromo2 = S.mat('esmalte', color, rug=0.16, Coat_Weight=0.8), S.mat('cromo2', (0.84, 0.84, 0.85), metal=1, rug=0.12)
        ps = [S.torno('desp', [(0.0001, 0.52), (1.02, 0.52), (1.22, 0.40), (1.28, 0.20), (1.28, -0.36), (1.22, -0.50), (1.14, -0.50), (1.14, -0.36), (0.0001, -0.36)], esm, (0, 0, 0), 96, (-90, 0, 0)), S.torno('desp-a', [(1.13, -0.50), (1.19, -0.55), (1.26, -0.50), (1.26, -0.44), (1.13, -0.44)], cromo2, (0, 0, 0), 96, (-90, 0, 0)), S.torno('cara', [(0.0001, 0), (1.14, 0)], S.mat('cara', (0.92, 0.90, 0.84), rug=0.5), (0, -0.37, 0), 72, (90, 0, 0))]
        ng = S.mat('tinta', (0.015, 0.015, 0.018), rug=0.5)
        for i in range(12):
            a = math.radians(90 - 30 * (i + 1)); ps.append(letrero(str(i + 1), 0.33, ng, (0.87 * math.cos(a), -0.378, 0.87 * math.sin(a)), (90, 0, 0), 0.002))
        h, m = hora; am, ah = 360 * m / 60, 360 * ((h % 12) + m / 60) / 12
        for an, l, g in ((ah, 0.52, 0.085), (am, 0.80, 0.055)):
            a = math.radians(an); ps.append(S.caja('mano', (g, 0.022, l), (math.sin(a) * l * 0.42, -0.41, math.cos(a) * l * 0.42), ng, radio=0.01, giro=(0, an, 0)))
        ps.append(S.cilindro('eje', 0.075, 0.06, (0, -0.39, 0), esm, bisel=0.01, giro=(90, 0, 0)))
        domo = [(0.50 * math.cos(a), 0.44 * math.sin(a)) for a in [math.pi / 2 * i / 12 for i in range(12)]] + [(0.0001, 0.44)]
        for l in (1, -1):
            ps.append(S.torno('camp', [(0.44, 0.0), (0.52, -0.02)] + domo, cromo2, (0.72 * l, 0, 1.18), 56, (0, 32 * l, 0))); ps.append(S.cilindro('pata', 0.09, 0.62, (0.80 * l, 0, -1.42), cromo2, bisel=0.03, giro=(0, -26 * l, 0)))
        ps.append(alambre('asa', [(-0.62, 0, 1.55), (-0.5, 0, 2.0), (0, 0, 2.18), (0.5, 0, 2.0), (0.62, 0, 1.55)], 0.055, cromo2)); ps.append(S.cilindro('mart', 0.10, 0.34, (0, 0, 1.36), cromo2, bisel=0.03))
        o = junta('g-desp', ps, (x, y, 1.42 * k), (0, 0, gira)); o.scale = (k, k, k)
        return mundo(o, (-1, -0.43, 1), (1, -0.43, 1), (1, -0.43, -1), (-1, -0.43, -1))
    def vasoagua(x, y, k=1):
        v = S.vidrio('vaso-v', (0.985, 0.995, 1.0), rug=0.0, ior=1.45)
        ps = [S.torno('vaso-v', [(0.0001, 0.0), (0.62, 0.0), (0.68, 0.05), (0.78, 2.55), (0.765, 2.60), (0.73, 2.55), (0.635, 0.24), (0.0001, 0.20)], v, pasos=80), S.torno('agua', [(0.0001, 0.215), (0.625, 0.25), (0.700, 1.72), (0.0001, 1.72)], S.vidrio('agua', (0.93, 0.98, 1.0), rug=0.0, ior=1.33), pasos=80)]
        o = junta('g-vasoagua', ps, (x, y, 0), (0, 0, 0)); o.scale = (k, k, k)
    def libro(x, y, z=0, gira=0, color=(0.50, 0.06, 0.05), t=(3.6, 2.6, 0.52), k=1):
        ps = [S.caja('pasta', (t[0], t[1], 0.07), (0, 0, 0.035), S.mat('pasta', color, rug=0.55, relieve=(30, 0.05)), radio=0.02, pasos=3), S.caja('pasta2', (t[0], t[1], 0.07), (0, 0, t[2] - 0.035), S.mat('pasta', color, rug=0.55, relieve=(30, 0.05)), radio=0.02, pasos=3), S.caja('lomo', (0.09, t[1], t[2]), (-t[0] / 2 + 0.045, 0, t[2] / 2), S.mat('pasta', color, rug=0.55, relieve=(30, 0.05)), radio=0.03, pasos=3), S.caja('hojas', (t[0] - 0.22, t[1] - 0.16, t[2] - 0.12), (0.02, 0, t[2] / 2), S.mat('hojas', (0.88, 0.83, 0.72), rug=0.9, relieve=(60, 0.6, (0.05, 0.05, 6))), radio=0.01, pasos=2)]
        o = junta('g-libro', ps, (x, y, z), (0, 0, gira)); o.scale = (k, k, k)

    # ── Lo que trae de más un mostrador de verdad ──
    FUENTES = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'node_modules', '@fontsource')
    def pluma_de(cual):
        """Una letra de mano (homemade-apple, de pluma; caveat-brush, de plumón) en el formato que entiende Blender."""
        ruta = os.path.join(S.dir, '..', cual + '.ttf')
        if not os.path.exists(ruta):
            from fontTools.ttLib import TTFont
            ft = TTFont(os.path.join(FUENTES, cual, 'files', cual + '-latin-400-normal.woff2')); ft.flavor = None; ft.save(ruta)
        return ruta
    def calca(nombre, imagen, ancho, pos, giro=(0, 0, 0), rug=0.5, alto=None, brillo=0.0):
        """Una calcomanía pegada en una superficie: la imagen trae su transparencia. `imagen`: RGBA de numpy."""
        from PIL import Image
        f = os.path.join(S.dir, nombre + '.png'); Image.fromarray(imagen, 'RGBA').save(f)
        h = alto or ancho * imagen.shape[0] / imagen.shape[1]
        m = S.mat(nombre, (1, 1, 1), rug=rug, Coat_Weight=brillo); nt = m.node_tree
        im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(f); b = nt.nodes['Principled BSDF']
        nt.links.new(im.outputs['Color'], b.inputs['Base Color']); nt.links.new(im.outputs['Alpha'], b.inputs['Alpha'])
        return S.hoja(nombre, [[(-ancho / 2 + ancho * u / 2, h / 2 - h * v / 2, 0) for u in range(3)] for v in range(3)], m, pos, giro)
    def ruido2(n, celdas, semilla):
        """Ruido suave de 0 a 1 en un cuadro de n puntos."""
        import numpy as np
        g = np.random.default_rng(semilla).random((celdas + 2, celdas + 2)); u = np.linspace(0, celdas, n, endpoint=False); i = u.astype(int); f = u - i; f = f * f * (3 - 2 * f)
        a = g[i][:, i] * (1 - f) + g[i][:, i + 1] * f; b = g[i + 1][:, i] * (1 - f) + g[i + 1][:, i + 1] * f
        return a * (1 - f[:, None]) + b * f[:, None]
    def aro_cafe(x, y, r_=0.62, fuerza=0.8, color=(70, 34, 12), z=0.006, semilla=3):
        """La marca que deja una taza: más cargada en la orilla y sin cerrar."""
        import numpy as np
        N = 420; yy, xx = np.mgrid[0:N, 0:N].astype('f4'); xx, yy = (xx - N / 2) / (N / 2), (yy - N / 2) / (N / 2); ro, an = np.hypot(xx, yy), np.arctan2(yy, xx)
        n1, n2 = ruido2(N, 6, semilla), ruido2(N, 34, semilla + 1); ro = ro + (n1 - 0.5) * 0.035
        borde = np.exp(-((ro - 0.80) / 0.018) ** 2) + 0.55 * np.exp(-((ro - 0.70) / 0.05) ** 2) + 0.12 * (ro < 0.78)
        falta = np.clip(0.35 + 1.1 * np.sin(an * 0.5 + 0.9 + semilla) ** 2 + (n1 - 0.5) * 1.2, 0, 1)
        a = np.clip(borde * falta * (0.62 + 0.6 * n2) * fuerza, 0, 1)
        im = np.zeros((N, N, 4), 'u1'); im[..., :3] = color; im[..., 3] = (a * 255).astype('u1')
        return calca(f'aro-cafe-{semilla}', im, r_ * 2.5, (x, y, z), (0, 0, semilla * 40), rug=0.35)
    def cinta(pos, giro=(0, 0, 0), largo=1.6, ancho=0.46, dice='', k=1, color=(216, 196, 140), semilla=1):
        """Cinta canela de papel, amarillenta, con las puntas arrancadas y, si se quiere, escrita con plumón."""
        import numpy as np
        from PIL import Image, ImageDraw, ImageFont
        H = 220; W = int(H * largo / ancho); n1, n2 = np.resize(ruido2(max(W, H), 5, semilla), (H, W)) if W < H else ruido2(W, 7, semilla)[:H], ruido2(W, 60, semilla + 1)[:H]
        yy, xx = np.mgrid[0:H, 0:W].astype('f4')
        dientes = lambda s: 7 + 6 * np.interp(np.arange(H), np.linspace(0, H, 15), np.random.default_rng(s).random(15) * 2)
        a = 238 * np.clip((xx - dientes(semilla)[:, None]) / 2, 0, 1) * np.clip((W - 1 - xx - dientes(semilla + 5)[:, None]) / 2, 0, 1)
        c = np.array(color, 'f4')[None, None] * (0.86 + 0.16 * n1 + 0.10 * n2)[..., None]
        c *= (1 - 0.10 * (np.abs(((xx + 9 * n1) % 83) - 41) < 1.2))[..., None]  # las arruguitas del papel
        im = Image.fromarray(np.dstack([np.clip(c, 0, 255), a]).astype('u1'), 'RGBA')
        if dice:
            f = ImageFont.truetype(pluma_de('caveat-brush'), int(H * 0.78)); d = ImageDraw.Draw(im); w = d.textlength(dice, font=f)
            d.text(((W - w) / 2, H * 0.03), dice, font=f, fill=(26, 24, 40, 235))
        return calca(f'cinta-{semilla}-{dice or "sola"}'.replace(' ', '-'), np.asarray(im), largo * k, pos, giro, rug=0.62)
    def cartulina(renglones, ancho, pos, giro=(0, 0, 0), color=(214, 255, 40), alto=None, semilla=2):
        """Un letrero de cartulina fosforescente, escrito con plumón y doblado de una esquina."""
        import numpy as np
        from PIL import Image, ImageDraw, ImageFont, ImageFilter
        W = 900; H = int(W * (alto or ancho) / ancho); base_ = np.ones((H, W, 3), 'f4') * np.array(color, 'f4') * (0.95 + 0.06 * np.resize(ruido2(max(W, H), 5, semilla), (max(W, H), max(W, H)))[:H, :W, None])
        im = Image.fromarray(np.clip(base_, 0, 255).astype('u1')); d = ImageDraw.Draw(im); alto_r = H * 0.86 / len(renglones); g = np.random.default_rng(semilla)
        for i, t_ in enumerate(renglones):
            f = ImageFont.truetype(pluma_de('caveat-brush'), int(alto_r * 1.02)); w = d.textlength(t_, font=f)
            if w > W * 0.88: f = ImageFont.truetype(pluma_de('caveat-brush'), int(alto_r * 1.02 * W * 0.88 / w)); w = d.textlength(t_, font=f)
            d.text(((W - w) / 2 + g.uniform(-8, 8), H * 0.05 + i * alto_r + g.uniform(-5, 5)), t_, font=f, fill=(18, 16, 24))
        im = im.filter(ImageFilter.GaussianBlur(0.8)); f = os.path.join(S.dir, 'cartulina.png'); im.save(f)
        m = S.textura(S.mat('cartulina', (1, 1, 1), rug=0.72), f); h = alto or ancho
        pts = [[(-ancho / 2 + ancho * u / 12, 0.05 * math.sin(u / 12 * 3.1) + 0.16 * max(0, (u - 9) / 3) ** 2 * max(0, (v - 8) / 4) ** 2, h / 2 - h * v / 12) for u in range(13)] for v in range(13)]
        o = S.hoja('cartulina', pts, m, pos, giro); s_ = o.modifiers.new('g', 'SOLIDIFY'); s_.thickness = 0.012
        return o
    def migas(x, y, n, radio, color=(0.62, 0.42, 0.18), tam=0.035, z=0.0, semilla=8):
        """Pedacitos regados: masa, cilantro, lo que sea."""
        import numpy as np
        g = np.random.default_rng(semilla); m = S.mat('miga', color, rug=0.8, varia=0.3)
        for i in range(n):
            a, q = g.uniform(0, 6.28), radio * math.sqrt(g.uniform(0, 1)); s_ = tam * g.uniform(0.4, 1.4)
            o = bola('miga', lambda t, b_: (s_ * math.sin(t) * (1 + 0.35 * math.sin(3 * b_ + i)), s_ * 0.6 * math.cos(t)), m, 9, 6, (x + q * math.cos(a), y + q * math.sin(a) * 0.7, z + s_ * 0.5), (g.uniform(-30, 30), g.uniform(-30, 30), g.uniform(0, 360)))
    def pelitos(x, y, n, radio, color=(0.02, 0.014, 0.010), semilla=4):
        """Cabello recién cortado, en la barra de la barbería."""
        import numpy as np
        g = np.random.default_rng(semilla); m = S.mat('pelito', color, rug=0.45)
        for i in range(n):
            a, q = g.uniform(0, 6.28), radio * math.sqrt(g.uniform(0, 1)); l, c0, b_ = g.uniform(0.10, 0.34), g.uniform(-2.2, 2.2), g.uniform(0, 6.28); px, py = x + q * math.cos(a), y + q * math.sin(a) * 0.6
            alambre('pelito', [(px + l * t_ * math.cos(b_ + c0 * t_), py + l * t_ * math.sin(b_ + c0 * t_), 0.008 + 0.02 * math.sin(3.1 * t_) * g.uniform(0, 1)) for t_ in (0, 0.33, 0.66, 1)], 0.0045, m)
    def gota(x, y, k=0.08, color=(0.42, 0.030, 0.006), z=0.0, estira=1.0, giro=0):
        """Una gota de lo que sea, asentada."""
        m = S.mat('gota', color, rug=0.08, Coat_Weight=1.0, Coat_Roughness=0.03, Subsurface_Weight=0.2, Subsurface_Scale=0.02)
        o = S.torno('gota', [(0.0001, 0.34)] + [(math.sin(a), 0.34 * math.cos(a) ** 0.8) for a in [math.pi / 2 * i / 10 for i in range(1, 10)]] + [(1.0, 0.0), (0.0001, 0.0)], m, (x, y, z), 40, (0, 0, giro)); o.scale = (k * estira, k, k)
        return o
    def servilleta(x, y, k=1, semilla=5):
        """Una servilleta hecha bola."""
        import numpy as np
        g = np.random.default_rng(semilla); f = [(g.uniform(1, 5), g.uniform(1, 6), g.uniform(0, 6.28), g.uniform(0.03, 0.10)) for _ in range(16)]
        def fn(t_, a):
            q = 0.5 * (1 + sum(al * abs(math.sin(m_ * t_ + n_ * a + fa)) - al / 2 for m_, n_, fa, al in f))
            return q * math.sin(t_), q * 0.82 * math.cos(t_)
        o = bola('servilleta', fn, S.mat('serv-b', (0.88, 0.87, 0.84), rug=0.9, Subsurface_Weight=0.15, Subsurface_Scale=0.04, relieve=(14, 0.25)), 90, 60, (x, y, 0.36 * k), (20, 30, 40)); o.scale = (k, k, k)
        return o
    def plastico(o_, tam, pos, arrugas=0.30):
        """La funda de plástico con la que se cuida una calculadora: casi no se ve, nada más por sus brillos. Va pegada a `o_`."""
        m = bpy.data.materials.new('funda'); nt = m.node_tree; N, L = nt.nodes.new, nt.links.new; sale_ = nt.nodes['Material Output']
        co = N('ShaderNodeTexCoord'); al = None
        for esc, fu, est in ((0.30, arrugas, (0.5, 2.6, 1)), (0.80, arrugas * 0.35, (0.5, 3.4, 1))):
            mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = est; L(co.outputs['Object'], mp.inputs['Vector'])
            ru = N('ShaderNodeTexNoise'); ru.inputs['Scale'].default_value, ru.inputs['Detail'].default_value, ru.inputs['Distortion'].default_value = esc, 0.0, 0.6; L(mp.outputs['Vector'], ru.inputs['Vector'])
            bu = N('ShaderNodeBump'); bu.inputs['Strength'].default_value, bu.inputs['Distance'].default_value = fu, 0.22; L(ru.outputs[0], bu.inputs['Height'])
            if al: L(al, bu.inputs['Normal'])
            al = bu.outputs['Normal']
        br, tr, mz, fr = N('ShaderNodeBsdfGlossy'), N('ShaderNodeBsdfTransparent'), N('ShaderNodeMixShader'), N('ShaderNodeFresnel')
        br.inputs['Roughness'].default_value = 0.21; tr.inputs['Color'].default_value = (0.975, 0.97, 0.94, 1); fr.inputs['IOR'].default_value = 1.24
        L(al, br.inputs['Normal']); L(al, fr.inputs['Normal']); L(fr.outputs[0], mz.inputs[0]); L(tr.outputs[0], mz.inputs[1]); L(br.outputs[0], mz.inputs[2]); L(mz.outputs[0], sale_.inputs['Surface'])
        w, h = tam; n_ = 40
        pts = [[(-w / 2 + w * u / n_, h / 2 - h * v / n_, 0.035 * math.sin(u * 0.9 + v * 0.35) * math.sin(v * 0.5) + 0.05 * math.sin(v * 0.21 + u * 0.12)) for u in range(n_ + 1)] for v in range(n_ + 1)]
        p = S.hoja('funda', pts, m, pos); p.parent = o_
        return p

    return SimpleNamespace(**{k: v for k, v in locals().items() if k not in ('S', 'r')})

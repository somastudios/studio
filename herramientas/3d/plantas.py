"""El vivero de Soma: el teléfono (la planta que cuelga en todos los negocios), su lata y la guirnalda de focos.

Cada hoja es una malla con su nervadura, sus vetas amarillas y su caída; `guia` tiende una rama por donde se le diga y le
va poniendo hojas a un lado y al otro, cada una volteada a la luz."""
import math

import bpy
import numpy as np
from mathutils import Matrix, Vector


def vivero(S, r, c):
    m = {}

    def _nodos(nombre):
        mat = bpy.data.materials.new(nombre)
        nt = mat.node_tree
        b, sale = nt.nodes['Principled BSDF'], nt.nodes['Material Output']

        def mate(op, *q):
            n = nt.nodes.new('ShaderNodeMath')
            n.operation = op
            for i, v in enumerate(q):
                if isinstance(v, (int, float)):
                    n.inputs[i].default_value = v
                else:
                    nt.links.new(v, n.inputs[i])
            return n.outputs[0]

        def mez(f, a, b_):
            n = nt.nodes.new('ShaderNodeMix')
            n.data_type = 'RGBA'
            for i, v in ((0, f), (6, a), (7, b_)):
                if isinstance(v, tuple):
                    n.inputs[i].default_value = (*v, 1)
                elif isinstance(v, (int, float)):
                    n.inputs[i].default_value = v
                else:
                    nt.links.new(v, n.inputs[i])
            return n.outputs[2]

        def pasa(x, a, b_):  # de 0 a 1 entre a y b, suave
            n = nt.nodes.new('ShaderNodeMapRange')
            n.interpolation_type = 'SMOOTHSTEP'
            n.inputs['From Min'].default_value, n.inputs['From Max'].default_value = a, b_
            nt.links.new(x, n.inputs['Value'])
            return n.outputs['Result']

        def ruido(x, y, z, esc, det=3):
            co, n = nt.nodes.new('ShaderNodeCombineXYZ'), nt.nodes.new('ShaderNodeTexNoise')
            for i, v in enumerate((x, y, z)):
                nt.links.new(v, co.inputs[i])
            nt.links.new(co.outputs[0], n.inputs['Vector'])
            n.inputs['Scale'].default_value, n.inputs['Detail'].default_value = esc, det
            return n.outputs[0]

        return mat, nt, b, sale, mate, mez, pasa, ruido

    def verde():
        """La hoja del teléfono: verde con vetas crema que siguen la nervadura, encerada, y deja pasar luz."""
        if 'hoja' in m:
            return m['hoja']
        mat, nt, b, sale, mate, mez, pasa, ruido = _nodos('hoja')
        uv, sep, info = nt.nodes.new('ShaderNodeUVMap'), nt.nodes.new('ShaderNodeSeparateXYZ'), nt.nodes.new('ShaderNodeObjectInfo')
        nt.links.new(uv.outputs[0], sep.inputs[0])
        azar = info.outputs['Random']
        v = mate('SUBTRACT', mate('MULTIPLY', sep.outputs[0], 2.0), 1.0)
        a, u = mate('ABSOLUTE', v), sep.outputs[1]
        t = mate('SUBTRACT', u, mate('MULTIPLY', a, 0.34))  # las venas salen del centro y se van hacia la punta
        otro = mate('MULTIPLY', azar, 57.0)
        # las vetas: largas a lo largo de la vena, y unas hojas traen más que otras
        veta = ruido(mate('MULTIPLY', v, 1.15), mate('MULTIPLY', t, 5.2), otro, 1.9, 4)
        cuanta = mate('MULTIPLY_ADD', mate('FRACT', mate('MULTIPLY', azar, 7.31)), -0.13, 0.62)
        veta = pasa(mate('SUBTRACT', veta, cuanta), -0.012, 0.05)
        tono = ruido(v, u, otro, 1.6, 2)
        base = mez(pasa(tono, 0.35, 0.68), (0.018, 0.105, 0.016), (0.060, 0.235, 0.030))
        base = mez(mate('MULTIPLY', veta, 0.86), base, (0.62, 0.66, 0.16))
        nervio = mate('SUBTRACT', 1.0, pasa(a, 0.012, 0.050))
        vena = mate('ABSOLUTE', mate('SUBTRACT', mate('FRACT', mate('MULTIPLY', t, 7.5)), 0.5))
        vena = mate('MULTIPLY', mate('SUBTRACT', 1.0, pasa(vena, 0.0, 0.075)), mate('SUBTRACT', 1.0, pasa(a, 0.62, 0.96)))
        base = mez(mate('MULTIPLY', nervio, 0.55), base, (0.30, 0.46, 0.12))
        base = mez(mate('MULTIPLY', vena, 0.16), base, (0.26, 0.42, 0.10))
        nt.links.new(base, b.inputs['Base Color'])
        b.inputs['Roughness'].default_value = 0.34
        b.inputs['Coat Weight'].default_value, b.inputs['Coat Roughness'].default_value = 0.22, 0.22
        alto = mate('SUBTRACT', mate('MULTIPLY', ruido(v, u, otro, 4.2, 2), 0.5), mate('MULTIPLY_ADD', nervio, 0.9, mate('MULTIPLY', vena, 0.5)))
        bu = nt.nodes.new('ShaderNodeBump')
        bu.inputs['Strength'].default_value, bu.inputs['Distance'].default_value = 0.55, 0.03
        nt.links.new(alto, bu.inputs['Height'])
        nt.links.new(bu.outputs[0], b.inputs['Normal'])
        tr, mx = nt.nodes.new('ShaderNodeBsdfTranslucent'), nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(mez(0.5, base, (0.32, 0.62, 0.07)), tr.inputs[0])
        mx.inputs[0].default_value = 0.30
        nt.links.new(b.outputs[0], mx.inputs[1])
        nt.links.new(tr.outputs[0], mx.inputs[2])
        nt.links.new(mx.outputs[0], sale.inputs['Surface'])
        m['hoja'] = mat
        return mat

    def tallo():
        return m.setdefault('tallo', S.mat('tallo', (0.20, 0.34, 0.075), rug=0.42, Subsurface_Weight=0.1, Subsurface_Radius=(0.03, 0.05, 0.01)))

    ANCHO_U, ANCHO_W = [0, .04, .12, .24, .38, .55, .72, .86, .95, 1.0], [.30, .60, .87, 1.0, .985, .83, .57, .29, .11, .004]

    def malla(L, W, cae, dobla, sem, nu=20, nv=13):
        """Una hoja con forma de corazón, acostada sobre +y y con la cara hacia +z."""
        u, v = np.linspace(0, 1, nu) ** 0.92, np.linspace(-1, 1, nv)
        U, V = np.meshgrid(u, v, indexing='ij')
        A = np.abs(V)
        w = np.interp(U, ANCHO_U, ANCHO_W) * W / 2
        x = V * w
        y = U - 0.17 * A ** 1.5 * (1 - U) ** 2.2
        # la nervadura se va cayendo hacia la punta
        q = np.linspace(-0.25, 1, 80)
        f = cae * np.clip(q, 0, 1) ** 1.35
        my, mz = np.cumsum(np.cos(f)) / 80 * 1.25 * L, -np.cumsum(np.sin(f)) / 80 * 1.25 * L
        cero = np.interp(0, q, my), np.interp(0, q, mz)
        Y, Z, F = np.interp(y, q, my) - cero[0], np.interp(y, q, mz) - cero[1], np.interp(y, q, f)
        alza = np.abs(x) * math.tan(dobla) * (1 - 0.35 * U) - 0.16 * W * A ** 3.2 * (0.5 + 0.5 * U) + 0.020 * L * np.sin(U * 8.5 + sem + V * 1.4) * A ** 2
        P = np.stack([x, Y + alza * np.sin(F), Z + alza * np.cos(F)], -1).reshape(-1, 3)
        caras = [(i * nv + j, i * nv + j + 1, (i + 1) * nv + j + 1, (i + 1) * nv + j) for i in range(nu - 1) for j in range(nv - 1)]
        me = bpy.data.meshes.new('hoja')
        me.from_pydata(P.tolist(), [], caras)
        me.shade_smooth()
        uv = me.uv_layers.new()
        for p in me.polygons:
            for li, vi in zip(p.loop_indices, p.vertices):
                uv.data[li].uv = ((vi % nv) / (nv - 1), u[vi // nv])
        return me

    def hoja(pos, eje, cara, L, cae=0.7, dobla=0.24):
        """Una hoja que nace en `pos`, apunta a `eje` y le da la cara a `cara`."""
        me = malla(L, L * r.uniform(0.70, 0.80), cae, dobla, r.uniform(0, 6))
        y = Vector(eje).normalized()
        z = (Vector(cara) - y * Vector(cara).dot(y)).normalized()
        o = S._pon('hoja', me, verde())
        o.matrix_world = Matrix.Translation(Vector(pos)) @ Matrix((y.cross(z), y, z)).transposed().to_4x4()
        return o

    def _con_hoja(p, lado, cara, L, abajo=0.75, pecio=0.42):
        """El tallito y su hoja: sale de `p` hacia `lado` y la hoja cuelga."""
        lado, cara = Vector(lado).normalized(), Vector(cara).normalized()
        a = Vector(p)
        b = a + (lado * 0.62 + cara * 0.62 + Vector((0, 0, 0.30))).normalized() * L * pecio
        c.alambre('pecio', [tuple(a), tuple(a.lerp(b, 0.5) + Vector((0, 0, 0.05 * L))), tuple(b)], 0.020 * L ** 0.5 + 0.004, tallo())
        eje = lado * r.uniform(0.45, 0.85) + Vector((0, 0, -1)) * abajo + cara * 0.30
        hoja(b, eje, cara * 0.95 + Vector((r.uniform(-0.28, 0.28), 0, r.uniform(0.10, 0.45))), L, r.uniform(0.45, 1.0), r.uniform(0.14, 0.32))

    def suaviza(ps, paso=0.08):
        """Una línea suave por esos puntos, con pasos parejos."""
        p = np.array(ps, 'f8')
        e = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]])
        q = []
        for i in range(1, len(e) - 2):
            for t in np.linspace(0, 1, 24, endpoint=False):
                q.append(0.5 * (2 * e[i] + (e[i + 1] - e[i - 1]) * t + (2 * e[i - 1] - 5 * e[i] + 4 * e[i + 1] - e[i + 2]) * t * t + (3 * e[i] - e[i - 1] - 3 * e[i + 1] + e[i + 2]) * t ** 3))
        q = np.array(q + [p[-1]])
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
        t = np.linspace(0, s[-1], max(3, int(s[-1] / paso)))
        return np.stack([np.interp(t, s, q[:, i]) for i in range(3)], 1), s[-1]

    def guia(ps, cara, L=0.62, cada=0.46, grueso=0.034, desde=0.25):
        """Una rama por esos puntos. `cara`: hacia dónde voltean sus hojas; puede ser una función de qué tanto lleva."""
        q, largo = suaviza(ps)
        n = len(q)
        c.alambre('rama', [tuple(v) for v in q], grueso, tallo(), radios=[1.0 - 0.55 * i / (n - 1) for i in range(n)])
        s, k = desde, r.choice((-1, 1))
        while s < largo - 0.05:
            i = min(n - 2, int(s / largo * (n - 1)))
            t = Vector(q[i + 1] - q[i]).normalized()
            f = Vector(cara(s / largo) if callable(cara) else cara).normalized()
            lado = t.cross(f)
            if lado.length < 0.1:
                lado = Vector((1, 0, 0))
            baja = max(0, -t.z)  # si la rama va cayendo, las hojas se le acomodan a los lados
            _con_hoja(tuple(q[i]), lado.normalized() * k + t * 0.35, f, L * r.uniform(0.82, 1.14) * (1 - 0.42 * (s / largo) ** 1.6), 0.55 + 0.35 * baja)
            k = -k
            s += cada * r.uniform(0.78, 1.22) * (1 - 0.25 * s / largo)
        t = Vector(q[-1] - q[-3]).normalized()
        f = Vector(cara(1.0) if callable(cara) else cara).normalized()
        hoja(tuple(q[-1]), t + Vector((0, 0, -0.3)), f, L * 0.46, 0.5, 0.5)

    def mata(x, y, z, n=16, R=0.46, L=0.80, cara=(0, -1, 0)):
        """El copete: hojas que salen de la tierra para todos lados, más hacia quien mira."""
        for i in range(n):
            a = i * 2.39996 + r.uniform(-0.3, 0.3)
            d = Vector((math.cos(a), math.sin(a), 0))
            k = (i + 0.5) / n
            if k > 0.45 and d.dot(Vector(cara)) > 0.45:  # las de enfrente se quedan arriba: que se lea la lata
                k = r.uniform(0.18, 0.36)
            sube = (1.05 - 0.75 * k) * r.uniform(0.85, 1.15) * L
            p0 = Vector((x, y, z)) + d * R * 0.35 * k
            p1 = p0 + d * R * (0.35 + 1.05 * k) + Vector((0, 0, sube))
            c.alambre('pecio', [tuple(p0), tuple(p0.lerp(p1, 0.55) + Vector((0, 0, sube * 0.22)) - d * 0.06), tuple(p1)], 0.022, tallo())
            hoja(tuple(p1), d * 0.95 + Vector((0, 0, 0.15 - 0.75 * k)) + Vector(cara) * 0.25, Vector((0, 0, 0.75)) + Vector(cara) * 0.75 + d * 0.15, L * r.uniform(0.80, 1.12), r.uniform(0.6, 1.1), r.uniform(0.12, 0.28))

    def lata(x, y, z, color=(0.80, 0.42, 0.010), dice='chiles', k=1.0, g=0, letra=(0.62, 0.015, 0.012)):
        """Una lata de chiles que ya se vació: aquí nadie compra maceta."""
        ac = S.mat('hojalata', (0.74, 0.73, 0.71), metal=1, rug=0.26, relieve=(9, 0.05))
        R_, A_ = 0.80, 1.50
        perfil = [(0.0001, 0.02), (R_ - 0.06, 0.02), (R_ + 0.015, 0.0), (R_ + 0.03, 0.035), (R_, 0.07), (R_, 0.20)]
        for i in range(3):
            perfil += [(R_, 0.20 + i * 0.03), (R_ - 0.018, 0.215 + i * 0.03)]
        perfil += [(R_, 0.30), (R_, A_ - 0.14), (R_, A_ - 0.05), (R_ + 0.03, A_ - 0.02), (R_ + 0.015, A_ + 0.012), (R_ - 0.03, A_), (R_ - 0.045, A_ - 0.03), (R_ - 0.05, 0.1)]
        ps = [S.torno('lata', perfil, ac), S.torno('papel', [(R_ + 0.004, 0.30), (R_ + 0.006, A_ - 0.12)], S.mat('etiqueta', color, rug=0.40, Coat_Weight=0.25, relieve=(4, 0.03)))]
        for z0, z1 in ((0.30, 0.42), (A_ - 0.24, A_ - 0.12)):
            ps.append(S.torno('franja', [(R_ + 0.007, z0), (R_ + 0.007, z1)], S.mat('franja', letra, rug=0.4)))
        ps.append(S.torno('tierra', [(0.0001, A_ - 0.15), (0.4, A_ - 0.13), (R_ - 0.05, A_ - 0.18)], S.mat('tierra', (0.030, 0.018, 0.010), rug=0.95, relieve=(16, 0.9))))
        # el nombre va pegado a la curva de la lata
        o = c.letrero(dice, 0.46, S.mat('letra', letra, rug=0.4), (0, 0, 0), (0, 0, 0), 0.002)
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        bpy.data.objects.remove(o)
        for v in me.vertices:
            a = v.co.x / (R_ + 0.01) - math.pi / 2
            v.co = ((R_ + 0.010) * math.cos(a), (R_ + 0.010) * math.sin(a), v.co.y + 0.665)
        ps.append(S._pon('nombre', me, me.materials[0] if me.materials else S.mat('letra', letra, rug=0.4)))
        o = c.junta('g-lata', ps, (x, y, z), (0, 0, g))
        o.scale = (k, k, k)
        return z + (A_ - 0.15) * k

    def foco(p, k=1.0, giro=(0, 0, 0)):
        """Un foco de guirnalda, colgando de `p`. Se prende con lo demás (S.encender)."""
        ng = m.setdefault('zocalo', S.mat('zocalo', (0.012, 0.012, 0.013), rug=0.42))
        vi = m.setdefault('bulbo', S.vidrio('bulbo', (1.0, 0.84, 0.58), rug=0.0, ior=1.12))
        if 'hilo' not in m:
            h = m['hilo'] = S.mat('hilo', (0.20, 0.13, 0.07), rug=0.5, Emission_Color=(1.0, 0.56, 0.20))
            S.encender.append((h.node_tree.nodes['Principled BSDF'], 80))
        ps = [S.torno('zocalo', [(0.0001, 0.0), (0.055, 0.0), (0.072, -0.02), (0.072, -0.17), (0.060, -0.19), (0.0001, -0.19)][::-1], ng, pasos=28)]
        bola = [(0.050, -0.18), (0.062, -0.215)] + [(0.155 * math.sin(t), -0.352 - 0.155 * math.cos(t)) for t in np.linspace(math.radians(156), 0.0, 20)]
        ps.append(S.torno('bulbo', [(max(1e-4, a), b) for a, b in bola][::-1], vi, pasos=40))
        ps.append(S.torno('hilo', [(0.0001, -0.42), (0.020, -0.41), (0.030, -0.36), (0.026, -0.29), (0.012, -0.24), (0.0001, -0.23)], m['hilo'], pasos=16))
        o = c.junta('g-foco', ps, p, giro)
        o.scale = (k, k, k)

    def guirnalda(ganchos, cuelga=0.36, por=3, k=1.0, grueso=0.022):
        """El cable va de gancho en gancho, colgando entre uno y otro, con sus focos."""
        ng = m.setdefault('cable', S.mat('cable', (0.014, 0.014, 0.015), rug=0.5))
        for a, b in zip(ganchos, ganchos[1:]):
            a, b = Vector(a), Vector(b)
            f = lambda t: a.lerp(b, t) - Vector((0, 0, cuelga * (1 - (2 * t - 1) ** 2) * (1 + 0.05 * math.sin(a.x * 3))))
            c.alambre('cable', [tuple(f(t)) for t in np.linspace(0, 1, 26)], grueso, ng)
            for i in range(por):
                t = (i + 0.5) / por + r.uniform(-0.03, 0.03)
                foco(tuple(f(t)), k * r.uniform(0.96, 1.04), (r.uniform(-7, 7), r.uniform(-7, 7), r.uniform(0, 360)))
        for g in ganchos:
            S.cilindro('gancho', 0.035, 0.05, (g[0], g[1] + 0.02, g[2] + 0.005), m.setdefault('laton', S.mat('laton', (0.80, 0.55, 0.22), metal=1, rug=0.3)), bisel=0.01, giro=(90, 0, 0))

    from types import SimpleNamespace
    return SimpleNamespace(hoja=hoja, guia=guia, mata=mata, lata=lata, foco=foco, guirnalda=guirnalda, verde=verde, tallo=tallo, malla=malla, suaviza=suaviza)

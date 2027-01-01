"""El cuadro de «mañana» en su marco: laca negra sobre roja, gastada en los filos, y la estampa flotando sobre su respaldo.
enmarca(S, x, y, z, w, recarga) lo para en una repisa; w es lo ancho por fuera."""
import math
import os

import bpy
import numpy as np
from mathutils import Matrix, Vector

from papel import lineal, malla

DECO = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'deco')
HOJA = 4440 / 6920


def _imagen(m, ruta, datos=False):
    n = m.node_tree.nodes.new('ShaderNodeTexImage')
    n.image = bpy.data.images.load(ruta, check_existing=True)
    n.interpolation = 'Cubic'
    if datos:
        n.image.colorspace_settings.name = 'Non-Color'
    return n


def mat_hoja(S, alto=0.6):
    """La estampa: su color, su relieve, y la tinta tantito más lisa que el papel."""
    m = S.mat('estampa', (0.9, 0.88, 0.8), rug=0.86)
    t, b = m.node_tree, next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    c, h = _imagen(m, os.path.join(DECO, 'manana.png')), _imagen(m, os.path.join(DECO, 'manana-alto.png'), True)
    t.links.new(c.outputs['Color'], b.inputs['Base Color'])
    bu = t.nodes.new('ShaderNodeBump')
    bu.inputs['Strength'].default_value, bu.inputs['Distance'].default_value = alto, 0.012
    t.links.new(h.outputs['Color'], bu.inputs['Height'])
    t.links.new(bu.outputs['Normal'], b.inputs['Normal'])
    t.links.new(c.outputs['Alpha'], b.inputs['Alpha'])
    return m


def mat_laca(S):
    """Negoro: abajo va laca roja y encima negra. Con los años la mano gasta los filos y sale el rojo."""
    m = S.mat('laca', (0.02, 0.015, 0.018), rug=0.26)
    t, b = m.node_tree, next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    N = lambda k, **v: (lambda n: ([setattr(n, a, z) for a, z in v.items()], n)[1])(t.nodes.new(k))
    uv = N('ShaderNodeUVMap')
    sp = N('ShaderNodeSeparateXYZ')
    t.links.new(uv.outputs[0], sp.inputs[0])
    tx = N('ShaderNodeTexCoord')
    ru = N('ShaderNodeTexNoise')
    ru.inputs['Scale'].default_value, ru.inputs['Detail'].default_value, ru.inputs['Roughness'].default_value = 7.0, 8.0, 0.66
    t.links.new(tx.outputs['Object'], ru.inputs['Vector'])
    su = N('ShaderNodeMath', operation='MULTIPLY_ADD')  # filo (v) más ruido
    t.links.new(ru.outputs[0], su.inputs[0])
    su.inputs[1].default_value = 0.95
    t.links.new(sp.outputs['Y'], su.inputs[2])
    ra = N('ShaderNodeValToRGB')
    ra.color_ramp.elements[0].position, ra.color_ramp.elements[1].position = 1.13, 1.19
    ra.color_ramp.elements[0].position = 0.86
    ra.color_ramp.elements[1].position = 0.92
    di = N('ShaderNodeMath', operation='MULTIPLY')
    t.links.new(su.outputs[0], di.inputs[0])
    di.inputs[1].default_value = 0.62
    t.links.new(di.outputs[0], ra.inputs[0])
    mx = N('ShaderNodeMix', data_type='RGBA')
    t.links.new(ra.outputs[0], mx.inputs[0])
    mx.inputs[6].default_value, mx.inputs[7].default_value = (0.012, 0.009, 0.011, 1), (*lineal(176, 30, 22)[:3], 1)
    t.links.new(mx.outputs[2], b.inputs['Base Color'])
    bu = N('ShaderNodeBump')
    bu.inputs['Strength'].default_value, bu.inputs['Distance'].default_value = 0.25, 0.01
    t.links.new(ru.outputs[0], bu.inputs['Height'])
    t.links.new(bu.outputs['Normal'], b.inputs['Normal'])
    return m


def enmarca(S, x, y, z, w=1.62, recarga=5.0, giro=0.0, vidrio=False, alto=0.6):
    k = w
    an, aire = 0.062 * k, 0.050 * k            # lo ancho del palo, y el respaldo que se asoma
    pw = k - 2 * (an + aire)
    ph = pw / HOJA
    ih, iw = ph + 2 * aire, pw + 2 * aire
    H = ih + 2 * an
    fo = 0.055 * k                             # lo grueso
    col = S.s.collection
    laca = mat_laca(S)
    # el perfil del palo: (hacia adentro, hacia enfrente, qué tan filo es)
    P = [(0, 0, 0.1), (0, 0.72, 0.35), (0.03, 0.90, 1.0), (0.10, 1.0, 1.0), (0.22, 1.02, 0.15), (0.62, 1.0, 0.0), (0.84, 0.93, 0.15), (0.92, 0.84, 1.0), (0.95, 0.70, 0.9), (1.0, 0.45, 0.25), (1.0, 0.0, 0.1)]
    T = []
    e = [(-k / 2, 0), (k / 2, 0), (k / 2, H), (-k / 2, H)]
    for i in range(4):
        a, b = np.array(e[i], float), np.array(e[(i + 1) % 4], float)
        d = (b - a) / np.linalg.norm(b - a)
        n = np.array((-d[1], d[0]))
        n_u = 24
        G = np.zeros((len(P), n_u, 3))
        V = np.zeros((len(P), n_u))
        for j, (q, s, f) in enumerate(P):
            A, B = a + d * q * an + n * q * an, b - d * q * an + n * q * an  # a inglete
            t = np.linspace(0, 1, n_u)[:, None]
            L = A * (1 - t) + B * t
            G[j] = np.c_[L[:, 0], np.full(n_u, -s * fo), L[:, 1]]
            V[j] = f
        o = malla('palo', G, laca, col)
        uv = o.data.uv_layers[0].data
        for l in o.data.loops:
            j, m_ = divmod(l.vertex_index, n_u)
            uv[l.index].uv = (m_ / n_u, V[j, 0])
        for p in o.data.polygons:
            p.use_smooth = True
        T.append(o)
    res = S.mat('respaldo', lineal(232, 222, 202), rug=0.95, relieve=(90, 0.05))
    u, v = np.meshgrid(np.linspace(-iw / 2 - an * 0.3, iw / 2 + an * 0.3, 2), np.linspace(an * 0.7 + ih + an * 0.3, an * 0.7, 2))
    T.append(malla('respaldo', np.dstack([u, np.full_like(u, -0.10 * fo), v]), res, col))
    # la hoja: flota tantito y no está perfectamente plana
    u, v = np.meshgrid(np.linspace(-pw / 2, pw / 2, 40), np.linspace(an + aire + ph, an + aire, 60))
    q, r_ = (u / pw * 2), ((v - an - aire) / ph * 2 - 1)
    alza = 0.012 * k * (0.35 + 0.65 * np.clip(np.abs(q) ** 6 + np.abs(r_) ** 8, 0, 1)) + 0.003 * k * np.sin(q * 2.2 + r_ * 3.1)
    hoja = malla('estampa', np.dstack([u, -0.10 * fo - alza, v]), mat_hoja(S, alto), col)
    T.append(hoja)
    if vidrio:
        g = S.mat('vidrio-m', (1, 1, 1), rug=0.03)
        t = g.node_tree
        for n in list(t.nodes):
            if n.type != 'OUTPUT_MATERIAL':
                t.nodes.remove(n)
        sal = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL')
        gl, tr, mi, fr = (t.nodes.new(a) for a in ('ShaderNodeBsdfGlossy', 'ShaderNodeBsdfTransparent', 'ShaderNodeMixShader', 'ShaderNodeFresnel'))
        gl.inputs['Roughness'].default_value, fr.inputs['IOR'].default_value = 0.02, 1.45
        t.links.new(fr.outputs[0], mi.inputs[0]); t.links.new(tr.outputs[0], mi.inputs[1]); t.links.new(gl.outputs[0], mi.inputs[2]); t.links.new(mi.outputs[0], sal.inputs[0])
        u, v = np.meshgrid(np.linspace(-iw / 2, iw / 2, 2), np.linspace(an + ih, an, 2))
        T.append(malla('vidrio', np.dstack([u, np.full_like(u, -0.62 * fo), v]), g, col))
    v_ = bpy.data.objects.new('cuadro-manana', None)
    col.objects.link(v_)
    for o in T:
        o.parent = v_
    v_.location, v_.rotation_euler = (x, y, z), (math.radians(-recarga), math.radians(giro), 0)
    return v_, T, hoja, H

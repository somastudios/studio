"""Papel periódico para Blender: cómo se rasga, cómo se imprime, cómo deja pasar la luz y cómo se dobla.

Medidas: 1 unidad son 10 cm (igual que herramientas/3d/base.py).
"""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
HOJAS = SALE = os.path.join(AQUI, 'sale')  # lo que se imprime y lo que se renderiza: no se sube
MASC = os.path.join(SALE, 'masc')
os.makedirs(MASC, exist_ok=True)


def lineal(r, g, b):
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(f(v / 255) for v in (r, g, b))


GALLETA = lineal(224, 213, 190)
BLANCO = lineal(246, 241, 230)
TINTA = lineal(26, 23, 22)


# ── cómo se rasga ──
def ruido1(n, r, octavas, base=3, picos=0.5):
    """Una línea quebrada: suma de quebradas cada vez más finas. `picos`: 0 redondo, 1 puras puntas."""
    t = np.linspace(0, 1, n)
    y = np.zeros(n)
    for o in range(octavas):
        f = base * 2 ** o
        p = r.uniform(-1, 1, f + 3)
        recta = np.interp(t * f, np.arange(f + 3), p)
        i = np.floor(t * f).astype(int)
        k = t * f - i
        k = k * k * (3 - 2 * k)
        suave = p[i] * (1 - k) + p[i + 1] * k
        y += (recta * picos + suave * (1 - picos)) * 0.52 ** o
    return y


def mascara(nombre, w, h, semilla, mordida=(1, 0.25, 1, 0.25), fibra=1.0, orilla=0.05, lado=900):
    """R: dónde hay papel. G: dónde quedó la tinta (lo demás es la fibra blanca que sale al rasgar).

    `mordida` es cuánto se muerde cada lado (arriba, derecha, abajo, izquierda): a lo largo de la fibra
    sale casi derecho y a lo ancho sale mordido. 0 es corte de tijera. `orilla`: margen, en partes del lado corto.
    """
    r = np.random.default_rng(semilla)
    k = lado / max(w, h)
    W, H = max(64, int(w * k)), max(64, int(h * k))
    m = orilla * min(W, H)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    amp = m * 0.62
    fino = np.asarray(Image.fromarray((r.uniform(0, 1, (H // 2 + 1, W // 2 + 1)) * 255).astype(np.uint8)).resize((W, H), Image.BILINEAR), np.float32) / 255 - 0.5

    def lado_de(n, q):
        if q <= 0:
            return np.full(n, m * 0.7) + np.linspace(-1, 1, n) * r.uniform(-0.3, 0.3) * m, np.zeros(n)
        borde = m + ruido1(n, r, 6, 3, 0.35 + 0.5 * min(1, q)) * amp * q + np.linspace(-1, 1, n) * r.uniform(-0.4, 0.4) * m * 0.6
        # la fibra blanca sale a pedazos: en unos lados mucha y en otros nada
        pela = np.clip(ruido1(n, r, 5, 4, 0.7) * 0.9 + 0.25, 0, None) * m * 0.62 * fibra * (0.25 + 0.75 * min(1, q))
        return borde, pela

    (a, pa), (d, pd), (b, pb), (i, pi) = lado_de(W, mordida[0]), lado_de(H, mordida[1]), lado_de(W, mordida[2]), lado_de(H, mordida[3])
    dist = np.minimum.reduce([y - a[None, :], (H - 1 - y) - b[None, :], x - i[:, None], (W - 1 - x) - d[:, None]])
    tinta = np.minimum.reduce([y - (a + pa)[None, :], (H - 1 - y) - (b + pb)[None, :], x - (i + pi)[:, None], (W - 1 - x) - (d + pd)[:, None]])
    R = np.clip((dist + fino * 3.2) * 0.9 + 0.5, 0, 1)
    G = np.clip((tinta + fino * 4.5) * 0.7 + 0.5, 0, 1)
    f = os.path.join(MASC, nombre + '.png')
    Image.fromarray((np.dstack([R, G, np.zeros_like(R)]) * 255).astype(np.uint8)).save(f)
    return f


def hoyo(nombre, W, H, semilla, centro, radios, picos=11, muerde=0.3, pela=0.09, rayos=()):
    """El hoyo de un papel roto con el dedo, en fracciones de su hoja. R: papel que queda. G: tinta que queda."""
    r = np.random.default_rng(semilla)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    dx, dy = (x / W - centro[0]) / radios[0], (y / H - centro[1]) / radios[1]
    ang = (np.arctan2(dy, dx) / (2 * np.pi)) % 1
    n = 4096
    base = ruido1(n, r, 7, picos, 0.75)
    cierra = np.linspace(0, 1, n)
    base = base * (1 - np.clip((cierra - 0.94) / 0.06, 0, 1)) + base[0] * np.clip((cierra - 0.94) / 0.06, 0, 1)
    borde = 1 + base * muerde
    vuelta = np.linspace(0, 2 * np.pi, n)
    for a, largo, ancho in rayos:  # las grietas que salen del hoyo: ángulo, qué tan lejos llegan y qué tan anchas son
        d = np.abs((vuelta - math.radians(a) + np.pi) % (2 * np.pi) - np.pi)
        borde = np.maximum(borde, largo * np.clip(1 - d / ancho, 0, 1) ** 1.35 * (1 + 0.10 * ruido1(n, r, 5, 40, 0.9)))
    pel = np.clip(ruido1(n, r, 6, 14, 0.7) * 0.8 + 0.45, 0.06, None) * pela
    q = (ang * (n - 1)).astype(int)
    rad = np.hypot(dx, dy)
    fino = r.normal(0, 1, (H, W)).astype(np.float32)
    px = 1 / (radios[1] * H)
    R = np.clip((rad - borde[q]) / px * 0.7 + fino * 0.5 + 0.5, 0, 1)
    G = np.clip((rad - borde[q] - pel[q]) / px * 0.5 + fino * 0.8 + 0.5, 0, 1)
    f = os.path.join(MASC, nombre + '.png')
    Image.fromarray((np.dstack([R, G, np.zeros_like(R)]) * 255).astype(np.uint8)).save(f)
    return f


# ── de qué está hecho ──
_IM = {}


def imagen(ruta, datos=False):
    ruta = os.path.abspath(ruta)
    if ruta not in _IM:
        im = bpy.data.images.load(ruta)
        if datos:
            im.colorspace_settings.name = 'Non-Color'
        _IM[ruta] = im
    return _IM[ruta]


def papel(nombre, pagina, caja=(0, 0, 1, 1), masc=None, atras=None, pasa=0.22, hoyo_mundo=None, tono=1.0, color=GALLETA, arruga=0.25, detras=0.07, ruido=1.0, gasta=0.0, clara=0.0):
    """`caja`: qué pedazo de la página va aquí (x0, y0, x1, y1, con y hacia abajo). `pasa`: cuánta luz deja pasar.
    `hoyo_mundo`: (imagen, x0, z0, x1, z1), un hoyo que atraviesa todas las hojas según dónde están en el mundo."""
    m = bpy.data.materials.new(nombre)
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = N['Principled BSDF']
    sale = N['Material Output']

    def n(tipo, **k):
        q = N.new(tipo)
        for c, v in k.items():
            setattr(q, c, v)
        return q

    def mezcla(modo, fac, a, c):
        q = n('ShaderNodeMix', data_type='RGBA', blend_type=modo)
        q.inputs[0].default_value = fac if not hasattr(fac, 'links') else 1
        if hasattr(fac, 'links'):
            L.new(fac, q.inputs[0])
        for s, v in ((q.inputs[6], a), (q.inputs[7], c)):
            if hasattr(v, 'links'):
                L.new(v, s)
            else:
                s.default_value = (*v, 1)
        return q.outputs[2]

    uv = n('ShaderNodeTexCoord').outputs['UV']
    x0, y0, x1, y1 = caja

    def tex(ruta, caja_, datos=False, volteada=False):
        ax0, ay0, ax1, ay1 = caja_
        mp = n('ShaderNodeMapping')
        mp.inputs['Location'].default_value = ((ax1 if volteada else ax0), 1 - ay1, 0)
        mp.inputs['Scale'].default_value = ((ax0 - ax1 if volteada else ax1 - ax0), ay1 - ay0, 1)
        L.new(uv, mp.inputs['Vector'])
        t = n('ShaderNodeTexImage', interpolation='Cubic', extension='REPEAT')
        t.image = imagen(ruta, datos)
        L.new(mp.outputs[0], t.inputs[0])
        return t.outputs['Color']

    imp = tex(pagina, caja)
    if gasta:  # la tinta barata: picadita, y en lo negro grande se ve el papel
        tg = n('ShaderNodeTexCoord').outputs['Object']
        pica, nube = n('ShaderNodeTexNoise'), n('ShaderNodeTexNoise')
        pica.inputs['Scale'].default_value, pica.inputs['Detail'].default_value = 26, 4
        nube.inputs['Scale'].default_value, nube.inputs['Detail'].default_value = 0.9, 3
        for q in (pica, nube):
            L.new(tg, q.inputs['Vector'])
        ra = n('ShaderNodeMapRange')
        ra.inputs['From Min'].default_value, ra.inputs['From Max'].default_value = 0.60, 0.72
        ra.inputs['To Max'].default_value = 0.62 * gasta
        L.new(pica.outputs[0], ra.inputs['Value'])
        rb = n('ShaderNodeMapRange')
        rb.inputs['From Min'].default_value, rb.inputs['From Max'].default_value = 0.42, 0.75
        rb.inputs['To Max'].default_value = 0.11 * gasta
        L.new(nube.outputs[0], rb.inputs['Value'])
        su = n('ShaderNodeMath', operation='ADD')
        L.new(ra.outputs['Result'], su.inputs[0])
        L.new(rb.outputs['Result'], su.inputs[1])
        cg = n('ShaderNodeCombineColor')
        for k in range(3):
            L.new(su.outputs[0], cg.inputs[k])
        imp = mezcla('ADD', 1.0, imp, cg.outputs[0])
    # el papel: galleta, con su grano y sus fibritas
    co = n('ShaderNodeTexCoord').outputs['Object']
    g1 = n('ShaderNodeTexNoise')
    g1.inputs['Scale'].default_value, g1.inputs['Detail'].default_value = 2.2, 6
    L.new(co, g1.inputs['Vector'])
    g2 = n('ShaderNodeTexNoise')
    g2.inputs['Scale'].default_value, g2.inputs['Detail'].default_value = 70, 3
    L.new(co, g2.inputs['Vector'])

    def tono_de(entra, lo, hi):
        q = n('ShaderNodeMapRange')
        q.inputs['From Min'].default_value, q.inputs['From Max'].default_value = 0.3, 0.7
        q.inputs['To Min'].default_value, q.inputs['To Max'].default_value = lo, hi
        L.new(entra, q.inputs['Value'])
        return q.outputs['Result']

    base = [c * tono for c in color]
    hs = n('ShaderNodeHueSaturation')
    hs.inputs['Color'].default_value = (*base, 1)
    mu = n('ShaderNodeMath', operation='MULTIPLY')
    L.new(tono_de(g1.outputs[0], 1 - 0.06 * ruido, 1 + 0.05 * ruido), mu.inputs[0])
    L.new(tono_de(g2.outputs[0], 1 - 0.055 * ruido, 1 + 0.045 * ruido), mu.inputs[1])
    L.new(mu.outputs[0], hs.inputs['Value'])
    blanco = hs.outputs['Color']
    if atras:
        rev = tex(atras, caja, volteada=True)
        blanco_t = mezcla('MULTIPLY', detras, blanco, rev)
    else:
        rev, blanco_t = None, blanco
    if clara:  # la letra deslavada, para que encima se lea otra cosa (una cara)
        imp = mezcla('MIX', clara, imp, (1, 1, 1))
    # la tinta nunca es negra del todo
    tinta = mezcla('MIX', imp, TINTA, (1, 1, 1))
    frente = mezcla('MULTIPLY', 1.0, blanco_t, tinta)
    luz = mezcla('MULTIPLY', 0.85, frente, rev) if rev else frente
    alfa = None
    if masc:
        sm = n('ShaderNodeSeparateColor')
        L.new(tex(masc, (0, 0, 1, 1), True), sm.inputs[0])
        frente = mezcla('MIX', sm.outputs[1], [c * tono for c in BLANCO], frente)
        luz = mezcla('MIX', sm.outputs[1], [c * tono for c in BLANCO], luz)
        alfa = sm.outputs[0]
    if hoyo_mundo:
        f, wx0, wz0, wx1, wz1 = hoyo_mundo
        pos = n('ShaderNodeNewGeometry').outputs['Position']
        s3, c3 = n('ShaderNodeSeparateXYZ'), n('ShaderNodeCombineXYZ')
        L.new(pos, s3.inputs[0])
        for eje, lo, hi, sal in ((0, wx0, wx1, 0), (2, wz0, wz1, 1)):
            q = n('ShaderNodeMapRange')
            q.inputs['From Min'].default_value, q.inputs['From Max'].default_value = lo, hi
            L.new(s3.outputs[eje], q.inputs['Value'])
            L.new(q.outputs['Result'], c3.inputs[sal])
        t = n('ShaderNodeTexImage', interpolation='Linear', extension='EXTEND')
        t.image = imagen(f, True)
        L.new(c3.outputs[0], t.inputs[0])
        sh = n('ShaderNodeSeparateColor')
        L.new(t.outputs['Color'], sh.inputs[0])
        frente = mezcla('MIX', sh.outputs[1], [c * tono for c in BLANCO], frente)
        luz = mezcla('MIX', sh.outputs[1], [c * tono for c in BLANCO], luz)
        if alfa is None:
            alfa = sh.outputs[0]
        else:
            mm = n('ShaderNodeMath', operation='MULTIPLY')
            L.new(alfa, mm.inputs[0])
            L.new(sh.outputs[0], mm.inputs[1])
            alfa = mm.outputs[0]
    L.new(frente, b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.82
    b.inputs['Specular IOR Level'].default_value = 0.18
    bu = n('ShaderNodeBump')
    bu.inputs['Strength'].default_value, bu.inputs['Distance'].default_value = arruga, 0.05
    a1 = n('ShaderNodeTexNoise')
    a1.inputs['Scale'].default_value, a1.inputs['Detail'].default_value, a1.inputs['Distortion'].default_value = 1.7, 8, 0.6
    L.new(co, a1.inputs['Vector'])
    L.new(a1.outputs[0], bu.inputs['Height'])
    L.new(bu.outputs[0], b.inputs['Normal'])
    cara = b.outputs[0]
    if pasa:
        tr = n('ShaderNodeBsdfTranslucent')
        L.new(luz, tr.inputs['Color'])
        mx = n('ShaderNodeMixShader')
        mx.inputs[0].default_value = pasa
        L.new(cara, mx.inputs[1])
        L.new(tr.outputs[0], mx.inputs[2])
        cara = mx.outputs[0]
    if alfa is not None:
        tp = n('ShaderNodeBsdfTransparent')
        mx = n('ShaderNodeMixShader')
        L.new(alfa, mx.inputs[0])
        L.new(tp.outputs[0], mx.inputs[1])
        L.new(cara, mx.inputs[2])
        cara = mx.outputs[0]
    L.new(cara, sale.inputs['Surface'])
    return m


# ── cómo se dobla ──
def malla(nombre, P, mat, col):
    """`P`: (filas, columnas, 3), de arriba a la izquierda hacia abajo a la derecha."""
    f, c, _ = P.shape
    i = np.arange(f * c).reshape(f, c)
    caras = np.dstack([i[1:, :-1], i[1:, 1:], i[:-1, 1:], i[:-1, :-1]]).reshape(-1, 4)
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(P.reshape(-1, 3).tolist(), [], caras.tolist())
    uv = me.uv_layers.new(name='UVMap')
    u, v = np.meshgrid(np.linspace(0, 1, c), np.linspace(1, 0, f))
    uvs = np.dstack([u, v]).reshape(-1, 2)[caras.reshape(-1)]
    uv.data.foreach_set('uv', uvs.astype(np.float32).reshape(-1))
    me.polygons.foreach_set('use_smooth', [True] * len(caras))
    me.materials.append(mat)
    o = bpy.data.objects.new(nombre, me)
    col.objects.link(o)
    return o


def campo(f, c, r, octavas=3, base=2):
    """Ondas suaves de dos dimensiones, de -1 a 1, para que ninguna hoja esté tiesa."""
    z = np.zeros((f, c))
    for o in range(octavas):
        n = base * 2 ** o
        g = r.uniform(-1, 1, (n + 1, n + 1)).astype(np.float32)
        z += np.asarray(Image.fromarray(g).resize((c, f), Image.BICUBIC)) * 0.5 ** o
    return z / 1.75


def planeta(S, radio, pos, fuerza=1.0, giro=(0.3, 0.2, 2.1), nubes=None, azul=(8, 46, 190), orilla=(120, 178, 255)):
    """El planeta de la portada: un mar azul con nubes de verdad y su orilla de aire."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radio, location=pos, segments=128, ring_count=64, rotation=giro)
    o = bpy.context.object
    for p in o.data.polygons:
        p.use_smooth = True
    m = bpy.data.materials.new('planeta')
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = N['Principled BSDF']
    t = N.new('ShaderNodeTexImage')
    t.image = imagen(nubes or os.path.join(SALE, 'nubes.png'), True)
    L.new(N.new('ShaderNodeTexCoord').outputs['UV'], t.inputs[0])
    mx = N.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    mx.inputs[6].default_value, mx.inputs[7].default_value = (*lineal(*azul), 1), (*lineal(236, 244, 255), 1)
    L.new(t.outputs[0], mx.inputs[0])
    fr = N.new('ShaderNodeLayerWeight')
    fr.inputs[0].default_value = 0.28
    m2 = N.new('ShaderNodeMix')
    m2.data_type = 'RGBA'
    L.new(fr.outputs['Facing'], m2.inputs[0])
    L.new(mx.outputs[2], m2.inputs[6])
    m2.inputs[7].default_value = (*lineal(*orilla), 1)
    L.new(m2.outputs[2], b.inputs['Emission Color'])
    L.new(mx.outputs[2], b.inputs['Base Color'])
    b.inputs['Emission Strength'].default_value = fuerza
    b.inputs['Roughness'].default_value = 0.3
    o.data.materials.append(m)
    return o

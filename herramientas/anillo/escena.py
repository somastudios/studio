"""El anillo de Soma: un planeta azul y, a su alrededor, 59 bloques de vidrio con una pantalla adentro.

Todo se arma aquí y lo usan los demás guiones (foto.py, intro.py…). El planeta mide 1 de radio y el
anillo gira sobre el plano XY. Los cuadros salen en luz lineal (EXR); el brillo y el color se
revelan aparte, en revela.py."""
import math
import os

import bpy
from mathutils import Matrix, Vector

from orden import orden

SALE = os.environ.get('SOMA_WEB3D', '/tmp/soma-web3d')
PANT = os.path.join(SALE, 'pantallas')
NUBES = os.path.join(SALE, 'nubes-real.png')
rad = math.radians
s = None


def nueva(w, h, muestras):
    global s
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    r, c = s.render, s.cycles
    r.engine, c.device, c.shading_system = 'CYCLES', 'CPU', True
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    c.samples, c.use_adaptive_sampling, c.adaptive_threshold = muestras, True, 0.02
    c.use_denoising, c.denoiser = True, 'OPENIMAGEDENOISE'
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 9, 2, 4, 8, 12
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect, c.blur_glossy = 6, 0.4
    r.use_persistent_data = True
    r.image_settings.file_format, r.image_settings.color_depth, r.image_settings.color_mode = 'OPEN_EXR', '16', 'RGBA'
    r.film_transparent = True  # el cielo sale vacío: detrás va la letra de la página
    s.view_settings.view_transform = 'Raw'
    w = bpy.data.worlds.new('w')
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
    return s


# ── herramientas ──
def mat(nombre):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    n = m.node_tree.nodes
    n.clear()
    return m, n, m.node_tree.links, n.new('ShaderNodeOutputMaterial')


def osl(n, codigo, entradas, salidas=(('C', 'NodeSocketShader'),)):
    """Un nodo con código OSL. Los enchufes se ponen a mano porque a esta copia de Blender le falta el módulo que los lee."""
    import cycles.osl as co
    t = bpy.data.texts.new('sombra.osl')
    t.write(codigo)
    x = n.new('ShaderNodeScript')
    x.mode = 'INTERNAL'
    errores = []
    ok, _, byte, h = co.update_internal_script(lambda a, b: errores.append(b), t)
    if not ok:
        raise SystemExit('OSL no compiló: ' + ' '.join(map(str, errores)))
    for k, v in entradas.items():
        e = x.inputs.new('NodeSocketVector' if isinstance(v, (tuple, list, Vector)) else 'NodeSocketFloat', k, identifier=k)
        e.default_value = v
    for k, tipo in salidas:
        x.outputs.new(tipo, k, identifier=k)
    x.bytecode, x.bytecode_hash = byte, h
    return x


def malla(nombre, vs, fs, uvs=None, liso=True):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(vs, [], fs)
    if uvs:
        u = me.uv_layers.new(name='uv')
        for i, l in enumerate(me.loops):
            u.data[i].uv = uvs[l.vertex_index]
    me.update()
    if liso:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return me


def pon(me, *mats, padre=None):
    o = bpy.data.objects.new(me.name, me)
    s.collection.objects.link(o)
    for m in mats:
        o.data.materials.append(m)
    if padre:
        o.parent = padre
    return o


# ── el planeta ──
ATMOS = '''
float dens(point p, float H){ return exp(-max(0, length(p) - 1) / H); }
shader atmos(vector L = vector(0,0,1), float Ra = 1.03, float HR = .006, float HM = .002, float E = 5, float azul = 1, output closure color C = 0){
  vector d = -normalize(I); point o = P;
  if (dot(Ng, I) < 0) { C = transparent(); return; }
  float b = dot(o, d), h = sqrt(max(0, b*b - dot(o,o) + Ra*Ra)), t1 = -b + h, g = b*b - dot(o,o) + 1;
  if (g > 0 && -b - sqrt(g) > 0) t1 = -b - sqrt(g);
  color bR = color(.046, .108, .265) / HR; bR *= mix(color(1), color(.62, .86, 1.12), azul);
  float bM = .022 / HM;
  int pasos = 26; float ds = t1 / pasos; color sR = 0, sM = 0; float oR = 0, oM = 0;
  for (int i = 0; i < pasos; i++) {
    point p = o + d * ds * (i + .5); float dR = dens(p, HR) * ds, dM = dens(p, HM) * ds; oR += dR; oM += dM;
    float bl = dot(p, L), q = sqrt(max(0, dot(p,p) - bl*bl)), ve = bl > 0 ? 1 : smoothstep(.997, 1.004, q);
    if (ve > 0) {
      float hl = sqrt(max(0, bl*bl - dot(p,p) + Ra*Ra)), tl = -bl + hl, dl = tl / 6, aR = 0, aM = 0;
      for (int j = 0; j < 6; j++) { point k = p + L * dl * (j + .5); aR += dens(k, HR) * dl; aM += dens(k, HM) * dl; }
      color T = exp(-(bR * (oR + aR) + color(bM * 1.1 * (oM + aM)))) * ve;
      sR += T * dR; sM += T * dM;
    }
  }
  float mu = dot(d, L), k = .78;
  float fR = 3 / (16 * M_PI) * (1 + mu*mu), fM = 3 / (8 * M_PI) * ((1 - k*k) * (1 + mu*mu)) / ((2 + k*k) * pow(1 + k*k - 2*k*mu, 1.5));
  color T = exp(-(bR * oR + color(bM * 1.1 * oM)));
  C = emission() * (E * (sR * bR * fR + sM * bM * fM)) + transparent() * T;
}'''


def esfera(nombre, r, u=384, v=192):
    vs, fs, uv = [], [], []
    for j in range(v + 1):
        t = math.pi * j / v
        for i in range(u + 1):
            a = 2 * math.pi * i / u
            vs.append((r * math.sin(t) * math.cos(a), r * math.sin(t) * math.sin(a), r * math.cos(t)))
            uv.append((i / u, 1 - j / v))
    for j in range(v):
        for i in range(u):
            a = j * (u + 1) + i
            fs.append((a, a + u + 1, a + u + 2, a + 1))
    return malla(nombre, vs, fs, uv)


def planeta(L, E, mar=(0.004, 0.032, 0.20), giro=0.0, atm=True, nube=1.0):
    img = bpy.data.images.load(NUBES)
    img.colorspace_settings.name = 'Non-Color'

    def nubes(n, l, corre=(0, 0), interp='Cubic'):
        t = n.new('ShaderNodeTexImage')
        t.image, t.interpolation, t.extension = img, interp, 'REPEAT'
        mp, uv = n.new('ShaderNodeMapping'), n.new('ShaderNodeUVMap')
        uv.uv_map = 'uv'
        mp.inputs['Location'].default_value = (corre[0], corre[1], 0)
        l.new(uv.outputs[0], mp.inputs[0])
        l.new(mp.outputs[0], t.inputs[0])
        return t.outputs[0]

    m, n, l, sale = mat('mar')
    p = n.new('ShaderNodeBsdfPrincipled')
    p.inputs['Base Color'].default_value = (*mar, 1)
    p.inputs['Roughness'].default_value = 0.5
    p.inputs['Specular IOR Level'].default_value = 0.2
    l.new(p.outputs[0], sale.inputs[0])
    o = pon(esfera('mar', 1), m)
    # las nubes van en su propia capa, tantito arriba: así le hacen sombra de verdad al mar
    m, n, l, sale = mat('nubes')
    t = nubes(n, l)
    rampa = n.new('ShaderNodeMapRange')
    rampa.interpolation_type = 'SMOOTHSTEP'
    rampa.inputs['From Min'].default_value, rampa.inputs['From Max'].default_value = 0.02, 0.62
    rampa.inputs['To Max'].default_value = 0.98 * nube
    l.new(t, rampa.inputs['Value'])
    d = n.new('ShaderNodeBsdfDiffuse')
    d.inputs['Color'].default_value = (0.88, 0.90, 0.94, 1)
    bm = n.new('ShaderNodeBump')
    bm.inputs['Strength'].default_value, bm.inputs['Distance'].default_value = 0.85, 0.012
    l.new(t, bm.inputs['Height'])
    l.new(bm.outputs[0], d.inputs['Normal'])
    tr, mx = n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeMixShader')
    l.new(rampa.outputs[0], mx.inputs[0])
    l.new(tr.outputs[0], mx.inputs[1])
    l.new(d.outputs[0], mx.inputs[2])
    l.new(mx.outputs[0], sale.inputs[0])
    c = pon(esfera('nubes', 1.0032), m)
    c.rotation_euler = o.rotation_euler = (0, 0, giro)
    if atm:
        m, n, l, sale = mat('atmos')
        x = osl(n, ATMOS, dict(L=tuple(L), Ra=1.045, HR=0.0068, HM=0.0024, E=E, azul=1.0))
        l.new(x.outputs[0], sale.inputs[0])
        a = pon(esfera('atmos', 1.045, 256, 128), m)
        a.visible_shadow = False
        a.visible_diffuse = a.visible_glossy = False
    return o, c


def sol(L, E, angulo=0.6):
    d = bpy.data.lights.new('sol', 'SUN')
    d.energy, d.angle, d.color = E, rad(angulo), (1, 0.97, 0.93)
    o = bpy.data.objects.new('sol', d)
    s.collection.objects.link(o)
    o.rotation_euler = Vector(L).to_track_quat('Z', 'Y').to_euler()
    return o


def relleno(cam, fuerza):
    """Una luz azul casi apagada del lado de la noche, para que el planeta no sea un hoyo."""
    d = bpy.data.lights.new('relleno', 'SUN')
    d.energy, d.angle, d.color = fuerza, rad(40), (0.30, 0.52, 1)
    o = bpy.data.objects.new('relleno', d)
    s.collection.objects.link(o)
    v = cam.matrix_world.to_3x3() @ Vector((-0.75, 0.25, 0.62))
    o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
    return o


# ── los bloques de vidrio ──
def contorno(w, h, r, n=10):
    ps = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1):
            a = rad(a0 + 90 * i / n)
            ps.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return ps


def bloque(nombre, w, h, g, r, bisel, pasos=4):
    """Una placa de esquinas redondas, con todas las orillas boleadas. Mira hacia -y."""
    capas = []
    for i in range(pasos + 1):
        a = math.pi / 2 * i / pasos
        capas.append((-g / 2 + bisel * (1 - math.sin(a)), bisel * (1 - math.cos(a))))
    capas = [(y, d) for y, d in reversed(capas)] + [(-y, d) for y, d in capas]
    capas.sort(key=lambda c: c[0])
    vs, fs = [], []
    n = len(contorno(w, h, r))
    for y, d in capas:
        vs += [(px, y, pz) for px, pz in contorno(w - 2 * d, h - 2 * d, max(1e-4, r - d))]
    for j in range(len(capas) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            fs.append((a, b, b + n, a + n))
    fs.append(tuple(range(n - 1, -1, -1))[::-1])
    fs.append(tuple(range((len(capas) - 1) * n, len(capas) * n))[::-1])
    me = malla(nombre, vs, fs, [(min(0.96, max(0.04, x / w + 0.5)), min(0.97, max(0.03, z / h + 0.5))) for x, _, z in vs])
    for f in list(me.polygons)[-2:]:
        f.use_smooth = False
    import bmesh
    b = bmesh.new()
    b.from_mesh(me)
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    b.to_mesh(me)
    b.free()
    return me


def lamina(nombre, w, h, r, y):
    """La pantalla: un plano de esquinas redondas con su imagen por los dos lados."""
    ps = contorno(w, h, r)
    vs = [(x, y, z) for x, z in ps]
    return malla(nombre, vs, [tuple(range(len(ps)))], [(x / w + 0.5, z / h + 0.5) for x, z in ps], False)


W, H, G, R = 0.172, 0.298, 0.046, 0.030  # ancho, alto, grueso y esquina de cada bloque
RA = 2.06  # radio del anillo
ALZA = 0.0  # qué tan arriba del plano van
PISO = -H / 2 - 0.012  # el polvo pasa por debajo, como si estuvieran parados en él


def vidrio(ruta, fuerza):
    """Acrílico grueso: la luz de la pantalla se escapa por los cantos, como en un letrero de acrílico."""
    m, n, l, sale = mat('v-' + os.path.basename(ruta))
    p = n.new('ShaderNodeBsdfPrincipled')
    p.inputs['Base Color'].default_value = (0.97, 0.985, 1, 1)
    p.inputs['Transmission Weight'].default_value = 1
    p.inputs['IOR'].default_value = 1.49
    t, uv, e = n.new('ShaderNodeTexImage'), n.new('ShaderNodeUVMap'), n.new('ShaderNodeEmission')
    t.image, t.extension, t.interpolation = bpy.data.images.load(ruta, check_existing=True), 'EXTEND', 'Linear'
    uv.uv_map = 'uv'
    l.new(uv.outputs[0], t.inputs[0])
    l.new(t.outputs[0], e.inputs[0])
    # cuánto es canto: de frente nada, de lado todo
    tc, sep, ab, cu, su = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeMath'), n.new('ShaderNodeMapRange'), n.new('ShaderNodeAddShader')
    l.new(tc.outputs['Normal'], sep.inputs[0])
    ab.operation = 'ABSOLUTE'
    l.new(sep.outputs[1], ab.inputs[0])
    cu.inputs['From Min'].default_value, cu.inputs['From Max'].default_value = 0.93, 0.25
    cu.inputs['To Max'].default_value = fuerza * 0.62
    l.new(ab.outputs[0], cu.inputs['Value'])
    l.new(cu.outputs[0], e.inputs['Strength'])
    ro = n.new('ShaderNodeMapRange')
    ro.inputs['From Min'].default_value, ro.inputs['From Max'].default_value, ro.inputs['To Max'].default_value = 0.985, 0.8, 0.07
    l.new(ab.outputs[0], ro.inputs['Value'])
    l.new(ro.outputs[0], p.inputs['Roughness'])
    l.new(p.outputs[0], su.inputs[0])
    l.new(e.outputs[0], su.inputs[1])
    # para las sombras es transparente
    lp, tr, mx = n.new('ShaderNodeLightPath'), n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeMixShader')
    l.new(lp.outputs['Is Shadow Ray'], mx.inputs[0])
    l.new(su.outputs[0], mx.inputs[1])
    l.new(tr.outputs[0], mx.inputs[2])
    l.new(mx.outputs[0], sale.inputs[0])
    return m


def pantalla(ruta, fuerza=1.0):
    m, n, l, sale = mat('p-' + os.path.basename(ruta))
    e, t, uv = n.new('ShaderNodeEmission'), n.new('ShaderNodeTexImage'), n.new('ShaderNodeUVMap')
    t.image = bpy.data.images.load(ruta, check_existing=True)
    t.interpolation, t.extension = 'Cubic', 'EXTEND'
    uv.uv_map = 'uv'
    # por atrás se ve derecha también
    geo, sep, inv, mz, com = n.new('ShaderNodeNewGeometry'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeMath'), n.new('ShaderNodeMix'), n.new('ShaderNodeCombineXYZ')
    l.new(uv.outputs[0], sep.inputs[0])
    inv.operation = 'SUBTRACT'
    inv.inputs[0].default_value = 1
    l.new(sep.outputs[0], inv.inputs[1])
    l.new(geo.outputs['Backfacing'], mz.inputs[0])
    l.new(sep.outputs[0], mz.inputs[2])
    l.new(inv.outputs[0], mz.inputs[3])
    l.new(mz.outputs[0], com.inputs[0])
    l.new(sep.outputs[1], com.inputs[1])
    l.new(com.outputs[0], t.inputs[0])
    e.inputs['Strength'].default_value = fuerza
    l.new(t.outputs[0], e.inputs[0])
    l.new(e.outputs[0], sale.inputs[0])
    return m


def anillo(fuerza=1.0, radio=RA, gira=0.0):
    """Devuelve los 59 bloques: cada uno es un objeto vacío con su vidrio y su pantalla."""
    mv = bloque('bloque', W, H, G, R, 0.0095)
    ml = lamina('lamina', W - 0.020, H - 0.020, R - 0.010, 0.0)
    los = []
    L = orden(PANT)
    for i, x in enumerate(L):
        e = bpy.data.objects.new(f'b{i:02d}', None)
        s.collection.objects.link(e)
        ruta = os.path.join(PANT, x['ruta'].replace('/', '-') + '.png')
        pon(mv.copy(), vidrio(ruta, fuerza), padre=e)
        pon(ml.copy(), pantalla(ruta, fuerza), padre=e)
        a = gira + 2 * math.pi * i / len(L)
        e.location = (radio * math.sin(a), -radio * math.cos(a), ALZA)
        e.rotation_euler = (0, 0, a)
        los.append(e)
    return los


def polvo(L, E, r0=1.38, r1=2.95, cuanto=0.5, luz=1.0, gira=0.0):
    """El polvo fino del anillo: bandas apenas visibles, con la sombra del planeta y la luz de cada pantalla encima."""
    vs, fs, uv, N, K = [], [], [], 256, 2
    for j in range(K):
        r = r0 + (r1 - r0) * j / (K - 1)
        for i in range(N + 1):
            a = 2 * math.pi * i / N
            vs.append((r * math.cos(a), r * math.sin(a), PISO))
            uv.append((j / (K - 1), i / N))
    for i in range(N):
        fs.append((i, i + 1, i + N + 2, i + N + 1))
    lin = lambda h: tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5))
    cs = [lin(x['color']) for x in orden(PANT)]
    m, n, l, sale = mat('polvo')
    x = osl(n, '''
float az(float i){ return cellnoise(i + .5); }
float ruido(float x){ float i = floor(x), f = x - i; f = f*f*(3-2*f); return mix(az(i), az(i+1), f); }
shader polvo(vector L = vector(0,0,1), float E = 5, float r0 = 1.4, float r1 = 2.7, float cuanto = .1, float luz = 1, float gira = 0, float RA = 2, output closure color C = 0){
  color cs[NN] = {CC};
  float r = length(vector(P[0], P[1], 0)); float t = (r - r0) / (r1 - r0);
  float b = .44 * ruido(r * 9) + .30 * ruido(r * 31 + 7) + .18 * ruido(r * 110 + 3) + .08 * ruido(r * 330);
  b = .12 + .88 * pow(smoothstep(.20, .86, b), 1.4);
  b *= .42 * (1 - .86 * exp(-pow((r - 2.36) / .022, 2)) - .5 * exp(-pow((r - 1.74) / .012, 2)));
  // los hilos: unas cuantas órbitas finas y bien marcadas
  float hr[9] = {1.52, 1.66, 1.79, 1.905, 2.225, 2.31, 2.44, 2.60, 2.79}, hf[9] = {.30, .55, .35, .95, 1.0, .40, .62, .34, .22};
  float hilo = 0; for (int i = 0; i < 9; i++) hilo += hf[i] * (exp(-pow((r - hr[i]) / .0032, 2)) + .16 * exp(-pow((r - hr[i]) / .016, 2)));
  float orilla = smoothstep(0, .22, t) * (1 - smoothstep(.62, 1, t));
  float bl = dot(P, L), q = sqrt(max(0, dot(P,P) - bl*bl)), ve = bl > 0 ? 1 : smoothstep(.985, 1.02, q);
  vector d = -normalize(I); float mu = dot(d, L), k = .66;
  float fase = .25 + .75 * (1 - k*k) / pow(1 + k*k - 2*k*mu, 1.5);
  float a = clamp((cuanto * b * orilla / max(.12, abs(d[2])) + hilo * 1.15) * .34, 0, .85);
  color sol = color(.80, .88, 1) * (E * .055 * fase * ve);
  // lo que le toca de las pantallas más cercanas
  float g = (atan2(P[0], -P[1]) - gira) / (2 * M_PI) * NN; color ll = 0;
  for (int i = -2; i <= 2; i++) { float j = floor(g + .5) + i; float dx = (g - j) * 2 * M_PI * RA / NN, dy = r - RA; int h = (int)mod(j, NN); ll += cs[h] * exp(-(dx*dx + dy*dy * .55) / .0085) + cs[h] * .16 * exp(-(dx*dx + dy*dy) / .06); }
  C = emission() * (sol * a + ll * luz * (.05 + .55 * a)) + transparent() * (1 - a);
}'''.replace('NN', str(len(cs))).replace('CC', ', '.join('color(%.3f,%.3f,%.3f)' % c for c in cs)), dict(L=tuple(L), E=E, r0=r0, r1=r1, cuanto=cuanto, luz=luz, gira=gira, RA=RA))
    l.new(x.outputs[0], sale.inputs[0])
    o = pon(malla('polvo', vs, fs, uv, False), m)
    o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
    return o


def camara(lejos, rumbo, alza, rueda, mm, corre=(0, 0), mira=(0, 0, 0), f=None, foco=None):
    """La cámara gira alrededor de `mira`: rumbo y alza en grados. `corre` recorre el encuadre, en anchos de imagen."""
    c = bpy.data.objects.get('cam') or bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    if c.name not in s.collection.objects:
        s.collection.objects.link(c)
    a, b = rad(rumbo), rad(alza)
    v = Vector((math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b)))
    m = Vector(mira)
    q = v.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(rad(rueda), 4, 'Z')
    c.matrix_world = Matrix.Translation(m + v * lejos) @ q
    d = c.data
    d.lens, d.sensor_width, d.sensor_fit = mm, 36, 'HORIZONTAL' if s.render.resolution_x >= s.render.resolution_y else 'VERTICAL'
    d.shift_x, d.shift_y = corre
    d.clip_start, d.clip_end = 0.01, 200
    d.dof.use_dof = f is not None
    if f:
        d.dof.aperture_fstop, d.dof.focus_distance, d.dof.aperture_blades = f, foco or lejos, 0
    s.camera = c
    return c


def rinde(ruta, muestras=None):
    if muestras:
        s.cycles.samples = muestras
    s.render.filepath = ruta
    bpy.ops.render.render(write_still=True)

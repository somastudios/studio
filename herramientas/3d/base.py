"""El taller de 3D de Soma: modela, ilumina y renderiza con Blender (Cycles), sin abrir Blender.

Cada set es un archivo de esta carpeta (cocina.py, barra.py…). La cámara no se mueve: se renderiza
una foto completa del set y, aparte, solo los pedazos que cambian (el papel que sale, la campana que
se aprieta). Así pesa poco y se ve como lo que es, un render.

Lo que se escribe encima en vivo (el nombre del negocio, la comanda) necesita saber dónde quedó cada
superficie: `plano()` guarda sus cuatro esquinas en pixeles, cuadro por cuadro.

Medidas: 1 unidad son 10 cm.
"""
import json
import math
import os
import random
import sys
import time

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

SALIDA = os.environ.get('SOMA_3D', '/tmp/soma-3d')
BORRADOR = '--borrador' in sys.argv  # rápido y chico, para acomodar
FOTO = '--foto' in sys.argv  # solo la foto del set, sin los cuadros
PROF = '--profundidad' in sys.argv  # solo qué tan lejos está cada punto (segundos, sin renderizar)
MAPAS = '--mapas' in sys.argv  # solo los mapas, sin volver a hacer las fotos
ESCALA = next((float(a[9:]) for a in sys.argv if a.startswith('--escala=')), None)  # de qué tamaño, si no es el completo
RECORTE = next(([float(v) for v in a[10:].split(',')] for a in sys.argv if a.startswith('--recorte=')), None)  # nada más ese pedazo (x0,y0,x1,y1 de 0 a 1), para ver de cerca


class Set:
    def __init__(self, nombre, ancho=1600, alto=960, muestras=160, fondo=(0.02, 0.02, 0.025), luz_fondo=0.4, look='AgX - Medium High Contrast'):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.preferences.addon_enable(module='cycles')
        self.nombre = nombre
        self.k = ESCALA or (0.5 if BORRADOR else 1)
        self.W, self.H = int(ancho * self.k), int(alto * self.k)
        self.muestras = 24 if BORRADOR else muestras
        self.dir = os.path.join(SALIDA, nombre)
        os.makedirs(self.dir, exist_ok=True)
        self.datos = {'ancho': self.W, 'alto': self.H, 'piezas': {}}
        self.quietos = {}
        self.rango, self.fino = None, 4  # la profundidad: entre qué distancias, y cada cuántos pixeles
        s = self.s = bpy.context.scene
        s.render.engine = 'CYCLES'
        s.cycles.device = 'CPU'
        s.cycles.use_denoising = True
        s.cycles.max_bounces = 6
        s.cycles.use_adaptive_sampling = True
        s.cycles.adaptive_threshold = 0.03
        s.cycles.caustics_reflective = False
        s.cycles.caustics_refractive = False
        s.cycles.sample_clamp_indirect = 6
        s.render.use_persistent_data = True  # no vuelve a armar la escena en cada cuadro
        s.render.resolution_x, s.render.resolution_y = self.W, self.H
        s.render.resolution_percentage = 100
        s.render.dither_intensity = 0  # sin ruidito: los mapas son datos
        s.render.image_settings.file_format = 'PNG'
        s.view_settings.view_transform = 'AgX'
        s.view_settings.look = look
        w = bpy.data.worlds.new('mundo')
        s.world = w
        b = w.node_tree.nodes['Background']
        b.inputs[0].default_value = (*fondo, 1)
        b.inputs[1].default_value = luz_fondo
        self.t0 = time.time()

    # ── Materiales ──
    def mat(self, nombre, color=(0.8, 0.8, 0.8), metal=0, rug=0.4, varia=0, relieve=None, **mas):
        """`varia` cambia un poco el color de cada objeto. `relieve`: (escala, fuerza[, estira xyz])."""
        m = bpy.data.materials.new(nombre)
        nt = m.node_tree
        b = nt.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = (*color, 1)
        b.inputs['Metallic'].default_value = metal
        b.inputs['Roughness'].default_value = rug
        for k, v in mas.items():
            b.inputs[k.replace('_', ' ')].default_value = (*v, 1) if isinstance(v, tuple) and len(v) == 3 and 'Color' in k else v
        if varia:
            info = nt.nodes.new('ShaderNodeObjectInfo')
            hsv = nt.nodes.new('ShaderNodeHueSaturation')
            hsv.inputs['Color'].default_value = (*color, 1)
            rango = nt.nodes.new('ShaderNodeMapRange')
            rango.inputs['To Min'].default_value = 1 - varia
            rango.inputs['To Max'].default_value = 1 + varia
            nt.links.new(info.outputs['Random'], rango.inputs['Value'])
            nt.links.new(rango.outputs['Result'], hsv.inputs['Value'])
            nt.links.new(hsv.outputs['Color'], b.inputs['Base Color'])
        if relieve:
            esc, fuerza, *est = relieve
            co = nt.nodes.new('ShaderNodeTexCoord')
            mp = nt.nodes.new('ShaderNodeMapping')
            mp.inputs['Scale'].default_value = est[0] if est else (1, 1, 1)
            ru = nt.nodes.new('ShaderNodeTexNoise')
            ru.inputs['Scale'].default_value = esc
            ru.inputs['Detail'].default_value = 6
            bu = nt.nodes.new('ShaderNodeBump')
            bu.inputs['Strength'].default_value = fuerza
            nt.links.new(co.outputs['Object'], mp.inputs['Vector'])
            nt.links.new(mp.outputs['Vector'], ru.inputs['Vector'])
            nt.links.new(ru.outputs['Fac'] if 'Fac' in ru.outputs else ru.outputs[0], bu.inputs['Height'])
            nt.links.new(bu.outputs['Normal'], b.inputs['Normal'])
        return m

    def vidrio(self, nombre, color=(0.95, 0.99, 0.97), rug=0.015, ior=1.33):
        """Vidrio que deja pasar la luz: sin esto, lo de adentro sale negro."""
        m = self.mat(nombre, color, rug=rug, Transmission_Weight=1, IOR=ior)
        nt = m.node_tree
        sale = nt.nodes['Material Output']
        pasa = nt.nodes.new('ShaderNodeBsdfTransparent')
        pasa.inputs['Color'].default_value = (*[0.55 + 0.45 * c for c in color], 1)
        ruta = nt.nodes.new('ShaderNodeLightPath')
        cual = nt.nodes.new('ShaderNodeMath')
        cual.operation = 'MAXIMUM'
        mez = nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(ruta.outputs['Is Shadow Ray'], cual.inputs[0])
        nt.links.new(ruta.outputs['Is Diffuse Ray'], cual.inputs[1])
        nt.links.new(cual.outputs[0], mez.inputs[0])
        nt.links.new(nt.nodes['Principled BSDF'].outputs[0], mez.inputs[1])
        nt.links.new(pasa.outputs[0], mez.inputs[2])
        nt.links.new(mez.outputs[0], sale.inputs['Surface'])
        return m

    def manchas(self, m, claro, escala=1.2, desde=0.45, hasta=0.75, estira=(1, 1, 1)):
        """Le mete manchas de otro color a un material: gis borrado, polvo, desgaste."""
        nt = m.node_tree
        b = nt.nodes['Principled BSDF']
        co, mp = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = estira
        ru, ram, mez = nt.nodes.new('ShaderNodeTexNoise'), nt.nodes.new('ShaderNodeMapRange'), nt.nodes.new('ShaderNodeMix')
        ru.inputs['Scale'].default_value, ru.inputs['Detail'].default_value = escala, 8
        ram.inputs['From Min'].default_value, ram.inputs['From Max'].default_value = desde, hasta
        mez.data_type = 'RGBA'
        mez.inputs[6].default_value = b.inputs['Base Color'].default_value[:]
        mez.inputs[7].default_value = (*claro, 1)
        nt.links.new(co.outputs['Object'], mp.inputs['Vector'])
        nt.links.new(mp.outputs['Vector'], ru.inputs['Vector'])
        nt.links.new(ru.outputs[0], ram.inputs['Value'])
        nt.links.new(ram.outputs['Result'], mez.inputs[0])
        nt.links.new(mez.outputs[2], b.inputs['Base Color'])
        return m

    def textura(self, m, ruta):
        """Pinta un material con una imagen (la de un papel ya impreso, por ejemplo)."""
        nt = m.node_tree
        im = nt.nodes.new('ShaderNodeTexImage')
        im.image = bpy.data.images.load(os.path.abspath(ruta))
        nt.links.new(im.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
        return m

    def brilla(self, nombre, color, fuerza):
        m = bpy.data.materials.new(nombre)
        b = m.node_tree.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = (0, 0, 0, 1)
        b.inputs['Emission Color'].default_value = (*color, 1)
        b.inputs['Emission Strength'].default_value = fuerza
        return m

    # ── Formas ──
    def _pon(self, nombre, malla, mat, pos=(0, 0, 0), giro=(0, 0, 0)):
        o = bpy.data.objects.new(nombre, malla)
        self.s.collection.objects.link(o)
        o.location = pos
        o.rotation_euler = [math.radians(g) for g in giro]
        if mat:
            o.data.materials.append(mat)
        return o

    def caja(self, nombre, tam, pos, mat, radio=0.05, pasos=4, giro=(0, 0, 0)):
        x, y, z = (t / 2 for t in tam)
        me = bpy.data.meshes.new(nombre)
        v = [(sx * x, sy * y, sz * z) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
        me.from_pydata(v, [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
        o = self._pon(nombre, me, mat, pos, giro)
        if radio:
            b = o.modifiers.new('b', 'BEVEL')
            b.width, b.segments = radio, pasos
            for p in me.polygons:
                p.use_smooth = True
            n = o.modifiers.new('n', 'WEIGHTED_NORMAL')
            n.keep_sharp = True
        return o

    def torno(self, nombre, perfil, mat, pos=(0, 0, 0), pasos=96, giro=(0, 0, 0)):
        """Una pieza torneada: `perfil` son puntos (radio, altura) de abajo hacia arriba."""
        v, f = [], []
        n = len(perfil)
        for i in range(pasos):
            a = 2 * math.pi * i / pasos
            v += [(r * math.cos(a), r * math.sin(a), z) for r, z in perfil]
        for i in range(pasos):
            j = (i + 1) % pasos
            f += [(i * n + k, j * n + k, j * n + k + 1, i * n + k + 1) for k in range(n - 1)]
        me = bpy.data.meshes.new(nombre)
        me.from_pydata(v, [], f)
        for p in me.polygons:
            p.use_smooth = True
        return self._pon(nombre, me, mat, pos, giro)

    def cilindro(self, nombre, r, alto, pos, mat, bisel=0.03, giro=(0, 0, 0), pasos=96):
        b = min(bisel, r * 0.9, alto / 2)
        arco = [(r - b + b * math.sin(a), b - b * math.cos(a)) for a in [math.pi / 2 * i / 5 for i in range(6)]]
        perfil = [(0.0001, 0), *arco, *[(x, alto - z) for x, z in reversed(arco)], (0.0001, alto)]
        return self.torno(nombre, perfil, mat, pos, pasos, giro)

    def hoja(self, nombre, puntos, mat, pos=(0, 0, 0), giro=(0, 0, 0)):
        """Un papel: `puntos` es una rejilla de filas de (x, y, z)."""
        filas, cols = len(puntos), len(puntos[0])
        me = bpy.data.meshes.new(nombre)
        me.from_pydata([p for f in puntos for p in f], [], [(i * cols + j, i * cols + j + 1, (i + 1) * cols + j + 1, (i + 1) * cols + j) for i in range(filas - 1) for j in range(cols - 1)])
        uv = me.uv_layers.new()
        for p in me.polygons:
            p.use_smooth = True
            for li, vi in zip(p.loop_indices, p.vertices):
                uv.data[li].uv = ((vi % cols) / (cols - 1), 1 - (vi // cols) / (filas - 1))
        return self._pon(nombre, me, mat, pos, giro)

    # ── Luz y cámara ──
    def _mira(self, o, hacia):
        o.rotation_euler = (Vector(hacia) - o.location).to_track_quat('-Z', 'Y').to_euler()

    def luz(self, nombre, pos, hacia, tam, fuerza, color=(1, 1, 1), alto=None, abre=None):
        d = bpy.data.lights.new(nombre, 'AREA')
        d.shape = 'RECTANGLE'
        d.size, d.size_y = tam, alto or tam
        d.energy, d.color = fuerza, color
        if abre:
            d.spread = math.radians(abre)
        o = bpy.data.objects.new(nombre, d)
        self.s.collection.objects.link(o)
        o.location = pos
        self._mira(o, hacia)
        return o

    def sol(self, nombre, altura, fuerza, color=(1, 1, 1), rumbo=0, orilla=1.5):
        """Luz pareja que viene de atrás. `altura`: grados sobre el horizonte; `rumbo`: cuánto se ladea."""
        d = bpy.data.lights.new(nombre, 'SUN')
        d.energy, d.color, d.angle = fuerza, color, math.radians(orilla)
        o = bpy.data.objects.new(nombre, d)
        self.s.collection.objects.link(o)
        a, b = math.radians(altura), math.radians(rumbo)
        o.location = (0, 0, 20)
        self._mira(o, (math.sin(b) * math.cos(a), -math.cos(b) * math.cos(a), 20 - math.sin(a)))
        return o

    def foco(self, nombre, pos, fuerza, color=(1, 1, 1), radio=0.2):
        d = bpy.data.lights.new(nombre, 'POINT')
        d.energy, d.color, d.shadow_soft_size = fuerza, color, radio
        o = bpy.data.objects.new(nombre, d)
        self.s.collection.objects.link(o)
        o.location = pos
        return o

    def camara(self, pos, hacia, lente=50, enfoque=None, f=0):
        d = bpy.data.cameras.new('camara')
        d.lens = lente
        o = bpy.data.objects.new('camara', d)
        self.s.collection.objects.link(o)
        o.location = pos
        self._mira(o, hacia)
        if f:
            d.dof.use_dof = True
            d.dof.focus_distance = (Vector(enfoque or hacia) - o.location).length
            d.dof.aperture_fstop = f / 10  # la escena está en decímetros
        self.s.camera = self.cam = o
        return o

    def encaja(self, puntos, donde):
        """Ajusta el lente y corre el cuadro para que esos puntos llenen `donde` (x0, y0, x1, y1 de 0 a 1)."""
        def caja():
            q = [self.px(p) for p in puntos]
            return [min(p[0] for p in q) / self.W, min(p[1] for p in q) / self.H, max(p[0] for p in q) / self.W, max(p[1] for p in q) / self.H]
        d = self.cam.data
        d.shift_x = d.shift_y = 0
        a = caja()
        d.lens *= min((donde[2] - donde[0]) / (a[2] - a[0]), (donde[3] - donde[1]) / (a[3] - a[1]))
        a = caja()
        # Blender mide lo que se corre el cuadro en partes de su lado más largo
        m = max(self.W, self.H)
        d.shift_x = (a[0] + a[2] - donde[0] - donde[2]) / 2 * self.W / m
        d.shift_y = (donde[1] + donde[3] - a[1] - a[3]) / 2 * self.H / m
        return caja()

    # ── De 3D a la pantalla ──
    def px(self, p):
        bpy.context.view_layer.update()
        c = world_to_camera_view(self.s, self.cam, Vector(p))
        return (c.x * self.W, (1 - c.y) * self.H)

    def esquinas(self, puntos, ve=1):
        """Cuatro puntos del mundo (arriba izq, arriba der, abajo der, abajo izq), en la foto, de 0 a 1.
        Al final va qué tan cerca está (1/z) y qué parte del plano se ve (`ve`), si todavía no sale todo."""
        q = [v for p in puntos for v in (self.px(p)[0] / self.W, self.px(p)[1] / self.H)]
        eje = (self.cam.matrix_world.to_3x3() @ Vector((0, 0, -1))).normalized()
        z = sum(1 / (Vector(p) - self.cam.location).dot(eje) for p in puntos) / len(puntos)
        return [round(v, 5) for v in q] + [round(z, 6)] + ([round(ve, 5)] if ve != 1 else [])

    def plano(self, clave, puntos):
        """Una superficie que no se mueve y donde se va a escribir en vivo."""
        self.quietos[clave] = puntos

    def caja_de(self, objetos, margen=18):
        """El rectángulo de la foto que ocupan unos objetos, con aire alrededor."""
        bpy.context.view_layer.update()
        ps = [self.px(o.matrix_world @ Vector(c)) for o in objetos for c in o.bound_box]
        m = margen * self.k
        x0, y0 = max(0, min(p[0] for p in ps) - m), max(0, min(p[1] for p in ps) - m)
        x1, y1 = min(self.W, max(p[0] for p in ps) + m), min(self.H, max(p[1] for p in ps) + m)
        return [int(x0), int(y0), int(math.ceil(x1)), int(math.ceil(y1))]

    # ── Render ──
    def _render(self, ruta, muestras, region=None):
        r = self.s.render
        self.s.cycles.samples = muestras
        r.use_border = r.use_crop_to_border = bool(region)
        if region:
            x0, y0, x1, y1 = region
            # un cuarto de pixel de más: Blender corta los decimales, y si no a veces sale con un renglón de menos
            r.border_min_x, r.border_max_x = (x0 + 0.25) / self.W, min(1, (x1 + 0.25) / self.W)
            r.border_min_y, r.border_max_y = 1 - (y1 - 0.25) / self.H, min(1, 1 - (y0 - 0.25) / self.H)
        r.filepath = ruta
        bpy.ops.render.render(write_still=True)

    def _prof(self, nombre, region=None, paso=4):
        """Qué tan lejos está cada punto, con rayos desde la cámara. Se guarda 1/z porque eso es lo
        que se recorre un punto en la pantalla cuando la cámara se mueve de lado."""
        import numpy as np
        from PIL import Image

        dg = bpy.context.evaluated_depsgraph_get()
        cam, m = self.cam, self.cam.matrix_world
        x0, y0, x1, y1 = region or (0, 0, self.W, self.H)
        nx, ny = max(2, round((x1 - x0) / paso)), max(2, round((y1 - y0) / paso))
        a, b, c, d = [m.to_3x3() @ v for v in cam.data.view_frame(scene=self.s)]  # der-arr, der-aba, izq-aba, izq-arr
        o = m.translation
        eje = (m.to_3x3() @ Vector((0, 0, -1))).normalized()
        z = np.zeros((ny, nx), 'f4')
        for j in range(ny):
            v = (y0 + (j + 0.5) * (y1 - y0) / ny) / self.H
            izq, der = d.lerp(c, v), a.lerp(b, v)
            for i in range(nx):
                u = (x0 + (i + 0.5) * (x1 - x0) / nx) / self.W
                r = izq.lerp(der, u).normalized()
                si, p, *_ = self.s.ray_cast(dg, o, r)
                z[j, i] = 1 / max(0.1, (p - o).dot(eje)) if si else 0
        q = self.datos.setdefault('prof', {})
        if not region:
            # `rango`: de qué distancia a qué distancia importa; lo demás se aplana
            q['cerca'], q['lejos'] = [1 / v for v in self.rango] if self.rango else (float(z.max()), float(np.percentile(z, 1)))
        n = np.clip((z - q['lejos']) / (q['cerca'] - q['lejos']), 0, 1)
        Image.fromarray((n * 255).round().astype('u1')).save(os.path.join(self.dir, nombre + '.png'))

    def foto(self, nombre='foto', muestras=None):
        t = time.time()
        if MAPAS:
            return
        if PROF:
            return self._prof(nombre + '-p', paso=self.fino)
        self._render(os.path.join(self.dir, nombre + '.png'), muestras or self.muestras, RECORTE and [int(v * d) for v, d in zip(RECORTE, (self.W, self.H) * 2)])
        print(f'[{self.nombre}] {nombre} {self.W}x{self.H} en {time.time() - t:.0f} s', flush=True)

    def _tinte(self, nombre, objetos, region):
        """Dónde se ve lo que se va a pintar de otro color en la pantalla: blanco eso, negro lo demás."""
        s = self.s
        blanco, negro = self.brilla('t-si', (1, 1, 1), 1), bpy.data.materials.new('t-no')
        n = negro.node_tree.nodes['Principled BSDF']
        n.inputs['Base Color'].default_value = (0, 0, 0, 1)
        n.inputs['Specular IOR Level'].default_value = 0
        antes = {}
        for o in s.objects:
            if o.type != 'MESH':
                continue
            antes[o] = ([m for m in o.data.materials], o.hide_render)
            vidrio = any(m and m.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value > 0.5 for m in o.data.materials)
            if vidrio:
                o.hide_render = True
            for i in range(len(o.data.materials)):
                o.data.materials[i] = blanco if o in objetos else negro
        luces = [o for o in s.objects if o.type == 'LIGHT']
        for o in luces:
            o.hide_render = True
        fondo = s.world.node_tree.nodes['Background'].inputs[1]
        f, vt, look, den = fondo.default_value, s.view_settings.view_transform, s.view_settings.look, s.cycles.use_denoising
        fondo.default_value = 0
        s.view_settings.look = 'None'
        s.view_settings.view_transform = 'Raw'
        s.cycles.use_denoising = False
        self._render(os.path.join(self.dir, nombre + '.png'), 8, region)
        fondo.default_value, s.view_settings.view_transform, s.cycles.use_denoising = f, vt, den
        s.view_settings.look = look
        for o in luces:
            o.hide_render = False
        for o, (ms, h) in antes.items():
            o.hide_render = h
            for i, m in enumerate(ms):
                o.data.materials[i] = m

    def pieza(self, nombre, n, mueve, region, muestras=36, planos=None, tinte=None):
        """`n` cuadros de un pedazo del set. `mueve(i, k)` acomoda el cuadro i (k va de 0 a 1);
        `planos(i, k)` devuelve { nombre: esquinas } para escribir encima. `tinte`: los objetos que se
        pintan de color en la pantalla (salen blancos aquí)."""
        if FOTO:
            return
        t = time.time()
        d = {'n': n, 'region': [region[0] / self.W, region[1] / self.H, region[2] / self.W, region[3] / self.H], 'planos': {}}
        for i in range(n):
            k = i / max(1, n - 1)
            mueve(i, k)
            for clave, q in (planos(i, k) if planos else {}).items():
                d['planos'].setdefault(clave, []).append(q)
            if PROF:
                bpy.context.view_layer.update()
                self._prof(f'{nombre}-p-{i:03d}', region)
                if tinte:
                    self._tinte(f'{nombre}-t-{i:03d}', tinte, region)
                continue
            self._render(os.path.join(self.dir, f'{nombre}-{i:03d}.png'), 16 if BORRADOR else muestras, region)
        self.datos['piezas'][nombre] = d
        print(f'[{self.nombre}] {nombre}: {n} cuadros de {region[2] - region[0]}x{region[3] - region[1]} en {time.time() - t:.0f} s', flush=True)

    def guarda(self, **mas):
        self.datos.update(mas)
        if self.quietos:
            self.datos['planos'] = {k: self.esquinas(p) for k, p in self.quietos.items()}
        with open(os.path.join(self.dir, 'set-p.json' if PROF else 'set.json'), 'w') as f:
            json.dump(self.datos, f)
        print(f'[{self.nombre}] listo en {time.time() - self.t0:.0f} s', flush=True)


# ── Movimiento ──
def suave(k):
    return k * k * (3 - 2 * k)


def sale(k, p=3):
    return 1 - (1 - k) ** p


def azar(semilla=7):
    return random.Random(semilla)

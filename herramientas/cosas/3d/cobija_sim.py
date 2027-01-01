"""Deja caer la cobija sobre el señor acostado en su mostrador. cobija_sim.py → tela/cobija.npz"""
import math
import os
import sys
import time

AQUI = os.path.dirname(os.path.abspath(__file__))
import bpy
import numpy as np

s = bpy.context.scene
rad = math.radians
ANCHO = 7.8
LARGO = ANCHO * 1760 / 2400
NX, NY = (int(v) for v in os.environ.get("TELA", "96,70").split(","))
# el cuerpo, debajo: panza, pecho, piernas y pies
CUERPO = [((0.0, 0.30, 0.62), (2.15, 1.15, 1.16)), ((-1.75, 0.30, 0.52), (1.75, 1.08, 0.84)), ((1.75, 0.30, 0.45), (1.80, 0.98, 0.72)), ((3.0, 0.05, 0.42), (1.25, 0.42, 0.42)), ((3.0, 0.72, 0.42), (1.25, 0.42, 0.42)), ((-2.5, -0.62, 0.34), (0.95, 0.36, 0.34))]
BORDE = -1.62  # hasta dónde llega el mostrador


def alto(x, y):
    z = np.zeros_like(x)
    for (cx, cy, cz), (a, b, c) in CUERPO:
        q = 1 - ((x - cx) / a) ** 2 - ((y - cy) / b) ** 2
        z = np.maximum(z, np.where(q > 0, cz + c * np.sqrt(np.maximum(q, 0)), 0))
    return z


if __name__ == '__main__':
    t0 = time.time()
    for w in bpy.data.objects:
        bpy.data.objects.remove(w)
    for c, q in CUERPO:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=c, scale=q, segments=40, ring_count=24)
        o = bpy.context.object
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        m = o.modifiers.new('c', 'COLLISION')
        o.collision.thickness_outer, o.collision.cloth_friction = 0.035, 40
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, BORDE + 3, -2.5), scale=(30, 6, 5))
    o = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    b = o.modifiers.new('b', 'BEVEL')
    b.width, b.segments = 0.16, 4
    o.modifiers.new('c', 'COLLISION')
    o.collision.thickness_outer, o.collision.cloth_friction = 0.035, 30
    # la orilla de atrás la trae atorada bajo la espalda: sigue el bulto del cuerpo
    YA = 1.02
    xs = np.linspace(-4.6, 4.8, 900)
    zs = alto(xs, np.full_like(xs, YA)) + 0.10
    zs = np.convolve(np.pad(zs, 30, 'edge'), np.ones(61) / 61, 'valid')
    d = np.r_[0, np.cumsum(np.hypot(np.diff(xs), np.diff(zs)))]
    c0 = np.interp(0.10, xs, d)
    u = np.linspace(-ANCHO / 2, ANCHO / 2, NX)
    bx, bz = np.interp(c0 + u, d, xs), np.interp(c0 + u, d, zs)
    P = np.zeros((NY, NX, 3))
    for j in range(NY):
        v = j / (NY - 1)
        P[j, :, 0] = bx * (1 - v) + (u + 0.10) * v
        P[j, :, 1] = YA - LARGO * v * 0.985
        P[j, :, 2] = bz * (1 - v) + (2.62 + 0.10 * np.sin(u * 2.1)) * v ** 0.5 * 1.0 + 0.0
    P[1:, :, 2] = np.maximum(P[1:, :, 2], alto(P[1:, :, 0], P[1:, :, 1]) + 0.08)
    i = np.arange(NX * NY).reshape(NY, NX)
    F = np.dstack([i[1:, :-1], i[1:, 1:], i[:-1, 1:], i[:-1, :-1]]).reshape(-1, 4)
    me = bpy.data.meshes.new('cobija')
    me.from_pydata(P.reshape(-1, 3).tolist(), [], F.tolist())
    o = bpy.data.objects.new('cobija', me)
    s.collection.objects.link(o)
    g = o.vertex_groups.new(name='atorada')
    g.add([int(k) for k in i[0]], 1.0, 'ADD')
    m = o.modifiers.new('tela', 'CLOTH')
    q = m.settings
    q.quality, q.mass, q.air_damping = 5, 0.55, 1.5
    q.tension_stiffness = q.compression_stiffness = 60
    q.shear_stiffness, q.bending_stiffness = 40, 26
    q.tension_damping = q.compression_damping = q.shear_damping = 14
    q.bending_damping = 1.0
    q.vertex_group_mass = 'atorada'
    c = m.collision_settings
    c.use_collision, c.distance_min, c.collision_quality = True, 0.03, 2
    c.use_self_collision = False
    N = int(sys.argv[1]) if len(sys.argv) > 1 else 70
    s.frame_start, s.frame_end = 1, N
    m.point_cache.frame_start, m.point_cache.frame_end = 1, N
    for f in range(1, N + 1):
        s.frame_set(f)
        if f % 5 == 0:
            ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
            Y = np.zeros(NX * NY * 3)
            ev.vertices.foreach_get('co', Y)
            Y = Y.reshape(NY, NX, 3)
            np.savez(os.path.join(AQUI, 'tela', 'cobija.npz'), v=Y, ancho=ANCHO, largo=LARGO)
            print('paso', f, round(time.time() - t0, 1), 's · abajo', round(float(Y[-1, :, 2].mean()), 2), flush=True)

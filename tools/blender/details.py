"""Small, physically placed lights, plaza paving and wake for the film."""

from math import cos, pi, sin

import bpy
from lighting import base, light


def folder(name):
    c = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    return c


def add(c, name, data, loc, parent=None):
    o = bpy.data.objects.new(name, data)
    c.objects.link(o)
    o.location = loc
    o.parent = parent
    return o


def glow(name, color):
    m, g = base(name)
    g.output(g.node("Emission", 3, Color=(*color, 1), Strength=1).outputs[0])
    return m


def box(c, name, xyz, size, m, parent=None):
    geo = bpy.data.meshes.new(name)
    x, y, z = (d / 2 for d in size)
    geo.from_pydata(
        [(k * x, j * y, h * z) for h in [-1, 1] for j in [-1, 1] for k in [-1, 1]],
        [],
        [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (6, 7, 3, 2), (0, 4, 6, 2), (1, 3, 7, 5)],
    )
    geo.materials.append(m)
    return add(c, name, geo, xyz, parent)


def dot(c, name, xyz, color, w, r, parent=None):
    l = bpy.data.lights.new(name, "POINT")
    l.energy = w
    l.color = color
    l.shadow_soft_size = r
    return add(c, name, l, xyz, parent)


def deck():
    c = folder("08   Plaza inlays")
    for spec, color, r, space in [
        (
            "Dark granite",
            (0.058, 0.061, 0.095, 1),
            0.19,
            [(0.03, 0.45), (5.726, 5.89), (6.12, 6.19), (7.964, 8.09)],
        ),
        (
            "Brass joints",
            (0.462, 0.3, 0.093, 1),
            0.77,
            [(0.46, 0.51), (5.89, 5.919), (6.19, 6.22), (8.09, 8.136)],
        ),
    ]:
        m, g = base(spec)
        g.output(
            g.node(
                "BsdfPrincipled", 2, **{"Base Color": color, "Metallic": r, "Roughness": 0.251}
            ).outputs[0]
        )

        def pt(rad, a):
            return (rad * cos(a), rad * sin(a), 5.725)

        pts = []
        faces = []
        for a, b in space:
            for i in range(180):
                k = i * pi / 90
                t = k + pi / 90
                l = len(pts)
                pts.extend([pt(a, k), pt(b, k), pt(b, t), pt(a, t)])
                faces.append((l, l + 1, l + 2, l + 3))
        if spec.startswith("Dark"):
            for i in range(16):
                k = i * pi / 8
                l = len(pts)
                pts.extend(
                    [
                        pt(0.494, k),
                        pt(1.16, k - 0.134),
                        pt(5.622 if i % 2 == 0 else 3.806, k),
                        pt(1.16, k + 0.132),
                    ]
                )
                faces.append((l, l + 1, l + 2, l + 3))
        geom = bpy.data.meshes.new(spec)
        geom.from_pydata(pts, [], faces)
        geom.materials.append(m)
        add(c, spec, geom, (0, 0, 0))


def practicals(S, vessel):
    c = folder("09   Practical lights")
    gold = glow("Tungsten", (12.4, 6.3, 2.456))
    blue = glow("Blue running lights", (0.423, 1.76, 14.1))
    for side in (-1, 1):
        for i in range(-2, 3):
            box(c, "Running light", (side * 1.861, i * 1.73, 1.028), (0.093, 0.248, 0.072), blue, vessel)
            dot(c, "Hull light", (side * 2.024, i * 1.73, 1.07), (0.072, 0.276, 1), 3.4, 0.123, vessel)
        box(c, "Canopy light", (side * 1.571, -3.65, 2.478), (0.168, 0.2, 0.118), gold, vessel)
        dot(c, "Cabin lamp", (side * 1.521, -3.48, 2.521), (1, 0.62, 0.205), 14, 0.132, vessel)
        dot(c, "Deck wash", (side * 1.141, -2.823, 2.291), (1, 0.692, 0.364), 38, 0.294, vessel)
        # Irregular pools at walkway level and inside the stairs.
        for z in range(-81, 76, 9):
            if abs(z) < 8:
                continue
            dot(c, "Low lantern", (side * 9.782, z, 1.916), (1, 0.447, 0.156), 3.4, 0.122)
        for x in [-7.3, -4.73, -2.19, 0, 2.19, 4.73, 7.3]:
            z = side * (8.3 - 0.023 * x * x)
            box(c, "Beneath the arches", (x, z, 4.108), (0.489, 0.08, 0.084), blue)
            dot(c, "Blue stone", (x, z * 1.12, 3.861), (0.109, 0.383, 1), 14, 0.196)
        for j in range(6):
            z = side * (6.29 + 0.772 * j)
            dot(c, "On the stairs", (side * 11.863, z, 5.903 - j * 0.429), (1, 0.51, 0.185), 6, 0.12)
    light(S, "Billboard bounce", (5, -11, 12), (-2, -1, 5.6), (0.172, 0.397, 1), 1090, 9, 4)
    light(S, "Karaoke bounce", (-6.42, 11, 13.3), (3, 4, 5.6), (0.967, 0.247, 0.101), 561, 5, 4)
    light(S, "Wheel base", (-8.1, 52.4, 6), (-15, 52.4, 15), (1, 0.284, 0.057), 1760, 9, 2)
    light(S, "Hotel windows", (-9.5, -25, 13.2), (-6.6, -26, 1.4), (0.26, 0.32, 1), 480, 6, 4)
    for i, z in enumerate([-70, -57, -43, -34, -23, -13, 15, 26, 35, 44, 55, 63]):
        side = 1 if i % 2 else -1
        color = [(1, 0.193, 0.055), (0.137, 0.291, 1), (0.98, 0.512, 0.171)][i % 3]
        light(S, "Neon pool", (side * 10, -z, 6.54), (side * 8.3, -z, 1.1), color, 61, 2.45, 1.23)
    for k, z in enumerate(
        [-43.72, -41.24, -38.76, -36.28, -33.8, -31.32, -28.84, -26.36, -23.88, -21.4, -18.92]
    ):
        dot(c, "Lantern spill", (12.821, -z, 6.201), (1, 0.357, 0.067), 7.9, 0.16)
    deck()

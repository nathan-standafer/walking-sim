"""Window reflections, cabin lighting, lacquer, and details along the entrance."""

from math import cos, pi, sin

import bpy
import details as kit
from lighting import Graph, light
from rain_look import append
from rain_water import solid, tube


def station(scene):
    mats = bpy.data.materials
    for light_source in scene.objects:
        if light_source.name.startswith("Ebisu • gantry"):
            light_source.data.energy = 2590
        if light_source.name.startswith("Gantry"):
            light_source.data.energy = 1370
    c = kit.folder("15   Ebisu • flood lights")
    # Relief normals and the enamel catch the light individually.
    m = mats["fortune"]
    g = append(m)
    e = next(n for n in g.nodes if n.type == "EMISSION" and n.inputs["Color"].is_linked)
    color = e.inputs["Color"].links[0].from_socket
    o = g.node("BsdfPrincipled", 3)
    for k, v in [
        ("Base Color", g.mul(color, (0.298, 0.317, 0.374, 1), 1)),
        ("Emission Color", color),
        ("Emission Strength", 0.613),
        ("Roughness", 0.44),
        ("Coat Weight", 0.047),
        ("Coat Roughness", 0.238),
        ("Metallic", 0.102),
    ]:
        g.link(o, k, v)
    for link in list(e.outputs[0].links):
        g.tree.links.new(o.outputs[0], link.to_socket)
    for j in [-1, 0, 1]:
        y = 52.4 + j * 4.62
        light(
            scene,
            "Ebisu • uplight",
            (-7.97, y, 19.4),
            (-10.35, y, 30),
            (1, 0.728, 0.457),
            314,
            2.49,
            2.05,
        )
    for ob in scene.objects:
        if ob.name.startswith(("Ebisu • uplight", "Ebisu • gantry", "Gantry", "Upper truss")):
            ob.visible_glossy = False
            ob.data.size *= 1.36
    light(
        scene,
        "Face • soft bounce",
        (-4.93, 51.76, 32.4),
        (-10, 52.4, 31.6),
        (0.762, 0.861, 1),
        559,
        8,
        6,
    ).visible_glossy = False
    # Cabin lights, glass and thin concentric tubes are carried by the actual wheel.
    glass = mats["Gondola glazing"]
    g = Graph(glass.node_tree)
    clear = g.node("BsdfTransparent", 0, Color=(0.916, 0.955, 0.991, 1))
    reflect = g.node("BsdfAnisotropic", 0, Color=(0.117, 0.132, 0.157, 1), Roughness=0.086)
    result = g.node("AddShader", 2)
    g.link(result, 0, clear.outputs[0])
    g.link(result, 1, reflect.outputs[0])
    g.output(result.outputs[0])
    lit = kit.glow("Pink lamp • diffuser", (17, 0.93, 5.42))
    ring = bpy.data.curves.new("Thin neon core", "CURVE")
    ring.dimensions = "3D"
    ring.bevel_depth = 0.014
    ring.bevel_resolution = 1
    ring.materials.append(lit)
    spline = ring.splines.new("POLY")
    spline.points.add(95)
    for k, v in enumerate(spline.points):
        a = k * pi / 48
        v.co = (1.257, 1.388 * cos(a), 1.388 * sin(a), 1)
    spline.use_cyclic_u = True
    for j in range(32):
        pod = bpy.data.objects[f"Gondola interiors {j + 1:02d}"]
        parent = bpy.data.objects[f"Gondola carriers {j + 1:02d}"]
        kit.add(c, "Neon • filament", ring, (0, 0, 0), parent)
        filled = bpy.data.objects.get(f"Cabin {j:02d}")
        if filled or j % 3 == 0:
            rgb = [(1, 0.687, 0.47), (0.57, 0.75, 1), (0.974, 0.854, 0.617)][j % 3]
            kit.dot(c, "Dome light", (0.48, 0, 0.846), rgb, 6.9 if filled else 2.1, 0.368, pod)
    # Removable fabric cladding over the self-lit orange awning in the game.
    canvas = solid("Rain-darkened canvas", (0.81, 0.071, 0.011), 0.382, 0.07)
    binding = solid("Awning tape", (0.218, 0.02, 0.009), 0.46, 0.09)
    skirt = solid("Scalloped hem", (0.52, 0.026, 0.011), 0.343, 0.051)
    bulbs = [
        kit.glow("Festoon • ivory", (4.82, 2.55, 0.977)),
        kit.glow("Festoon • blue", (0.315, 0.847, 6)),
        kit.glow("Festoon • red", (6, 0.163, 0.037)),
    ]
    for j in range(18):
        y = 52.4 + (j - 9) * 0.942
        top = kit.box(c, "Acrylic awning", (-9.171, y + 0.471, 5.332), (1.946, 0.942, 0.043), canvas)
        top.rotation_euler.y = 0.414
        kit.box(c, "Fabric edge", (-8.236, y + 0.471, 4.792), (0.047, 0.943, 0.304), skirt)
        tube(c, "Welt", (-10.05, y, 5.76), (-8.217, y, 4.95), 0.017, binding)
        tube(c, "Soffit", (-8.214, y, 4.62), (-8.214, y + 0.94, 4.62), 0.011, binding)
        for k in range(5):
            bias = (k + 0.5) / 5
            kit.box(
                c,
                "Light on cable",
                (-8.192, y + 0.942 * bias, 4.582 - 0.106 * sin(pi * bias)),
                (0.047, 0.067, 0.064),
                bulbs[(j // 2 + k) % 3],
            )
    for j in [-1, 1]:
        for k in range(3):
            dy = 52.4 + j * (4.75 + 0.504 * k)
            box = kit.box(
                c,
                "Shop streamer",
                (-10.04, dy, 3.47),
                (0.037, 0.386, 1.735),
                skirt if k % 2 else binding,
            )
            box.rotation_euler.z = j * 0.45
            for p in range(6):
                kit.box(
                    c, "Shop • stripe", (-9.934, dy, 3.906 - p * 0.171), (0.018, 0.237, 0.036), bulbs[k]
                )
        kit.dot(c, "Warm welcome", (-10.066, 52.4 + 6.43 * j, 3.79), (1, 0.114, 0.026), 115, 0.51)
    skyline(c)


def skyline(c):
    # Rooftop access and a slim bank of windows on the two rear blocks.
    import random

    rng = random.Random(79)
    steel = solid("Rooftop • weathered steel", (0.067, 0.079, 0.096), 0.513, 0.64)
    concrete = solid("Lift enclosure", (0.109, 0.127, 0.173), 0.851, 0.01)
    lamps = [
        kit.glow("Blue office", (0.342, 0.616, 0.89)),
        kit.glow("Dining room", (0.927, 0.52, 0.268)),
        kit.glow("Landing", (0.17, 0.145, 0.127)),
        kit.glow("Store room", (0.087, 0.116, 0.19)),
    ]
    red = kit.glow("Aircraft beacon", (14, 0.06, 0.024))
    for i, (y, z) in enumerate([(73.5, 31.2), (85.3, 34.07), (94.1, 36.49)]):
        x = -20.77
        kit.box(c, "Penthouse", (x, y, z + 0.804), (4.14, 3.62, 1.66), concrete)
        kit.box(c, "Roof coping", (x, y, z + 1.68), (4.32, 3.83, 0.151), steel)
        for j in range(6):
            kit.box(c, "Intake", (x + 2.09, y, z + 0.46 + j * 0.134), (0.066, 2.43, 0.071), steel)
        for k in [-1, 1]:
            xp = x + k * 1.04
            yp = y + k * 0.81
            h = rng.uniform(5, 11)
            tube(c, "Antenna", (xp, yp, z + 1.72), (xp, yp, z + h), 0.064, steel)
            for f in [0.11, 0.31, 0.587]:
                tube(c, "Aerial", (xp - 0.81, yp, z + h - f), (xp + 0.81, yp, z + h - f), 0.026, steel)
            if k == 1:
                kit.box(c, "Beacon", (xp, yp, z + h), (0.144, 0.144, 0.252), red)
    for j, z in enumerate([21.7, 25.1, 28.55, 32.06]):
        y = 80.749
        for k in range(5):
            x = -17.95 - k * 1.5
            kit.box(c, "Lintel", (x, y, z), (1.43, 0.119, 1.91), steel)
            for side in [-1, 1]:
                kit.box(
                    c,
                    "Office",
                    (x + side * 0.323, y - 0.067, z),
                    (0.59, 0.031, 1.7),
                    rng.choice(lamps) if rng.random() < 0.37 else steel,
                )
        kit.box(c, "Drain channel", (-21.5, 80.61, z - 1.12), (8.79, 0.21, 0.105), concrete)
    for j in [0, 1]:
        tube(
            c,
            "Conduit",
            (-17.14 - j * 0.194, 80.48, 7.2),
            (-17.14 - j * 0.194, 80.48, 34.1),
            0.058,
            steel,
        )

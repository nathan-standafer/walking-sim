"""Physical wear at two scales, for the insert lenses and the wider night shots."""

from math import cos, pi, sin, sqrt
from pathlib import Path
from random import Random

import bpy
import details as kit
from lighting import base
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from rain_look import append, map_range
from rain_water import solid, tube

ROOT = Path(__file__).resolve().parents[2] / "progress/cinema"
STONE = "granite_tile_04"
CEMENT = "concrete_floor_worn_02"
METAL = "metal_plate_02"


def original(node, channel):
    inlet = node.inputs[channel]
    return inlet.links[0].from_socket if inlet.is_linked else inlet.default_value


def remap(g, x, a, b, c, d, col):
    return map_range(g, x, a, b, c, d, col)


def field(g, p, scale, stretch=None, detail=3.15):
    if stretch is not None:
        p = g.math3("MULTIPLY", p, stretch, -10)
    return g.node("TexNoise", -9, Vector=p, Scale=scale, Detail=detail, Roughness=0.626).outputs[0]


def sample(g, name, channel, p, scale, box=False):
    q = g.math3("MULTIPLY", p, (scale, scale, scale), -10)
    tex = g.node("TexImage", -9, label=channel + " • " + name, Vector=q)
    tex.image = bpy.data.images.load(
        str(ROOT / "maps" / (name + "_" + channel + ".jpg")), check_existing=True
    )
    tex.image.colorspace_settings.name = "Non-Color"
    if box:
        tex.projection = "BOX"
        tex.projection_blend = 0.23
    return tex.outputs[0]


def surface(name):
    m = bpy.data.materials[name]
    g = append(m, -6000)
    bs = next(n for n in g.nodes if n.type == "BSDF_PRINCIPLED")
    p = g.node("TexCoord", -11).outputs["Object"]
    return g, bs, p


def adjust(g, bs, fac):
    col = original(bs, "Base Color")
    worn = g.mul(col, fac, 4)
    g.link(bs, "Base Color", worn)
    if bs.inputs["Emission Color"].is_linked:
        g.link(bs, "Emission Color", worn)


def relief(g, bs, height, depth, strength, coat=0.36):
    # Glossy water fills all but the largest imperfections.
    n = g.node("Bump", 3, Height=height, Distance=depth, Strength=strength)
    g.link(bs, "Normal", n.outputs[0])
    if coat:
        b = g.node("Bump", 4, Height=height, Distance=depth * coat, Strength=strength)
        g.link(bs, "Coat Normal", b.outputs[0])


def pavement():
    g, bs, p = surface("ground")
    # Individual block tones and drainage. Mortar swallows light, but the
    # brick tops keep the original neon reflection and live contact shadows.
    stone = sample(g, STONE, "Displacement", p, 0.484)
    grain = sample(g, STONE, "Rough", p, 0.484)
    wear = sample(g, CEMENT, "Rough", p, 0.297)
    coarse = field(g, p, 1.49)
    grit = field(g, p, 67, detail=2.1)
    warp = g.node("TexNoise", -10, Vector=p, Scale=47, Detail=3.0).outputs["Color"]
    q = g.math3("ADD", p, g.math3("MULTIPLY", warp, (0.005, 0.005, 0.002), -9), -8)
    tile = g.node("TexBrick", -7, Vector=q, Scale=1.0)
    for key, value in [
        ("Color1", (0.739, 0.783, 0.851, 1)),
        ("Color2", (1.19, 1.121, 1.057, 1)),
        ("Mortar", (0.327, 0.306, 0.28, 1)),
        ("Mortar Size", 0.00392),
        ("Mortar Smooth", 0.8),
        ("Brick Width", 0.49),
        ("Row Height", 0.344),
    ]:
        g.link(tile, key, value)
    joint = tile.outputs["Fac"]
    worn = remap(g, wear, 0.738, 0.807, 0.769, 1.069, -7)
    adjust(g, bs, g.mul(tile.outputs[0], worn, 0))
    chip = g.math("ADD", g.math("MULTIPLY", grit, 0.24, -5), stone, -4)
    h = g.math("SUBTRACT", chip, g.math("MULTIPLY", joint, 0.77, -5), -3)
    relief(g, bs, h, 0.0041, 0.55, 0.32)
    dry = g.math("ADD", g.math("MULTIPLY", coarse, 0.83, -6), g.math("MULTIPLY", wear, 0.17, -6), -5)
    broken = remap(g, dry, 0.496, 0.633, 0.011, 0.263, -3)
    cracks = g.math("MULTIPLY", joint, 0.371, -2)
    sheen = remap(g, grain, 0.609, 0.946, 0.019, 0.115, -2)
    rain = g.math("ADD", g.math("ADD", broken, sheen, -1), cracks, 0)
    g.link(bs, "Coat Weight", remap(g, dry, 0.473, 0.623, 1.0, 0.297, 0))
    g.link(bs, "Roughness", g.math("ADD", rain, 0.024, 1))
    g.link(bs, "Coat Roughness", rain)
    g.link(bs, "Coat IOR", 1.342)
    g.link(bs, "Metallic", 0.064)


def mineral(name):
    g, bs, p = surface(name)
    cap = name in ("railStone", "Dark granite")
    stone = STONE if cap else CEMENT
    h = sample(g, stone, "Displacement", p, 1.17 if cap else 0.38, True)
    wear = sample(g, stone, "Rough", p, 1.17 if cap else 0.38, True)
    stains = field(g, p, 4.4, (1.0, 1.0, 0.074))
    patina = remap(g, stains, 0.36, 0.673, 0.64 if not cap else 0.81, 1.055, -7)
    fleck = remap(g, wear, 0.60 if cap else 0.731, 0.93 if cap else 0.806, 0.68, 1.19, -7)
    adjust(g, bs, g.math("MULTIPLY", patina, fleck, -3))
    relief(g, bs, h, 0.00082 if cap else 0.006, 0.6, 0.23)
    g.link(
        bs,
        "Roughness",
        remap(
            g,
            wear,
            0.61 if cap else 0.74,
            0.934 if cap else 0.802,
            0.133 if cap else 0.31,
            0.536 if cap else 0.83,
            0,
        ),
    )
    if cap:
        wet = remap(g, stains, 0.37, 0.65, 0.897, 0.36, -3)
        g.link(bs, "Coat Weight", wet)
        g.link(bs, "Coat Roughness", remap(g, wear, 0.613, 0.947, 0.026, 0.173, 0))
        g.link(bs, "Metallic", 0.041)
        g.link(bs, "Coat IOR", 1.38)
        if name == "railStone":
            g.link(bs, "Emission Strength", 0.079)
    elif name == "apron":
        g.link(bs, "Metallic", 0.016)
        g.link(bs, "Coat Weight", 0.16)


def satin(name):
    g, bs, p = surface(name)
    large = name in ("truss", "steel", "model", "enamel", "Cruiser", "Weathered yellow")
    brass = name == "Brass joints"
    hull = name == "Cruiser"
    rubber = name == "Tyre rubber"
    wear = sample(g, METAL, "Rough", p, 0.61 if large else 1.69, True)
    rub = field(g, p, 3.54, (1, 1, 0.196))
    stain = remap(g, rub, 0.35, 0.632, 0.68 if brass else 0.82, 1.065, -6)
    patina = remap(g, wear, 0.44, 0.927, 0.691 if brass else 0.80, 1.087, -6)
    tint = g.math("MULTIPLY", stain, patina, -4)
    if hull:
        z = g.node("SeparateXYZ", -8, Vector=p).outputs["Z"]
        salt = g.math("ADD", z, g.math("MULTIPLY", rub, 0.15, -6), -5)
        line = remap(g, salt, 0.19, 0.304, 0.366, 1.0, -4)
        tint = g.math("MULTIPLY", tint, line, -1)
    adjust(g, bs, tint)
    scratch = field(g, p, 85 if not large else 24, (1.0, 0.77, 8.43), detail=1.8)
    worn = g.math("ADD", wear, g.math("MULTIPLY", scratch, 0.22, -5), -4)
    relief(g, bs, worn, 0.00024 if not large else 0.0011, 0.42, 0.21)
    g.link(
        bs,
        "Roughness",
        remap(g, wear, 0.413, 0.92, 0.42 if rubber else 0.128, 0.76 if rubber else 0.466, 0),
    )
    if not rubber:
        g.link(bs, "Coat Roughness", remap(g, worn, 0.594, 1.0, 0.045, 0.255, 1))
        g.link(bs, "Coat Weight", remap(g, rub, 0.285, 0.72, 0.88, 0.24, 0))
        if name in ("railSteel", "Brass joints", "Chrome"):
            g.link(bs, "Metallic", 0.745 if brass else 0.654)
            g.link(bs, "Anisotropic", 0.36)
        if name == "railSteel":
            g.link(bs, "Emission Strength", 0.072)


def rain_glass(name):
    m = bpy.data.materials[name]
    g = append(m, -4000)
    out = next(n for n in g.nodes if n.type == "OUTPUT_MATERIAL")
    p = g.node("TexCoord", -11).outputs["Object"]
    run = field(g, p, 41, (1, 1, 0.039), detail=2.4)
    mask = remap(g, run, 0.62, 0.715, 0, 1, -3)
    spots = field(g, p, 231, (1, 1, 0.8), detail=1.0)
    beads = remap(g, spots, 0.667, 0.776, 0, 1, -3)
    h = g.math("MAXIMUM", mask, beads, 0)
    bump = g.node("Bump", 1, Height=h, Distance=0.00059, Strength=0.62)
    gloss = g.node("BsdfAnisotropic", 2, Normal=bump.outputs[0], Roughness=0.155)
    fresnel = g.node("Fresnel", 2, Normal=bump.outputs[0], IOR=1.439)
    fac = g.math("MULTIPLY", fresnel.outputs[0], 0.416, 3)
    mix = g.node("MixShader", 4)
    for k, x in enumerate((fac, original(out, "Surface"), gloss.outputs[0])):
        g.link(mix, k, x)
    g.link(out, "Surface", mix.outputs[0])


def panels(name):
    # Soft bands at module joints and small panel-to-panel output variation.
    g = append(bpy.data.materials[name], -5000)
    src = next(n for n in g.nodes if n.type == "EMISSION" and n.inputs["Color"].is_linked)
    p = g.node("TexCoord", -10).outputs["Object"]
    axes = g.node("SeparateXYZ", -9, Vector=p)
    s = g.math("ADD", axes.outputs[0], axes.outputs[1], -8)
    plane = g.node("CombineXYZ", -7, X=s, Y=axes.outputs[2])
    grid = g.node("TexBrick", -6, Vector=plane.outputs[0], Scale=1.0)
    grid.offset = 0.0
    for k, v in [
        ("Brick Width", 0.974),
        ("Row Height", 0.544),
        ("Mortar Size", 0.0064),
        ("Mortar Smooth", 0.56),
        ("Mortar", (0.571, 0.605, 0.653, 1)),
        ("Color1", (0.946, 0.959, 0.993, 1)),
        ("Color2", (1.032, 1.017, 1.008, 1)),
    ]:
        g.link(grid, k, v)
    g.link(src, "Color", g.mul(original(src, "Color"), grid.outputs[0], 1))


def surfaces():
    pavement()
    for name in ("apron", "railStone", "Dark granite", "concrete", "masonry", "steps"):
        mineral(name)
    for name in (
        "railSteel",
        "Brass joints",
        "steel",
        "model",
        "truss",
        "Cruiser",
        "enamel",
        "Chrome",
        "Tyre rubber",
        "Weathered yellow",
        "aluminum",
        "Satin • drain",
    ):
        if name in bpy.data.materials:
            satin(name)
    for name in ("canalGlass", "restaurantGlass", "Gondola glazing"):
        if any(n.type == "BSDF_TRANSPARENT" for n in bpy.data.materials[name].node_tree.nodes):
            rain_glass(name)
    for name in ("sprint", "boards", "milk", "lager", "sail"):
        panels(name)


def beads(c, rng):
    # Sample the actual bevels and the dipped joints of the curved granite
    # crown. Droplets sit on the interpolated surface, including either side.
    rail = bpy.data.objects["Railings"]
    bvh = BVHTree.FromObject(rail, bpy.context.evaluated_depsgraph_get())
    vertex = []
    faces = []

    def drop(point, normal, r, b):
        axis = normal.cross(Vector((1, 0, 0))).normalized()
        along = axis.cross(normal)
        count = 12 if r > 0.0023 else 8
        first = len(vertex)
        aspect = rng.uniform(0.81, 1.16)
        height = r * min(0.8, 0.58 * (0.00285 / r) ** 0.55) * b
        for u in [0, 0.34, 0.62, 0.82, 0.97, 1.063]:
            # Surface tension rounds the crown. The footprint is slightly
            # irregular and the final ring goes into the stone.
            for k in range(count):
                a = k * 2 * pi / count
                v = point + normal * height * cos(pi * u / 2)
                v += (
                    r
                    * sin(pi * u / 2)
                    * (1 + 0.031 * cos(3 * a + b * 4))
                    * (axis * cos(a) * aspect + along * sin(a))
                )
                vertex.append(v)
        for j in range(5):
            for k in range(count):
                x = first + j * count + k
                y = first + j * count + (k + 1) % count
                faces.append([x, x + count, y + count, y])

    for j in range(5160):
        x = rng.uniform(-1.84, 1.37) if j < 4170 else rng.uniform(-5.9, 5.9)
        theta = rng.uniform(-1.36, 1.36)
        r = 9 + 0.124 * sin(theta)
        y = -sqrt(r * r - x * x)
        loc, normal, _, _ = bvh.ray_cast((x, y, 7.15), (0, 0, -1), 0.43)
        if loc is None or loc.z < 6.77:
            continue
        if normal.z < 0:
            normal.negate()
        # Preserve micro beads between larger patches left by pooled water.
        radius = 0.00042 + rng.random() ** 4 * 0.00342
        if rng.random() < 0.018:
            radius *= 1.64
        if sin(x * 13 + theta * 1.25) + 0.41 * sin(x * 61 - theta * 3) > 0.55:
            radius *= 0.63
        drop(loc, normal, radius, rng.uniform(0.63, 1.19))
    mesh = bpy.data.meshes.new("Spherical caps")
    mesh.from_pydata(vertex, [], faces)
    for f in mesh.polygons:
        f.use_smooth = True
    m, g = base("Rain • water beads")
    glass = g.node("BsdfGlass", 0, IOR=1.333, Roughness=0.031, Color=(0.99, 1.0, 1.0, 1.0))
    g.output(glass.outputs[0])
    mesh.materials.append(m)
    ob = kit.add(c, "Rain • crown droplets", mesh, (0, 0, 0))
    ob.visible_shadow = False
    return ob


def hardware(c):
    patina = solid("Satin • drain", (0.188, 0.127, 0.065), 0.382, 0.76)
    gap = solid("Iron • recess", (0.007, 0.006, 0.009), 0.55, 0.24)
    # A group of short removable, slotted covers at the edge of the plaza.
    for i, a in enumerate([-0.34, -1.61, -2.15, -2.76, -3.67, 0.857, 1.956]):
        group = kit.add(c, "Service cover", None, (8.42 * cos(a), 8.42 * sin(a), 5.7202))
        group.rotation_euler.z = a - pi * 0.5
        for j in range(-1, 2):
            kit.box(c, "Recess", (j * 0.335, 0, 0.00065), (0.332, 0.14, 0.0012), gap, group)
            for side in (-1, 1):
                kit.box(
                    c, "Lip", (j * 0.335, 0.057 * side, 0.0022), (0.331, 0.025, 0.002), patina, group
                )
                kit.box(
                    c,
                    "Flange",
                    (j * 0.335 + side * 0.152, 0, 0.0023),
                    (0.025, 0.09, 0.0024),
                    patina,
                    group,
                )
                tube(
                    c,
                    "Countersink",
                    (j * 0.335 + side * 0.152, 0, 0.0034),
                    (j * 0.335 + side * 0.152, 0, 0.0037),
                    0.0064,
                    gap,
                    group,
                )
            for k in range(-6, 7):
                bar = kit.box(
                    c,
                    "Grating",
                    (j * 0.335 + 0.022 * k, 0, 0.0026),
                    (0.009, 0.093, 0.003),
                    patina,
                    group,
                )
                mod = bar.modifiers.new("Rolled edge", "BEVEL")
                mod.width = 0.00093
                mod.segments = 2


def foliage(c, rng):
    # Thin, folded ginkgo fans. A breeze has gathered them near the kerb.
    colors = [(0.312, 0.164, 0.022), (0.207, 0.087, 0.014), (0.406, 0.271, 0.043), (0.16, 0.102, 0.023)]
    shaders = [solid("Ginkgo • " + str(j), x, 0.326, 0.04) for j, x in enumerate(colors)]
    stem = solid("Petioles", (0.163, 0.079, 0.031), 0.496, 0.06)
    for j in range(39):
        a = rng.uniform(-pi, pi)
        r = rng.uniform(8.29, 8.788) if j > 10 else rng.uniform(2.6, 7.73)
        x, y = r * cos(a), r * sin(a)
        parent = kit.add(c, "Fallen leaf", None, (x, y, 5.726 if r > 5.71 else 5.721))
        parent.rotation_euler.z = rng.uniform(-pi, pi)
        parent.scale = (rng.uniform(0.77, 1.126),) * 3
        left = rng.uniform(-1.26, -0.93)
        right = rng.uniform(0.88, 1.18)
        curl = rng.uniform(0.002, 0.009)
        points = [(0, 0, 0.0005)]
        faces = []
        for k in range(27):
            t = left + (right - left) * k / 26
            radius = rng.uniform(0.039, 0.045) - 0.008 * max(0, 1 - abs(k - 13) * 0.65)
            for u in [0.53, 1]:
                z = 0.0003 + u * (0.0009 * (k % 2) + curl * t * t + (0.001 if k == 13 else 0))
                points.append((radius * u * cos(t), radius * u * sin(t), z))
            if k > 0:
                q = k * 2 + 1
                faces.extend([(0, q - 2, q), (q - 2, q - 1, q + 1, q)])
        mesh = bpy.data.meshes.new("Lobed fan")
        mesh.from_pydata(points, [], faces)
        mesh.materials.append(rng.choice(shaders))
        kit.add(c, "Ginkgo", mesh, (0, 0, 0), parent)
        tube(c, "Stem", (-0.029, 0.004, 0.001), (0, 0, 0.00074), 0.00052, stem, parent, 5)


def build():
    rng = Random(4942)
    c = kit.folder("18   Trace of rain")
    hardware(c)
    surfaces()
    foliage(c, rng)
    beads(c, rng)
    footfalls(c, rng)


def footfalls(c, rng):
    from street_people import place

    # The Alembic origin sits a few mm above plaza level. The toe of the
    # trailing boot takes the load on frames 14, 32, 45 and 63.
    plaid = next(
        o for o in bpy.context.scene.objects if o.type == "MESH" and "Plaid • 4D" in o.data.materials
    )
    plaid.parent.location.z -= 0.0058
    m = bpy.data.materials["Rain • water beads"]
    mesh = bpy.data.meshes.new("Displaced rain")
    v = [(0, 0, 0.00164), (0, 0, -0.00145)]
    f = []
    for k in range(7):
        a = 2 * pi * k / 7
        v.append((0.00137 * cos(a), 0.00137 * sin(a), 0))
        i = k + 2
        j = (k + 1) % 7 + 2
        f.extend([(0, i, j), (1, j, i)])
    mesh.from_pydata(v, [], f)
    mesh.materials.append(m)
    for poly in mesh.polygons:
        poly.use_smooth = True
    for frame, x, y, n in [
        (14, 0.735, 0.161, 13),
        (32, 0.47, -0.002, 32),
        (45, 0.43, 0.215, 18),
        (63, 0.71, 0.268, 8),
    ]:
        for j in range(n):
            k = rng.uniform(-pi, pi)
            speed = rng.uniform(0.25, 1.159)
            lift = rng.uniform(0.348, 0.882)
            radius = rng.uniform(0.55, 1.61)
            ob = kit.add(c, "Splash", mesh, (0, 0, 0))
            ob.visible_shadow = False
            start = frame + rng.randrange(2)
            for t in range(-1, 8):
                u = t / 30
                height = u * lift - 4.905 * u**2
                step = 0.061 + speed * u
                ob.location = place(x + step * cos(k), y + 1.2 * step * sin(k), height - 0.0023)
                ob.scale = (radius,) * 3 if height >= 0 else (0.0001,) * 3
                for path in ["location", "scale"]:
                    ob.keyframe_insert(data_path=path, frame=start + t)

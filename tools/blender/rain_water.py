"""A native, animated water mesh for the slow cruise past Ebisubashi."""

from math import cos, pi, sin, sqrt

import bpy
import details as kit
import numpy as np
from lighting import base
from mathutils import Vector


def surface(parent, collection):
    # Keep the highest grid resolution under the boat. The wake moves with
    # the hull. The travelling waves have independent phase velocities.
    x = np.linspace(-13, 13, 265, dtype="f")
    y = np.concatenate(
        [
            np.linspace(-90, -30, 18, endpoint=False),
            np.linspace(-30, 9, 441, endpoint=False),
            np.linspace(9, 32, 153, endpoint=False),
            np.linspace(32, 95, 101, endpoint=False),
            np.linspace(95, 231, 30),
        ]
    ).astype("f")
    xx, yy = np.meshgrid(x, y)
    x, y = xx.ravel(), yy.ravel()
    u = np.abs(x)
    stern = -y - 4.78
    bow = 4.81 - y

    def ramp(d):
        return np.clip(d, 0.0, 1.0)

    # Cross waves, bow and stern divergent waves, followed by a weaker return
    # off the stone sides. An envelope at each crest avoids a hard V seam.
    z = np.zeros_like(x)
    churn = np.zeros_like(x)
    for d, edge, amp in (
        (bow, 0.56 + 0.303 * bow, 0.036),
        (stern, 1.44 + 0.285 * stern, 0.061),
        (bow, 2 * np.where(x < 0, 8.85, 5.89) - 0.7 - 0.296 * bow, 0.0175),
    ):
        delta = u - edge
        fade = (
            ramp(d * 0.78)
            * np.exp(-np.maximum(d, 0) * 0.083)
            * np.exp(-np.square((delta + 0.28) / 0.99))
        )
        z += amp * fade * np.cos(delta * 6.9 + 0.23 * np.sin(0.34 * d))
        churn += fade * (0.45 + 0.33 * np.cos(delta * 6.9))
    prop = (
        ramp((stern + 0.24) * 2.4)
        * np.exp(-np.maximum(stern, 0) * 0.246)
        * np.exp(-np.square(x / np.maximum(0.53, 1.05 + stern * 0.107)))
    )
    z += 0.031 * np.sin(8.7 * stern + 0.79 * np.cos(4 * x)) * prop
    side = ramp((4.91 - y) * 2) * ramp(6.13 + y) * np.exp(-np.square((u - 1.79) / 0.207))
    churn = np.clip(churn * 0.446 + prop * 1.11 + side * 0.29, 0, 1)

    grid = bpy.data.meshes.new("Wave field • near and far")
    co = np.column_stack((x, y, z))
    grid.vertices.add(len(x))
    grid.vertices.foreach_set("co", co.ravel())
    a = np.arange(x.size, dtype="i").reshape(xx.shape)[:-1, :-1].ravel()
    idx = np.column_stack((a, a + 1, a + 1 + xx.shape[1], a + xx.shape[1])).ravel()
    grid.loops.add(idx.size)
    grid.loops.foreach_set("vertex_index", idx)
    grid.polygons.add(a.size)
    grid.polygons.foreach_set("loop_start", np.arange(0, idx.size, 4, dtype="i"))
    grid.polygons.foreach_set("use_smooth", np.ones(len(a), dtype="?"))
    mask = grid.attributes.new("Churn", "FLOAT", "POINT")
    mask.data.foreach_set("value", churn.astype("f"))
    grid.update(calc_edges=True)
    ob = kit.add(collection, "Tidal surface • travelling waves", grid, (0, 0, 0.01))
    # Follow just the vessel origin, leaving pitch and roll independent.
    follow = ob.constraints.new("COPY_LOCATION")
    follow.target = parent
    follow.use_z = False
    ob.shape_key_add(name="Canal • displaced wake")
    for i, (lx, ly, amp) in enumerate(
        [(3.2, 0.94, 0.0052), (-2.58, 1.75, 0.0047), (1.23, -0.71, 0.0033), (-0.88, -0.43, 0.00163)]
    ):
        kx, ky = 2 * pi / lx, 2 * pi / ly
        phi = (
            x * kx
            + y * ky
            + 0.77 * np.sin(0.61 * x - 0.417 * y + i * 1.32)
            + 0.271 * np.cos((x + 2 * y) * 0.748 + i)
        )
        # Analytic sine and cosine modes are linearly combined by shape keys.
        rate = (ky * 1.95 - sqrt(9.81 * sqrt(kx * kx + ky * ky))) / 24
        for fn, w in [("sin", np.cos(phi)), ("cos", np.sin(phi))]:
            key = ob.shape_key_add(name=f"Wave {i + 1} • {fn}", from_mix=False)
            key.slider_min = -1
            p = co.copy()
            p[:, 2] += (
                amp * w * (0.628 + 0.151 * np.cos(0.752 * x + 0.617 * y + i * 1.71) + churn * 4.44)
            )
            key.data.foreach_set("co", p.ravel())
            key.driver_add("value").driver.expression = f"{fn}(frame*{rate:.7f})"
    old = bpy.data.objects["Dōtonbori • moving water"]
    old.hide_render = True
    old.hide_viewport = True
    old.name = "Previous surface • disabled"

    m, g = base("Canal • slicks and broken crests")
    grid.materials.append(m)
    geo = g.node("NewGeometry", -11)
    p = geo.outputs["Position"]
    mask = g.node("Attribute", -11)
    mask.attribute_name = "Churn"
    foam = mask.outputs["Fac"]

    def wave(scale, v, factors):
        jitter = g.node("CombineXYZ", -10)
        for j, s in enumerate(v):
            jitter.inputs[j].driver_add("default_value").driver.expression = f"frame*{s / 24:.7f}"
        stretch = g.math3("MULTIPLY", p, scale, -10)
        vec = g.math3("ADD", stretch, jitter.outputs[0], -9)
        n = g.node("TexNoise", -8, Vector=vec, Scale=1, Detail=1.75, Distortion=0.17, Roughness=0.55)
        return g.math3(
            "MULTIPLY", g.math3("SUBTRACT", n.outputs["Color"], (0.5, 0.5, 0.5), -7), factors, -6
        )

    long = wave((1.01, 3.3, 0.5), (0.083, -0.56, 0.09), (0.059, 0.142, 0))
    short = wave((5.87, 16.21, 0.5), (-0.21, -1.6, 0.22), (0.072, 0.15, 0))
    speed = g.math("ADD", 1, g.math("MULTIPLY", foam, 2.27, -4), -3)
    slope = g.math3("MULTIPLY", speed, g.math3("ADD", long, short, -5), -2)
    normal = g.math3("ADD", geo.outputs["Normal"], slope, -1)
    # Retain coloured reflections at grazing angles without turning the dark
    # parts of the canal into an unbroken mirror.
    refl = g.node("BsdfAnisotropic", 2, Color=(0.309, 0.402, 0.498, 1), Roughness=0.016, Normal=normal)
    n = g.node("TexNoise", -3, Vector=p, Scale=9.2, Detail=3.34, Distortion=0.82, Roughness=0.677)
    dots = g.node("MapRange", -2)
    for i, val in enumerate([n.outputs[0], 0.511, 0.647, 0, 1]):
        g.link(dots, i, val)
    strength = g.math("MULTIPLY", foam, g.math("MULTIPLY", dots.outputs[0], 1.29, -1), 1)
    bubbles = g.node("Emission", 2, Color=(0.438, 0.759, 0.987, 1), Strength=strength)
    add = g.node("AddShader", 3)
    g.link(add, 0, refl.outputs[0])
    g.link(add, 1, bubbles.outputs[0])
    g.output(add.outputs[0], 4)
    return ob


def solid(name, rgb, rough=0.27, metal=0.34):
    m, g = base(name)
    b = g.node("BsdfPrincipled", 1)
    for k, v in [("Base Color", (*rgb, 1)), ("Roughness", rough), ("Metallic", metal)]:
        g.link(b, k, v)
    g.output(b.outputs[0])
    return m


def tube(c, name, start, end, r, m, parent=None, sides=10):
    a, b = Vector(start), Vector(end)
    mesh = bpy.data.meshes.new(name)
    angles = [i * pi * 2 / sides for i in range(sides)]
    pts = [(r * cos(k), r * sin(k), z) for z in (0, (b - a).length) for k in angles]
    fs = [(i, (i + 1) % sides, (i + 1) % sides + sides, i + sides) for i in range(sides)]
    fs.extend([tuple(range(sides - 1, -1, -1)), tuple(range(sides, sides * 2))])
    mesh.from_pydata(pts, [], fs)
    mesh.materials.append(m)
    ob = kit.add(c, name, mesh, a, parent)
    ob.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    return ob


def cruiser(vessel):
    c = kit.folder("12   Cruise • deck fittings")
    blue = kit.glow("Cobalt • running lamps", (0.153, 1.19, 16.34))
    red = kit.glow("Ruby • tail light", (9.7, 0.084, 0.026))
    warm = kit.glow("Deck tubes", (4.1, 2.58, 0.884))
    black = solid("Tyre rubber", (0.017, 0.015, 0.022), 0.61, 0.05)
    brass = solid("Weathered yellow", (0.715, 0.339, 0.044), 0.32, 0.28)
    steel = solid("Chrome", (0.497, 0.526, 0.566), 0.147, 0.91)

    def box(n, loc, size, m):
        return kit.box(c, n, loc, size, m, vessel)

    for s in (-1, 1):
        for j in range(7):
            y = -4.05 + j * 1.23
            box("Cabin lamp housing", (s * 1.782, y, 1.72), (0.066, 0.087, 0.072), black)
            box("UV pin light", (s * 1.821, y, 1.72), (0.04, 0.048, 0.044), blue)
        for k in range(2):
            z = 0.323 + k * 0.466
            box("Guard • rubber", (s * 0.79, -4.908, z), (1.366, 0.041, 0.044), black)
        box("Rub rail", (s * 1.701, 0, 0.35), (0.032, 9.172, 0.048), black)
        for x in (0.63, 1.238):
            box("Strengthener", (s * x, -4.878, 0.567), (0.049, 0.093, 0.533), brass)
            for z in (0.329, 0.799, 1.003, 1.79):
                box("Rivet", (s * x, -4.964, z), (0.026, 0.015, 0.026), steel)
        box("Stern lamp shroud", (s * 1.364, -4.984, 1.054), (0.231, 0.083, 0.114), black)
        box("Marker", (s * 1.364, -5.033, 1.061), (0.159, 0.042, 0.067), red)
        box("Under canopy", (s * 1.03, -3.847, 2.378), (0.032, 1.49, 0.054), warm)
        box("Gutter", (s * 1.677, -3.851, 2.455), (0.014, 1.92, 0.047), brass)
        for j in range(3):
            y = -3.2 + j * 2.8
            tube(
                c,
                "Fender rope",
                (s * 1.795, y, 1.403),
                (s * 1.852, y + 0.061, 0.797),
                0.0136,
                steel,
                vessel,
            )
            tube(
                c,
                "Fender",
                (s * 1.87, y + 0.062, 0.803),
                (s * 1.88, y + 0.107, 0.337),
                0.105,
                black,
                vessel,
            )
        kit.dot(c, "Footwell", (s * 1.25, -1, 1.96), (0.26, 0.48, 1), 8, 0.24, vessel)
        kit.dot(c, "Stern wash", (s * 1.44, -5.178, 0.897), (0.1, 0.34, 1), 1.51, 0.18, vessel)
    box("Stern handrail", (0, -4.982, 1.823), (2.983, 0.04, 0.027), steel)
    box("Stern bumper", (0, -4.987, 0.932), (2.967, 0.066, 0.093), black)
    for j in range(9):
        x = (j - 4) * 0.318
        box("Trim lights", (x, -4.99, 1.82), (0.041, 0.042, 0.029), blue)
    box("Exhaust fitting", (0, -4.927, 0.512), (0.406, 0.067, 0.183), black)
    for j in range(4):
        box("Grille", (0, -4.964, 0.451 + j * 0.036), (0.386, 0.011, 0.009), steel)
    surface(vessel, kit.folder("13   Canal • wake and swell"))

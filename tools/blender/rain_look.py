"""Relight the canal after a shower. Materials, lamps and air remain editable."""

import bpy
import details as kit
from lighting import Graph, light


def append(m, y=-1500):
    g = Graph.__new__(Graph)
    g.tree = m.node_tree
    g.nodes = g.tree.nodes
    g.row = {i: y for i in range(-12, 13)}
    return g


def map_range(g, x, a, b, c, d, col):
    n = g.node("MapRange", col)
    for i, val in enumerate((x, a, b, c, d)):
        g.link(n, i, val)
    return n.outputs[0]


def pavement():
    for name in [
        "ground",
        "Brass joints",
        "Dark granite",
        "stone",
        "steps",
        "apron",
        "railStone",
        "railSteel",
        "railWood",
        "model",
        "Cruiser",
        "enamel",
        "truss",
        "steel",
        "tile",
        "aluminum",
    ]:
        m = bpy.data.materials.get(name)
        if not m:
            continue
        g = append(m)
        surf = next((n for n in g.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not surf:
            continue
        p = g.node("NewGeometry", -6).outputs["Position"]
        low = name in ("ground", "Dark granite", "Brass joints", "apron", "steps", "stone", "tile")
        n = g.node(
            "TexNoise",
            -5,
            Vector=p,
            Scale=0.81 if low else 2.72,
            Detail=5.7,
            Roughness=0.62,
            Distortion=0.22,
        )
        v = map_range(g, n.outputs[0], 0.384, 0.59, 0.044 if low else 0.056, 0.36 if low else 0.32, -3)
        wet = map_range(g, n.outputs[0], 0.393, 0.575, 0.965, 0.27, -2)
        micro = g.node("TexNoise", -4, Vector=p, Scale=33 if low else 68, Detail=2.66, Roughness=0.62)
        bump = g.node(
            "Bump", 1, Height=micro.outputs[0], Distance=0.0021 if low else 0.00064, Strength=0.235
        )
        g.link(surf, "Normal", bump.outputs[0])
        g.link(surf, "Coat Weight", wet)
        g.link(surf, "Coat Roughness", v)
        if low:
            # The puddles collect in the low spots. Mortar stays darker and
            # breaks up the long neon reflections across the pavers.
            brick = g.node("TexBrick", -3, Vector=p, Scale=1.0)
            for field, val in [
                ("Brick Width", 0.49),
                ("Row Height", 0.344),
                ("Mortar Size", 0.0046),
                ("Mortar Smooth", 0.19),
            ]:
                g.link(brick, field, val)
            lines = g.math("MULTIPLY", brick.outputs["Fac"], 0.49, -1)
            surface = g.math("ADD", lines, v, 0)
            if name == "ground":
                g.link(surf, "Roughness", surface)
                g.link(surf, "Coat Roughness", surface)
            else:
                g.link(surf, "Roughness", v)
            g.link(surf, "Metallic", 0.089)
            g.link(surf, "Coat IOR", 1.39)


def relight(s, vessel):
    m = bpy.data.materials
    for name, n in [
        ("sprint", 2.44),
        ("boards", 2.84),
        ("lager", 2.62),
        ("milk", 3.04),
        ("type", 3.08),
        ("sail", 2.71),
        ("wind", 3.31),
        ("shops", 2.35),
        ("street", 2.82),
        ("windows", 1.34),
        ("venues", 2.11),
        ("blocks", 1.32),
        ("flat", 4.85),
        ("wheelNeon", 8.24),
        ("paper", 3.41),
    ]:
        if not m.get(name):
            continue
        for node in m[name].node_tree.nodes:
            if node.type == "EMISSION" and node.inputs["Color"].is_linked:
                node.inputs["Strength"].default_value = n
                if name == "wheelNeon":
                    g = append(m[name])
                    g.tree.links.remove(node.inputs["Color"].links[0])
                    g.link(node, "Color", (1, 0.018, 0.238, 1))
    for mat in m:
        if mat.name.startswith("cast/"):
            for node in mat.node_tree.nodes:
                if node.type == "BSDF_PRINCIPLED":
                    node.inputs["Emission Strength"].default_value = 0.08
                    node.inputs["Roughness"].default_value = 0.603
                    node.inputs["Sheen Weight"].default_value = 0.17
    for o in s.objects:
        if o.type != "LIGHT":
            continue
        if o.name.startswith("Bridge • blue"):
            o.data.energy = 560
        if o.name.startswith("Bridge • stone"):
            o.data.color = (0.45, 0.52, 1)
            o.data.energy = 327
        if o.name.startswith("LED •"):
            o.data.energy = 2060
        if o.name.startswith("Hull light"):
            o.data.energy = 8.7
        if o.name.startswith("Shop spill"):
            o.data.energy *= 1.7
    lights = [
        ("Blue wash on bridge", (0, -12.3, 3.82), (0, -7, 5.6), (0.32, 0.46, 1), 526, 15, 1.7),
        ("Stair light", (6.6, -13, 7.1), (10, -8, 3.8), (0.28, 0.46, 1), 370, 5, 1),
        ("Restaurant", (18, -13.5, 12.63), (10, -13.5, 10), (1, 0.47, 0.153), 1550, 10, 6.91),
        ("Glico blue", (11.9, -23, 9), (-6, 0.2, 5.7), (0.129, 0.25, 1), 1760, 9.8, 12.9),
        ("Red lanterns", (-9.3, -23, 10), (1, -16, 3), (1, 0.18, 0.046), 1120, 6, 6),
        ("Afterglow", (6, -12.8, 11), (-6, 4, 5.7), (0.434, 0.637, 1), 890, 5.2, 7),
        ("Karaoke", (-4.2, 11.41, 12.2), (0, 0, 6), (0.99, 0.177, 0.294), 1210, 4, 4),
        ("Shop entrance", (-10.2, 52.4, 5.7), (-7, 52, 1.3), (1, 0.233, 0.062), 870, 13, 1.3),
        ("Shop interior", (-12.5, 54, 4), (-7, 52, 1.8), (1, 0.636, 0.226), 1200, 9, 2.4),
        ("Gantry", (-6, 45, 26), (-12, 54, 27), (1, 0.64, 0.37), 2830, 4, 8),
        ("Upper truss", (-8, 54, 39), (-12, 53, 40), (1, 0.4, 0.114), 3820, 7, 16),
        ("Platform", (-9.3, 53, 13.2), (-12, 51, 10), (0.42, 0.046, 0.263), 500, 12, 2),
    ]
    for spec in lights:
        light(s, *spec)
    # Signs along both banks are visible from below and reflected in the water.
    for j, y in enumerate([-29, -24, -17, 18, 26, 35, 46, 57, 68, 81]):
        for side in [-1, 1]:
            color = [(0.289, 0.464, 1), (1, 0.459, 0.137), (1, 0.183, 0.059)][(j + side) % 3]
            light(s, "Quay wash", (side * 9.5, y, 4.37), (side * 7.3, y, 1.82), color, 72, 3.56, 1.44)
    for o in s.objects:
        if (
            o.type == "LIGHT"
            and o.data.type == "AREA"
            and o.name.startswith(
                (
                    "Afterglow",
                    "Blue wash",
                    "Glico",
                    "Billboard",
                    "Bridge",
                    "LED •",
                    "Karaoke",
                    "Quay",
                    "Shop spill",
                )
            )
        ):
            o.visible_glossy = False
    s.view_settings.exposure = -0.683
    tree = s.compositing_node_group
    glow = next(n for n in tree.nodes if n.type == "GLARE")
    glow.inputs["Strength"].default_value = 0.354
    glow.inputs["Size"].default_value = 0.637
    glow.inputs["Threshold"].default_value = 1.267
    glow.inputs["Saturation"].default_value = 1.18


def air():
    from lighting import base

    c = kit.folder("11   Residual mist")
    m, g = base("Rain • suspended moisture")
    scatter = g.node(
        "VolumeScatter", 1, Color=(0.586, 0.678, 0.996, 1), Density=0.00121, Anisotropy=0.46
    )
    g.node("OutputMaterial", 3, Volume=scatter.outputs[0])
    kit.box(c, "Canal air", (0, 12, 9), (32, 151, 20), m)


def apply(s, vessel):
    pavement()
    relight(s, vessel)
    air()
    s.cycles.diffuse_bounces = 1
    s.cycles.max_bounces = 3
    s.cycles.sample_clamp_indirect = 7
    s.cycles.volume_bounces = 0
    import rain_water

    rain_water.cruiser(vessel)
    import rain_tower

    rain_tower.station(s)
    import rain_cast

    rain_cast.rain_people()

"""Cycles materials and lighting for Dotonbori at night."""

from pathlib import Path

import bpy

TEX = Path(__file__).resolve().parents[2] / "public" / "textures"
MAPS = {p.stem: p for p in TEX.glob("*.png")}
MAPS.update(
    windows=MAPS["blocks"],
    displays=MAPS["products"],
    boatSign=MAPS["type"],
    ground=MAPS["stone"],
    railStone=TEX / "granite_tile_03_diff_1k.jpg",
    railWood=TEX / "fine_grained_wood_col_1k.jpg",
)
SIGNS = {
    "sprint": 1.73,
    "milk": 2.31,
    "wind": 2.32,
    "boards": 1.86,
    "sail": 1.98,
    "lager": 2.4,
    "type": 2.35,
    "street": 1.97,
    "shops": 1.78,
    "fortune": 1.25,
    "windows": 0.882,
    "blocks": 0.79,
    "venues": 1.24,
    "boatSign": 1.3,
}
LUMEN = {
    "flat": 3.2,
    "liftLighting": 4,
    "wheelNeon": 6,
    "arcadeScreen": 2.15,
    "paper": 2.21,
    "lining": 0.825,
}
GLASS = [
    "glass",
    "canalGlass",
    "guard",
    "pane",
    "glazing-1",
    "glazing1",
    "restaurantGlass",
    "Gondola glazing",
]


class Graph:
    def __init__(self, tree):
        self.tree = tree
        self.nodes = tree.nodes
        self.nodes.clear()
        self.row = {}

    def link(self, n, k, x):
        if hasattr(x, "is_output"):
            self.tree.links.new(x, n.inputs[k])
        else:
            n.inputs[k].default_value = x

    def node(self, kind, x=0, label="", **kw):
        n = self.nodes.new("ShaderNode" + kind)
        n.location = (x * 240, self.row.get(x, 0))
        self.row[x] = n.location.y - 370
        if label:
            n.label = label
        for k, v in kw.items():
            self.link(n, k, v)
        return n

    def mul(self, a, b, step=1, op="MULTIPLY", f=1):
        n = self.node("MixRGB", step)
        n.blend_type = op
        for i, v in enumerate([f, a, b]):
            self.link(n, i, v)
        return n.outputs[0]

    def math(self, op, a, b, x=1):
        n = self.node("Math", x)
        n.operation = op
        self.link(n, 0, a)
        self.link(n, 1, b)
        return n.outputs[0]

    def math3(self, op, a, b, x=1):
        n = self.node("VectorMath", x)
        n.operation = op
        self.link(n, 0, a)
        self.link(n, 1, b)
        return n.outputs[0]

    def mix(self, f, a, b, x=5):
        n = self.node("MixShader", x)
        for i, v in enumerate([f, a, b]):
            self.link(n, i, v)
        return n.outputs[0]

    def output(self, s, x=6):
        self.node("OutputMaterial", x, Surface=s)


def base(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.cycles.emission_sampling = "NONE"
    return m, Graph(m.node_tree)


def material(name):
    existing = bpy.data.materials.get(name)
    if existing:
        return existing
    m, g = base(name)
    if name in GLASS:
        clear = g.node("BsdfTransparent", 2, Color=(0.94, 0.952, 0.981, 1))
        haze = g.node("Emission", 2, Color=(0.004, 0.009, 0.019, 1))
        out = g.node("AddShader", 3)
        g.link(out, 0, clear.outputs[0])
        g.link(out, 1, haze.outputs[0])
        g.output(out.outputs[0])
        return m
    tint = g.node("VertexColor", -1)
    tint.layer_name = "Tint"
    c = tint.outputs[0]
    tex = None
    if name in MAPS or name.startswith("cast/"):
        tex = g.node("TexImage", -1)
        path = (
            MAPS[name]
            if name in MAPS
            else TEX.parents[1] / "progress" / "flight" / "source" / (name.split("/")[1] + ".png")
        )
        tex.image = bpy.data.images.load(str(path), check_existing=True)
        if name not in ("ground", "railStone", "railWood", "stone"):
            tex.extension = "EXTEND"
        c = g.mul(c, tex.outputs[0], 1)
    if name in ("masonry", "clinker", "concrete", "railSteel", "apron"):
        geo = g.node("NewGeometry", -6)
        noise = g.node("TexNoise", -5, Vector=geo.outputs["Position"], Scale=9.61, Detail=4.1)
        grunge = g.node("MapRange", -4)
        for key, v in [
            ("Value", noise.outputs[0]),
            ("From Min", 0.283),
            ("From Max", 0.731),
            ("To Min", 0.662),
            ("To Max", 1.177),
        ]:
            g.link(grunge, key, v)
        c = g.mul(c, grunge.outputs[0], 0)
        if name in ("clinker", "masonry"):
            axes = g.node("SeparateXYZ", -5, Vector=geo.outputs[0])
            xy = g.math("ADD", axes.outputs[0], axes.outputs[1], -4)
            plane = g.node("CombineXYZ", -3, X=xy, Y=axes.outputs[2])
            brick = g.node("TexBrick", -2, Vector=plane.outputs[0], Scale=1)
            for field, v in [
                ("Color1", (0.69, 0.716, 0.724, 1)),
                ("Color2", (1.12, 1.096, 1.083, 1)),
                ("Mortar", (0.272, 0.244, 0.251, 1)),
                ("Mortar Size", 0.006),
                ("Mortar Smooth", 0.307),
                ("Brick Width", 0.237),
                ("Row Height", 0.101 if name == "clinker" else 0.206),
            ]:
                g.link(brick, field, v)
            c = g.mul(c, brick.outputs[0], 1)
    if name in SIGNS or name in LUMEN:
        surface = g.node("Emission", 3, Color=c, Strength=SIGNS.get(name, LUMEN.get(name))).outputs[0]
    else:
        power = 0.069
        if name in ("ground", "stone", "steps"):
            power = 0.049
        if name in ("shopPaint", "shopWood", "cloth", "ceramic", "tatami", "store", "tile"):
            power = 0.302
        if name in (
            "Railings",
            "railSteel",
            "railWood",
            "railStone",
            "apron",
            "truss",
            "model",
            "enamel",
        ):
            power = 0.213
        if name in ("octopus", "Cruiser"):
            power = 0.40
        if name in MAPS and name not in ["ground", "stone", "railStone", "railWood"]:
            power = 0.83
        if name.startswith("cast/"):
            power = 0.164
        gloss = 0.04
        if name in ("steel", "railSteel", "brass", "liftCab"):
            gloss = 0.303
        if name in ("railStone", "ground", "tile", "apron"):
            gloss = 0.196
        if name in ("truss", "octopus", "enamel"):
            gloss = 0.12
        diffuse = g.node("BsdfPrincipled", 3)
        for k, v in [
            ("Base Color", c),
            ("Metallic", gloss),
            ("Roughness", 0.58 - gloss * 1.22),
            ("Specular IOR Level", 0.32),
            ("Emission Color", c),
            ("Emission Strength", power),
        ]:
            g.link(diffuse, k, v)
        if name == "ground":
            # Fine irregular wet patches and dark contact under feet and posts.
            geo = g.node("NewGeometry", -5)
            ao = g.node("AmbientOcclusion", 0, Distance=0.56)
            ao.samples = 2
            albedo = g.mul(c, ao.outputs[0], 2)
            g.link(diffuse, "Base Color", albedo)
            g.link(diffuse, "Emission Color", albedo)
            puddle = g.node(
                "TexNoise", -3, Vector=geo.outputs["Position"], Scale=1.77, Detail=4.2, Roughness=0.62
            )
            rough = g.node("MapRange", -2)
            for field, val in [
                ("Value", puddle.outputs[0]),
                ("From Min", 0.317),
                ("From Max", 0.694),
                ("To Min", 0.121),
                ("To Max", 0.547),
            ]:
                g.link(rough, field, val)
            g.link(diffuse, "Roughness", rough.outputs[0])
        surface = diffuse.outputs[0]
    if name in (
        "trees",
        "type",
        "fortune",
        "posters",
        "products",
        "retail",
        "market",
        "dishes",
        "shops",
        "venues",
    ):
        a = g.math("GREATER_THAN", tex.outputs[1], 0.46, 2)
        surface = g.mix(a, g.node("BsdfTransparent", 3).outputs[0], surface)
    # Very weak aerial perspective in the far blocks. Avoid a volume step
    # on every ray and keep the architecture and displays editable.
    if name not in [
        "paper",
        "flat",
        "wheelNeon",
        "shopWood",
        "shopPaint",
        "tile",
        "ceramic",
        "brass",
        "cloth",
    ]:
        ray = g.node("LightPath", 3)
        mist = g.node("MapRange", 4)
        for key, v in [
            ("Value", ray.outputs["Ray Length"]),
            ("From Min", 18),
            ("From Max", 128),
            ("To Max", 0.56),
        ]:
            g.link(mist, key, v)
        haze = g.node("Emission", 5, Color=(0.071, 0.069, 0.122, 1))
        surface = g.mix(mist.outputs[0], surface, haze.outputs[0], 6)
    g.output(surface, 7)
    return m


def river(S, vessel):
    bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 0, 0.012))
    o = bpy.context.object
    o.name = "Dōtonbori • moving water"
    o.scale = (8.31, 290, 1)
    m, g = base("Water • current")
    o.data.materials.append(m)
    p = g.node("NewGeometry", -6).outputs["Position"]

    def waves(scale, v, k):
        a = g.math3("MULTIPLY", p, scale, -5)
        drift = g.node("CombineXYZ", -5)
        for j, s in enumerate(v):
            if s:
                drift.inputs[j].driver_add("default_value").driver.expression = "frame*" + str(s / 24)
        b = g.math3("ADD", a, drift.outputs[0], -4)
        n = g.node("TexNoise", -3, Vector=b, Scale=1, Detail=1.6, Roughness=0.55, Distortion=0.23)
        q = g.math3("SUBTRACT", n.outputs["Color"], (0.5, 0.5, 0.5), -2)
        return g.math3("MULTIPLY", q, k, -1)

    swell = waves((0.93, 3.3, 0.3), (0.092, -0.424, 0.107), (0.084, 0.247, 0))
    capillary = waves((4.3, 13.57, 0.5), (-0.347, -1.28, 0.186), (0.071, 0.174, 0))
    slope = g.math3("ADD", swell, capillary, 0)
    local = g.node("TexCoord", -7)
    local.object = vessel
    sep = g.node("SeparateXYZ", -6, Vector=local.outputs["Object"])
    aft = g.math("ADD", sep.outputs["Y"], 2, -5)
    x = g.math("ABSOLUTE", sep.outputs["X"], 0, -5)
    edge = g.math("ADD", g.math("MULTIPLY", aft, 0.178, -4), 1.682, -3)
    delta = g.math("SUBTRACT", x, edge, -2)
    d = g.math("ABSOLUTE", delta, 0, -1)

    def falloff(x, low, high, v1, v2, col):
        node = g.node("MapRange", col)
        for key, v in [
            ("Value", x),
            ("From Min", low),
            ("From Max", high),
            ("To Min", v1),
            ("To Max", v2),
        ]:
            g.link(node, key, v)
        return node.outputs[0]

    length = g.math("MULTIPLY", falloff(aft, -2, 0.72, 0, 1, -3), falloff(aft, 2, 24, 1, 0, -3), -2)
    band = g.math("MULTIPLY", length, falloff(d, 0.069, 1.18, 1, 0, 0), 1)
    wave = g.math("SINE", g.math("MULTIPLY", delta, 13, -1), 0, 0)
    amplitude = g.math("MULTIPLY", band, wave, 2)
    surge = g.math("MULTIPLY", g.math("SIGN", sep.outputs[0], 0, 1), amplitude, 3)
    rim = g.node(
        "CombineXYZ", 4, X=g.math("MULTIPLY", surge, 0.18, 3), Y=g.math("MULTIPLY", amplitude, 0.113, 3)
    )
    normal = g.math3("ADD", g.math3("ADD", slope, rim.outputs[0], 5), (0, 0, 1), 6)
    refl = g.node("BsdfAnisotropic", 7, Color=(0.327, 0.406, 0.466, 1), Roughness=0.004, Normal=normal)
    foam = g.node("TexNoise", 2, Vector=p, Scale=7.4, Detail=2.35)
    flecks = g.math("MULTIPLY", band, falloff(foam.outputs[0], 0.373, 0.783, 0.007, 0.284, 3), 5)
    foam_light = g.node("Emission", 7, Color=(0.474, 0.635, 0.854, 1), Strength=flecks)
    wet = g.node("AddShader", 8)
    g.link(wet, 0, foam_light.outputs[0])
    g.link(wet, 1, refl.outputs[0])
    g.output(wet.outputs[0], 9)


def light(S, name, where, at, rgb, energy, w, h):
    l = bpy.data.lights.new(name, "AREA")
    l.energy = energy
    l.color = rgb
    l.shape = "RECTANGLE"
    l.size = w
    l.size_y = h
    o = bpy.data.objects.new(name, l)
    S.collection.objects.link(o)
    o.location = where
    from mathutils import Vector

    o.rotation_euler = (Vector(at) - o.location).to_track_quat("-Z", "Y").to_euler()
    return o


def finish(S, work, vessel):
    S.world = bpy.data.worlds.new("Indigo • city dome")
    S.world.use_nodes = True
    g = Graph(S.world.node_tree)
    sky = g.node("TexCoord", -4)
    sep = g.node("SeparateXYZ", -3, Vector=sky.outputs["Normal"])
    ramp = g.node("ValToRGB", -2, Fac=g.math("ABSOLUTE", sep.outputs[2], 0, -2))
    ramp.color_ramp.elements[0].color = (0.061, 0.051, 0.127, 1)
    ramp.color_ramp.elements[1].position = 0.42
    ramp.color_ramp.elements[1].color = (0.0068, 0.012, 0.038, 1)
    cloud = g.node(
        "TexNoise",
        -2,
        Vector=sky.outputs["Normal"],
        Scale=5.31,
        Detail=5.62,
        Roughness=0.625,
        Distortion=0.262,
    )
    haze = g.node("ValToRGB", -1, Fac=cloud.outputs[0])
    haze.color_ramp.elements[0].position = 0.384
    haze.color_ramp.elements[0].color = (0.438, 0.521, 0.617, 1)
    haze.color_ramp.elements[1].position = 0.692
    haze.color_ramp.elements[1].color = (1.754, 1.848, 1.69, 1)
    value = g.mul(haze.outputs[0], ramp.outputs[0], 0)
    g.node("OutputWorld", 2, Surface=g.node("Background", 1, Color=value).outputs[0])
    river(S, vessel)
    S.view_settings.exposure = -0.722
    composite(S)
    for side in [-1, 1]:
        for k, z in enumerate(range(-97, 95, 9)):
            tint = [(1, 0.347, 0.133), (1, 0.639, 0.336), (0.487, 0.611, 1), (1, 0.557, 0.287)][
                (k + side) % 4
            ]
            light(
                S,
                f"Shop spill {z}",
                (side * 13.82, -z, 4.72),
                (side * 8.6, -z, 1.31),
                tint,
                110,
                5.1,
                1.2,
            )
    for z, h, c in [
        (21.6, 14, (0.43, 0.68, 1)),
        (30.5, 15, (0.224, 0.477, 1)),
        (41, 12, (1, 0.237, 0.122)),
        (50, 13, (1, 0.379, 0.175)),
    ]:
        light(S, "LED • reflected light", (13.34, -z, h), (-10, -z, 2), c, 1250, 7, 13)
    for side in (-1, 1):
        light(S, "Bridge • stone", (side * 9, 0.8, 10.3), (side * 6, 0, 5.7), (1, 0.57, 0.29), 213, 7, 5)
        light(
            S, "Bridge • blue", (1, side * 9.88, 4.03), (2, side * 5, 3), (0.15, 0.39, 1), 380, 12, 0.65
        )
    light(S, "Ebisu • gantry", (-5, 52.4, 16), (-13, 52.4, 33), (1, 0.437, 0.096), 9600, 10, 3)


def composite(S):
    tree = bpy.data.node_groups.new("Night optics • halation", "CompositorNodeTree")
    S.compositing_node_group = tree
    S.render.compositor_device = "CPU"
    tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    render = tree.nodes.new("CompositorNodeRLayers")
    render.location = (-420, 0)
    glow = tree.nodes.new("CompositorNodeGlare")
    glow.inputs["Type"].default_value = "Bloom"
    glow.inputs["Quality"].default_value = "Medium"
    glow.inputs["Size"].default_value = 0.63
    glow.inputs["Threshold"].default_value = 0.75
    glow.inputs["Strength"].default_value = 0.318
    glow.inputs["Saturation"].default_value = 1.33
    glow.location = (-100, 0)
    out = tree.nodes.new("NodeGroupOutput")
    out.location = (280, 0)
    tree.links.new(render.outputs["Image"], glow.inputs["Image"])
    tree.links.new(glow.outputs["Image"], out.inputs[0])

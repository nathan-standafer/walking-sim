"""Build the editable canal set. Run from the repo root in Blender 5.2."""

import json
import os
import sys
import time
from math import cos, pi, radians, sin
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / "progress" / "flight"
SRC = WORK / "source"
sys.path.insert(0, str(Path(__file__).parent))
import lighting as look

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.name = "Dōtonbori   |   Night passage"
S.render.fps = 24
S.render.resolution_percentage = 100
S.render.resolution_x = 1920
S.render.resolution_y = 1080
S.render.engine = "CYCLES"
S.render.use_persistent_data = True
S.render.image_settings.file_format = "PNG"
S.render.image_settings.color_mode = "RGB"
S.render.image_settings.compression = 16
S.cycles.samples = 6
S.cycles.use_adaptive_sampling = False
S.cycles.use_denoising = True
S.cycles.denoising_prefilter = "FAST"
S.render.use_motion_blur = True
S.render.motion_blur_shutter = 0.271
S.cycles.max_bounces = 2
S.cycles.diffuse_bounces = 0
S.cycles.glossy_bounces = 2
S.cycles.transmission_bounces = 0
S.cycles.transparent_max_bounces = 6
S.cycles.use_light_tree = True
S.cycles.use_animated_seed = False
S.cycles.sample_clamp_indirect = 12
S.view_settings.view_transform = "AgX"
S.view_settings.look = "AgX - Medium High Contrast"
S.view_settings.exposure = 0
S.render.film_transparent = False
prefs = bpy.context.preferences
prefs.edit.keyframe_new_interpolation_type = "LINEAR"
prefs.filepaths.save_version = 0
D = json.loads((SRC / "scene.json").read_text())
BIN = np.memmap(SRC / "city.bin", mode="r", dtype="u1")
groups = {}


def group(name):
    if name not in groups:
        c = bpy.data.collections.new(name)
        S.collection.children.link(c)
        groups[name] = c
    return groups[name]


def obj(name, data, folder):
    o = bpy.data.objects.new(name, data)
    group(folder).objects.link(o)
    return o


def raw(ref, n=1, dtype="f"):
    start, count = ref
    return BIN[start : start + 4 * count].view(dtype).reshape(-1, n)


def xyz(p):
    q = p[:, [0, 2, 1]].copy()
    q[:, 1] *= -1
    return q


def mp(ref):
    return np.asarray(ref, dtype="f").reshape(4, 4).T if ref is not None else np.eye(4, dtype="f")


def apply(p, m):
    return p @ m[:3, :3].T + m[:3, 3]


def make_mesh(name, p, f, colors=None, uv=None, materials=None, slots=None, smooth=False):
    mesh = bpy.data.meshes.new(name)
    verts = mesh.vertices
    verts.add(len(p))
    verts.foreach_set("co", np.ascontiguousarray(xyz(p), dtype="f").ravel())
    mesh.loops.add(f.size)
    mesh.loops.foreach_set("vertex_index", np.ascontiguousarray(f, dtype="i").ravel())
    mesh.polygons.add(len(f))
    mesh.polygons.foreach_set("loop_start", np.arange(0, f.size, 3, dtype="i"))
    if smooth:
        mesh.polygons.foreach_set("use_smooth", np.ones(len(f), dtype="?"))
    if colors is not None:
        layer = mesh.color_attributes.new(name="Tint", type="FLOAT_COLOR", domain="POINT")
        rgba = np.ones((len(p), 4), dtype="f")
        rgba[:, :3] = colors[:, :3]
        layer.data.foreach_set("color", rgba.ravel())
    if uv is not None:
        layer = mesh.uv_layers.new(name="UVMap")
        layer.uv.foreach_set("vector", np.ascontiguousarray(uv[f.ravel()], dtype="f").ravel())
    if materials:
        for key in materials:
            mesh.materials.append(look.material(key))
        if slots is not None:
            mesh.polygons.foreach_set("material_index", np.ascontiguousarray(slots, dtype="i"))
    mesh.update(calc_edges=True)
    return mesh


def shape(rec):
    p = raw(rec["p"], 3)
    f = raw(rec["tri"], 3, "i") if "tri" in rec else np.arange(len(p), dtype="i").reshape(-1, 3)
    uv = raw(rec["uv"], 2) if "uv" in rec else None
    c = raw(rec["color"], rec["color"][1] // len(p))[:, :3].copy() if "color" in rec else np.ones_like(p)
    return p, f, c, uv


def tint(name, p, c, kind):
    if name in ("model", "Cruiser", "paper"):
        c = np.maximum(c, 0) ** 0.455
    if name == "shop":
        # Material IDs 4 and 10+ are luminous surfaces and printed artwork.
        common = kind < 10
        c[common & (kind != 4)] *= np.array([1.26, 1.08, 0.946])
    if name == "paper":
        c[c[:, 0] > 0.6] *= [1.05, 1, 0.91]
    return c**2.14


def key(o, attr, v, t):
    setattr(o, attr, v)
    o.keyframe_insert(data_path=attr, frame=1 + round(24 * t))


def set_city():
    vessel = obj("Tombori • river cruise", None, "06   Cruise")
    for i, sample in enumerate(D["tracks"]):
        t = i * 0.5
        b = sample["boat"]
        key(vessel, "location", (b["x"], -b["z"], 0.032 + 0.018 * sin(1.92 * t)), t)
        key(vessel, "rotation_euler", (0.007 * sin(t * 1.52), 0.012 * cos(t * 1.68), b["yaw"]), t)
    pods = {}
    for rec in D["meshes"]:
        name = rec["id"]
        if "LOD" in name:
            continue
        p, f, c, uv = shape(rec)
        if name == "boatSign" and "color" not in rec:
            continue
        if name == "model" and len(p) < 300:
            continue
        if name == "shop" and abs(rec["matrix"][14]) > 119:
            continue
        if name == "shop" and abs(rec["matrix"][14]) > 80:
            f = f[: rec["simple"] // 3]
        if name == "Gondola glazing":
            f = f[(p[f[:, 0], 0] > 0)]
        if not len(f):
            continue
        if name == "Ebisu • painted relief":
            name = "fortune"
        if "octopus" in name:
            name = "octopus"
        p = apply(p, mp(rec["matrix"]))
        kind = None
        labels = [name]
        slots = None
        if "kind" in rec:
            kind = raw(rec["kind"]).ravel().astype(int)
            labels = [
                "shopPaint",
                "shopWood",
                "steel",
                "ceramic",
                "flat",
                "cloth",
                "solid",
                "ceramic",
                "brass",
                "solid",
                "shops",
                "kitchens",
                "products",
                "posters",
                "retail",
                "market",
                "type",
                "venues",
                "dishes",
            ]
        if "finish" in rec:
            kind = raw(rec["finish"]).ravel().astype(int)
            labels = ["railSteel", "railStone", "railWood", "railSteel"]
        if "layer" in rec:
            l = raw(rec["layer"], 4)
            c = l[:, :3].copy()
            kind = l[:, 3].astype(int)
            labels = ["enamel", "steel", "wheelNeon", "flat", "shopPaint", "enamel"]
            c[kind == 2] = [1, 0.31, 0.143]
        if kind is not None:
            slots = kind[f[:, 0]]
            assert slots.max() < len(labels), (name, slots.max())
        c = tint(name, p, c, kind)
        if name == "ground":
            uv = p[:, [0, 2]] / 3.3
        if name in ("stone", "steel", "steps", "masonry", "clinker", "concrete", "solid", "apron"):
            uv = None
        if name == "model" and len(p) > 9000:
            name = "Bridge • Ebisubashi"
        if name == "model" and len(p) < 9000:
            name = "Rescue rings"
        if name == "shop":
            name = f"Shop • {rec['matrix'][14]:+.1f} m"
        if name.startswith("Gondola"):
            folder = "05   Ebisu Tower"
        elif name in ["Cruiser", "boatSign"]:
            folder = "06   Cruise"
        elif name.startswith("Shop") or name in [
            "store",
            "tile",
            "products",
            "displays",
            "retail",
            "wood",
            "pane",
            "nori",
        ]:
            folder = "03   Shop interiors"
        elif name in [
            "type",
            "sprint",
            "sail",
            "lager",
            "boards",
            "wind",
            "flat",
            "paper",
            "milk",
            "street",
            "octopus",
        ]:
            folder = "04   Neon and artwork"
        elif name in [
            "Railings",
            "apron",
            "ground",
            "steps",
            "Bridge • Ebisubashi",
            "stone",
            "Rescue rings",
        ]:
            folder = "01   River walk"
        else:
            folder = "02   Architecture"
        geo = make_mesh(
            name,
            p,
            f,
            c,
            uv,
            labels,
            slots,
            name in ("fortune", "octopus", "Gondola glazing", "Railings"),
        )
        if "instances" not in rec:
            o = obj(name, geo, folder)
            if name in ["Cruiser", "boatSign"]:
                o.parent = vessel
            if name.startswith("lift"):
                for i, sample in enumerate(D["tracks"]):
                    key(o, "location", (0, 0, 3.938 * sample["lift"]), i * 0.5)
            continue
        for j, m in enumerate(raw(rec["instances"], 16)):
            o = obj(f"{name} {j + 1:02d}", geo, folder)
            if name.startswith("Gondola"):
                previous = None
                for i, sample in enumerate(D["tracks"]):
                    pod = sample["pods"][j]
                    key(o, "location", (pod["x"], -pod["z"], pod["y"]), i * 0.5)
                    if name == "Gondola carriers":
                        # One roll per circuit, unwrap at the loading platform.
                        a = pod["roll"]
                        if previous is not None and a > previous + pi:
                            a -= 2 * pi
                        previous = a
                        key(o, "rotation_euler", (a, 0, 0), i * 0.5)
                    if name == "Gondola interiors":
                        key(o, "rotation_euler", (0, 0, pod["yaw"]), i * 0.5)
                        pods[j] = o
            else:
                axis = Matrix.Rotation(pi / 2, 4, "X")
                o.matrix_world = axis @ Matrix(mp(m)) @ axis.inverted()
    return vessel, pods


def make_camera():
    data = bpy.data.cameras.new("35 mm • aerial unit")
    o = obj("Flight • stabilized gimbal", data, "00   Camera")
    data.sensor_width = 36
    data.clip_start = 0.08
    data.clip_end = 650
    S.camera = o

    def aim(t, x, h, z, yaw, tilt, lens, roll=0):
        key(o, "location", (x, -z, h), t)
        key(o, "rotation_euler", (radians(90 + tilt), radians(roll), -radians(yaw)), t)
        key(data, "lens", lens, t)

    import flight

    flight.animate(aim, S)


def build():
    start = time.time()
    vessel, pods = set_city()
    print(f"Built canal in {time.time() - start:.2f}s", flush=True)
    if not os.environ.get("EMPTY"):
        import people

        people.add_crowd(sys.modules[__name__], vessel, pods)
    make_camera()
    look.finish(S, WORK, vessel)
    import details

    details.practicals(S, vessel)
    S.frame_set(1)
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.region_3d.view_perspective = "CAMERA"
            space.clip_end = 700
            space.overlay.show_overlays = False
            space.shading.color_type = "MATERIAL"
            space.shading.light = "STUDIO"
    note = bpy.data.texts.new("Flight notes")
    note.write("DŌTONBORI   /   NIGHT PASSAGE\n\n")
    note.write("One continuous, 20 second flight at 24 fps. Frame 1 is the waterline.\n")
    note.write("Use the timeline markers to visit Glico, the bridge and Ebisu Tower.\n")
    note.write("The final video uses Cycles. Press F12 for the lighting, signage and river.\n")
    note.write(
        "The pedestrians use absolute shape keys. The passengers follow the cruiser and gondolas.\n"
    )
    note.write(
        "Water is animated by simple frame expressions. The boat supplies local wake coordinates.\n"
    )
    note.write(
        "This scene interprets the original walking simulator. The MP4 audio is mixed separately.\n"
    )
    path = WORK / os.getenv("BLEND", "canal.blend")
    S.render.filepath = "//frames/river-"
    if os.environ.get("PACK"):
        bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=bool(os.getenv("PACK")))
    print("Saved", path, f"in {time.time() - start:.2f}s", flush=True)


build()

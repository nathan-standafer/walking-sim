"""Reskin the people nearest the camera with full-resolution geometry."""

import json
import struct
from math import cos, pi, sin
from pathlib import Path

import bpy
import details as kit
import numpy as np
from lighting import base
from mathutils import Euler, Matrix, Vector
from rain_water import solid, tube

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "progress" / "flight" / "source"
BONES = [
    "pelvis",
    "chest",
    "head",
    "left thigh",
    "left shin",
    "left foot",
    "left arm",
    "left forearm",
    "left hand",
    "right thigh",
    "right shin",
    "right foot",
    "right arm",
    "right forearm",
    "right hand",
]


class Library:
    def __init__(self):
        with open(ROOT / "public/models/crowd.glb", "rb") as f:
            f.seek(12)
            size = struct.unpack("<I", f.read(4))[0]
            f.read(4)
            self.doc = json.loads(f.read(size))
            f.read(8)
            self.buf = f.read()
        self.index = {m["name"]: i for i, m in enumerate(self.doc["meshes"])}

    def read(self, index, n):
        a = self.doc["accessors"][index]
        view = self.doc["bufferViews"][a["bufferView"]]
        offset = view.get("byteOffset", 0) + a.get("byteOffset", 0)
        dtype = {5121: "u1", 5123: "<u2", 5125: "<u4", 5126: "<f4"}[a["componentType"]]
        return np.frombuffer(self.buf, dtype, n * a["count"], offset).reshape(-1, n)

    def figure(self, name):
        i = self.index[name + "0"]
        mesh = self.doc["meshes"][i]["primitives"][0]
        skin = next(n["skin"] for n in self.doc["nodes"] if n.get("mesh") == i)
        joints = -self.read(self.doc["skins"][skin]["inverseBindMatrices"], 16)[:, 12:15]
        a = mesh["attributes"]
        p = self.read(a["POSITION"], 3)
        raw_uv = self.read(a["TEXCOORD_0"], 2)
        uv = raw_uv.astype("f")
        if self.doc["accessors"][a["TEXCOORD_0"]].get("normalized"):
            uv /= np.iinfo(raw_uv.dtype).max
        assert np.max(uv) <= 1.0001 and np.ptp(uv) > 0.1, name
        uv[:, 1] = 1 - uv[:, 1]
        faces = self.read(mesh["indices"], 1).astype("i").reshape(-1, 3)
        return p, uv, faces, self.read(a["JOINTS_0"], 4), self.read(a["WEIGHTS_0"], 4), joints


def skeleton(c):
    rig = bpy.data.armatures.new("Tombori • 15 deformation channels")
    ob = kit.add(c, "Bind coordinates", rig, (0, 0, 0))
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    # Each Three.js palette entry already includes the parent transforms.
    # The unparented bones transform directly in character bind space.
    for name in BONES:
        bone = rig.edit_bones.new(name)
        bone.head = (0, 0, 0)
        bone.tail = (0, 0.085, 0)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.data.objects.remove(ob, do_unlink=True)
    return rig


def dress(c, lib, a, j, armature):
    def rgb(n):
        return (np.array([(n >> 16) & 255, (n >> 8) & 255, n & 255]) / 255) ** 1.63

    name = a["name"]
    p, uv, f, indices, weights, joints = lib.figure(name)
    geo = bpy.data.meshes.new(f"{name} • full mesh {j:02d}")
    geo.vertices.add(len(p))
    geo.vertices.foreach_set("co", p.ravel())
    geo.loops.add(f.size)
    geo.loops.foreach_set("vertex_index", f.ravel())
    geo.polygons.add(len(f))
    geo.polygons.foreach_set("loop_start", np.arange(0, f.size, 3, dtype="i"))
    geo.polygons.foreach_set("use_smooth", np.ones(len(f), dtype="?"))
    mapping = geo.uv_layers.new(name="UVMap")
    mapping.uv.foreach_set("vector", uv[f.ravel()].ravel())
    layer = geo.color_attributes.new(name="Tint", type="FLOAT_COLOR", domain="POINT")
    tint = np.ones((len(p), 4), dtype="f")
    x, y, z = p.T
    cloth = np.where((y[:, None] > 0.814), rgb(a["coat"]), rgb(a["pants"]))
    grain = np.sin(y * 85 + z * 3.8) * np.sin((x + 0.6 * z) * 99)
    tint[:, :3] = (0.146 + 1.92 * cloth) * (0.936 + 0.079 * grain[:, None])
    tint[
        (y > 1.427) | ((y < 0.976) & (abs(x) > 0.169)) | ((abs(x) < 0.05) & (z > 0.13) & (y > 1.024)), :3
    ] = 1
    tint[y > 1.427, :3] *= np.array([0.814, 0.752, 0.708]) * (0.91 + 0.09 * cos(j))
    layer.data.foreach_set("color", tint.ravel())
    geo.materials.append(bpy.data.materials["cast/" + name])
    geo.update(calc_edges=True)
    rig = kit.add(c, f"{name} • driver {j:02d}", armature, (0, 0, 0))
    rig.show_in_front = False
    rig.display_type = "WIRE"
    rig.scale = (a["width"], a["scale"], a["scale"])
    body = kit.add(c, f"{name} • pedestrian {j:02d}", geo, (0, 0, 0), rig)
    for b, part in enumerate(BONES):
        group = body.vertex_groups.new(name=part)
        rows, cols = np.nonzero((indices == b) & (weights > 0))
        w = weights[rows, cols]
        for weight in np.unique(w):
            group.add(rows[w == weight].tolist(), int(weight) / 255, "REPLACE")
    mod = body.modifiers.new("Baked pedestrian motion", "ARMATURE")
    mod.object = rig
    return rig, joints


def canopy(c, j, ms):
    clear, red, navy, trim, hardware = ms
    root = kit.add(c, f"Umbrella • {j:02d}", None, (0, 0, 0))
    material = {16: red, 25: navy, 103: navy}.get(j, clear)
    r = 0.562 if material == clear else 0.595

    def point(i, h):
        k = i * 2 * pi / 8
        return (r * h * cos(k), r * h * sin(k), 0.927 - 0.257 * h * h - 0.033 * h)

    vertices = []
    faces = []
    for i in range(8):
        for k in range(9):
            t = k / 8
            for a in range(6):
                u = a / 5
                b = point(i, t)
                d = point(i + 1, t)
                vertices.append(
                    (
                        b[0] * (1 - u) + d[0] * u,
                        b[1] * (1 - u) + d[1] * u,
                        b[2] + 0.035 * sin(pi * u) * t * t,
                    )
                )
                if k and a:
                    v = len(vertices) - 1
                    faces.append((v - 7, v - 1, v, v - 6))
        for k in range(4):
            tube(c, "Spring rib", point(i, k / 4), point(i, (k + 1) / 4), 0.0036, trim, root, 5)
        tube(c, "Runner", (0, 0, 0.646), point(i, 0.617), 0.0036, hardware, root, 5)
        tube(c, "Hem", point(i, 1), point(i + 1, 1), 0.005, trim, root, 5)
    geo = bpy.data.meshes.new("Eight curved panels")
    geo.from_pydata(vertices, [], faces)
    geo.materials.append(material)
    kit.add(c, "Wet umbrella", geo, (0, 0, 0), root)
    tube(c, "Shaft", (0, 0, -0.126), (0, 0, 0.967), 0.0076, hardware, root)
    tube(c, "Ferrule", (0, 0, 0.903), (0, 0, 0.982), 0.019, trim, root)
    tube(c, "Grip", (0, 0, -0.151), (0, 0, 0.089), 0.017, trim, root)
    return root


def bind(c, lib, rigdata, actor, i, samples, ms):
    rig, rest = dress(c, lib, actor, i, rigdata)
    umbrella = canopy(c, i, ms) if ms else None
    bpy.context.view_layer.update()
    yaw0 = None
    for sample, r in enumerate(samples):
        time = sample / 8
        frame = sample * 3 + 1
        yaw = float(r[3])
        if yaw0 is not None:
            yaw += round((yaw0 - yaw) / (2 * pi)) * 2 * pi
        yaw0 = yaw
        rig.location = (r[0], -r[2], r[1])
        rig.rotation_euler = (pi / 2, 0, yaw)
        for k in ("rotation_euler", "location"):
            rig.keyframe_insert(data_path=k, frame=frame)
        matrices = [Matrix(x.T) for x in r[4:].reshape(15, 4, 4)]
        if umbrella:
            # Keep the wrist on the handle as the other arm swings. The
            # animated hand drives the canopy, including shoulder sway.
            # Commuters already have a case skinned to the left hand.
            first = 12 if actor["name"] == "commuter" else 6
            side = 1 if first == 6 else -1
            for bone, a in [
                (first, (-0.256, -0.066 * side, -0.026 * side)),
                (first + 1, (-1.673, 0.257 * side, 0.031 * side)),
                (first + 2, (-0.13, 0, 0)),
            ]:
                cen = Vector(rest[bone])
                rot = Euler(a).to_matrix().to_4x4()
                rot.translation = cen - rot @ cen
                matrices[bone] = matrices[1 if bone == first else bone - 1] @ rot
            hand = matrices[first + 2] @ (Vector(rest[first + 2]) + Vector((0, -0.064, 0)))
            loc = rig.rotation_euler.to_matrix() @ (hand * rig.scale)
            umbrella.location = loc + rig.location
            umbrella.rotation_euler = (
                0.121 + 0.019 * cos(time * 5 + i),
                side * 0.106 + 0.023 * sin(time * 4),
                yaw,
            )
            for k in ("location", "rotation_euler"):
                umbrella.keyframe_insert(data_path=k, frame=frame)
        for part, matrix in zip(rig.pose.bones, matrices):
            part.matrix_basis = matrix
            part.keyframe_insert(data_path="location", frame=frame)
            part.keyframe_insert(data_path="rotation_quaternion", frame=frame)

    return rig


def rain_people():
    lib = Library()
    c = kit.folder("14   Crossing • close pedestrians")
    rig = skeleton(c)
    m, g = base("Clear vinyl • rain specks")
    p = g.node("TexCoord", -4)
    noise = g.node("TexNoise", -3, Vector=p.outputs["Object"], Scale=119, Detail=2.1)
    bump = g.node("Bump", -1, Height=noise.outputs[0], Distance=0.0018, Strength=0.39)
    surf = g.node("BsdfPrincipled", 1, Normal=bump.outputs[0])
    g.link(surf, "Base Color", (0.316, 0.385, 0.493, 1))
    g.link(surf, "Roughness", 0.099)
    g.output(
        g.mix(
            0.314,
            g.node("BsdfTransparent", 1, Color=(0.917, 0.966, 0.989, 1)).outputs[0],
            surf.outputs[0],
            2,
        )
    )
    ms = [
        m,
        solid("Crimson lacquer", (0.58, 0.016, 0.026), 0.233, 0.09),
        solid("Indigo nylon", (0.014, 0.021, 0.057), 0.27, 0.13),
        solid("Rib • black", (0.011, 0.013, 0.018)),
        solid("Umbrella • steel", (0.34, 0.366, 0.445), 0.18, 0.81),
    ]
    data = json.loads((SRC / "scene.json").read_text())
    cast = data["actors"]
    posed = np.memmap(
        SRC / "city.bin",
        mode="r",
        dtype="f",
        offset=data["poses"][0],
        shape=(data["poses"][1] // 244, 244),
    )
    walkers = [j for j, a in enumerate(cast) if a["track"]]
    walk = posed[len(cast) :].reshape(-1, len(walkers), 244)
    # In this export the first 32 actors are the bridge crossing. Suppress
    # their original low-resolution equivalents in the crowd mesh.
    low = bpy.data.objects["Pedestrians"]
    counts = {rec["id"]: rec["p"][1] // 3 for rec in data["meshes"] if "LOD" in rec["id"]}
    chosen = [0, 1, 2, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19, 23, 24, 25, 26, 27, 28, 29, 30, 31]
    group = low.vertex_groups.new(name="Distant paths")
    start = 0
    for k, i in enumerate(walkers):
        if np.min(abs(walk[:, k, 0])) >= 22 or np.min(abs(walk[:, k, 2])) >= 99:
            continue
        n = counts[cast[i]["name"] + " LOD 2"]
        if i not in chosen:
            group.add(list(range(start, start + n)), 1, "REPLACE")
        start += n
    assert start == len(low.data.vertices)
    mod = low.modifiers.new("Replaced by closer rigs", "MASK")
    mod.vertex_group = group.name
    for i in chosen:
        samples = np.vstack([posed[i], walk[:97, walkers.index(i)]])
        bind(c, lib, rig, cast[i], i, samples, ms if i in [1, 10, 16, 19, 25, 31] else None)
    overlook(c, lib, rig, cast, posed, ms, walk[:97, :32, :3])
    passengers(cast, counts)
    print("Reskinned", len(chosen), "people at the bridge", flush=True)


def gesture(c, ob, joints, j, phone_materials):
    """Place a phone in the left hand or let the free hand move in conversation."""
    shooting = bool(phone_materials)
    if shooting:
        shell, display = phone_materials
        phone = kit.box(c, "Phone", (0, 0, 0), (0.079, 0.155, 0.012), shell, ob)
        kit.box(c, "Display", (0, 0, -0.007), (0.069, 0.138, 0.002), display, phone)
    first = 6 if shooting else 12
    chest = ob.pose.bones["chest"].matrix_basis.copy()
    for t in range(25):
        frame = t * 12 + 1
        beat = sin(0.63 * t + j * 1.97)
        if shooting:
            lift = 0.39 + 0.41 * sin(0.36 * t + j * 1.28)
            shoulder = (-0.82 - 0.53 * lift, 0.34, -0.09)
            flex = -1.52 + 0.13 * lift
        else:
            shoulder = (-0.24 + 0.21 * beat, -0.36, 0.022)
            flex = -0.84 + 0.48 * beat
        matrix = chest
        for b, angles in enumerate((shoulder, (flex, 0, 0), (-0.23, 0, 0)), first):
            pivot = Vector(joints[b])
            rot = Euler(angles).to_matrix().to_4x4()
            rot.translation = pivot - rot @ pivot
            matrix = matrix @ rot
            part = ob.pose.bones[BONES[b]]
            part.matrix_basis = matrix
            part.keyframe_insert(data_path="location", frame=frame)
            part.keyframe_insert(data_path="rotation_quaternion", frame=frame)
        if shooting:
            grip = matrix @ (Vector(joints[8]) + Vector((0.011, -0.099, 0)))
            phone.location = grip + Vector((0, 0.037, 0.024))
            phone.rotation_euler = (0.12 - 0.24 * lift, -0.17, 0.074 * beat)
            for key in ("location", "rotation_euler"):
                phone.keyframe_insert(data_path=key, frame=frame)


def overlook(c, lib, rig, cast, posed, ms, crossing):
    # The rail immediately around the plaza is distinct from the sloping
    # outside path. Keep space between these groups and the through walkers.
    spots = [
        (-7.37, -4.79, 0.53, 32),
        (-6.60, -4.59, 0.38, 44),
        (-4.92, -6.65, 0.36, 40),
        (-4.24, -6.67, -1.41, 41),
        (-2.93, -7.55, 0.61, 47),
        (-2.08, -7.04, -1.77, 42),
        (-0.59, -8.22, 0.49, 37),
        (0.08, -7.73, 1.33, 38),
        (0.93, -8.16, 1.12, 41),
        (3.7, -7.51, 0.41, 35),
        (4.26, -6.06, 2.39, 39),
        (5.24, -6.63, 0.48, 32),
        (6.29, -5.53, 1.02, 43),
        (7.29, -4.34, -1.32, 33),
        (-5.70, -5.36, -1.11, 34),
        (-3.59, -5.91, -0.91, 44),
        (1.06, -6.93, 0.27, 43),
        (2.02, -6.47, -1.39, 35),
        (-1.41, -8.06, 0.39, 39),
        (-1.11, -6.56, -1.01, 46),
        (-1.68, -6.18, 1.61, 38),
        (2.97, -6.50, -0.94, 40),
        (4.40, -7.00, 0.29, 42),
        (5.93, -4.93, -1.78, 36),
        (5.21, -5.20, 1.27, 48),
        (-4.21, -5.52, 1.21, 43),
        (-5.83, -4.56, 2.86, 37),
        (-5.09, -4.74, -2.52, 35),
        (-4.80, 6.54, 2.70, 39),
        (-4.23, 6.16, -2.1, 48),
        (-3.62, 7.30, 3.58, 32),
        (-2.90, 7.69, 2.67, 37),
        (-1.65, 8.09, 2.8, 43),
        (-0.98, 7.90, -2.52, 44),
        (0.47, 8.24, -3.09, 39),
        (0.97, 7.67, 2.98, 35),
        (1.71, 7.97, -2.94, 34),
        (3.65, 7.25, -2.45, 40),
        (4.34, 6.95, -2.68, 36),
        (5.15, 6.52, -2.29, 46),
        (5.62, 5.96, 2.51, 43),
    ]
    # Coordinates here use Blender's sign for Y. Check the original
    # stationary cast and sampled paths along both sides of the bridge.
    points = np.array([(x, 5.72, -y) for x, y, _, _ in spots])
    fixed = posed[[i for i, a in enumerate(cast) if not a["track"]], :3]
    other = np.vstack((fixed, crossing.reshape(-1, 3)))
    for i, p in enumerate(points):
        neighbors = np.vstack((other, points[:i]))
        assert np.min(np.linalg.norm(neighbors - p, axis=1)) > 0.50, f"Blocked overlook {i}"
    phones = (
        solid("Handset graphite", (0.015, 0.016, 0.023), 0.19, 0.64),
        kit.glow("Phone screen", (0.89, 1.57, 2.94)),
    )
    for j, (x, y, yaw, id) in enumerate(spots):
        a = {**cast[id], "scale": cast[id]["scale"] * (0.989 + 0.057 * sin(4.1 * j))}
        a["coat"] = cast[2 * j]["coat"]
        track = np.tile(posed[id], (1, 1))
        track[0, :4] = [x, 5.72, -y, yaw]
        ob = bind(c, lib, rig, a, 100 + j, track, ms if j in (3, 8, 11) else None)
        shooting = j in (0, 6, 18, 22, 26, 30, 34, 36)
        if shooting or j in (2, 12, 17, 19, 24, 27, 33, 37):
            gesture(c, ob, lib.figure(a["name"])[-1], j, phones if shooting else None)
        # Small, asynchronous head turns while looking at the signs.
        r = ob.pose.bones["head"]
        matrix = r.matrix_basis.copy()
        center = matrix @ Vector((0, 1.479, 0))
        for i in range(13):
            pivot = (
                Euler((0.053 * cos(0.8 * i + 2 * j), 0.224 * sin(0.986 * i + j * 0.76), 0))
                .to_matrix()
                .to_4x4()
            )
            pivot.translation = center - pivot @ center
            r.matrix_basis = pivot @ matrix
            r.keyframe_insert(data_path="location", frame=i * 24 + 1)
            r.keyframe_insert(data_path="rotation_quaternion", frame=i * 24 + 1)


def passengers(cast, counts):
    """Move each passenger relative to their own seat, keeping the hips fixed."""
    ob = bpy.data.objects["Passengers"]
    mesh = ob.data
    xyz = np.empty(3 * len(mesh.vertices), dtype="f")
    mesh.vertices.foreach_get("co", xyz)
    xyz = xyz.reshape(-1, 3)
    seats = []
    start = 0
    for actor in cast:
        if actor.get("aboard"):
            count = counts[actor["name"] + " LOD 1"]
            seats.append(slice(start, start + count))
            start += count
    assert start == len(xyz)
    ob.shape_key_add(name="Cruise • seated")
    for j in range(2):
        turn = xyz.copy()
        for i, ids in enumerate(seats):
            p = xyz[ids]
            x, y, z = p.T
            h = z.max()
            relative = np.clip((z - h + 0.365) / 0.178, 0, 1)
            rel = np.clip((z - 1.36) / (h - 1.36), 0, 1)
            center = p[z > h - 0.218, :2].mean(0)
            angle = relative * (0.224 * sin(i * 3.45 + j * 2.64))
            dx = x - center[0]
            dy = y - center[1]
            turn[ids, 0] = (
                center[0]
                + dx * np.cos(angle)
                - dy * np.sin(angle)
                + rel * 0.042 * sin(i * 1.67 + 2.17 * j)
            )
            turn[ids, 1] = (
                center[1]
                + dx * np.sin(angle)
                + dy * np.cos(angle)
                + rel * 0.031 * cos(i * 3.41 + 1.97 * j)
            )
        key = ob.shape_key_add(name=["Turn toward bank", "Look across aisle"][j], from_mix=False)
        key.data.foreach_set("co", turn.ravel())
        key.slider_min = -1
        key.driver_add("value").driver.expression = ["sin(frame*.054)", "cos(frame*.071)"][j]

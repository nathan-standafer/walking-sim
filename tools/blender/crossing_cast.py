"""Retarget CMU performances to the bridge rigs and stage the pedestrians."""

import json
from math import atan2, cos, pi, sin, sqrt

import bpy
import details as kit
import numpy as np
import street_people as stage
from cmu_capture import ROOT, footwork, take
from mathutils import Euler, Matrix, Vector
from rain_cast import SRC, Library, dress

S = bpy.context.scene
D = bpy.data
# Cross-bridge metres. x increases towards image left, y toward the rail.
# actor, x, y, heading, take, speed, phase, stride, look direction, look time, prop
WALKS = [
    (0, -3.68, 1.47, 1.486, "07_04", 1.051, 11, 0.926, -0.82, 3.42, "pack"),
    (12, -3.44, 2.25, 1.502, "08_04", 1.031, 10, 0.844, 0.87, 3.04, "tote"),
    (18, 4.88, 3.84, -1.735, "07_01", 1.051, 9, 0.864, -0.52, 2.89, "phone"),
    (2, 2.54, 2.12, 1.578, "08_11", 0.993, 12, 0.766, -0.27, 1.38, None),
    (19, 6.61, 3.70, -1.64, "07_10", 1.016, 9, 0.748, 0.34, 4.9, None),
    (26, -2.07, -3.67, 0.054, "08_04", 0.912, 18, 0.946, 0.82, 3.27, "sling"),
]
# actor, position, heading, capture, phase, gaze, beat, business
STILL = [
    (213, 0.82, 5.32, 1.14, "77_02", 17, -0.33, 2.75, "phone"),
    (214, 1.62, 5.76, -1.78, "19_08", 101, 0.61, 2.63, None),
    (208, 6.33, 6.19, 1.17, "113_21", 68, 0.65, 3.36, None),
    (209, 7.20, 6.71, -1.78, "18_08", 89, 0.21, 3.65, None),
    (210, 8.46, 7.55, -0.32, "111_28", 12, -1.12, 1.95, None),
    (202, -4.96, -1.06, 0.82, "77_02", 15, 0.5, 4.51, None),
    (203, -5.61, -0.89, -1.92, "19_08", 11, -0.65, 2.13, None),
    (100, -5.24, -1.85, 0.35, "77_02", 8, 0.3, 1.55, "camera"),
    (101, -4.59, -1.61, -1.46, "19_08", 103, 0.62, 2.97, None),
    (102, -4.84, 0.33, -0.13, "111_28", 78, -0.5, 4.3, None),
    (104, -3.24, 2.82, -0.18, "113_21", 20, 1.04, 2.71, None),
    (105, -2.65, 3.56, -0.94, "18_08", 29, 0.58, 2.1, None),
    (106, -3.52, -0.03, 1.76, "111_28", 274, 0.49, 1.45, None),
    (107, -0.79, 4.82, 0.29, "111_28", 55, 0.66, 2.06, None),
    (109, 2.39, 6.63, 0.32, "77_02", 7, 0.43, 3.77, None),
    (110, 3.81, 5.76, 1.37, "18_08", 165, -0.89, 3.78, None),
    (112, 5.61, 6.42, 0.427, "113_21", 112, -0.91, 1.49, None),
    (113, 7.11, 5.99, -1.913, "77_02", 15, 0.43, 1.64, None),
    (114, -4.28, -0.45, -1.11, "19_08", 271, 1.04, 4.15, None),
    (115, -2.97, -0.21, -0.95, "18_08", 264, 1.50, 4.52, "tote"),
    (116, 0.16, 4.48, 0.54, "113_21", 145, -0.94, 3.88, "camera"),
    (117, 3.28, 1.08, -1.68, "77_02", 38, 0.61, 2.9, None),
    (118, -2.13, 4.19, -0.41, "77_02", 6, -0.52, 4.11, "camera"),
    (119, -1.35, 4.32, 1.41, "19_08", 261, -0.74, 3.17, None),
    (120, 2.57, 0.47, 1.15, "111_28", 84, 0.88, 2.7, "phone"),
    (121, 2.49, 5.55, -1.38, "111_28", 0, 0.36, 3.92, None),
    (122, 3.22, 6.58, -0.392, "113_21", 1, 1.11, 1.42, "camera"),
    (123, 5.65, 5.72, -2.37, "18_08", 132, 0.71, 3.08, None),
    (124, 4.82, 5.46, -1.57, "111_28", 56, -0.83, 2.52, None),
    (125, -2.82, 0.58, -2.41, "77_02", 13, -0.82, 1.03, None),
    (126, -3.89, -1.17, 2.27, "111_28", 114, 0.50, 3.8, None),
    (127, -3.38, -0.76, -3.11, "77_02", 44, -0.40, 4.33, None),
]


def eased(x):
    u = min(1, max(0, x))
    return u * u * (3 - 2 * u)


def joint(target, rot, base):
    mat = rot.to_4x4()
    mat.translation = target - rot @ base
    return mat


def rotate(a, b):
    return a.rotation_difference(b).to_matrix()


def ik(origin, target, pole, l1, l2):
    delta = target - origin
    along = delta.normalized()
    dist = min(l1 + l2 - 0.0001, max(abs(l2 - l1) + 0.0001, delta.length))
    axis = (pole - along * along.dot(pole)).normalized()
    z = (l1 * l1 + dist * dist - l2 * l2) / (2 * dist)
    return origin + along * z + axis * sqrt(max(0, l1 * l1 - z * z)), origin + along * dist


def film(ob, frame, pose, prev):
    for j, b in enumerate(ob.pose.bones):
        b.matrix_basis = pose[j]
        if j in prev and b.rotation_quaternion.dot(prev[j]) < 0:
            b.rotation_quaternion.negate()
        prev[j] = b.rotation_quaternion.copy()
        for path in ("location", "rotation_quaternion"):
            b.keyframe_insert(data_path=path, frame=frame)


def sample_motion(actor, clip, phase, speed, walking, stride, times):
    data, rate = take(clip, times, walking, speed, phase)
    q = {k: np.array(v) for k, v in data.items()}
    root = q["Hips"]
    if walking:
        feet = footwork(clip, times, phase, speed, stride)
    else:
        feet = [np.zeros((4, len(times))) for _ in range(2)]
    hips = root - np.median(root, axis=0)
    hips[:, 2] *= stride
    if not walking:
        hips *= np.array([0.68, 0.54, 0.43])
    return q, hips, feet, rate * stride


def move(r, lib, row, walking, nframes, fps, collection, props):
    if walking:
        j, x, y, a, clip, speed, phase, stride, look, beat, prop = row
    else:
        j, x, y, a, clip, phase, look, beat, prop = row
        speed = 0.857 + 0.136 * cos(4 * j)
        stride = 1
    name = r.name.split()[0]
    rigid = name in ("coat", "pleats", "parka", "grandma")
    body = next(o for o in r.children if "pedestrian" in o.name)
    for ob in [r, *r.children_recursive]:
        ob.hide_render = ob not in (r, body)
        ob.hide_set(ob.hide_render)
    r.animation_data_clear()
    r.parent = None
    r.rotation_euler = (pi / 2, 0, stage.ANGLE + a)
    r.delta_rotation_euler = (0, 0, 0)
    r.delta_location = (0, 0, 0)
    joints = [Vector(v) for v in lib.figure(name)[-1]]
    shoes = np.empty(len(body.data.vertices) * 3, "f")
    body.data.vertices.foreach_get("co", shoes)
    shoes = shoes.reshape(-1, 3)
    front = []
    for side, k in ((-1, 5), (1, 11)):
        soles = shoes[(shoes[:, 1] < 0.054) & (side * shoes[:, 0] > 0)]
        front.append(soles - np.asarray(joints[k]))
    objects = props.equip(collection, r, prop, j)
    if prop in ("camera", "phone", "tote"):
        n = 14 if prop == "tote" else 8
        vertices, _, _, ids, weights, _ = lib.figure(name)
        palm = vertices[
            (np.sum((ids == n) * weights, axis=1) > 150)
            & (vertices[:, 1] > 0.775)
            & (vertices[:, 1] < 0.85)
        ]
        assert len(palm), f"Unbound hand on {name}"
        objects = (*objects, Vector(np.median(palm, axis=0)))
    glasses = props.frames(collection, r, name) if j in [26, 18, 214] else None
    # Use 30 Hz source poses. Key more sparsely for the stationary singles.
    frames = np.arange(0, nframes + 4, 1 if walking else 3)
    seconds = (frames - 1) / fps
    poses, hips, feet, rate = sample_motion(j, clip, phase, speed, walking, stride, seconds * 30)
    samples = []
    previous = {}
    for i, frame in enumerate(frames):
        t = seconds[i]
        time = float(t)
        f = int(frame)
        progress = rate * t * r.scale.y
        pos = stage.place(x + progress * sin(a), y + progress * cos(a), 0.001)
        r.location = pos
        if walking:
            r.keyframe_insert(data_path="location", frame=f)
        pulse = eased((t - beat + 0.65) / 0.64) * eased((beat + 1.35 - t) / 0.81)
        gaze = look * pulse

        def at(k, i=i):
            return Vector(poses[k][i])

        def turn(part):
            line = at("Left" + part) - at("Right" + part)
            return atan2(-line.z, line.x)

        pelvis = turn("UpLeg")
        azimuth = turn("Arm")
        root = Vector(hips[i])
        if rigid:
            root = Vector((0, 0, 0))
            pelvis = 0
        hiprot = Euler((0.011, pelvis * 0.62, 0.015 * sin(j + 4 * time))).to_matrix()
        ankle = []
        footR = []
        # Solve the stance leg before the pelvis. Keep heel and toe on
        # opposite ends of the same physical sole in the roll phase.
        for b, k in enumerate([3, 9]):
            side = b * 2 - 1
            j1, j2, j3 = joints[k : k + 3]
            dx, dz, up, pitch = feet[b]
            footrot = Euler((pitch[i], side * (0.073 if walking else 0.14), 0)).to_matrix()
            footR.append(footrot)
            heel = -float(np.min(front[b] @ np.asarray(footrot[1])))
            pt = Vector((j3.x + dx[i] * 0.78, heel + up[i], j3.z + dz[i]))
            if not walking:
                pt.z += (0.027 + 0.051 * sin(j)) * side
            ankle.append(pt)
            hip = joints[0] + hiprot @ (j1 - joints[0])
            reach = (j1 - j2).length + (j3 - j2).length - 0.001
            gap = pt - hip - root
            if not rigid:
                root.y = min(root.y, pt.y - hip.y + sqrt(max(0.0001, reach**2 - gap.x**2 - gap.z**2)))
        matrices = [Matrix.Identity(4) for _ in range(15)]
        matrices[0] = joint(root + joints[0], hiprot, joints[0])
        for b, k in enumerate([3, 9]):
            if rigid:
                continue
            j1, j2, j3 = joints[k : k + 3]
            hip = matrices[0] @ j1
            pole = Vector(((b * 2 - 1) * 0.121, 0, 1))
            knee, foot = ik(hip, ankle[b], pole, (j2 - j1).length, (j3 - j2).length)
            matrices[k] = joint(hip, rotate(j2 - j1, knee - hip), j1)
            matrices[k + 1] = joint(knee, rotate(j3 - j2, foot - knee), j2)
            matrices[k + 2] = joint(foot, footR[b], j3)
        # Lean, shoulder lead and a delayed look towards the companion.
        up = (at("Neck") - at("Hips")).normalized()
        weight = hips[i, 0] if rigid else 0
        lean = 0.032 + 0.062 * sin(j + 0.67 * time) + 0.076 * pulse
        turn_body = 0.72 * azimuth + 0.32 * gaze + 0.024 * sin(time * 1.87 + j)
        chest = Euler((lean + 0.42 * up.z, turn_body, -0.64 * up.x - weight)).to_matrix()
        matrices[1] = joint(matrices[0] @ joints[1], chest, joints[1])
        nod = 0.055 + 0.073 * sin(j * 1.9 + time * 1.9) + 0.038 * sin(j + 4.21 * time)
        if prop == "phone":
            nod += 0.27
        if prop == "camera":
            nod -= 0.19 * pulse
        if j in [107, 117, 119, 214]:
            nod += 0.056 + 0.154 * pulse
        head = Euler(
            (
                nod + 0.18 * up.z,
                turn_body + 0.71 * gaze + 0.103 * sin(time * 1.51 + j),
                0.05 * sin(time * 2 + j),
            )
        ).to_matrix()
        matrices[2] = joint(matrices[1] @ joints[2], head, joints[2])
        for b, k in enumerate((6, 12)):
            side = b * 2 - 1
            key = "Left" if b else "Right"
            j1, j2, j3 = joints[k : k + 3]
            origin = matrices[1] @ j1
            hand = at(key + "Hand")
            arm = at(key + "Arm")
            elbow = at(key + "ForeArm")
            direction = hand - arm
            pole = elbow - arm
            direction.x += side * 0.013
            if walking:
                direction.z *= 1.42
                direction.x += side * 0.018
            if j in (116, 213) and b == 1:
                direction = chest @ Vector((-0.019, -0.14, 0.29))
                pole = chest @ Vector((0.14, -0.37, 0.038))
            if prop in ["phone", "camera"] and b == 0:
                raise_to = 0.41 * pulse if prop == "camera" else 0.052 * pulse
                direction = chest @ Vector((0.068, -0.179 + raise_to, 0.358 + 0.077 * pulse))
                pole = chest @ Vector((-0.068, -0.32, 0.081))
            elif (prop == "tote" and b) or (name == "commuter" and not b):
                direction = Vector((0.069 * side, -0.56, 0.026 + 0.119 * sin(time * 5.43 + j)))
                pole = Vector((0.013 * side, -0.13, -0.19))
            else:
                direction = direction.normalized() * min(0.495, direction.length * 0.81)
                pole += Vector((side * 0.033, 0, -0.026))
                if abs(direction.z) < 0.175 and direction.y < -0.23:
                    direction.x = side * max(0.053, side * direction.x)
            elbow, wrist = ik(origin, origin + direction, pole, (j2 - j1).length, (j3 - j2).length)
            upper = rotate(j2 - j1, elbow - origin)
            lower = rotate(j3 - j2, wrist - elbow)
            matrices[k] = joint(origin, upper, j1)
            matrices[k + 1] = joint(elbow, lower, j2)
            matrices[k + 2] = joint(wrist, lower, j3)
        film(r, f, matrices, previous)
        props.attach(objects, matrices, joints, time, f)
        if glasses:
            glasses.matrix_basis = matrices[2]
            for k in ("location", "rotation_euler"):
                glasses.keyframe_insert(data_path=k, frame=f)
        center = (matrices[0] @ joints[0]) * r.scale
        v = pos + r.rotation_euler.to_matrix() @ center - stage.ORIGIN
        samples.append((f, v.dot(stage.ACROSS), v.dot(stage.TOWARD), v.z))
    return samples


def build(s):
    import crossing_props as props

    c = kit.folder("17   Night crowd")
    drivers = {int(o.name.split("driver ")[1]): o for o in s.objects if "• driver " in o.name}
    lib = Library()
    s.frame_set(1)
    # Substitute the original combined static mesh only in occupied slots.
    data = json.loads((SRC / "scene.json").read_text())
    actors = data["actors"]
    poses = np.memmap(
        SRC / "city.bin",
        mode="r",
        dtype="f",
        offset=data["poses"][0],
        shape=(data["poses"][1] // 244, 244),
    )
    counts = {rec["id"]: rec["p"][1] // 3 for rec in data["meshes"] if "LOD" in rec["id"]}
    old = D.objects["At the rail"]
    mask = old.vertex_groups.new(name="Native bodies")
    start = 0
    for i, a in enumerate(actors):
        if (
            a["track"]
            or a["inside"]
            or "gondola" in a
            or a.get("aboard")
            or abs(poses[i, 0]) > 24
            or abs(poses[i, 2]) > 107
        ):
            continue
        count = counts[a["name"] + " LOD 1"]
        if i in (113, 114, 108, 109, 110, 102, 103):
            mask.add(list(range(start, start + count)), 1, "REPLACE")
            drivers[i + 100] = dress(c, lib, a, i + 100, drivers[100].data)[0]
        start += count
    assert start == len(old.data.vertices)
    mod = old.modifiers.new("Live conversations", "MASK")
    mod.vertex_group = mask.name
    mod.invert_vertex_group = True
    # Some source scans have hands welded into their coat pockets. Only use
    # a free-arm mesh for a prop or a gesture that leaves the silhouette.
    free = {0: "jacket", 12: "shoulderbag", 116: "shoulderbag", 118: "worker", 213: "jacket"}
    for j, name in free.items():
        old = drivers[j]
        for obj in [old, *old.children_recursive]:
            obj.hide_render = True
            obj.hide_set(True)
        old.name = "Stand-in " + str(j)
        sample = next(a for a in actors if a["name"] == name)
        skin = {**sample, "scale": old.scale.y, "width": old.scale.x}
        drivers[j] = dress(c, lib, skin, j, drivers[100].data)[0]
    bpy.context.view_layer.update()
    marks = {}
    for entries, walking in ((STILL, False), (WALKS, True)):
        for row in entries:
            r = drivers[row[0]]
            marks[row[0]] = move(r, lib, row, walking, s.frame_end, s.render.fps, c, props)
    for j, delta in ((103, (-0.356, -0.79)), (25, (2.32, -0.12))):
        for ob in [drivers[j], D.objects[f"Umbrella • {j:02d}"]]:
            ob.delta_location = stage.ACROSS * delta[0] + stage.TOWARD * delta[1]
    props.clothing(drivers)
    s.frame_set(1)
    print("Motion capture applied", len(marks), "actors", flush=True)
    (ROOT / "blocking.json").write_text(json.dumps(marks))

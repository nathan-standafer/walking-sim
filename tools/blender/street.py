"""Six seconds at eye level on Ebisubashi. Load the packed rain scene first."""

import math
import os
import runpy
import sys
from pathlib import Path

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import details as kit
import street_people as cast
from lighting import light
from rain_look import append
from street_people import WORK as OUT
from street_people import place

S = bpy.context.scene
D = bpy.data
S.name = "Ebisubashi  /  One more"
S.timeline_markers.clear()
S.frame_start = 1
S.frame_end = 180
S.render.fps = 30
# Preserve the background crowd's cadence after switching to the scan's time base.
for act in D.actions:
    for layer in act.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for fc in bag.fcurves:
                    from array import array

                    a = array("f", [0.0]) * (len(fc.keyframe_points) * 2)
                    for prop in ["co", "handle_left", "handle_right"]:
                        fc.keyframe_points.foreach_get(prop, a)
                        a[::2] = array("f", (1 + (v - 1) * 1.25 for v in a[::2]))
                        fc.keyframe_points.foreach_set(prop, a)
                    fc.update()

S.render.motion_blur_shutter = 0.33
C = kit.folder("16   At the crossing")
cam = kit.add(C, "Ebisubashi • sidewalk", D.cameras.new("Walk"), (0, 0, 0))
S.camera = cam
cam.data.dof.use_dof = True
cam.data.dof.aperture_fstop = 1.82
cam.data.dof.aperture_blades = 9
S.timeline_markers.new("One more", frame=1).camera = cam
sin = math.sin
cos = math.cos


def ease(u):
    u = max(0, min(1, u))
    return u * u * (3 - 2 * u)


def track():
    for frame in range(182):
        u = (frame - 1) / 179
        t = u * 6
        phase = t * math.pi * 1.62
        x = 0.097 - 0.825 * ease((u - 0.12) * 1.3) - 0.082 * sin(math.pi * u) + 0.022 * sin(phase)
        y = -5.83 + 3.24 * (0.54 * u + 0.46 * ease(u)) + 0.047 * sin(3.7 * u)
        cam.location = place(x, y, 1.515 + 0.012 * cos(2 * phase) - 0.062 * u)
        aim = place(
            0.17 - 0.403 * ease(u * 1.31),
            0,
            2.13 - 0.79 * ease((u - 0.092) * 1.51) + 0.084 * ease((u - 0.62) * 2.8),
        )
        q = (aim - cam.location).to_track_quat("-Z", "Y").to_euler()
        q.x += math.radians(0.082 * cos(phase))
        q.y += math.radians(0.14 * sin(phase) + 0.36 * sin(6 * u))
        cam.rotation_euler = q
        cam.data.lens = 22.8 + 10.7 * ease((u - 0.32) * 1.51)
        focus = (cam.location - place(0.78, -3.24, 1.51)).length
        cam.data.dof.focus_distance = focus + (
            (cam.location - place(0.12, 0.06, 1.4)).length - focus
        ) * ease((t - 0.97) / 1.23)
        for obj, path in [
            (cam, "location"),
            (cam, "rotation_euler"),
            (cam.data.dof, "focus_distance"),
            (cam.data, "lens"),
        ]:
            obj.keyframe_insert(data_path=path, frame=frame)


def stage():
    # Reserve an aisle between the walkers for this continuous take.
    cut = set()
    for j in range(1, 181, 8):
        S.frame_set(j)
        for ob in S.objects:
            if "• driver " not in ob.name:
                continue
            n = int(ob.name.split("driver ")[1])
            if n >= 100:
                continue
            d = ob.location - cast.ORIGIN
            x, y = d.dot(cast.ACROSS), d.dot(cast.TOWARD)
            if (
                (abs(x) < 2.14 and -1.71 < y < 1.44)
                or (abs(x - 1.34) < 0.81 and -3.87 < y < -2.1)
                or (abs(x) < 1.68 and -5.95 < y < -1.71)
                or (cam.location - ob.location - cast.UP * 1.54).length < 0.68
            ):
                cut.add(n)
    print("Clear crossing", sorted(cut), flush=True)
    for ob in S.objects:
        p = ob
        while p.parent:
            p = p.parent
        if any(p.name.endswith(f"• driver {n:02d}") or p.name == f"Umbrella • {n:02d}" for n in cut):
            ob.hide_render = True
    S.frame_set(1)
    drivers = {int(o.name.split("driver ")[1]): o for o in S.objects if "• driver " in o.name}
    # Redirect a crossing commuter into the near right of frame.
    follower = drivers[27]
    start = follower.location.copy()
    S.frame_set(85)
    direction = follower.location - start
    S.frame_set(1)
    shift = kit.add(C, "Passing right", None, (0, 0, 0))
    shift.rotation_euler.z = direction.xy.angle_signed((-cast.ACROSS + 0.31 * cast.TOWARD).xy) * -1
    shift.location = place(-0.586, -4.47) - shift.rotation_euler.to_matrix() @ start
    follower.parent = shift
    for ob in [follower, *follower.children_recursive]:
        ob.hide_render = False
    for j, x, y, angle in [
        (106, -2.9, 1.9, 2.12),
        (115, -2.58, 1.15, 1.85),
        (120, -0.84, 2.59, 1.36),
        (117, 3.13, 1.95, -0.86),
    ]:
        o = drivers[j]
        if j == 106:
            for prop in o.children_recursive:
                if prop.name.startswith(("Display", "Phone")):
                    prop.hide_render = True
        o.delta_location = place(x, y) - o.location
        for f in [0, 37, 82, 132, 181]:
            o.delta_rotation_euler.z = angle - o.rotation_euler.z + 0.138 * sin(j + f * 0.032)
            o.keyframe_insert(data_path="delta_rotation_euler", frame=f)
    # Dim the repetitive restaurant bulbs and leave dark stone between glints.
    for name in ["ground", "Dark granite", "apron"]:
        mat = D.materials.get(name)
        if not mat:
            continue
        g = append(mat, -4000)
        node = next((n for n in g.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if node and node.inputs["Base Color"].is_linked:
            edge = node.inputs["Base Color"].links[0]
            col = g.mul(edge.from_socket, (0.22, 0.273, 0.34, 1), 1)
            g.link(node, "Base Color", col)
            node.inputs["Emission Strength"].default_value = 0.011
            g.link(node, "Coat IOR", 1.31)
            g.link(node, "Specular IOR Level", 0.29)
            g.link(node, "Metallic", 0.051)
    mat = D.materials["flat"]
    g = append(mat)
    node = next(n for n in g.nodes if n.type == "EMISSION")
    p = g.node("NewGeometry", -5).outputs["Position"]
    n = g.node("TexNoise", -4, Vector=p, Scale=0.32, Detail=1)
    g.link(node, "Strength", g.math("MULTIPLY", g.math("POWER", n.outputs[0], 3.0, -2), 7.35, 0))
    # Let the changing panel light play across the clothes.
    rim = light(
        S, "LED return", place(-1.38, 1.25, 2.43), place(-0.94, 0, 1.29), (0.11, 0.52, 1.0), 98, 1.2, 2.1
    )
    for name in ["sprint", "milk"]:
        g = append(D.materials[name], -2700)
        src = next(n for n in g.nodes if n.type == "EMISSION")
        if name == "sprint":
            hue = g.node(
                "HueSaturation",
                0,
                Color=src.inputs["Color"].links[0].from_socket,
                Saturation=1.23,
                Value=0.92,
            )
            g.link(src, "Color", hue.outputs[0])
        else:
            for f, v in [
                (1, 2.75),
                (49, 2.63),
                (69, 3.72),
                (119, 3.48),
                (143, 2.35),
                (163, 2.46),
                (180, 3.13),
            ]:
                src.inputs["Strength"].default_value = v
                src.inputs["Strength"].keyframe_insert(data_path="default_value", frame=f)
                rim.data.energy = v * 55 - 22
                rim.data.keyframe_insert(data_path="energy", frame=f)
    for name, x, y, z, col, power, w, h in [
        ("Amber • arcade", -3.6, -2.5, 3.6, (1, 0.59, 0.34), 368, 3.7, 3.7),
        ("Cool • billboard", 1.8, 4.8, 4.5, (0.185, 0.41, 1), 698, 4.2, 4.8),
        ("White • shop", 2.83, -3.4, 2.3, (0.74, 0.81, 1), 157, 3, 3.5),
        ("Strip • food stall", 2.67, -0.68, 2.78, (1, 0.55, 0.32), 116, 0.64, 2.39),
        ("Crimson • marquee", -5.18, 2.4, 2.62, (1, 0.036, 0.127), 160, 1.2, 2.59),
    ]:
        light(S, name, place(x, y, z), place(0, 0, 1), col, power, w, h)
    S.frame_set(1)


track()
stage()
cast.bruce(C)
cast.aliyah(C)
phone = cast.camera_operator(C)
# The FBX reader resets the scene to 24 even for a rig with use_anim=False.
# Lock the camera and both Alembic caches back to the 4D sequence time base.
S.render.fps = 30
S.render.fps_base = 1
if os.getenv("PHONE"):
    # Render a portrait plate from the rear lens mounted on the handset.
    S.timeline_markers.clear()
    eye = kit.add(C, "Phone • ultrawide", D.cameras.new("Portrait"), (0, 0, 0))
    eye.data.sensor_fit = "VERTICAL"
    eye.data.sensor_height = 36
    eye.data.lens = 19
    for j in range(1, 182, 3):
        S.frame_set(j)
        eye.location = phone.matrix_world @ Vector((0.025, -0.045, 0.063))
        target = place(-0.11 + 0.10 * sin(j / 32), 0.15, 1.12 + 0.13 * cos(j / 19))
        eye.rotation_euler = (target - eye.location).to_track_quat("-Z", "Y").to_euler()
        for path in ["location", "rotation_euler"]:
            eye.keyframe_insert(data_path=path, frame=j)
    S.camera = eye
    S.render.use_motion_blur = False
    S.cycles.max_bounces = 2
S.frame_set(1)
if os.getenv("MASTER"):
    # Keep renders from an interactive edit separate from both source films.
    S.render.filepath = bpy.path.relpath(str(OUT / "edit") + "/")
    S.cycles.samples = 6
    for ob in S.objects:
        if ob.hide_render and ob.type in {"MESH", "ARMATURE", "EMPTY"}:
            ob.hide_set(True)
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            viewport = area.spaces.active
            viewport.region_3d.view_perspective = "CAMERA"
            viewport.overlay.show_overlays = False
    bpy.ops.file.make_paths_relative()
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "One-More.blend"), compress=True, relative_remap=True)
else:
    os.environ["TAG"] = str(OUT / os.getenv("TAG", "scout"))
    runpy.run_path(str(HERE / "render.py"))

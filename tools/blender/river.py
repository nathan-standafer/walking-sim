"""Build or render the sweeping camera passes in the After Hours scene."""

import os
import runpy
import sys
from math import radians
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import details as kit
from rain_look import append, map_range
from river_path import FPS, OUT, SHOTS

S = bpy.context.scene
D = bpy.data
TAKES = {t.key: t for t in SHOTS if not t.source}


def relight():
    # A little more window spill outside the big LED district. Keep the
    # original exposure around the bridge, especially on the white signs.
    for name, mul in [
        ("windows", 1.31),
        ("blocks", 1.28),
        ("venues", 1.24),
        ("flat", 1.13),
        ("shops", 1.21),
        ("paper", 1.19),
        ("street", 1.15),
    ]:
        m = D.materials.get(name)
        if not m:
            continue
        g = append(m, -8700)
        for n in list(g.nodes):
            if n.type != "EMISSION":
                continue
            src = n.inputs["Strength"]
            strength = src.links[0].from_socket if src.is_linked else src.default_value
            p = g.node("NewGeometry", -7)
            y = g.node("SeparateXYZ", -6, Vector=p.outputs["Position"]).outputs[1]
            dist = g.math("ABSOLUTE", y, 0, -5)
            gain = map_range(g, dist, 18, 52, 1.0, mul, -4)
            g.link(n, "Strength", g.math("MULTIPLY", strength, gain, -3))
    # Water has its own animated phase in the master file. Shutter time
    # follows the 24 Hz editorial clock on these new passes.
    S.render.motion_blur_shutter = 0.48


def build():
    S.name = "Dōtonbori  /  River Lights"
    S.render.fps = FPS
    S.render.fps_base = 1
    S.frame_start = 1
    S.frame_end = max(t.first + t.count - 1 for t in TAKES.values())
    S.timeline_markers.clear()
    S.frame_set(1)
    relight()
    group = kit.folder("20   River Lights")
    for name, t in TAKES.items():
        cam = kit.add(group, "River • " + name, D.cameras.new("Gimbal • " + name), (0, 0, 0))
        lens = cam.data
        lens.clip_start = 0.04
        lens.clip_end = 610
        lens.sensor_width = 36
        lens.dof.use_dof = True
        lens.dof.aperture_fstop = 5.6
        lens.dof.aperture_blades = 9
        lens.dof.focus_distance = {"Gleam": 9, "Cabins": 10, "Quay": 11, "Lanterns": 11, "Span": 10}.get(
            name, 20
        )
        for f in range(t.first - 1, t.first + t.count + 1):
            x, y, z, yaw, tilt, mm, roll = t.pose(f)
            cam.location = x, y, z
            cam.rotation_euler = tuple(map(radians, (90 + tilt, roll, -yaw)))
            lens.lens = mm
            for ob, prop in ((cam, "location"), (cam, "rotation_euler"), (lens, "lens")):
                ob.keyframe_insert(data_path=prop, frame=f)
    S.camera = D.objects["River • Gleam"]
    S.frame_set(TAKES["Gleam"].first)
    S.render.filepath = "//edit/"
    notes = D.texts.get("Flight notes") or D.texts.new("Flight notes")
    notes.clear()
    notes.write("RIVER LIGHTS    /    New flight cameras    /    24 fps\n\n")
    for name, t in TAKES.items():
        notes.write(f"{name:12}    {t.first:03}–{t.first + t.count - 1:03}    {t.label}\n")
    notes.write(
        "\nSelect the matching River camera and range for each shot. The edit adds the original Night Flight and After Hours takes.\n"
    )


def limited_textures():
    # Keep the full native geometry and the LED artwork. These exterior
    # cameras never get close enough to resolve 8k clothing or 2k wear maps.
    for img in D.images:
        if img.source != "FILE" or img.type != "IMAGE":
            continue
        w, h = img.size
        if not w or not h:
            continue
        lim = (
            3072
            if any(
                k in img.name.lower()
                for k in (
                    "boards",
                    "street",
                    "type",
                    "sprint",
                    "sail",
                    "milk",
                    "wind",
                    "lager",
                    "fortune",
                )
            )
            else 1024
        )
        if max(w, h) > lim:
            f = lim / max(w, h)
            img.scale(max(1, round(f * w)), max(1, round(f * h)))


def proxy():
    # Optional, temporary bench model for the 8 GB RX 580. Keep geometry on
    # the two banks, water, vessel, wheel and bridge. No changes are saved.
    system = bpy.context.preferences.system
    system.gpu_shader_workers = 1
    system.gl_texture_limit = "CLAMP_1024"
    skip = {"14", "16", "17", "18"}
    for c in S.collection.children:
        if c.name[:2] in skip:
            c.hide_render = True
    for ob in D.objects:
        if ob.type == "MESH" and ob.name in ("At the rail", "Crowd"):
            ob.hide_render = True
    for img in D.images:
        if img.source != "FILE" or img.type != "IMAGE":
            continue
        if img.name.startswith("Map #"):
            continue
        w, h = img.size
        if not w or not h:
            continue
        lim = 1024 if img.name.startswith(("boards", "street", "type")) else 512
        if max(w, h) > lim:
            f = lim / max(w, h)
            img.scale(max(1, round(f * w)), max(1, round(f * h)))
    print("Loaded proxy", flush=True)


def shoot():
    if os.getenv("DRAFT"):
        limited_textures()
    if os.getenv("PROXY"):
        proxy()
    if os.getenv("EEVEE"):
        S.render.engine = "BLENDER_EEVEE"
        S.render.use_simplify = True
        S.render.simplify_subdivision_render = 1
        if hasattr(S.render, "simplify_texture_limit_render"):
            S.render.simplify_texture_limit_render = "1024"
        S.eevee.taa_render_samples = int(os.getenv("EEVEE"))
        S.eevee.use_raytracing = True
        S.eevee.ray_tracing_method = "SCREEN"
        S.eevee.ray_tracing_options.resolution_scale = "2"
        S.eevee.volumetric_samples = 16
        S.eevee.volumetric_tile_size = "8"
        S.eevee.shadow_pool_size = "1024"
        for l in D.lights:
            if hasattr(l, "shadow_maximum_resolution"):
                l.shadow_maximum_resolution = 0.044
            if l.energy < 82:
                l.use_shadow = False
        S.render.use_persistent_data = False
        S.eevee.ray_tracing_options.denoise_temporal = False
        S.render.use_motion_blur = False
    label = os.getenv("PASS_NAME", "frames")
    samples = os.getenv("PROBE")
    frame_list = os.getenv("FRAMES")
    for name in os.getenv("TAKES", " ".join(TAKES)).split():
        t = TAKES[name]
        S.camera = D.objects["River • " + name]
        os.environ["TAG"] = str(OUT / label / name)
        if samples:
            os.environ["FRAMES"] = " ".join(
                str(t.first + round(float(q) * (t.count - 1))) for q in samples.split()
            )
        else:
            os.environ["FRAMES"] = frame_list or f"{t.first}-{t.first + t.count - 1}"
        print("Angle", name, os.environ["FRAMES"], flush=True)
        runpy.run_path(str(HERE / "render.py"))


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True, parents=True)
    if Path(D.filepath).name == "After-Hours.blend":
        build()
    if os.getenv("MASTER"):
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(
            filepath=str(OUT / "River-Lights.blend"), compress=True, relative_remap=True
        )
    else:
        shoot()

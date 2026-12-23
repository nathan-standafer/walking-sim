"""Build and render the improved crowd version on top of the first take."""

import os
import runpy
import shutil
import sys
from math import cos, sin
from pathlib import Path

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import crossing_cast
from cmu_capture import ROOT

S = bpy.context.scene
crossing_cast.build(S)
if os.getenv("PHONE"):
    # Keep the new motion visible in the phone reflection and live display.
    S.timeline_markers.clear()
    phone = bpy.data.objects["Handset"]
    eye = bpy.data.objects.new("Ultrawide", bpy.data.cameras.new("Viewfinder"))
    S.collection.objects.link(eye)
    eye.data.sensor_fit = "VERTICAL"
    eye.data.sensor_height = 36
    eye.data.lens = 19
    for j in range(1, 92, 2):
        S.frame_set(j)
        eye.location = phone.matrix_world @ Vector((0.025, -0.045, 0.063))
        target = crossing_cast.stage.place(-0.11 + 0.10 * sin(j / 32), 0.15, 1.12 + 0.13 * cos(j / 19))
        eye.rotation_euler = (target - eye.location).to_track_quat("-Z", "Y").to_euler()
        for path in ("location", "rotation_euler"):
            eye.keyframe_insert(data_path=path, frame=j)
    S.camera = eye
    S.render.use_motion_blur = False
    S.cycles.max_bounces = 2
elif os.getenv("MASTER"):
    for j in range(1, 181):
        src = ROOT / "lens" / f"{min(89, j - (j - 1) % 2):04d}.jpg"
        dst = ROOT / "lens" / f"{j:04d}.jpg"
        if src != dst:
            shutil.copyfile(src, dst)
    tex = next(i for i in bpy.data.images if i.source == "SEQUENCE" and i.name == "0001.jpg")
    tex.filepath = bpy.path.relpath(str(ROOT / "lens" / "0001.jpg"))
    tex.reload()
S.frame_set(1)
if os.getenv("MASTER"):
    S.render.filepath = bpy.path.relpath(str(ROOT / "edit") + "/")
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(
        filepath=str(ROOT / "Crossing.blend"), compress=True, relative_remap=True
    )
else:
    os.environ["TAG"] = str(ROOT / os.getenv("TAG", "tests"))
    runpy.run_path(str(HERE / "render.py"))

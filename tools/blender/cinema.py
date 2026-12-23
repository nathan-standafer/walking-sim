"""Build the multi-camera edit from the street scene. Angles share a 30 Hz clock."""

import math
import os
import runpy
import sys
from pathlib import Path

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import cloth_fit
import details as kit
import weather
from rain_path import position
from street_people import place

S = bpy.context.scene
D = bpy.data
OUT = weather.ROOT
STREET = "Ebisubashi • sidewalk"


def ease(u):
    u = max(0, min(u, 1))
    return u * u * (3 - 2 * u)


def lens(folder, name, start, count, stop, track):
    cam = kit.add(folder, name, D.cameras.new(name), (0, 0, 0))
    cam.data.clip_start = 0.023
    cam.data.clip_end = 800
    cam.data.dof.use_dof = True
    cam.data.dof.aperture_fstop = stop
    cam.data.dof.aperture_blades = 9
    for i in range(-1, count + 1):
        p, aim, mm, d = track(i / (count - 1))
        cam.location = p
        if isinstance(aim, Vector):
            cam.rotation_euler = (aim - Vector(p)).to_track_quat("-Z", "Y").to_euler()
        else:
            cam.rotation_euler = aim
        cam.data.lens = mm
        cam.data.dof.focus_distance = d
        for item, prop in [
            (cam, "location"),
            (cam, "rotation_euler"),
            (cam.data, "lens"),
            (cam.data, "dof.focus_distance"),
        ]:
            item.keyframe_insert(data_path=prop, frame=i + start)
    return cam


def overhead(u):
    x, y, z, pan, tilt, mm, roll, depth = position(1, u)
    return (x, y, z), tuple(map(math.radians, (90 + tilt, roll, -pan))), mm, depth


def crown(u):
    x = -0.756 + 0.394 * u
    d = ease((u - 0.31) / 0.678)
    pos = Vector((x, -8.72 - 0.083 * u, 7.024 + 0.049 * u))
    goal = Vector((x + 0.458, -8.992 - 0.248 * d, 6.912 + d * 0.418))
    focus = (Vector((x + 0.467, -8.983, 6.876)) - pos).length
    return pos, goal, 49.0 - 17 * d, 1 / ((1 - d) / focus + d / 17.2)


def heels(u):
    pos = place(-0.42 + 1.45 * u, -1.632 + 0.31 * u, 0.195 - 0.069 * u)
    goal = place(0.51 + 0.116 * u, 0.219, 0.147 + 0.051 * u)
    return pos, goal, 42.0 + 5 * u, (place(0.553, 0.184, 0.11) - pos).length


def build():
    notes = D.texts.get("Flight notes") or D.texts.new("Flight notes")
    notes.clear()
    notes.write("""DŌTONBORI    /    AFTER HOURS
Cycles • 1920 × 1080 • 30 fps

Switch the scene camera or run cinema.py with ANGLE. The shots share
a clock and have overlapping action. The shot ranges are inclusive.

Wake                 01   Wake             1–120
Rail                 Rail                  1–75
Bridge               Overpass              1–120
Stage                Ebisubashi • sidewalk 1–180
Feet                 Feet                  1–75
Tower                03   Ebisu            241–360

Collections 17, 18 and 19 hold crowd, rain and camera work. Keep the
street cast, crossing lens sequence and cinema maps directories beside
the project. The final edit, stereo score and grade are external.
""")
    S.name = "Dōtonbori  /  After Hours"
    S.timeline_markers.clear()
    S.frame_set(1)
    cloth_fit.tailor()
    weather.build()
    folder = kit.folder("19   Second unit")
    lens(folder, "Rail", 1, 75, 3.88, crown)
    lens(folder, "Feet", 1, 75, 3.2, heels)
    lens(folder, "Overpass", 1, 120, 3.4, overhead)
    S.frame_end = 360
    S.camera = D.objects[STREET]
    S.render.resolution_x = 1920
    S.render.resolution_y = 1080
    S.cycles.samples = 8
    S.render.filepath = "//edit/"
    S.frame_set(1)


def shoot(name):
    S.camera = D.objects[
        {"Bridge": "Overpass", "Stage": STREET, "Wake": "01   Wake", "Tower": "03   Ebisu"}.get(
            name, name
        )
    ]
    assert S.camera.type == "CAMERA", name
    S.render.motion_blur_shutter = 0.33 if name == "Stage" else 0.456


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True, parents=True)
    if Path(D.filepath).name == "Crossing.blend":
        build()
    if os.getenv("MASTER"):
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(
            filepath=str(OUT / "After-Hours.blend"), compress=True, relative_remap=True
        )
    else:
        for name in os.getenv("ANGLE", "Stage").split():
            shoot(name)
            os.environ["TAG"] = str(OUT / os.getenv("PROOF", "") / name)
            os.environ["FRAMES"] = os.getenv(name.upper(), os.getenv("FRAMES", "1"))
            runpy.run_path(str(HERE / "render.py"))

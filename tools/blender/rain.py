"""Build After the Rain from the self-contained first film. One camera per cut."""

import math
import os
import runpy
import sys
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import details
from rain_path import COUNT, SHOTS, position

ROOT = HERE.parents[1]
WORK = ROOT / "progress" / "rain"
WORK.mkdir(parents=True, exist_ok=True)
S = bpy.context.scene
D = bpy.data
V = D.objects["Tombori • river cruise"]


def shoot():
    S.frame_end = COUNT * 3
    S.timeline_markers.clear()
    S.camera.hide_viewport = True
    cameras = []
    group = details.folder("10   After the Rain • cameras")
    for i, (name, _) in enumerate(SHOTS):
        data = D.cameras.new(name)
        data.sensor_width = 36
        data.clip_end = 800
        data.dof.use_dof = True
        data.dof.aperture_fstop = 3.4
        data.dof.aperture_blades = 9
        camera = details.add(group, name, data, (0, 0, 0))
        cameras.append(camera)
        start = i * COUNT + 1
        S.timeline_markers.new(name, frame=start).camera = camera
        for frame in range(start - 1, start + COUNT + 1):
            x, y, z, heading, tilt, lens, bank, focus = position(i, (frame - start) / (COUNT - 1))
            camera.location = (x, y, z)
            camera.rotation_euler = tuple(map(math.radians, (90 + tilt, bank, -heading)))
            data.lens = lens
            data.dof.focus_distance = focus
            for obj, path in [
                (camera, "location"),
                (camera, "rotation_euler"),
                (data, "lens"),
                (data, "dof.focus_distance"),
            ]:
                obj.keyframe_insert(data_path=path, frame=frame)
    S.frame_set(1)
    S.camera = cameras[0]
    S.render.motion_blur_shutter = 0.49
    S.cycles.samples = 8
    S.render.resolution_x = 1920
    S.render.resolution_y = 1080
    S.render.image_settings.compression = 12


def build():
    S.name = "Dōtonbori  /  After the Rain"
    shoot()
    if not os.environ.get("SCOUT"):
        import rain_look

        rain_look.apply(S, V)
    if os.environ.get("MASTER"):
        S.render.filepath = "//frames/"
        notes = D.texts.get("Flight notes") or D.texts.new("Flight notes")
        notes.clear()
        notes.write("DŌTONBORI   /   AFTER THE RAIN\n\n")
        notes.write("Three four-second takes, 24 fps. Camera cuts at frames 97 and 193.\n")
        notes.write(
            "1–96    Cruise and wake\n97–192    Ebisubashi and Glico\n193–288    Ebisu Tower\n\n"
        )
        notes.write("The camera markers select the active camera. Use F12 to preview Cycles lighting.\n")
        notes.write(
            "The animated wave field, ship hardware, umbrellas and cabin lights are in collections 10–15.\n"
        )
        notes.write("The numbered body drivers use the simulator's baked joint transforms.\n")
        notes.write("Audio and the final temporal denoise pass are produced separately.\n")
        S.frame_set(1)
        S.render.resolution_percentage = 100
        assert all(i.packed_file for i in D.images if i.source == "FILE")
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(WORK / "After-the-Rain.blend"), compress=True)
    else:
        os.environ["TAG"] = str(WORK / os.getenv("TAG", "scout"))
        runpy.run_path(str(HERE / "render.py"))


if __name__ == "__main__":
    build()

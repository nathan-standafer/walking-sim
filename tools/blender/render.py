"""Resumable, headless Cycles render. Example FRAMES='1 25 49-72'."""

import os
import time
from pathlib import Path

import bpy

S = bpy.context.scene
width = int(os.getenv("W", S.render.resolution_x))
S.render.resolution_x = width
S.render.resolution_y = int(os.getenv("H", width * 9 / 16))
S.cycles.samples = int(os.getenv("SPP", S.cycles.samples))
S.cycles.use_denoising = bool(int(os.getenv("DENOISE", "1")))
S.cycles.denoising_use_gpu = False
S.cycles.denoising_prefilter = os.getenv("PREFILTER", "FAST")
if os.getenv("HERO") == "1":
    # Bound peak memory on the CPU while allowing extra sampling in dark
    # windows, shadows and specular highlights at full still resolution.
    S.render.use_persistent_data = False
    S.cycles.use_auto_tile = True
    S.cycles.tile_size = 1280
    S.cycles.use_adaptive_sampling = True
    S.cycles.adaptive_threshold = 0.028
    S.cycles.adaptive_min_samples = 6
    S.cycles.denoising_prefilter = "ACCURATE"
    S.render.motion_blur_shutter = 0.24
fmt = os.getenv("FMT", "PNG")
S.render.image_settings.file_format = fmt
S.render.image_settings.quality = 97
folder = Path(bpy.data.filepath).parent / os.getenv("TAG", "frames")
folder.mkdir(exist_ok=True, parents=True)
for spec in os.getenv("FRAMES", f"1-{S.frame_end}").split():
    numbers = [int(v) for v in spec.split("-")]
    for f in range(numbers[0], numbers[-1] + 1):
        target = folder / f"{f:04d}{S.render.file_extension}"
        if target.is_file() and os.getenv("RESUME") == "1":
            continue
        start = time.time()
        S.frame_set(f)
        partial = target.with_name("rendering-" + target.name)
        S.render.filepath = str(partial)
        bpy.ops.render.render(write_still=True)
        partial.replace(target)
        print("Frame", f, "took", round(time.time() - start, 3), "s", flush=True)

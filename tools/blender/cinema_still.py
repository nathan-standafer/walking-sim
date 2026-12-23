"""Render the bridge still in four overlapping windows to limit peak RAM.

Run in Blender with the cinema master, then in ordinary Python to assemble.
"""

import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "progress/cinema/stills"
HALO = 64
W, H = 3840, 2160
FRAME = 57


def tiles():
    for y in (0, 1):
        for x in (0, 1):
            x0 = x * (W // 2 - HALO)
            y0 = y * (H // 2 - HALO)
            yield OUT / f"Bridge-{x}{y}.png", x0, y0, x0 + W // 2 + HALO, y0 + H // 2 + HALO


def render():
    import bpy

    sys.path.insert(0, str(HERE))
    from cinema import S, shoot

    shoot("Bridge")
    S.frame_set(FRAME)
    r = S.render
    r.resolution_x = W
    r.resolution_y = H
    r.resolution_percentage = 100
    r.use_persistent_data = False
    r.use_border = True
    r.use_crop_to_border = True
    r.image_settings.file_format = "PNG"
    r.motion_blur_shutter = 0.239
    S.cycles.samples = 16
    S.cycles.use_adaptive_sampling = True
    S.cycles.adaptive_threshold = 0.022
    S.cycles.adaptive_min_samples = 6
    S.cycles.denoising_prefilter = "FAST"
    OUT.mkdir(parents=True, exist_ok=True)
    for k, (name, x0, y0, x1, y1) in enumerate(tiles()):
        if name.exists():
            continue
        start = time.monotonic()
        r.border_min_x = (x0 + 0.04) / W
        r.border_max_x = min(1, (x1 + 0.04) / W)
        r.border_min_y = (H - y1 + 0.04) / H
        r.border_max_y = min(1, (H - y0 + 0.04) / H)
        tmp = name.with_name("writing.png")
        r.filepath = str(tmp)
        bpy.ops.render.render(write_still=True)
        tmp.replace(name)
        print("Frame", k, "took", round(time.monotonic() - start, 3), "s", flush=True)


def assemble():
    import cv2 as cv
    import numpy as np
    from finish import street_grade

    cv.setNumThreads(3)
    rgb = np.zeros((H, W, 3), "f")
    weights = np.zeros((H, W, 1), "f")
    for name, x0, y0, x1, y1 in tiles():
        tile = cv.imread(str(name))
        if tile is None:
            raise FileNotFoundError(name)
        assert tile.shape[:2] == (y1 - y0, x1 - x0), tile.shape

        def ramp(n):
            return np.minimum(1, np.minimum(np.arange(n) + 1, n - np.arange(n)) / (2 * HALO))

        weight = (ramp(y1 - y0)[:, None] * ramp(x1 - x0))[:, :, None]
        rgb[y0:y1, x0:x1] += tile * weight
        weights[y0:y1, x0:x1] += weight
    image = street_grade(np.rint(rgb / weights).astype("uint8"), FRAME + 195)
    assert cv.imwrite(str(OUT / "Ebisubashi-4K.png"), image)
    assert cv.imwrite(
        str(OUT / "Ebisubashi.jpg"),
        cv.resize(image, (1280, 720), interpolation=cv.INTER_AREA),
        [cv.IMWRITE_JPEG_QUALITY, 96],
    )


if __name__ == "__main__":
    if "bpy" in sys.modules:
        render()
    else:
        assemble()

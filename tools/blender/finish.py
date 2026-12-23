"""Reduce residual Cycles shimmer in a sequence of fully rendered frames.

Every output starts with the rendered exposure at that time. Optical flow
identifies corresponding pixels in the two adjacent exposures for denoising.
No in-between frames are synthesized. Requires NumPy and OpenCV.
"""

import argparse
import time
from functools import lru_cache
from pathlib import Path

import cv2 as cv
import numpy as np

WORK = Path(__file__).resolve().parents[2] / "progress" / "flight"


def exposure(index, follow, folder):
    path = folder / f"{index:04d}.png"
    started = time.monotonic()
    while follow and not path.exists() and time.monotonic() - started < 240:
        time.sleep(2)
    if not path.is_file():
        raise FileNotFoundError(path)
    color = cv.imread(str(path), cv.IMREAD_COLOR)
    if color is None:
        raise ValueError(f"Unreadable frame {path}")
    mono = cv.cvtColor(color, cv.COLOR_BGR2GRAY)
    small = cv.resize(mono, None, fx=0.5, fy=0.5, interpolation=cv.INTER_AREA)
    return color, small


def clean(center, adjacent, solver, grid):
    color, gray = center
    h, w = color.shape[:2]
    delta = np.zeros_like(color, dtype=np.float32)
    total = np.full((h, w), 1.25, dtype=np.float32)
    for other, next_gray in adjacent:
        flow = solver.calc(gray, next_gray, None)
        coords = grid + 2 * cv.resize(flow, (w, h))
        match = cv.remap(other, coords, None, cv.INTER_CUBIC, borderMode=cv.BORDER_REPLICATE)

        # Reject disocclusions, fast highlights on the river and edges where
        # a neighbouring pixel disagrees in even a single colour channel.
        diff = cv.absdiff(color, match)
        worst = cv.max(cv.max(diff[:, :, 0], diff[:, :, 1]), diff[:, :, 2])
        error = cv.addWeighted(worst, 0.55, cv.blur(worst, (5, 5)), 0.45, 0)
        confidence = np.exp(-np.square(error.astype(np.float32) / 15.0))
        total += confidence
        delta += (match.astype(np.float32) - color) * confidence[:, :, None]

    correction = np.clip(delta / total[:, :, None], -5, 5)
    return np.clip(np.rint(color + correction), 0, 255).astype(np.uint8)


def street_grade(image, index):
    """A soft toe, very light edge falloff and halation around the lit signs."""
    h, w = image.shape[:2]
    x = np.linspace(-1, 1, w, dtype="f")[None, :]
    y = np.linspace(-1, 1, h, dtype="f")[:, None]
    radius = 0.59 * x * x + 0.41 * y * y
    rgb = image[:, :, ::-1].astype("f") / 255
    # Restore a little local contrast lost to path-tracing denoise.
    luma = cv.cvtColor(rgb, cv.COLOR_RGB2GRAY)
    detail = luma - cv.GaussianBlur(luma, (0, 0), 0.87 * w / 1920)
    rgb += 0.37 * detail[:, :, None]
    bright = np.maximum(luma - 0.69, 0)
    quarter = cv.resize(bright, (w // 4, h // 4), interpolation=cv.INTER_AREA)
    spill = cv.resize(cv.GaussianBlur(quarter, (0, 0), w / 430), (w, h))
    rgb = np.clip(rgb, 0, 1)
    rgb += rgb * (1 - rgb) * (rgb - 0.565) * 0.48
    rgb *= (1.02 - 0.173 * radius**1.5)[:, :, None]
    rgb += spill[:, :, None] * np.array([0.162, 0.072, 0.05], dtype="f")
    # Exposure-independent grain. A fixed seed for each individual frame
    # makes partial re-renders exactly repeatable.
    rng = np.random.default_rng(1290 + index)
    grain = rng.standard_normal(luma.shape, dtype="f") * (0.0031 + 0.006 * luma * (1 - luma))
    rgb += grain[:, :, None]
    return np.clip(np.rint(rgb[:, :, ::-1] * 255), 0, 255).astype("uint8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--follow", action="store_true", help="Wait for the running Blender render")
    shots = parser.add_mutually_exclusive_group()
    shots.add_argument("--crossing", action="store_true", help="Process the motion capture revision")
    shots.add_argument("--street", action="store_true", help="Process One More at 30 fps")
    shots.add_argument(
        "--rain", action="store_true", help="Process the three After the Rain takes independently"
    )
    args = parser.parse_args()
    work = WORK.with_name("rain") if args.rain else WORK
    shot_size = 96 if args.rain else 480
    if args.street or args.crossing:
        work = WORK.with_name("crossing" if args.crossing else "street")
        shot_size = 180
    count = 3 * shot_size if args.rain else shot_size
    out = work / "finished"
    out.mkdir(exist_ok=True)
    cv.setNumThreads(2)
    solver = cv.DISOpticalFlow_create(cv.DISOPTICAL_FLOW_PRESET_FAST)
    read = lru_cache(3)(lambda i: exposure(i, args.follow, work / "frames"))
    h, w = read(1)[0].shape[:2]
    grid = np.stack(np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)), axis=-1)
    for i in range(1, count + 1):
        path = out / f"{i:04d}.png"
        if path.is_file():
            continue
        # Never borrow samples across a camera cut.
        neighbors = [read(j) for j in (i - 1, i + 1) if (j - 1) // shot_size == (i - 1) // shot_size]
        image = clean(read(i), neighbors, solver, grid)
        if args.street or args.crossing:
            image = street_grade(image, i)
        tmp = path.with_name("processing-" + path.name)
        if not cv.imwrite(str(tmp), image, [cv.IMWRITE_PNG_COMPRESSION, 1]):
            raise OSError(f"Could not save frame {i}")
        tmp.replace(path)
        if i % 12 == 0:
            print("Finished", i, flush=True)


if __name__ == "__main__":
    main()

"""Finish a cut or the entire 30 fps edit, with per-camera temporal boundaries."""

import argparse
import tempfile
import wave
from functools import lru_cache
from pathlib import Path

from encode import ROOT, encode, verify

OUT = ROOT / "cinema"
FPS = 30
CUTS = {
    "Wake": (1, 120),
    "Rail": (1, 75),
    "Bridge": (1, 120),
    "Stage": (1, 180),
    "Feet": (1, 75),
    "Tower": (241, 120),
}
TITLE = "After-Hours"


def offsets():
    total = 0
    for angle, (_, count) in CUTS.items():
        yield angle, total, count
        total += count


def finish(angles, follow, force):
    import cv2 as cv
    import numpy as np
    from finish import clean, exposure, street_grade

    cv.setNumThreads(2)
    folder = OUT / "finished"
    folder.mkdir(parents=True, exist_ok=True)
    solver = cv.DISOpticalFlow_create(cv.DISOPTICAL_FLOW_PRESET_FAST)
    for name, offset, length in offsets():
        if name not in angles:
            continue
        start = CUTS[name][0]
        read = lru_cache(3)(lambda n, camera=name: exposure(n, follow, OUT / camera))
        h, w = read(start)[0].shape[:2]
        grid = np.stack(np.meshgrid(np.arange(w, dtype="f"), np.arange(h, dtype="f")), axis=-1)
        for n in range(length):
            idx = n + start
            frame = n + offset + 1
            path = folder / f"{frame:04d}.png"
            if not force and path.is_file():
                continue
            others = [read(k) for k in (idx - 1, idx + 1) if start <= k < start + length]
            rgb = clean(read(idx), others, solver, grid)
            graded = street_grade(rgb, frame)
            tmp = path.with_name("partial-" + path.name)
            if not cv.imwrite(str(tmp), graded, [cv.IMWRITE_PNG_COMPRESSION, 1]):
                raise OSError(tmp)
            tmp.replace(path)
            if (n + 1) % 15 == 0:
                print(name, n + 1, frame, flush=True)
        read.cache_clear()


def sound_excerpt(src, dst, offset, length):
    import array

    with wave.open(str(src), "rb") as reader:
        hz = reader.getframerate()
        assert hz % FPS == 0 and reader.getsampwidth() == 2 and reader.getnchannels() == 2
        reader.setpos(offset * hz // FPS)
        samples = array.array("h", reader.readframes(length * hz // FPS))
    fade = int(hz * 0.084)
    for i in range(2 * fade):
        for j in [i, -i - 1]:
            samples[j] = round(samples[j] * (i // 2) / fade)
    with wave.open(str(dst), "wb") as writer:
        writer.setparams((2, 2, hz, len(samples) // 2, "NONE", "PCM"))
        writer.writeframes(samples.tobytes())


def movie(part, kind):
    title = TITLE
    offset = 0
    length = sum(n for _, n in CUTS.values())
    if part != TITLE:
        _, offset, length = next(row for row in offsets() if row[0] == part)
        title = "Ebisubashi" if part == "Stage" else part + "-take"
    name = title + "." + kind
    with tempfile.TemporaryDirectory(dir=OUT) as tmp:
        work = Path(tmp)
        audio = OUT / "canal.wav"
        if part == "Stage":
            # Preserve the original sound for a controlled A/B with both street versions.
            audio = ROOT / "street/canal.wav"
        elif part != TITLE:
            sound_excerpt(audio, work / "excerpt.wav", offset, length)
            audio = work / "excerpt.wav"
        with wave.open(str(audio), "rb") as wav:
            assert wav.getnframes() * FPS == length * wav.getframerate()
        encode(OUT / "finished", work / name, audio, length, offset + 1, FPS)
        verify(work / name, length, work)
        (work / name).replace(OUT / name)
        print("Saved", OUT / name, flush=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--finish", nargs="*", choices=list(CUTS))
    p.add_argument("--follow", action="store_true")
    p.add_argument("--force", action="store_true")
    p.add_argument("--encode", nargs="+", choices=[*CUTS, TITLE])
    p.add_argument("--format", nargs="+", choices=["mp4", "webm"], default=["webm", "mp4"])
    args = p.parse_args()
    if args.finish is not None:
        finish(args.finish or CUTS, args.follow, args.force)
    for part in args.encode or []:
        for kind in args.format:
            movie(part, kind)

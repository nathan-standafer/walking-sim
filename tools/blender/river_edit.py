"""Assemble River Lights. Original 30 Hz takes play at 24 with every exposure intact."""

import argparse
import tempfile
import wave
from functools import lru_cache
from pathlib import Path

import cv2 as cv
import numpy as np
from cinema_sync import check
from encode import encode, verify
from finish import clean, exposure, street_grade
from river_path import FPS, OUT, ROOT, TOTAL, edit

TITLE = "River-Lights"
HZ = 48000
cv.setNumThreads(2)


def load_sound(name):
    with wave.open(str(ROOT / name / "canal.wav"), "rb") as f:
        assert f.getframerate() == HZ and f.getsampwidth() == 2 and f.getnchannels() == 2
        return np.frombuffer(f.readframes(f.getnframes()), "<i2").reshape(-1, 2).astype("f") / 32768


def sound(target, frames):
    """Remix the two existing water, boat and street ambience recordings."""
    flight = load_sound("flight")
    rain = load_sound("rain")
    n = frames * HZ // FPS
    audio = np.zeros((n, 2), "f")

    # Passages overlap by their handles. Keep the engine in the near
    # channel for the cruise and the crossing, fade it out at rooftop level.
    def splice(src, start, end, offset, gain, fade, swap=False, speed=1.0):
        a = round(start * HZ)
        b = min(n, round(end * HZ))
        if a >= b:
            return
        track = src[round(offset * HZ) : round(offset * HZ) + round((b - a) * speed)]
        if swap:
            track = track[:, ::-1]
        if speed != 1:
            track = cv.resize(track[:, None, :], (1, b - a), interpolation=cv.INTER_LINEAR)[:, 0]
        b = a + len(track)
        t = np.arange(b - a, dtype="f")
        w = np.sin(np.minimum(1, np.minimum(t, b - a - t) / (HZ * fade)) * 1.57079633)
        audio[a:b] += gain * w[:, None] * track

    for src, start, stop, offset, gain, fade, pan, speed in [
        (flight, 0, 10.4, 8.3, 0.83, 1.7, False, 1.0),
        (rain, 8.4, 15.1, 0.0, 1, 0.82, False, 0.80),
        (flight, 13.6, 24, 1.3, 0.63, 1.51, True, 1.0),
        (flight, 21.5, 30.3, 10, 0.61, 1.86, False, 0.98),
        (rain, 28.1, 35.5, 3.94, 0.72, 1.15, False, 0.925),
        (flight, 33.38, 45.63, 0.94, 0.95, 1.66, False, 0.97),
        (flight, 43.6, 53, 8.68, 0.91, 1.51, True, 1.0),
        (rain, 48.94, 55.99, 6.72, 0.72, 1.86, True, 0.73),
        (flight, 52.4, 63.8, 8.06, 0.57, 1.7, False, 0.94),
        (flight, 61.33, 72.94, 6.6, 0.73, 2.0, True, 1.0),
        (flight, 70.55, 81.8, 8.28, 0.74, 1.77, False, 0.95),
        (rain, 78.6, 88.9, 3.46, 0.64, 1.46, True, 0.81),
        (flight, 86.87, 98.22, 0.42, 1.0, 1.36, True, 1.0),
        (rain, 94.9, 102, 2.01, 0.39, 2.0, False, 1.0),
        (flight, 96.7, 108.5, 7.76, 0.73, 1.87, True, 0.955),
        (rain, 104.52, 112.65, 3.01, 0.74, 1.73, False, 0.98),
        (flight, 110.72, 120, 9.35, 0.82, 1.58, False, 1.0),
    ]:
        splice(src, start, stop, offset, gain, fade, pan, speed)
    audio *= min(0.84 / np.max(np.abs(audio)), 0.081 / np.sqrt(np.mean(audio**2)))
    audio[-HZ:] *= np.linspace(1, 0, HZ, dtype="f")[:, None]
    with wave.open(str(target), "wb") as dst:
        dst.setparams((2, 2, HZ, n, "NONE", "PCM"))
        dst.writeframes(np.rint(audio * 32767).astype("<i2").tobytes())


def picture(dest, count, follow, refresh):
    # Read the new renders at their actual resolution. All archive material
    # gets the same downsample filter. No camera move is repeated.
    width, height = cv.imread(str(OUT / "frames/Gleam/0004.png")).shape[1::-1]
    solver = cv.DISOpticalFlow_create(cv.DISOPTICAL_FLOW_PRESET_FAST)
    grid = np.stack(np.meshgrid(np.arange(width, dtype="f"), np.arange(height, dtype="f")), axis=-1)
    dest.mkdir(exist_ok=True, parents=True)
    for t, offset in edit():
        if offset > count:
            break
        last = min(t.count, count - offset + 1)
        if t.source:
            directory = ROOT / t.source / "finished"
        else:
            directory = OUT / "frames" / t.key
        read = lru_cache(3)(lambda n, folder=directory: exposure(n, follow, folder))
        print(t.key, offset, offset + last - 1, flush=True)
        for n in range(last):
            num = n + offset
            path = dest / f"{num:04d}.png"
            if path.exists() and not refresh:
                continue
            i = t.first + n
            if t.source:
                src = cv.imread(str(directory / f"{i:04d}.png"))
                if src is None:
                    raise FileNotFoundError(directory / f"{i:04d}.png")
                im = cv.resize(src, (width, height), interpolation=cv.INTER_AREA)
                if t.source == "flight":
                    im = street_grade(im, num)
            else:
                neighbors = [read(j) for j in [i - 1, i + 1] if t.first <= j < t.first + t.count]
                im = clean(read(i), neighbors, solver, grid)
                im = street_grade(im, num)
                # Gently recover the darker shop interiors away from Glico.
                if t.key in ("Terraces", "Lanterns", "Turn", "Promenade", "Return", "Ribbon"):
                    v = np.arange(256, dtype="f") / 255
                    im = cv.LUT(im, np.rint(255 * (v + 0.119 * v * (1 - v) ** 2)).astype("uint8"))
                im = cv.addWeighted(im, 1.173, cv.GaussianBlur(im, (5, 5), 0.83), -0.173, 0.0)
            if num < 14 or num > TOTAL - 28:
                u = min(1.0, num / 14, (TOTAL - num + 1) / 28)
                im = cv.convertScaleAbs(im, alpha=0.235 + 0.765 * (u * u * (3 - 2 * u)))
            assert im.shape == (height, width, 3)
            tmp = path.with_name("partial-" + path.name)
            if not cv.imwrite(str(tmp), im, [cv.IMWRITE_PNG_COMPRESSION, 1]):
                raise OSError(path)
            tmp.replace(path)
        read.cache_clear()


def export(name, dest, count, partial):
    audio = OUT / (name + ".wav")
    sound(audio, count)
    with tempfile.TemporaryDirectory(dir=OUT) as d:
        work = Path(d)
        for suffix in [".webm"] if partial else [".webm", ".mp4"]:
            movie = work / (name + suffix)
            encode(dest, movie, audio, count, 1, FPS, vorbis=True, preview=True)
            verify(movie, count, work)
            movie.replace(OUT / movie.name)
    if not partial:
        check(name, audio, folder=OUT, fps=FPS)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--until", type=int, default=120, help="Length in whole seconds")
    p.add_argument("--follow", action="store_true")
    p.add_argument("--force", action="store_true")
    p.add_argument("--finish-only", action="store_true")
    args = p.parse_args()
    count = args.until * FPS
    if not 0 < count <= TOTAL:
        p.error("Choose between one and 120 seconds")
    name = TITLE if count == TOTAL else f"First-{args.until}"
    picture(OUT / "finished", count, args.follow, args.force)
    if not args.finish_only:
        export(name, OUT / "finished", count, count != TOTAL)

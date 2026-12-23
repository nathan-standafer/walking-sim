"""Local review copies with frame-zero seeking in Chromium.

Chromium's FFmpeg demuxer on this machine fails a seek into the first
80 ms of an Opus WebM. Copy the VP9 track unchanged and encode the
original stereo WAV as Vorbis for the local player.
"""

import subprocess
import tempfile
from pathlib import Path

from cinema_edit import OUT, ROOT, TITLE, offsets, sound_excerpt
from encode import gst, verify


def review(src, dst, sound, count):
    if dst.exists() and dst.stat().st_mtime_ns >= src.stat().st_mtime_ns:
        info = subprocess.check_output(["gst-discoverer-1.0", str(dst)], text=True)
        if "Vorbis" in info:
            return
    with tempfile.TemporaryDirectory(dir=OUT) as d:
        work = Path(d)
        movie = work / dst.name
        gst(
            "filesrc",
            f"location={src}",
            "!",
            "matroskademux",
            "name=d",
            "d.video_0",
            "!",
            "queue",
            "!",
            "m.video_0",
            "filesrc",
            f"location={sound}",
            "!",
            "wavparse",
            "!",
            "audioconvert",
            "!",
            "vorbisenc",
            "quality=0.7",
            "!",
            "queue",
            "!",
            "m.audio_0",
            "webmmux",
            "name=m",
            "!",
            "filesink",
            f"location={movie}",
        )
        verify(movie, count, work)
        movie.replace(dst)
        print("Ready", dst, flush=True)


if __name__ == "__main__":
    street = ROOT / "street/canal.wav"
    full = OUT / (TITLE + ".webm")
    sound = OUT / "canal.wav"
    review(full, full, sound, sum(n for _, _, n in offsets()))
    review(OUT / "Ebisubashi.webm", OUT / "Ebisubashi.webm", street, 180)
    review(ROOT / "street/One-More.webm", OUT / "Original.webm", street, 180)
    review(ROOT / "crossing/Crossing.webm", OUT / "Crowd.webm", street, 180)
    with tempfile.TemporaryDirectory(dir=OUT) as d:
        for label, offset, count in offsets():
            clip = OUT / (label + "-take.webm")
            if clip.is_file():
                wav = Path(d) / "part.wav"
                sound_excerpt(sound, wav, offset, count)
                review(clip, clip, wav, count)

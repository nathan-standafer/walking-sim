"""Measure audio alignment against the mix and compensate encoder priming."""

import tempfile
import wave
from pathlib import Path

import cv2 as cv
import numpy as np
from cinema_edit import FPS, OUT, ROOT, TITLE
from encode import gst, verify


def lag(path, work, master, rate):
    pcm = work / "sound.pcm"
    demux = "qtdemux" if path.suffix == ".mp4" else "matroskademux"
    gst(
        "filesrc",
        f"location={path}",
        "!",
        demux,
        "name=d",
        "d.audio_0",
        "!",
        "decodebin",
        "!",
        "audioconvert",
        "!",
        f"audio/x-raw,format=S16LE,rate={rate},channels=2",
        "!",
        "filesink",
        f"location={pcm}",
    )
    decoded = np.fromfile(pcm, "<i2").reshape(-1, 2).astype("f")
    if np.abs(decoded).max() >= 32767:
        raise ValueError("Clipped " + path.name)
    shifts = []
    for t in np.linspace(0.52, len(master) / rate - 0.56, 9):
        i = round(t * rate)
        matches = cv.matchTemplate(
            decoded[i - 3000 : i + 17400], master[i : i + 14400], cv.TM_CCORR_NORMED
        )
        if matches.max() < 0.90:
            raise ValueError("Could not match mix at " + str(t))
        shifts.append(int(matches.argmax()) - 3000)
    print(path.name, "offset in samples", shifts, flush=True)
    if max(shifts) - min(shifts) > 1:
        raise ValueError("Audio drift across shot")
    return round(float(np.median(shifts)))


def check(title, wav, *, folder=OUT, fps=FPS):
    with wave.open(str(wav), "rb") as source:
        rate = source.getframerate()
        raw = source.readframes(source.getnframes())
        params = source.getparams()
    ref = np.frombuffer(raw, "<i2").reshape(-1, 2).astype("f")
    count = round(len(ref) * fps / rate)
    with tempfile.TemporaryDirectory(dir=folder) as temp:
        work = Path(temp)
        if abs(lag(folder / (title + ".webm"), work, ref, rate)) > 1:
            raise ValueError("WebM timing mismatch")
        mp4 = folder / (title + ".mp4")
        shift = lag(mp4, work, ref, rate)
        if not shift:
            return
        if not 0 < shift <= rate // 20:
            raise ValueError("Unexpected AAC offset")
        fixed = work / "primed.wav"
        # Both mixes start with a fade. Bring the first retained sample
        # in smoothly while leaving the end of the programme intact.
        signal = np.zeros_like(ref)
        signal[:-shift] = ref[shift:]
        signal[:160] *= np.linspace(0, 1, 160)[:, None]
        with wave.open(str(fixed), "wb") as dest:
            dest.setparams(params)
            dest.writeframes(np.rint(signal).astype("<i2").tobytes())
        result = work / mp4.name
        gst(
            "filesrc",
            f"location={mp4}",
            "!",
            "qtdemux",
            "name=d",
            "d.video_0",
            "!",
            "queue",
            "!",
            "m.video_0",
            "filesrc",
            f"location={fixed}",
            "!",
            "wavparse",
            "!",
            "voaacenc",
            "bitrate=192000",
            "!",
            "aacparse",
            "!",
            "queue",
            "max-size-buffers=0",
            "max-size-bytes=0",
            "max-size-time=0",
            "!",
            "m.audio_0",
            "mp4mux",
            "faststart=true",
            "name=m",
            "!",
            "filesink",
            f"location={result}",
        )
        if abs(lag(result, work, ref, rate)) > 1:
            raise ValueError("AAC correction failed")
        verify(result, count, work)
        result.replace(mp4)


if __name__ == "__main__":
    check(TITLE, OUT / "canal.wav")
    check("Ebisubashi", ROOT / "street/canal.wav")

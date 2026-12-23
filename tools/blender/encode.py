"""Encode a complete frame range and check every decoded video frame."""

import argparse
import itertools
import subprocess
import tempfile
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / "progress"
WORK = ROOT / "flight"
RATE = 24
WIDTH, HEIGHT = 160, 90


def gst(*pipeline):
    subprocess.run(["gst-launch-1.0", "-q", *pipeline], check=True)


def encode(frames, movie, audio, count, start=1, rate=RATE, *, vorbis=False, preview=False):
    webm = movie.suffix == ".webm"
    h264 = [
        "x264enc",
        "speed-preset=slow",
        "pass=qual",
        "quantizer=15",
        "bitrate=50000",
        "threads=6",
        f"key-int-max={rate * 2}",
        "!",
        "h264parse",
    ]
    vp9 = [
        "vp9enc",
        "end-usage=cq",
        "cq-level=17",
        "target-bitrate=31000000",
        "deadline=1000000",
        "cpu-used=4",
        "threads=6",
        "tile-columns=2",
        "row-mt=true",
        f"keyframe-max-dist={rate * 2}",
    ]
    if preview:
        # At preview sizes libvpx may retain the last several frames in
        # its lookahead buffer. Disable the queue and check every exposure.
        vp9 = [
            "vp9enc",
            "threads=4",
            "cpu-used=4",
            "deadline=1000000",
            "row-mt=true",
            "tile-columns=2",
            "lag-in-frames=0",
            "auto-alt-ref=false",
            f"keyframe-max-dist={rate * 2}",
            "target-bitrate=5500000",
            "end-usage=cq",
            "cq-level=19",
        ]
    muxer = ["webmmux"] if webm else ["mp4mux", "faststart=true"]
    pipeline = [
        "multifilesrc",
        f"location={frames}/%04d.png",
        f"index={start}",
        f"start-index={start}",
        f"stop-index={start + count - 1}",
        f"caps=image/png,framerate=(fraction){rate}/1",
        "!",
        "pngdec",
        "!",
        "videoconvert",
        "!",
        "video/x-raw,format=I420,colorimetry=bt709",
        "!",
        *(vp9 if webm else h264),
        "!",
        "queue",
        "!",
        "mux.",
    ]
    if audio:
        codec = (
            ["opusenc", "bitrate=192000"] if webm else ["voaacenc", "bitrate=192000", "!", "aacparse"]
        )
        if webm and vorbis:
            codec = ["audioconvert", "!", "vorbisenc", "quality=0.7"]
        pipeline += [
            "filesrc",
            f"location={audio}",
            "!",
            "wavparse",
            "!",
            *codec,
            "!",
            "queue",
            "max-size-buffers=0",
            "max-size-bytes=0",
            "max-size-time=0",
            "!",
            "mux.",
        ]
    gst(*pipeline, *muxer, "name=mux", "!", "filesink", f"location={movie}")


def verify(movie, count, folder):
    webm = movie.suffix == ".webm"
    decoder = ["vp9dec"] if webm else ["h264parse", "!", "avdec_h264"]
    # Decode all frames, including the last reorder group. Test a downsampled
    # RGB copy for black frames and repeats, and report the largest motion.
    pixels = folder / "decoded.rgb"
    gst(
        "filesrc",
        f"location={movie}",
        "!",
        "matroskademux" if webm else "qtdemux",
        "name=demux",
        "demux.video_0",
        "!",
        *decoder,
        "!",
        "videoscale",
        "!",
        "videoconvert",
        "!",
        f"video/x-raw,width={WIDTH},height={HEIGHT},format=RGB",
        "!",
        "filesink",
        f"location={pixels}",
    )
    size = WIDTH * HEIGHT * 3
    if pixels.stat().st_size != count * size:
        raise ValueError(f"Expected {count} frames, got {pixels.stat().st_size / size}")
    deltas = []
    with pixels.open("rb") as src:
        for i, (a, b) in enumerate(itertools.pairwise(iter(lambda: src.read(size), b"")), 2):
            if max(a) < 32 or max(b) < 32 or a == b:
                raise ValueError(f"Black or repeated frame near {i}")
            deltas.append((sum(abs(x - y) for x, y in zip(a, b)) / size, i))
    print(f"Verified {count} frames. Smallest and largest mean pixel changes, with frame numbers")
    print(min(deltas), max(deltas))
    subprocess.run(["gst-discoverer-1.0", str(movie)], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--frames", type=Path)
    parser.add_argument("--count", type=int)
    parser.add_argument("--rain", action="store_true", help="Encode the three post-rain shots")
    parser.add_argument("--crossing", action="store_true", help="Encode Crossing")
    parser.add_argument("--street", action="store_true", help="Encode the six-second Ebisubashi shot")
    parser.add_argument(
        "--take", type=int, choices=[1, 2, 3], help="Encode an individual After the Rain take"
    )
    parser.add_argument("--silent", action="store_true")
    parser.add_argument("--webm", action="store_true")
    parser.add_argument(
        "--silent-copy", action="store_true", help="Also save the video track of the stereo MP4"
    )
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    if args.silent_copy and (args.silent or args.webm):
        parser.error("Use --silent-copy with a stereo MP4.")
    rain = args.rain or args.take is not None
    if sum((args.street, args.crossing, rain)) > 1:
        parser.error("Choose a single film")
    rate = 30 if args.street or args.crossing else RATE
    work = ROOT / "rain" if rain else WORK
    title = "After-the-Rain" if rain else "Dotonbori-Night-Flight"
    start = 1
    total = 288 if rain else 480
    if args.crossing:
        work, title, total = ROOT / "crossing", "Crossing", 180
    if args.street:
        work, title, total = ROOT / "street", "One-More", 180
    if args.take:
        title = ["01-Wake", "02-Ebisubashi", "03-Ebisu-Tower"][args.take - 1]
        total = 96
        start = 1 + (args.take - 1) * total
    if args.count is None:
        args.count = total
    if not 2 <= args.count <= total:
        parser.error(f"Choose a count between 2 and {total}.")
    if args.frames is None:
        args.frames = work / "finished"
    for i in range(start, start + args.count):
        image = args.frames / f"{i:04d}.png"
        if not image.is_file():
            parser.error(f"Missing {image}")
    ext = ".webm" if args.webm else ".mp4"
    name = title + ("-Silent" if args.silent else "") + ext
    output = args.output or (
        (work if rain or args.street or args.crossing else ROOT) / name
        if args.count == total
        else work / f"test-{args.count}{ext}"
    )
    with tempfile.TemporaryDirectory(dir=work) as tmp:
        folder = Path(tmp)
        movie = folder / name
        audio = None
        if not args.silent:
            audio = folder / "track.wav"
            with wave.open(str(work / "canal.wav"), "rb") as src, wave.open(str(audio), "wb") as dst:
                dst.setparams(src.getparams())
                needed = src.getframerate() * args.count // rate
                offset = src.getframerate() * (start - 1) // rate
                src.setpos(offset)
                if src.getnframes() < offset + needed:
                    raise ValueError("The audio is shorter than the video")
                pcm = src.readframes(needed)
                if args.take:
                    from array import array

                    # Suppress clicks when an individual clip is played alone.
                    signal = array("h", pcm)
                    ramp = src.getframerate() // 8
                    for n in range(ramp):
                        for ch in range(2):
                            idx = n * 2 + ch
                            signal[idx] = int(signal[idx] * n / ramp)
                            signal[-1 - idx] = int(signal[-1 - idx] * n / ramp)
                    pcm = signal.tobytes()
                dst.writeframes(pcm)
        encode(args.frames, movie, audio, args.count, start, rate)
        verify(movie, args.count, folder)
        if args.silent_copy:
            silent = folder / "silent.mp4"
            gst(
                "filesrc",
                f"location={movie}",
                "!",
                "qtdemux",
                "name=d",
                "d.video_0",
                "!",
                "h264parse",
                "!",
                "mp4mux",
                "faststart=true",
                "!",
                "filesink",
                f"location={silent}",
            )
            verify(silent, args.count, folder)
            silent.replace(output.with_stem(output.stem + "-Silent"))
        movie.replace(output)
        print(f"Saved {output} ({output.stat().st_size / 1e6:.2f} MB)")


if __name__ == "__main__":
    main()

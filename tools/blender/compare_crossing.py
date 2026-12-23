"""Side by side, with both renders on the same frame and a common time base."""

import argparse
import subprocess
import tempfile
from pathlib import Path

import cv2 as cv
import numpy as np
from encode import ROOT, verify


def compare(count, final=False):
    out = ROOT / "crossing"
    name = "Crowd-comparison.webm" if count == 180 else f"First-{count}.webm"
    start = 0
    source = "crossing"
    if final:
        from cinema_edit import OUT, offsets

        start = next(i for angle, i, _ in offsets() if angle == "Stage")
        out = OUT
        source = OUT.name
        name = "Compare.webm" if count == 180 else f"Compare-{count}.webm"
    cv.setNumThreads(1)
    sheet = np.full((608, 1920, 3), (21, 17, 16), np.uint8)
    for index, title in enumerate(["ORIGINAL", "FINAL" if final else "REVISED CROWD"]):
        x = 22 + 960 * index
        cv.putText(
            sheet,
            "0" + str(index + 1),
            (x, 41),
            cv.FONT_HERSHEY_DUPLEX,
            0.61,
            (118, 181, 245),
            1,
            cv.LINE_AA,
        )
        cv.putText(
            sheet, title, (x + 57, 41), cv.FONT_HERSHEY_DUPLEX, 0.61, (227, 241, 247), 1, cv.LINE_AA
        )
    with tempfile.TemporaryDirectory(dir=out) as tmp:
        path = Path(tmp) / name
        with subprocess.Popen(
            [
                "gst-launch-1.0",
                "-q",
                "fdsrc",
                "fd=0",
                "!",
                "rawvideoparse",
                "format=bgr",
                "width=1920",
                "height=608",
                "framerate=30/1",
                "!",
                "videoconvert",
                "!",
                "video/x-raw,format=I420,colorimetry=bt709",
                "!",
                "vp9enc",
                "threads=3",
                "cpu-used=5",
                "row-mt=true",
                "tile-columns=2",
                "deadline=1000000",
                "end-usage=cq",
                "cq-level=19",
                "target-bitrate=15000000",
                "!",
                "webmmux",
                "!",
                "filesink",
                f"location={path}",
            ],
            stdin=subprocess.PIPE,
        ) as encoder:
            for j in range(1, count + 1):
                for i, folder in enumerate(["street", source]):
                    image = cv.imread(str(ROOT / folder / "finished" / f"{j + i * start:04d}.png"))
                    if image is None:
                        raise FileNotFoundError((folder, j))
                    sheet[62:602, 960 * i : 960 * i + 960] = cv.resize(
                        image, (960, 540), interpolation=cv.INTER_AREA
                    )
                sheet[:58, -220:] = (21, 17, 16)
                cv.putText(
                    sheet,
                    f"{j:03d}  /  {count:03d}",
                    (1773, 41),
                    cv.FONT_HERSHEY_SIMPLEX,
                    0.56,
                    (161, 164, 171),
                    1,
                    cv.LINE_AA,
                )
                sheet[62:602, 959:961] = (21, 17, 16)
                sheet[602:605, : round(1920 * j / count)] = (118, 181, 245)
                encoder.stdin.write(sheet.tobytes())
            encoder.stdin.close()
            if encoder.wait():
                raise RuntimeError("Encode failed")
        verify(path, count, Path(tmp))
        path.replace(out / name)
    print(out / name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=180)
    parser.add_argument("--final", action="store_true")
    opts = parser.parse_args()
    compare(opts.count, opts.final)

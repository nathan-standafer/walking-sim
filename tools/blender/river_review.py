"""Make an offline player with frame-based jump points for the preview cut."""

from html import escape
from pathlib import Path

import cv2 as cv
import numpy as np
from river_path import FPS, OUT, edit

thumbs = OUT / "previews"
thumbs.mkdir(exist_ok=True)
rows = []
samples = []


def write(p, im):
    if not cv.imwrite(str(p), im, [cv.IMWRITE_JPEG_QUALITY, 95]):
        raise OSError(p)


for j, (take, frame) in enumerate(edit()):
    pick = frame + round(
        take.count
        * {
            "Gleam": 0.72,
            "Quay": 0.27,
            "Rain": 0.09,
            "Bridge": 0.34,
            "Tower": 0.6,
            "Span": 0.429,
            "Turn": 0.83,
            "Cabins": 0.39,
            "Compass": 0.33,
            "Farewell": 0.54,
        }.get(take.key, 0.49)
    )
    path = OUT / "finished" / f"{pick:04d}.png"
    a = cv.imread(str(path))
    if a is None:
        raise FileNotFoundError(path)
    if take.key == "Wake":
        write(thumbs / "poster.jpg", a)
    im = cv.resize(a, (384, 216), interpolation=cv.INTER_AREA)
    samples.append(im)
    write(thumbs / f"{take.key}.jpg", im)
    t = (frame - 1) // FPS
    rows.append(
        f'<button data-t="{t}"><img alt="" src="previews/{take.key}.jpg"><span><time>{t // 60}:{t % 60:02d}</time>{escape(take.label)}</span></button>'
    )
preview = np.vstack(
    [
        np.hstack([samples[k] for k in triplet])
        for triplet in ((0, 1, 2), (5, 6, 7), (9, 11, 13), (14, 15, 16))
    ]
)
write(thumbs / "sequence.jpg", preview)
template = Path(__file__).with_name("river.html").read_text()
(OUT / "Review.html").write_text(template.replace("<!--shots-->", "\n".join(rows)))

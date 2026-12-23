"""Write an offline chapter player and a compact six-frame reference sheet."""

from pathlib import Path

import cv2 as cv
import numpy as np
from cinema_edit import OUT

dst = OUT / "previews"
dst.mkdir(exist_ok=True, parents=True)


def still(name, image):
    assert cv.imwrite(str(dst / name), image, [cv.IMWRITE_JPEG_QUALITY, 95])


samples = []
for i, num in enumerate((71, 135, 246, 394, 530, 657)):
    frame = OUT / "finished" / f"{num:04d}.png"
    a = cv.imread(str(frame))
    if a is None:
        raise FileNotFoundError(frame)
    if i == 2:
        still("cover.jpg", a)
    small = cv.resize(a, (640, 360), interpolation=cv.INTER_AREA)
    samples.append(small)
    still(f"scene-{i}.jpg", small)
still("contact.jpg", np.vstack([np.hstack(samples[j : j + 2]) for j in (0, 2, 4)]))
page = Path(__file__).with_name("cinema.html").read_text()
if not (OUT / "stills/Ebisubashi-4K.png").is_file():
    page = page.replace('<a href="stills/Ebisubashi-4K.png" id="still">4K still</a>', '')
(OUT / "Review.html").write_text(page)

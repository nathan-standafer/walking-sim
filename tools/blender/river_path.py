"""River Lights. Each take shares the original city clock, in frames at 24 fps."""

from dataclasses import dataclass
from pathlib import Path

FPS = 24
ROOT = Path(__file__).resolve().parents[2] / "progress"
OUT = ROOT / "river"


@dataclass(frozen=True)
class Take:
    key: str
    label: str
    seconds: int
    first: int
    controls: tuple = ()
    source: str = ""

    @property
    def count(self):
        return self.seconds * FPS

    def pose(self, frame):
        t = (frame - self.first) / (self.count - 1)
        v = 1 - t
        return tuple(
            sum(a * b for a, b in zip(axis, (v**3, 3 * v * v * t, 3 * v * t * t, t**3)))
            for axis in zip(*self.controls)
        )


# X, down-canal Y, altitude in metres, heading clockwise from +Y, tilt,
# lens in mm, camera roll in degrees. Cubic controls extend through the cut.
SHOTS = [
    Take(
        "Gleam",
        "First light on the water",
        9,
        4,
        (
            (-3.9, -86, 0.78, 13, -18, 32, -0.2),
            (-5.6, -72, 0.88, 3, 1, 26, -0.75),
            (-5.8, -61, 1.79, 6, 4, 24, 0.67),
            (-4.2, -49.8, 2.33, 12, 4, 24, 0.3),
        ),
    ),
    Take("Wake", "Tombori River Cruise", 5, 1, source="cinema"),
    Take(
        "Quay",
        "Restaurant windows",
        7,
        7,
        (
            (3.44, -29.9, 3.1, 53, 5.6, 26, -0.26),
            (5.7, -23.5, 3.82, 75, 8.5, 25, -1.1),
            (5.38, -17.64, 6.0, 71, 12.67, 24, 0.36),
            (2.72, -11.87, 8.6, 50, 11.15, 22, 0.83),
        ),
    ),
    Take("Glico", "The neon wall", 5, 60, source="flight"),
    Take("Rain", "Granite after rain", 3, 121, source="cinema"),
    Take("Bridge", "Ebisubashi", 5, 196, source="cinema"),
    Take(
        "Span",
        "Beneath Ebisubashi",
        8,
        81,
        (
            (-5.3, -22, 1.66, 17, 6, 22, 0.3),
            (-3.6, -10, 0.43, 4, -4, 19, -0.8),
            (-2.0, 6, 1.34, 3, -1, 18, 0.56),
            (0.3, 18, 2.04, -12, 11, 20, 0.7),
        ),
    ),
    Take(
        "Lanterns",
        "The lantern walk",
        8,
        38,
        (
            (-2.64, 13.6, 2.13, -39, 6.7, 27, 0.6),
            (-5.22, 20.5, 3.72, -78, 9.63, 25, 0.29),
            (-4.61, 29.9, 4.68, -67, 9.27, 23, -1.07),
            (-1.97, 39.1, 5.32, -37, 10, 20, -0.4),
        ),
    ),
    Take("Tower", "Ebisu Tower", 5, 571, source="cinema"),
    Take(
        "Cabins",
        "The gondolas",
        8,
        41,
        (
            (1.78, 35.9, 15.77, -54, 18.9, 24, 0.87),
            (-2.18, 39.15, 20, -67, 15.7, 24, 1.44),
            (-5.13, 40.65, 23.79, -74, 12.8, 20, 0.32),
            (-3.75, 47.42, 28.46, -111, 12.39, 19, -0.84),
        ),
    ),
    Take(
        "Terraces",
        "Above the arcades",
        9,
        68,
        (
            (-5.6, 53.8, 21.53, 43, -23, 22, 0.64),
            (-4.91, 65, 17.62, 61, -21.33, 23, -0.89),
            (-1.11, 78, 10.68, 38, -13, 24, -0.49),
            (1.87, 88.52, 6.3, 8, -4.7, 22, 0.63),
        ),
    ),
    Take(
        "Turn",
        "The eastern bend",
        8,
        56,
        (
            (4.14, 85.3, 5.8, -48, -0.26, 23, 0.15),
            (3.2, 98.23, 8.45, -67, -5.4, 22, 1.7),
            (-1.09, 103.12, 12.45, -157, -9.2, 22, 2.06),
            (-4.51, 92.4, 11.36, -175, -3.64, 23, 0.17),
        ),
    ),
    Take(
        "Promenade",
        "Back along the opposite bank",
        8,
        23,
        (
            (-2.8, 86, 5.23, -158, -4.17, 28, 0.48),
            (-0.1, 75.2, 2.18, -139, 7.2, 26, -0.9),
            (4.1, 62.9, 1.51, -128, 8.81, 23, -1.2),
            (4.26, 49.7, 2.73, -156, 4.25, 21, 0.3),
        ),
    ),
    Take(
        "Return",
        "City in the current",
        9,
        93,
        (
            (4.91, 47.2, 3.12, -201, 10.63, 23, 0.18),
            (4.55, 34.51, 2.53, -214, 4.64, 24, 0.74),
            (2.6, 26.3, 1.14, -186, -4.12, 28, -0.43),
            (-1.72, 16.1, 1.89, -167, 6.1, 24, -0.49),
        ),
    ),
    Take(
        "Compass",
        "The bridge from above",
        7,
        1,
        (
            (2.81, 21.11, 14.2, 173, -27, 21, -0.26),
            (4.17, 10.6, 22.1, 188, -63, 22, -1.62),
            (1.1, -1.1, 24.5, 209, -75.88, 23, 0.43),
            (-3.71, -11.37, 20.18, 224, -41, 22, 0.86),
        ),
    ),
    Take(
        "Ribbon",
        "Reflected city",
        8,
        78,
        (
            (-3.43, -14.92, 10.99, 213, 1.45, 22, -0.47),
            (-4.52, -27.2, 8.53, 228, 5.39, 21, 1.13),
            (-3.1, -39.51, 5.46, 213, 1.7, 23, 0.36),
            (-0.93, -52.73, 2.76, 189, -3.23, 25, -0.68),
        ),
    ),
    Take(
        "Farewell",
        "Last reflections",
        8,
        78,
        (
            (-4.2, -46.0, 5.88, 20, 4.82, 27, -0.43),
            (-1.84, -50.86, 4.4, 16, 1.8, 27, -0.18),
            (-0.84, -56.83, 2.38, 9.83, -0.42, 28, 0.22),
            (-0.15, -64.02, 0.87, 5.1, -6.97, 29, 0),
        ),
    ),
]


def edit():
    cursor = 1
    for take in SHOTS:
        yield take, cursor
        cursor += take.count


TOTAL = sum(t.count for t in SHOTS)
assert TOTAL == 120 * FPS

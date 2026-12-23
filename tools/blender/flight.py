"""One continuous flight, in metres. Negative sim Z points towards the wheel."""

# Seconds, X, altitude, longitudinal position, heading, tilt, focal length, bank.
curve = [
    (0, -3.53, 2.16, 67, 12, 2, 20.4, -0.32),
    (2, -4.54, 3.81, 54.4, 17, 6.16, 19.4, -0.81),
    (3.65, -4.88, 7.15, 43.9, 36.8, 14.62, 17.3, -1.35),
    (5.31, -4.79, 11.37, 33.41, 61.1, 13.92, 16.94, 0.49),
    (6.13, -4.03, 13.1, 28.15, 55.81, 9.22, 17.02, 1.38),
    (7.76, -1.84, 15.85, 17.82, 19.7, -15.36, 18.43, 2.21),
    (9.21, 0.137, 16.43, 8.68, -0.8, -36.12, 19.29, 0.94),
    (10.52, 1.148, 15.49, 0.12, -4.25, -29.9, 20.46, 0.21),
    (12.5, 1.68, 10.832, -12.73, -6.14, -10.51, 21.96, 0.29),
    (14.45, 2.542, 6.38, -25.75, -11.53, 1.13, 21.12, 0.84),
    (16.36, 3.734, 10.984, -37.833, -37.373, 17.7, 18.24, 1.844),
    (18.57, 4.68, 19.49, -49.31, -76.87, 25.47, 17.82, 1.38),
    (20, 4.24, 24.28, -54.49, -94.13, 18.05, 17.617, 0.31),
]


def value(t):
    """Cubic Hermite interpolation with tangents from the neighbouring shots."""
    if not 0 <= t <= curve[-1][0]:
        raise ValueError("Time is outside the flight")
    i = next(j for j, row in enumerate(curve[1:]) if row[0] >= t)
    a, b = curve[i : i + 2]
    p = curve[max(i - 1, 0)]
    q = curve[min(len(curve) - 1, i + 2)]
    dt = b[0] - a[0]
    u = (t - a[0]) / dt

    def sample(k):
        m = (b[k] - p[k]) * dt / (b[0] - p[0])
        n = (q[k] - a[k]) * dt / (q[0] - a[0])
        return a[k] + (b[k] - a[k]) * u * u * (3 - 2 * u) + u * (1 - u) * ((1 - u) * m - u * n)

    return [sample(k) for k in range(1, 8)]


def animate(aim, scene):
    scene.frame_end = 480
    for f in range(scene.frame_end + 1):
        aim(f / 24, *value(f / 24))
    for f, title in [
        (1, "Waterline"),
        (118, "Glico"),
        (230, "Ebisubashi"),
        (344, "Lanterns"),
        (439, "Ebisu Tower"),
    ]:
        scene.timeline_markers.new(title, frame=f)


if __name__ == "__main__":
    import json
    import sys

    # The comparison uses the same optical centre and sensor as the Blender shot.
    print(json.dumps([value((int(f) - 1) / 24) for f in sys.argv[1:]]))

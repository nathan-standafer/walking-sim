"""Read the motion vectors used to animate pedestrians, in performer space.

Source: CMU Graphics Lab via Bruce Hahne's 2010 MotionBuilder BVH conversion.
"""

import itertools
import re
import zipfile
from functools import lru_cache
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2] / "progress" / "crossing"
CAPTURES = ROOT / "mocap"


def rotate_y(a):
    c, s = np.cos(a), np.sin(a)
    return np.array(((c, 0, s), (0, 1, 0), (-s, 0, c)))


@lru_cache(None)
def read(clip):
    with zipfile.ZipFile(CAPTURES / (clip + ".zip")) as z:
        src = z.read(clip + ".bvh").decode("ascii")
    header, motion = src.split("MOTION")
    statement = re.compile(r"(?:ROOT|JOINT) (\w+)|OFFSET ([-\d\. ]+)|([{}])|End Site|CHANNELS [^\n]+")
    parents = []
    offsets = {}
    order = []
    for m in statement.finditer(header):
        joint, off, brace = m.groups()
        if joint or m[0] == "End Site":
            name = joint or None
        elif brace == "{":
            if name:
                order.append((name, parents[-1] if parents else None))
            parents.append(name)
        elif brace == "}":
            parents.pop()
        elif off:
            offsets[parents[-1]] = np.fromstring(off, sep=" ")
        elif m[0].startswith("CHANNELS"):
            assert m[0].strip().endswith("Zrotation Yrotation Xrotation")
    info = motion.strip().splitlines()
    rate = round(1 / float(info[1].split()[-1]))
    # The first sample in the MotionBuilder distribution is a T-pose.
    rows = np.loadtxt(info[3:])[:: rate // 30]
    poses = {}
    rot = {}
    for i, (k, parent) in enumerate(order):
        z, y, x = np.deg2rad(rows[:, 3 + i * 3 : 6 + i * 3]).T
        a, b, c = np.cos([z, y, x])
        d, e, f = np.sin([z, y, x])
        R = np.array(
            [
                [a * b, a * e * f - d * c, a * e * c + d * f],
                [d * b, d * e * f + a * c, d * e * c - a * f],
                [-e, b * f, b * c],
            ]
        ).transpose(2, 0, 1)
        if parent:
            rot[k] = rot[parent] @ R
            poses[k] = poses[parent] + rot[parent] @ offsets[k]
        else:
            rot[k] = R
            poses[k] = rows[:, :3]
    leg = sum(np.linalg.norm(offsets[k]) for k in ("LeftLeg", "LeftFoot"))
    return {k: v * (0.778 / leg) for k, v in poses.items()}


def heading(p):
    side = p["LeftArm"] - p["RightArm"]
    return np.unwrap(np.arctan2(-side[:, 2], side[:, 0]))


if __name__ == "__main__":
    for file in sorted(CAPTURES.glob("*.zip")):
        p = read(file.stem)
        h = p["Hips"]
        v = np.diff(h, axis=0) * 30
        print(
            file.stem,
            len(h),
            "travel",
            np.round(h[-1] - h[0], 1),
            "speed",
            np.round(np.linalg.norm(v, axis=1).mean(), 2),
            "yaw",
            np.rad2deg(heading(p)[::60]).round().astype(int)[:14],
        )


def cycle(p):
    """Find two matching gait phases with similar velocities and stride."""
    h = p["Hips"]
    x = np.concatenate(
        [
            p[k] - h
            for k in ("LeftFoot", "RightFoot", "LeftLeg", "RightLeg", "LeftHand", "RightHand", "Spine1")
        ],
        axis=1,
    )
    v = np.gradient(x, axis=0)

    def error(i, j):
        return np.square(x[i] - x[j]).sum() + 6 * np.square(v[i] - v[j]).sum() - 0.000027 * (j - i)

    return min(
        ((i, j) for i in range(3, len(x) - 30) for j in range(i + 29, len(x) - 3)),
        key=lambda ab: error(*ab),
    )


def sample(pose, ix):
    lo = np.minimum(ix.astype(int), len(pose) - 2)
    return pose[lo] + (pose[lo + 1] - pose[lo]) * (ix - lo)[:, None]


@lru_cache(None)
def prepare(clip, walking):
    p = read(clip)
    if walking:
        i, j = cycle(p)
        distance = p["Hips"][j] - p["Hips"][i]
        yaw = np.arctan2(distance[0], distance[2])
        stride = np.linalg.norm(distance[[0, 2]])
    else:
        i, j = 0, len(p["Hips"]) - 1
        yaw = np.mean(heading(p))
        stride = 0
    mat = rotate_y(-yaw)
    q = {k: (v[i : j + 1] - p["Hips"][i]) @ mat.T for k, v in p.items()}
    if walking:
        for a in q.values():
            a[:, 2] -= np.linspace(0, stride, len(a))
            # Preserve the variations between steps, with a short blend at the join.
            u = np.clip(np.linspace(1, 0, len(a)) * 7, 0, 1)
            a -= (a[-1] - a[0]) * (1 - u * u * (3 - 2 * u))[:, None]
    return q, stride


def take(clip, frames, walk=False, speed=1, phase=0):
    q, stride = prepare(clip, walk)
    end = len(q["Hips"]) - 1
    ix = phase + frames * speed
    ix = ix % end if walk else end - abs(ix % (end * 2) - end)
    return {k: sample(v, ix) for k, v in q.items()}, stride * speed * 30 / end


def footwork(clip, frames, phase, speed, stride):
    """Measure mid-stance instants in the capture and plant the retargeted shoes.

    Keep the timing, step width, weight transfer and heel/toe timing of each
    walk. Solve in ground coordinates so scaling the leg length or cadence
    cannot make a planted foot travel when the hips move forward.
    """
    clock = np.arange(-90, frames[-1] + 91)
    q, rate = take(clip, clock, True, speed, phase)
    anchors = []
    for k, key in enumerate(("Right", "Left")):
        foot = q[key + "Foot"]
        z = foot[:, 2] - np.median(foot[:, 2])
        for idx in np.where((z[:-1] > 0) & (z[1:] <= 0))[0]:
            mid = clock[idx] + z[idx] / (z[idx] - z[idx + 1])
            lateral = foot[idx, 0] - np.median(foot[:, 0])
            anchors.append((mid, k, lateral))
    anchors.sort()
    assert all(a[1] != b[1] for a, b in itertools.pairwise(anchors)), clip
    travel = rate * stride / 30
    results = []

    def fade(u):
        v = np.clip(u, 0, 1)
        return v * v * (3 - 2 * v)

    for leg in [0, 1]:
        # Double support on either side of each transfer. The swinging leg
        # has to come forward in the time between toe-off and heel strike.
        anchors_leg = []
        for i in range(1, len(anchors) - 1):
            t, b, x = anchors[i]
            if b == leg:
                anchors_leg.append(
                    (t, x, 0.56 * anchors[i - 1][0] + 0.44 * t, 0.56 * anchors[i + 1][0] + 0.44 * t)
                )
        arr = np.array(anchors_leg)
        idx = np.searchsorted(arr[:, 2], frames, side="right") - 1
        start, dx, landing, lift = arr[idx].T
        nextstep, nextdx, nextland, _ = arr[idx + 1].T
        assert np.min(idx) >= 0 and np.all(nextland > lift)
        u = np.clip((frames - lift) / (nextland - lift), 0, 1)
        swing = fade(u)
        pitch = -0.136 * (1 - fade((frames - landing) / (start - landing) * 1.8))
        pitch += 0.453 * fade((frames - start) / (lift - start) * 1.87 - 0.87)
        pitch -= 0.589 * fade((u - 0.1) / 0.81)
        z = (start + (nextstep - start) * swing - frames) * travel
        # Roll the ankle about the planted heel or the tip of the shoe.
        z += 0.089 * np.sin(pitch) + 0.122 * (1 - np.cos(pitch)) * np.sign(pitch)
        y = np.sin(np.pi * u) ** 2 * (0.049 + 0.017 * np.cos(np.pi * u))
        x = (dx + (nextdx - dx) * swing) * 0.57 + (0.017 if leg else -0.017) * np.sin(np.pi * u) ** 2
        results.append((x, z, y, pitch))
    return results

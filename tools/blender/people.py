"""Transfer the shader-skinned crowd to native, animated Blender geometry."""

from collections import defaultdict
from math import cos, sin

import numpy as np


def add_crowd(b, vessel, pods):
    d = b.D
    cast = d["actors"]
    hz = d["hz"]
    data = b.raw(d["poses"], 244)
    walkers = [j for j, a in enumerate(cast) if a["track"]]
    walk = data[len(cast) :].reshape(-1, len(walkers), 244)
    walk = np.concatenate((data[walkers][None, ...], walk), axis=0)
    # Cull the interior of the shopping arcades well outside the camera route.
    present = {
        j: k
        for k, j in enumerate(walkers)
        if np.min(abs(walk[:, k, 0])) < 22 and np.min(abs(walk[:, k, 2])) < 99
    }
    figures = {m["id"]: m for m in d["meshes"] if "LOD" in m["id"]}
    bodies = defaultdict(list)
    for j, a in enumerate(cast):
        if a["track"] and j not in present:
            continue
        if not a["track"] and not a.get("aboard") and (abs(data[j, 0]) > 24 or abs(data[j, 2]) > 107):
            continue
        group = (
            f"Cabin {a['gondola']:02d}"
            if "gondola" in a
            else "Passengers"
            if a.get("aboard")
            else "Pedestrians"
            if a["track"]
            else "Diners"
            if a["inside"]
            else "At the rail"
        )
        bodies[group].append(j)

    def colors(c):
        return (np.array([(c >> 16) & 255, (c >> 8) & 255, c & 255], dtype="f") / 255) ** 1.7

    cache = {}
    for label, ids in bodies.items():
        parts = []
        fs = []
        uvs = []
        cs = []
        mats = []
        slots = []
        count = 0
        for j in ids:
            a = cast[j]
            name = a["name"]
            lod = 1 if label in ("Passengers", "At the rail") else 2
            model = name + " LOD " + str(lod)
            if model not in cache:
                m = figures[model]
                p, f, _, uv = b.shape(m)
                indices = b.raw(m["skinIndex"], 4).astype("i")
                weights = b.raw(m["skinWeight"], 4)
                # Homogeneous bind positions weighted once, by active joint.
                h = np.column_stack([p, np.ones(len(p), "f")])
                influences = []
                for joint in range(15):
                    w = np.sum(weights * (indices == joint), axis=1)
                    rows = np.nonzero(w > 0)[0]
                    if len(rows):
                        influences.append((joint, rows, h[rows] * w[rows, None]))
                # glTF albedo images are uploaded with flipY disabled.
                cache[model] = (p, f, np.column_stack([uv[:, 0], 1 - uv[:, 1]]), influences)
            p, f, uv, influences = cache[model]
            factor = np.array([a["width"], a["scale"], a["scale"]], dtype="f")
            parts.append((j, count, len(p), influences, factor))
            fs.append(f + count)
            count += len(p)
            uvs.append(uv)
            key = "cast/" + name
            if key not in mats:
                mats.append(key)
            slots.append(np.full(len(f), mats.index(key), dtype="i"))
            y = p[:, 1]
            tint = np.where((y[:, None] > 0.824), colors(a["coat"]), colors(a["pants"]))
            tint = 0.169 + 1.81 * tint
            tint[(y > 1.43) | ((y < 0.966) & (abs(p[:, 0]) > 0.165))] = 1
            cs.append(tint)

        def evaluate(sample, count=count, parts=parts, label=label):
            pos = np.zeros((count, 3), dtype="f")
            for j, off, size, influences, scale in parts:
                row = walk[sample, present[j]] if label == "Pedestrians" else data[j]
                joints = row[4:].reshape(15, 4, 4)
                out = pos[off : off + size]
                for joint, rows, bind in influences:
                    out[rows] += bind @ joints[joint, :, :3]
                yaw = row[3]
                c = cos(yaw)
                s = sin(yaw)
                out[:] = (out * scale) @ np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]], dtype="f") + row[
                    :3
                ]
            return pos

        geo = b.make_mesh(
            label,
            evaluate(0),
            np.vstack(fs),
            np.vstack(cs),
            np.vstack(uvs),
            mats,
            np.hstack(slots),
            True,
        )
        o = b.obj(label, geo, "07   People")
        if label == "Passengers":
            o.parent = vessel
        if label.startswith("Cabin"):
            o.parent = pods[int(label[6:])]
        if label == "Pedestrians":
            basis = o.shape_key_add(name="Base walk", from_mix=False)
            keys = geo.shape_keys
            keys.use_relative = False
            basis.interpolation = "KEY_LINEAR"
            for i in range(1, 1 + min(hz * 21, len(walk) - 1)):
                k = o.shape_key_add(name=f"Walk {i:03d}", from_mix=False)
                k.interpolation = "KEY_LINEAR"
                k.data.foreach_set("co", np.ascontiguousarray(b.xyz(evaluate(i))).ravel())
            b.key(keys, "eval_time", 0.0, 0)
            b.key(keys, "eval_time", k.frame, i / hz)
        if len(ids) > 2:
            print("Crowd:", label, len(ids), count, flush=True)

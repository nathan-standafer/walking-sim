"""Props in bind space, with the same keyed rigid transforms as their carriers."""

import itertools
from functools import lru_cache
from math import cos, sin

import bpy
import details as kit
import numpy as np
from rain_water import solid, tube


@lru_cache(None)
def finishes():
    return (
        solid("Waxed cotton", (0.014, 0.02, 0.026), 0.49, 0.015),
        solid("Binding", (0.008, 0.009, 0.014), 0.47, 0.006),
        solid("Leather tab", (0.22, 0.069, 0.019), 0.45, 0.02),
        solid("Kraft paper", (0.263, 0.144, 0.078), 0.65, 0.012),
        solid("Paper • ink", (0.218, 0.042, 0.023), 0.59, 0.01),
        solid("Camera • black", (0.016, 0.018, 0.02), 0.26, 0.33),
        kit.glow("Viewfinder • cool", (0.21, 0.44, 0.86)),
        kit.glow("Viewfinder • warm", (1.1, 0.51, 0.19)),
    )


def pad(c, n, center, size, m, r, parent):
    o = kit.box(c, n, center, size, m, parent)
    bevel = o.modifiers.new("Rounded edges", "BEVEL")
    bevel.width = r
    bevel.segments = 4
    for p in o.data.polygons:
        p.use_smooth = True
    o.modifiers.new("Normals", "WEIGHTED_NORMAL")
    return o


def equip(c, person, prop, j):
    if not prop:
        return None
    canvas, trim, leather, paper, ink, phone, blue, bright = finishes()
    anchor = kit.add(c, "Carry • " + prop, None, (0, 0, 0), person)
    if prop == "sling":
        # A small cross-body sling follows the shoulder movement.
        mid = (0.014, 0.024, 0.032)
        m = solid("Graphite", mid, 0.388, 0.05)
        pad(
            c, "Sling", (0.009, 1.187, -0.19), (0.308, 0.198, 0.097), m, 0.049, anchor
        ).rotation_euler.z = -0.37
        pad(
            c, "Sling pocket", (0.013, 1.179, -0.234), (0.228, 0.064, 0.012), trim, 0.006, anchor
        ).rotation_euler.z = -0.37
        pts = [
            (0.16, 1.151, -0.17),
            (0.157, 1.135, -0.054),
            (0.137, 1.172, 0.07),
            (0.115, 1.239, 0.119),
            (-0.1, 1.396, 0.079),
            (-0.127, 1.462, 0.0),
            (-0.122, 1.476, -0.076),
            (-0.117, 1.41, -0.133),
            (-0.081, 1.24, -0.176),
        ]
        for a, b in itertools.pairwise(pts):
            tube(c, "Canvas webbing", a, b, 0.018, trim, anchor, 9)
        pad(c, "Zip", (0.093, 1.148, -0.244), (0.011, 0.031, 0.006), leather, 0.003, anchor)
        for offset in [-0.062, 0.056]:
            pad(
                c,
                "Edge piping",
                (0.012, 1.18 + offset, -0.231),
                (0.183, 0.004, 0.004),
                trim,
                0.002,
                anchor,
            ).rotation_euler.z = -0.37
    elif prop == "pack":
        pad(c, "Day pack", (0, 1.20, -0.192), (0.341, 0.462, 0.211), canvas, 0.086, anchor)
        pad(c, "Front pocket", (0, 1.138, -0.279), (0.274, 0.196, 0.102), trim, 0.046, anchor)
        pad(c, "Leather patch", (0, 1.334, -0.297), (0.061, 0.039, 0.006), leather, 0.002, anchor)
        for sign in (-1, 1):
            pts = [
                (0.094, 1.36, -0.167),
                (0.116, 1.456, -0.109),
                (0.12, 1.48, -0.052),
                (0.121, 1.456, 0.002),
                (0.134, 1.39, 0.072),
                (0.142, 1.292, 0.114),
                (0.153, 1.17, 0.105),
                (0.161, 1.08, 0.04),
                (0.145, 1.03, -0.145),
            ]
            for a, b in itertools.pairwise(pts):
                tube(c, "Strap", (sign * a[0], *a[1:]), (sign * b[0], *b[1:]), 0.016, trim, anchor, 8)
    elif prop == "tote":
        pad(
            c,
            "Shopping bag",
            (0, -0.26, 0),
            (0.144, 0.31, 0.314),
            paper if j != 12 else ink,
            0.008,
            anchor,
        )
        pad(c, "Fold", (0, -0.111, 0), (0.13, 0.015, 0.293), trim, 0.006, anchor)
        for i in [-1, 1]:
            for h in [-1, 1]:
                tube(c, "Cord", (0.051 * i, -0.11, 0.109 * h), (0, 0, 0.02 * h), 0.008, paper, anchor, 7)
            pad(
                c,
                "Stamp",
                (0.072 * i, -0.237, 0),
                (0.002, 0.06, 0.062),
                ink if j != 12 else paper,
                0.001,
                anchor,
            )
    else:
        pad(c, "Camera body", (0, 0.014, 0), (0.076, 0.154, 0.013), phone, 0.006, anchor)
        pad(c, "Glass", (0, 0.014, -0.007), (0.07, 0.138, 0.002), blue, 0.001, anchor)
        kit.box(c, "Menu", (0, -0.035, -0.0085), (0.066, 0.018, 0.002), bright, anchor)
        kit.dot(c, "Display spill", (0, 0.03, -0.038), (0.415, 0.648, 1), 0.31, 0.08, anchor)
    return prop, anchor, j


def attach(objects, matrices, joints, time, frame):
    if not objects:
        return
    prop, anchor, j, *grip = objects
    if prop in ("pack", "sling"):
        anchor.matrix_basis = matrices[1]
    else:
        n = 14 if prop == "tote" else 8
        anchor.location = matrices[n] @ grip[0]
        if n == 14:
            anchor.location.x += 0.009
            anchor.rotation_euler = (
                0.11 * sin(time * 5.62 + j),
                0.189 + 0.081 * sin(4.62 * time + j),
                0.012,
            )
        else:
            anchor.location.x += 0.021
            anchor.rotation_euler = (
                0.098 + 0.036 * sin(time * 2 + j),
                -0.064,
                -0.173 + 0.092 * sin(1.21 * time + j),
            )
    for k in ("location", "rotation_euler"):
        anchor.keyframe_insert(data_path=k, frame=frame)


def clothing(drivers):
    colors = {
        213: (0.44, 0.295, 0.303),
        214: (0.158, 0.135, 0.096),
        209: (0.199, 0.24, 0.28),
        0: (0.168, 0.207, 0.195),
        1: (0.46, 0.46, 0.5),
        2: (0.46, 0.57, 0.7),
        12: (0.53, 0.26, 0.19),
        18: (0.192, 0.287, 0.416),
        19: (0.875, 0.651, 0.46),
        26: (0.13, 0.18, 0.185),
        104: (0.29, 0.451, 0.38),
        106: (0.54, 0.466, 0.406),
        107: (0.318, 0.34, 0.3),
        110: (0.223, 0.246, 0.312),
        115: (0.167, 0.18, 0.207),
        116: (0.855, 0.44, 0.39),
        117: (0.558, 0.52, 0.435),
        119: (0.31, 0.316, 0.48),
        120: (0.817, 0.567, 0.451),
    }
    for j, r in drivers.items():
        body = next(o for o in r.children if "pedestrian" in o.name)
        v = body.data.vertices
        a = np.empty((len(v), 3), "f")
        v.foreach_get("co", a.ravel())
        layer = body.data.color_attributes["Tint"].data
        rgba = np.empty((len(v), 4), "f")
        layer.foreach_get("color", rgba.ravel())
        x, y, z = a.T
        if j in colors:
            # Fade the coat dye at cuffs, collars and the folds of the hem.
            collar = np.where((abs(x) > 0.085) | (z < -0.074), 1.504, 1.473)
            hem = np.where(abs(x) > 0.206, 0.842, 0.787)
            amt = np.clip((y - hem) / 0.049, 0, 1) * np.clip((collar - y) / 0.04, 0, 1)
            sheen = 1 + 0.041 * np.sin(66 * y + 4 * z) * np.sin(51 * x + 8 * y)
            if j in (26, 214):
                # Avoid a false pale band on the original button-down.
                rgba[(y > 0.736) & (y < 1.48), :3] = colors[j]
            rgba[:, :3] = rgba[:, :3] * (1 - amt[:, None]) + np.array(colors[j]) * (amt * sheen)[:, None]
        rgba[y > 1.42, :3] *= [0.788, 0.753, 0.736]
        rgba[(y < 0.15), :3] *= 0.495
        layer.foreach_set("color", rgba.ravel())
    for mat in bpy.data.materials:
        if mat.name.startswith("cast/"):
            bs = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
            for k, val in [
                ("Roughness", 0.562),
                ("Sheen Weight", 0.036),
                ("Emission Strength", 0.012),
                ("Metallic", 0.0),
                ("Specular IOR Level", 0.194),
            ]:
                bs.inputs[k].default_value = val


def frames(c, person, name):
    # Glasses follow the head bone. Fit the bridge to the scan's nose.
    anchor = kit.add(c, "Reading glasses", None, (0, 0, 0), person)
    m = finishes()[1]
    x, y, z = (-0.008, 1.617, 0.109) if name == "student" else (0.003, 1.612, 0.125)
    for sign in (-1, 1):
        points = [
            (
                x + sign * (0.039 + 0.031 * cos(i * 0.392699)),
                y + 0.019 * sin(i * 0.392699),
                z - 0.006 * cos(i * 0.392699),
            )
            for i in range(17)
        ]
        for a, b in itertools.pairwise(points):
            tube(c, "Rim", a, b, 0.0029, m, anchor, 6)
        tube(c, "Temple", points[0], (x + sign * 0.089, y + 0.003, 0.004), 0.0036, m, anchor, 6)
    tube(
        c,
        "Bridge",
        (x - 0.012, y + 0.005, z + 0.004),
        (x + 0.012, y + 0.005, z + 0.004),
        0.0036,
        m,
        anchor,
        6,
    )
    return anchor

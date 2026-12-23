"""Release the fused sleeves in one of the original static street scans."""

import bpy
import numpy as np
from lighting import base
from rain_cast import BONES, Library


def ramp(x, a, b):
    t = ((x - a) / (b - a)).clip(0, 1)
    return t * t * (3 - 2 * t)


def tailor():
    body = bpy.data.objects["student • pedestrian 26"]
    p, uv, triangles, ids, influence, _ = Library().figure("student")
    old = body.data
    colour = np.empty((len(p), 4), "f")
    old.color_attributes["Tint"].data.foreach_get("color", colour.ravel())
    # Separate corners only below the deltoid. Keep UV islands intact.
    x, y, z = p[triangles].mean(1).T
    outside = abs(x + 0.009) > (0.182 - 0.022 * ramp(y, 1.06, 1.285))
    sleeve = outside & (abs(z) < 0.122) & (y > 0.677) & (y < 1.32)
    corners = np.stack((triangles.ravel(), np.repeat(sleeve, 3)), axis=1)
    split, indices = np.unique(corners, axis=0, return_inverse=True)
    faces = indices.reshape(-1, 3).astype("i")
    src, arm = split.T
    pos = p[src].copy()
    x, y, z = pos.T
    # Close the inner sleeve and the side panel independently. Find boundary
    # edges in welded space so UV cuts don't produce additional holes.
    _, weld = np.unique(p.round(5), axis=0, return_inverse=True)
    edge = np.concatenate([faces[:, [a, (a + 1) % 3]] for a in range(3)])
    key = np.sort(weld.ravel()[src[edge]], axis=1)
    _, groups = np.unique(key, axis=0, return_inverse=True)
    groups = groups.ravel()
    n = np.bincount(groups)
    ins = np.bincount(groups, arm[edge[:, 0]])
    seam = edge[((ins > 0) & (ins < n))[groups]]
    # Close each cut with inset edges at successive heights. The two sides
    # share a line of interior stitches down the centre of the hidden panel.
    extra, stitches, patch = [], {}, []
    for a, b in seam:
        ends = []
        for i in (a, b):
            side = np.sign(x[i] + 0.009)
            step = round(float(y[i]) / 0.02)
            k = (side, arm[i], step)
            if k not in stitches:
                stitches[k] = len(src) + len(extra)
                extra.append(i)
            ends.append(stitches[k])
        patch.append([b, a, ends[0]])
        if ends[1] != ends[0]:
            patch.append([b, *ends])
    anchors = pos[extra].copy()
    anchors[:, 0] = -0.009 + np.sign(anchors[:, 0] + 0.009) * np.where(arm[extra], 0.201, 0.156)
    anchors[:, 2] = 0.006
    pos = np.concatenate([pos, anchors])
    src = np.r_[src, src[extra]]
    arm = np.r_[arm, arm[extra]]
    x, y, z = pos.T
    pos[:, 0] += 0.014 * arm * np.sign(x + 0.009) * (1 - ramp(y, 1.0, 1.29))
    # Weight the seam back to the chest as the shoulder is approached.
    weights = np.zeros((len(p), len(BONES)))
    np.add.at(weights, (np.arange(len(p))[:, None], ids), influence / 255.0)
    weights = weights[src]
    target = np.zeros_like(weights)
    target[:, 1] = ramp(y, 0.859, 1.12)
    target[:, 0] = 1 - target[:, 1]
    for side, start in [(-1, 6), (1, 12)]:
        sel = (arm == 1) & ((x + 0.009) * side > 0)
        target[sel] = 0
        target[sel, start] = ramp(y[sel], 1.021, 1.166)
        target[sel, start + 2] = 1 - ramp(y[sel], 0.878, 0.934)
        target[sel, start + 1] = 1 - target[sel, start] - target[sel, start + 2]
    blend = (1 - ramp(y, 1.197, 1.32)) * np.where(arm, 1, ramp(y, 0.686, 0.752))
    weights += (target - weights) * blend[:, None]
    geo = bpy.data.meshes.new("Indigo • separated cuffs and side seams")
    geo.from_pydata(pos.tolist(), [], faces.tolist() + patch)
    geo.polygons.foreach_set("use_smooth", np.ones(len(geo.polygons), "?"))
    geo.materials.append(old.materials[0])
    panel, g = base("Indigo • inside seam")
    bs = g.node("BsdfPrincipled", 0, **{"Base Color": (0.081, 0.131, 0.188, 1), "Roughness": 0.72})
    g.node("OutputMaterial", 1, Surface=bs.outputs[0])
    geo.materials.append(panel)
    geo.polygons.foreach_set(
        "material_index", np.r_[np.zeros(len(faces), "i"), np.ones(len(patch), "i")]
    )
    mapping = geo.uv_layers.new(name="UVMap")
    coords = np.zeros((len(geo.loops), 2), "f")
    coords[: triangles.size] = uv[triangles.ravel()]
    mapping.uv.foreach_set("vector", coords.ravel())
    layer = geo.color_attributes.new(name="Tint", type="FLOAT_COLOR", domain="POINT")
    layer.data.foreach_set("color", colour[src].ravel())
    geo.update()
    body.data = geo
    body.vertex_groups.clear()
    for k, part in enumerate(BONES):
        vg = body.vertex_groups.new(name=part)
        w = np.rint(weights[:, k] * 255).astype(int)
        for level in np.unique(w[w > 0]):
            vg.add(np.flatnonzero(w == level).tolist(), level / 255, "REPLACE")
    print("Tailored", len(seam), "edges", len(patch), "interior faces")

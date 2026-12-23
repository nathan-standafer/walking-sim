"""Measure motion and ground contact directly from the two Alembic performances."""

import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import street_people as people

bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.render.fps = 30
c = people.kit.folder("Performances")
people.bruce(c)
people.aliyah(c)
meshes = [o for o in c.objects if o.type == "MESH"]
solo = next(o for o in meshes if o.name.startswith("rp_aliyah"))


def world(ob, graph):
    evaluated = ob.evaluated_get(graph)
    verts = evaluated.data.vertices
    xyz = np.empty((len(verts), 3), dtype="f")
    verts.foreach_get("co", xyz.ravel())
    m = np.array(evaluated.matrix_world, dtype="f")
    return xyz @ m[:3, :3].T + m[:3, 3] - np.array(people.ORIGIN, dtype="f")


def sample(verts):
    z = verts[:, 2]
    low = verts[z < 0.18]
    along = low @ np.asarray(people.ACROSS, dtype="f")
    left = low[along < np.median(along)]
    right = low[along >= np.median(along)]
    soles = [np.quantile(a[:, 2], 0.01) for a in (left, right)]
    return [np.quantile(z, 0.002), np.quantile(z, 0.995), np.mean(z), *soles]


samples = []
for f in range(1, 181):
    s.frame_set(f)
    graph = bpy.context.evaluated_depsgraph_get()
    a = world(solo, graph)
    b = np.concatenate([world(o, graph) for o in meshes if o != solo])
    samples.append([sample(a), sample(b)])
result = np.asarray(samples)
np.save(people.WORK / "motion.npy", result)
for j in range(2):
    print("Sole clearance and height in metres", np.quantile(result[:, j, :2], [0, 0.5, 1], axis=0))

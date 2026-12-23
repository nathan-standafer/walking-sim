"""Scene adapters for the original Alembic performances and the FBX camera operator."""

import math
import os
from pathlib import Path

import bpy
import details as kit
from lighting import base
from mathutils import Matrix, Vector
from rain_water import solid

S = bpy.context.scene
D = bpy.data
WORK = Path(__file__).resolve().parents[2] / "progress" / "street"
CAST = WORK / "cast"
ORIGIN = Vector((-1.95, -3.35, 5.723))
ANGLE = math.radians(34)
ACROSS = Vector((math.cos(ANGLE), math.sin(ANGLE), 0))
TOWARD = Vector((ACROSS.y, -ACROSS.x, 0))
UP = Vector((0, 0, 1))


def place(x, y, z=0):
    return ORIGIN + ACROSS * x + TOWARD * y + UP * z


def maps(name, diffuse, normal=None, rough=0.54, cloth=0.12):
    mat, g = base(name)
    tex = g.node("TexImage", -3)
    tex.image = D.images.load(str(diffuse), check_existing=True)
    bs = g.node("BsdfPrincipled", 1)
    for key, value in [
        ("Base Color", tex.outputs[0]),
        ("Roughness", rough),
        ("Specular IOR Level", 0.28),
        ("Sheen Weight", cloth),
        ("Sheen Roughness", 0.52),
    ]:
        g.link(bs, key, value)
    if normal:
        bump = g.node("TexImage", -3)
        bump.image = D.images.load(str(normal), check_existing=True)
        bump.image.colorspace_settings.name = "Non-Color"
        n = g.node("NormalMap", 0, Color=bump.outputs[0], Strength=0.63)
        g.link(bs, "Normal", n.outputs[0])
    g.output(bs.outputs[0])
    return mat


def alembic(c, path, origin, rotation, scale, start, tempo):
    before = set(D.objects)
    bpy.ops.wm.alembic_import(filepath=str(path), set_frame_range=False, as_background_job=False)
    group = kit.add(c, path.stem, None, origin)
    group.rotation_euler.z = rotation
    group.scale = (scale,) * 3
    objects = list(set(D.objects) - before - {group})
    for o in objects:
        if not o.parent:
            o.parent = group
        for old in list(o.users_collection):
            old.objects.unlink(o)
        c.objects.link(o)
        if o.type != "MESH":
            continue
        for mod in o.modifiers:
            if mod.type == "MESH_SEQUENCE_CACHE":
                cache = mod.cache_file
                cache.override_frame = True
                cache.driver_add("frame").driver.expression = f"{start:.6f} + (frame-1)*{tempo:.8f}"
    return [ob for ob in objects if ob.type == "MESH"]


def bruce(c):
    seq = next(CAST.glob("*Bruce*Complete.abc"))
    obs = alembic(c, seq, place(-0.85, 1.04, 0.01), ANGLE + math.pi + 0.1, 0.01, 139, 1)
    # Two spins dip below the scan's floor. Move the entire performance,
    # including the separate glasses, by the measured sole depth in mm.
    root = obs[0]
    while root.parent:
        root = root.parent
    for first, offsets in [(46, [0, 1, 5, 10, 27, 50, 63, 63, 45, 14, 0]), (148, [0, 1, 26, 26, 2, 0])]:
        for frame, mm in enumerate(offsets, first):
            root.delta_location.z = mm / 1000
            root.keyframe_insert(data_path="delta_location", index=2, frame=frame)

    def filename(x):
        return next(CAST.glob("*Bruce*" + x))

    mats = [
        maps(
            "Hood • " + s, filename(s + "_D_*.jpg"), filename(normal) if normal else None, rough, fabric
        )
        for s, normal, rough, fabric in [
            ("Cap", "Cap_N_4K.png", 0.48, 0.12),
            ("Eyes1", "Body_N_2K.png", 0.43, 0.0),
            ("Garment1", None, 0.54, 0.12),
            ("Garment2", None, 0.54, 0.14),
            ("Shoes1", None, 0.38, 0.02),
        ]
    ]
    for ob in obs:
        if "Glasses" in ob.name:
            ob.data.materials.append(solid("Shades", (0.012, 0.018, 0.021), 0.079, 0.52))
        else:
            assert len(ob.material_slots) == len(mats)
            for i, m in enumerate(mats):
                ob.data.materials[i] = m


def pack(c, stage):
    # Small nylon day pack modelled in the operator's bind pose.
    carrier = kit.add(c, "Day trip", None, (0, 0, 0), stage)
    shell = solid("Midnight • canvas", (0.01, 0.023, 0.031), 0.54, 0.01)
    suede = solid("Suede", (0.169, 0.059, 0.021), 0.63, 0.01)
    piping = solid("Welts", (0.041, 0.071, 0.079), 0.39, 0.14)
    brass = solid("Pull tab", (0.63, 0.39, 0.18), 0.24, 0.84)
    black = solid("Webbing", (0.009, 0.012, 0.019), 0.57, 0.007)

    def pad(name, center, size, material, r):
        ob = kit.box(c, name, center, size, material, carrier)
        bev = ob.modifiers.new("Cushion", "BEVEL")
        bev.width = r
        bev.segments = 6
        for poly in ob.data.polygons:
            poly.use_smooth = True
        ob.modifiers.new("Soft corners", "WEIGHTED_NORMAL")
        return ob

    def seam(points, r, mat):
        curve = D.curves.new("Trim", "CURVE")
        curve.dimensions = "3D"
        curve.bevel_depth = r
        curve.bevel_resolution = 3
        curve.resolution_u = 6
        spline = curve.splines.new("BEZIER")
        spline.bezier_points.add(len(points) - 1)
        for key, pt in zip(spline.bezier_points, points):
            key.co = pt
            key.handle_left_type = "AUTO"
            key.handle_right_type = "AUTO"
        curve.materials.append(mat)
        kit.add(c, "Seam", curve, (0, 0, 0), carrier)

    pad("Rucksack", (0, 0.178, 1.236), (0.31, 0.186, 0.423), shell, 0.088)
    pad("Stash pocket", (0, 0.27, 1.16), (0.245, 0.084, 0.18), shell, 0.038)
    pad("Patch", (0, 0.279, 1.341), (0.064, 0.008, 0.044), suede, 0.004)
    for h in [-1, 1]:
        pad("Lash tab", (h * 0.011, 0.284, 1.341), (0.006, 0.003, 0.019), black, 0.001)
        # Flat woven strap over the shoulder, twisted around the rib cage.
        pts = [
            (0.086, 0.129, 1.40),
            (0.108, 0.101, 1.494),
            (0.118, 0.056, 1.534),
            (0.123, 0.015, 1.547),
            (0.126, -0.053, 1.532),
            (0.134, -0.126, 1.46),
            (0.123, -0.14, 1.315),
            (0.16, -0.075, 1.204),
            (0.158, 0.04, 1.129),
            (0.138, 0.15, 1.1),
        ]
        strip = []
        for i, (x, y, z) in enumerate(pts):
            a = 1.29 * math.exp(-(((i - 7) / 1.3) ** 2))
            for side in [-0.02, 0.02]:
                strip.append((h * (x + math.cos(a) * side), y, z + math.sin(a) * side))
        mesh = D.meshes.new("Padded webbing")
        mesh.from_pydata(strip, [], [(j, j + 1, j + 3, j + 2) for j in range(0, len(strip) - 2, 2)])
        mesh.materials.append(black)
        ob = kit.add(c, "Shoulder strap", mesh, (0, 0, 0), carrier)
        ob.modifiers.new("Rounded strap", "SUBSURF").levels = 2
        ob.modifiers.new("Lining", "SOLIDIFY").thickness = h * 0.011
        pad("Side pocket", (h * 0.151, 0.173, 1.159), (0.046, 0.122, 0.187), piping, 0.019)
    seam(
        [(-0.064, 0.178, 1.418), (-0.043, 0.169, 1.471), (0.041, 0.169, 1.471), (0.065, 0.178, 1.418)],
        0.009,
        black,
    )
    seam(
        [
            (-0.162, 0.19, 1.183),
            (-0.16, 0.19, 1.356),
            (-0.135, 0.19, 1.421),
            (-0.066, 0.19, 1.452),
            (0.066, 0.19, 1.452),
            (0.135, 0.19, 1.421),
            (0.16, 0.19, 1.356),
            (0.162, 0.19, 1.183),
        ],
        0.004,
        piping,
    )
    seam(
        [(-0.123, 0.289, 1.209), (-0.08, 0.312, 1.212), (0.074, 0.312, 1.212), (0.123, 0.289, 1.209)],
        0.004,
        black,
    )
    pad("Zip", (-0.061, 0.319, 1.202), (0.008, 0.007, 0.027), brass, 0.003).rotation_euler.y = 0.183
    pad("Zip", (0.104, 0.193, 1.439), (0.009, 0.027, 0.007), brass, 0.003)
    return carrier


def display(c, phone):
    mat, g = base("Phone • live view")
    feed = WORK / "lens" / "0001.jpg"
    if not os.getenv("PHONE"):
        n = g.node("TexImage", -3)
        n.image = D.images.load(str(feed), check_existing=True)
        n.image.source = "SEQUENCE"
        n.image_user.frame_duration = 180
        n.image_user.frame_start = 1
        n.image_user.use_auto_refresh = True
        g.output(g.node("Emission", 1, Color=n.outputs[0], Strength=2.77).outputs[0])
    else:
        g.output(g.node("Emission", 1, Strength=0).outputs[0])
    mesh = D.meshes.new("Viewfinder")
    mesh.from_pydata(
        [
            (0.037, 0.0067, -0.077),
            (-0.037, 0.0067, -0.077),
            (-0.037, 0.0067, 0.077),
            (0.037, 0.0067, 0.077),
        ],
        [],
        [(0, 1, 2, 3)],
    )
    layer = mesh.uv_layers.new()
    for j, pos in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        layer.data[j].uv = pos
    mesh.materials.append(mat)
    kit.add(c, "OLED", mesh, (0, 0, 0), phone)


def camera_phone(c):
    from rain_water import tube

    body = solid("Phone • titanium", (0.04, 0.047, 0.071), 0.23, 0.63)
    glass = solid("Phone • lens", (0.014, 0.012, 0.027), 0.071, 0.55)
    red = kit.glow("Phone • record", (4, 0.02, 0.04))
    white = kit.glow("Phone • focus", (2.4, 2.4, 2.4))
    phone = kit.box(c, "Handset", (0, 0, 0), (0.081, 0.012, 0.163), body)
    bevel = phone.modifiers.new("Chamfer", "BEVEL")
    bevel.width = 0.005
    bevel.segments = 4
    for x, z in ((0.025, 0.063), (0.004, 0.055), (0.024, 0.042)):
        tube(c, "Lens", (x, -0.006, z), (x, -0.01, z), 0.009, glass, phone, 20)
    # Facing the operator, portrait grip with the record indicator above.
    display(c, phone)
    tube(c, "Record", (0, 0.0068, -0.063), (0, 0.007, -0.063), 0.008, red, phone, 32)
    kit.box(c, "Clock", (0.005, 0.007, 0.07), (0.021, 0.0002, 0.003), white, phone)
    tube(c, "Tally", (-0.015, 0.0068, 0.07), (-0.015, 0.007, 0.07), 0.0027, red, phone, 16)
    for h in (-1, 1):
        for k in (-1, 1):
            kit.box(c, "Guide", (0.015 * h, 0.007, 0.021 * k), (0.006, 0.0002, 0.0008), white, phone)
            kit.box(c, "Guide", (0.018 * h, 0.007, 0.018 * k), (0.0008, 0.0002, 0.006), white, phone)
    return phone


def camera_operator(c):
    """Aim Vivian's FK chain in bind space and attach the handset to her palm."""
    from mathutils import Euler

    sin = math.sin
    cos = math.cos
    old = set(D.objects)
    bpy.ops.import_scene.fbx(filepath=str(next(CAST.glob("*Vivian.fbx"))), use_anim=False)
    imported = set(D.objects) - old
    rig = next(o for o in imported if o.type == "ARMATURE")
    albedo = maps(
        "Camera operator",
        next(CAST.glob("*Vivian_D_8k.jpg")),
        next(CAST.glob("*Vivian_N_8k.png")),
        0.54,
        0.043,
    )
    for ob in imported:
        if ob.type == "MESH":
            ob.data.materials[0] = albedo
        for col in list(ob.users_collection):
            col.objects.unlink(ob)
        c.objects.link(ob)
    phone = camera_phone(c)
    stage = kit.add(c, "Recording", None, place(1.105, -3.47, 0.021))
    stage.rotation_euler.z = ANGLE - 0.35
    stage.scale = (0.923,) * 3
    local = rig.matrix_world.copy()
    rig.parent = stage
    phone.parent = stage
    bag = pack(c, stage)
    pb = rig.pose.bones
    rest = {b.name: local @ b.bone.head_local for b in pb}

    # Use rigid segment transforms and preserve the FBX bind matrices.
    def pose(frame):
        t = (frame - 1) / 30
        wave = sin(1.4 * t)
        pan = 0.067 * sin(1.11 * t - 1.78)
        lift = 0.115 * math.exp(-(((t - 0.02) / 0.53) ** 2))
        transforms = {}

        def set_pose(name, rot, parent=None):
            pivot = rest[name]
            trans = transforms.get(parent, Matrix.Identity(4))
            turn = rot.to_4x4()
            turn.translation = trans @ pivot - turn @ pivot
            transforms[name] = turn
            b = pb[name]
            initial = local @ b.bone.matrix_local
            initial_parent = local @ b.parent.bone.matrix_local if b.parent else local
            base = initial_parent.inverted() @ initial
            actual = trans @ initial_parent
            b.matrix_basis = base.inverted() @ actual.inverted() @ turn @ initial
            b.keyframe_insert(data_path="location", frame=frame)
            b.keyframe_insert(data_path="rotation_quaternion", frame=frame)

        def angle(name, angles, parent=None):
            r = Euler(angles).to_matrix()
            if parent:
                r = r @ transforms[parent].to_3x3()
            set_pose(name, r, parent)

        def point(bone, child, vec, parent, twist=0):
            v = Vector(vec)
            r = (rest[child] - rest[bone]).rotation_difference(v).to_matrix()
            set_pose(bone, Matrix.Rotation(twist, 3, v) @ r, parent)

        angle("Spine1", (-0.047 + 0.011 * wave, 0.047 + 0.017 * wave, 0.5 * pan))
        angle("Neck", (0.03, -0.04, 0.068 + 0.43 * pan), "Spine1")
        angle(
            "Head", (0.11 + lift * 0.6 + 0.02 * sin(t * 2.73), 0.015 * sin(t), 0.04 * sin(2 * t)), "Neck"
        )
        point("R_UpperArm", "R_Forearm", (-0.069, -0.277, -0.116 - lift), "Spine1")
        point(
            "R_Forearm",
            "R_Hand",
            (0.092 + 0.047 * pan, -0.197, 0.175 - 0.23 * lift + 0.01 * wave),
            "R_UpperArm",
            0.31,
        )
        point("R_Hand", "R_Middle1", (0.005, -0.034, 0.084), "R_Forearm", 1.55)
        palm = transforms["R_Hand"] @ rest["R_Middle1"]
        phone.location = palm + Vector((0.037, -0.002, 0.023))
        phone.rotation_euler = (0.08 + 0.044 * wave, 0.014 * cos(4.4 * t), 0.046 + pan)
        bag.matrix_basis = transforms["Spine1"]
        for path in ["location", "rotation_euler"]:
            bag.keyframe_insert(data_path=path, frame=frame)
            phone.keyframe_insert(data_path=path, frame=frame)
        for finger in ("Middle", "Index", "Ring", "Pinky"):
            stem = "R_" + finger
            point(stem + "1", stem + "2", (0.023, -0.014, 0.006), "R_Hand")
            point(stem + "2", stem + "3", (0.017, 0.003, 0.006), stem + "1")
            point(stem + "3", stem + "Nub", (0.007, 0.008, 0.004), stem + "2")
        point("L_UpperArm", "L_Forearm", (0.18, -0.076, -1), "Spine1")
        point("L_Forearm", "L_Hand", (-0.54, -0.75, -0.54), "L_UpperArm")

    for f in range(1, 182, 3):
        pose(f)
    S.frame_set(1)
    return phone


def aliyah(c):
    # A unique captured topology, UV layout and diffuse map at each 30 Hz exposure.
    start = 309
    (ob,) = alembic(
        c, next(CAST.glob("rp_*.abc")), place(0.57, 0.17, 0.008), ANGLE + math.pi - 0.19, 0.01, start, 1
    )
    m = maps("Plaid • 4D", next((CAST / "tex_2k").glob("*.0001.jpg")), rough=0.54, cloth=0.041)
    n = next(n for n in m.node_tree.nodes if n.type == "TEX_IMAGE")
    n.image.source = "SEQUENCE"
    n.image_user.frame_duration = 1112
    n.image_user.frame_start = 2 - start
    n.image_user.frame_offset = 0
    n.image_user.use_auto_refresh = True
    ob.data.materials.append(m)
    # Different topology each exposure. Never interpolate unmatched vertices.
    ob.cycles.use_motion_blur = False
    for m in ob.modifiers:
        if m.type == "MESH_SEQUENCE_CACHE":
            m.use_vertex_interpolation = False

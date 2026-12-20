"""Prepare the three freely offered figures in Blender for private local real-time use.
Pass a folder containing the original Juliette, Camilo and Vivian archives after --.
"""
import bpy, sys, io, tempfile
from pathlib import Path
from zipfile import ZipFile
BASE = Path(__file__).resolve().parents[1]
OUTPUT = BASE / "public" / "models"
SOURCE = Path(sys.argv[sys.argv.index('--')+1])
bpy.ops.wm.read_factory_settings(use_empty=True)
def unpack(archive, dst):
    with ZipFile(archive) as z:
        for path in z.namelist():
            name=Path(path).name
            if name.lower().endswith(('objmtl.zip','tex.zip','_fbx.zip')):
                unpack(io.BytesIO(z.read(path)),dst)
            if name.endswith(('50k.obj','30k.obj','Vivian.fbx','D_2k.jpg','D_8k.jpg')):
                (dst/name).write_bytes(z.read(path))
from mathutils import Matrix, Vector


def pose(arm):
    # Use the supplied rig. Target directions are in Blender world space.
    for side,sg in [('L_',1),('R_',-1)]:
        for part, child, aim in [
            ('UpperArm','Forearm',(sg*.22, -.07, -1)),
            ('Forearm','Hand',(-sg*.54, -.71, -.51)),
        ]:
            bones=arm.pose.bones
            joint=bones[side+part]
            pivot=arm.matrix_world@joint.head
            vector=arm.matrix_world@bones[side+child].head-pivot
            turn=vector.rotation_difference(Vector(aim)).to_matrix().to_4x4()
            transform=Matrix.Translation(pivot)
            joint.matrix=arm.matrix_world.inverted() @ transform @ turn @ transform.inverted() @ arm.matrix_world @ joint.matrix
            bpy.context.view_layer.update()

def prepare(name,folder):
    f=next(p for p in SOURCE.glob('*'+name+'*.zip'))
    unpack(f,folder)
    if name=='Vivian':
        bpy.ops.import_scene.fbx(filepath=str(next(folder.glob('*.fbx'))),use_anim=False)
        arm=next(o for o in bpy.context.selected_objects if o.type=='ARMATURE')
        pose(arm)
    else:
        bpy.ops.wm.obj_import(filepath=str(next(folder.glob('*.obj'))),forward_axis='NEGATIVE_Z',up_axis='Y')
    imported=list(bpy.context.selected_objects)
    models=[o for o in imported if o.type=='MESH']
    bpy.context.view_layer.objects.active=models[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    for ob in imported:
        if ob.type=='ARMATURE': bpy.data.objects.remove(ob,do_unlink=True)
    if len(models)>1: bpy.ops.object.join()
    ob=bpy.context.view_layer.objects.active
    ob.name=name
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    bpy.context.view_layer.update()
    print('Size:',name,list(ob.dimensions))
    factor={'Juliette':1.60,'Camilo':1.89,'Vivian':1.71}[name]/ob.dimensions.z
    v=[p.co for p in ob.data.vertices]
    center=Vector([(min(p[i] for p in v)+max(p[i] for p in v))/2 for i in [0,1]]+[min(p.z for p in v)])
    ob.data.transform(Matrix.Scale(factor,4)@Matrix.Translation(-center))
    # The clear corneal shell uses a different material from the iris.
    shells=[p.index for p in ob.data.polygons if ob.material_slots and ob.material_slots[p.material_index].name=='eye1']
    for poly in ob.data.polygons:
        poly.material_index=0
        poly.use_smooth=True
    ob.data.materials.clear()
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    ob.data.materials.append(mat)
    if shells:
        glass=bpy.data.materials.new('Cornea')
        glass.diffuse_color=(.8,.8,.8,.02)
        ob.data.materials.append(glass)
        for i in shells:
            ob.data.polygons[i].material_index=1
    tree=mat.node_tree
    tex=tree.nodes.new('ShaderNodeTexImage')
    base=sorted(folder.glob('*D_*k.jpg'))[0]
    im=bpy.data.images.load(str(base))
    if im.size[0]>2048:
        im.scale(2048,2048)
        im.filepath_raw=str(folder/'albedo.jpg')
        im.file_format='JPEG'
        im.save()
    tex.image=im
    tree.links.new(tex.outputs['Color'],tree.nodes['Principled BSDF'].inputs['Base Color'])
    bpy.ops.object.select_all(action='DESELECT')
with tempfile.TemporaryDirectory() as td:
    for who in ['Juliette','Camilo','Vivian']:
        path=Path(td)/who
        path.mkdir()
        prepare(who,path)
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT/'visitors.glb'),export_image_format='JPEG',
        export_yup=True,export_animations=False,export_copyright='3DPEOPLE | Local game use only')

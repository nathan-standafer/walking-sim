"""Build articulated, textured LODs from Mint CC0 figures in Blender.

blender -b -t 4 --factory-startup --python-exit-code 1 --python tools/crowd.py -- /path/to/glbs
The input files are listed in people.tsv. Source front is +Z, up is +Y.
The output GLB stores rest joints and normalized four-weight skins. All LODs
of a figure share one skeleton and the original embedded albedo JPEG.
"""
from pathlib import Path
import bpy, sys, struct, json, math, hashlib
import numpy as np

BASE = Path(__file__).resolve().parents[1]
source = Path(sys.argv[sys.argv.index('--')+1])
bpy.ops.wm.read_factory_settings(use_empty=True)
G = dict(asset=dict(version='2.0',generator='Dotonbori crowd builder / Blender',copyright='Mint CC0 1.0, see tools/people.tsv'),
         scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[],textures=[],images=[],materials=[],skins=[])
data=bytearray()
def push(key,value):
    G[key].append(value)
    return len(G[key])-1
def buffer(b):
    data.extend(bytes((-len(data))%4))
    index=push('bufferViews',dict(buffer=0,byteOffset=len(data),byteLength=len(b)))
    data.extend(b)
    return index
def accessor(a,typ,code=5126,**kw):
    dtype={5126:'<f4',5123:'<u2',5121:'u1'}[code]
    return push('accessors',dict(bufferView=buffer(np.array(a,dtype=dtype).tobytes()),type=typ,componentType=code,count=len(a),**kw))
def smooth(a,b,x):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)

def read(path):
    raw=path.read_bytes()
    n=struct.unpack_from('I',raw,12)[0]
    src=json.loads(raw[20:20+n])
    def view(i):
        v=src['bufferViews'][i]
        start=28+n+v.get('byteOffset',0)
        return raw[start:start+v['byteLength']]
    def get(i,c):
        a=src['accessors'][i]
        dtype={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]
        return np.frombuffer(view(a['bufferView']),dtype,count=a['count']*c,offset=a.get('byteOffset',0)).reshape(-1,c)
    p=src['meshes'][0]['primitives'][0]
    at=p['attributes']
    im=src['images'][src['textures'][src['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]
    return get(at['POSITION'],3).copy(),get(at['TEXCOORD_0'],2),get(p['indices'],1).reshape(-1,3),view(im['bufferView'])

def simplify(v,t,faces,ratio):
    # Weld seams in 3-space for reduction. Retain a separate UV per face corner.
    mesh=bpy.data.meshes.new('source')
    merged,rev=np.unique(np.round(v,5),axis=0,return_inverse=True)
    mesh.from_pydata(merged.tolist(),[],rev.reshape(-1)[faces].tolist())
    mesh.update()
    uv=mesh.uv_layers.new()
    uv.data.foreach_set('uv',t[faces].astype('f').ravel())
    ob=bpy.data.objects.new('source',mesh)
    bpy.context.collection.objects.link(ob)
    md=ob.modifiers.new('reduction','DECIMATE')
    md.ratio=ratio
    md.use_collapse_triangulate=True
    ctx=bpy.context.evaluated_depsgraph_get()
    m=ob.evaluated_get(ctx).data
    m.calc_loop_triangles()
    coords=np.empty((len(m.vertices),3),'f')
    normal=np.empty_like(coords)
    m.vertices.foreach_get('co',coords.ravel())
    m.vertices.foreach_get('normal',normal.ravel())
    uv=np.empty((len(m.loops),2),'f')
    m.uv_layers.active.data.foreach_get('uv',uv.ravel())
    ids=np.empty(len(m.loops),'i')
    m.loops.foreach_get('vertex_index',ids)
    triangles=np.empty((len(m.loop_triangles),3),'i')
    m.loop_triangles.foreach_get('loops',triangles.ravel())
    _,first,indices=np.unique(np.column_stack([ids,np.round(uv,6)]),axis=0,return_index=True,return_inverse=True)
    result=coords[ids[first]],normal[ids[first]],uv[first],indices.reshape(-1)[triangles]
    bpy.data.objects.remove(ob,do_unlink=True)
    bpy.data.meshes.remove(mesh)
    return result

def joints(name,offset):
    # Skeleton in the normalized 1.76 metre bind pose. Infer the neutral
    # ground plane and ankle set-back separately on each source figure.
    neck=1.34 if name in ('chef','ladle') else 1.473
    out=[('pelvis',-1,(0,.877,0)),('torso',0,(0,1.004,0)),('head',1,(0,neck,.019))]
    for s,suffix in [(-1,'.R'),(1,'.L')]:
        i=len(out)
        out.extend([('thigh'+suffix,0,(.098*s,.872,0)),('shin'+suffix,i,(.106*s,.474,.005)),
             ('ankle'+suffix,i+1,(.111*s,.095,offset)),
             ('arm'+suffix,1,(.192*s,1.401,-.01)),('elbow'+suffix,i+3,(.242*s,1.094,.003)),
             ('wrist'+suffix,i+4,(.252*s,.904,.036))])
    return out

def separate_case(pos,norm,uv,faces):
    # The inner panel and trousers were welded together in the scan.
    # Duplicate their shared seam and close both openings with inward caps.
    centre=pos[faces].mean(axis=1)
    x,y,z=centre.T
    bag=(y>.43)&(y<.837)&((x<-.175)|((x<-.147)&(np.abs(z+.01)>.095)))
    _,weld=np.unique(pos,axis=0,return_inverse=True)
    weld=weld.ravel()
    edges={}
    for side,tri in enumerate((faces[~bag],faces[bag])):
        for i,j,k in tri:
            for a,b in ((i,j),(j,k),(k,i)):
                key=tuple(sorted((weld[a],weld[b])))
                edges.setdefault(key,{})[side]=(a,b)
    seam=[e for e in edges.values() if len(e)==2]
    # Continue the wrist into the sleeve without cutting at the top.
    seam=[e for e in seam if pos[list(e[0]),1].mean()<.807]
    ids=np.unique([v for e in seam for v in e[1]])
    lookup=np.arange(len(pos))
    lookup[ids]=len(pos)+np.arange(len(ids))
    out=faces.copy()
    out[bag]=lookup[out[bag]]
    panel=pos[ids].copy()
    cap=panel.mean(axis=0)
    centres=np.array([cap,cap])
    centres[:,0]=[-.17,-.18]
    # Round the cut on the trouser side to match the thigh, keeping the
    # opposite copy of the seam flat on the inner panel of the case.
    trouser=np.unique([v for e in seam for v in e[0]])
    delta=(pos[trouser,2]+.018)/.11
    pos[trouser,0]=-.095-.076*np.sqrt(np.clip(1-delta**2,.04,1))
    pos[trouser,2]=np.clip(pos[trouser,2],-.123,.09)
    norm=np.vstack([norm,norm[ids],[-1,0,0],[1,0,0]])
    uv=np.vstack([uv,uv[ids],uv[ids[0]],uv[ids[0]]])
    pos=np.vstack([pos,panel,centres])
    lids=[]
    for e in seam:
        a,b=e[0]
        lids.append([b,a,len(pos)-2])
        a,b=e[1]
        lids.append([lookup[b],lookup[a],len(pos)-1])
    grip=np.zeros(len(pos),bool)
    grip[out[bag].ravel()]=True
    grip[-1]=True
    return pos,norm,uv,np.vstack([out,lids]),grip

def weights(name,v,faces,lod,grip):
    x,y,z=v.T
    a=np.abs(x)
    w=np.zeros((len(v),15))
    # Joint blends extend across the cloth on each side of a hinge.
    cutoff={'worker':.184,'commuter':.18,'student':.183,
            'shoulderbag':.20,'jacket':.201,'grandpa':.189,'sushi':.207}.get(name,.194)
    side=a-(.062 if name=='grandpa' else .012 if name=='student' else 0)*(x<0)
    arm=smooth(cutoff-.004,cutoff+.004,side)*smooth(.58,.66,y)*(1-smooth(1.29,1.485,y))
    if name=='commuter':
        # Carry case and handle stay together.
        arm=np.where((x<0)&(y<1.06),smooth(-.173,-.197,x)*smooth(.39,.43,y),arm)
    # Toques and tools must follow the skull and the gripping hand.
    if name=='ladle':
        arm=smooth(.161,.235,-x)*smooth(.82,.99,y)
        arm=np.where((x<-.26)&(y>1.),1,arm)
        arm*=1-smooth(1.15,1.32,y)*(1-smooth(.22,.26,a))
    if name in ('bomber','hood','street','pleats','grandma','coat','parka','barista','chef','sweater'):
        arm*=0
    else:
        # Diffuse along the garment surface across UV seams. Never blend
        # a hand and the leg beside it just because they are close in space.
        _,vi=np.unique(v,axis=0,return_inverse=True)
        vi=vi.ravel()
        i=vi[faces].ravel()
        j=faces[:,[1,2,0]].ravel()
        nb=np.bincount(i,minlength=vi.max()+1).clip(1)
        fixed=(np.abs(side-cutoff)>.053)|(y<.62)|(y>1.27)
        for _ in range([14,5,1][lod]):
            average=(np.bincount(i,weights=arm[j],minlength=len(nb))/nb)[vi]
            arm=np.where(fixed,arm,average)
        arm=smooth(.16,.84,arm)
        if name=='sushi':
            # Below the elbow the tool crosses the centreline. Track each
            # connected sleeve, including its entire prop, as a rigid grip.
            neighbours=[[] for _ in nb]
            for u,vv in zip(i,vi[j]):
                neighbours[u].append(vv)
            allowed=np.zeros(len(nb),bool)
            allowed[vi]=y<1.095
            for sign in (-1,1):
                stack=list(vi[(x*sign>.265)&(y>.82)&(y<.955)])
                found=np.zeros_like(allowed)
                while stack:
                    k=stack.pop()
                    if not allowed[k] or found[k]:continue
                    found[k]=True
                    stack.extend(neighbours[k])
                part=found[vi]
                assert np.max(a[part])>.25 and np.min(y[part])>.35
                arm[part]=1
                if sign<0:right=part
    if grip is not None:
        arm=np.where((x<0)&(y<.815),grip,arm)
    leg=(1-smooth(.72,.965,y))*(1-arm)
    if name in ('coat','parka','pleats','ladle','chef','barista','sushi','grandma'):leg*=0
    head=smooth(1.424,1.532,y)*(1-smooth(.105,.184,a))
    if name in ('chef','ladle'):
        head=smooth(1.294,1.377,y)*(1-smooth(.144,.195,a))
    torso=1-leg-arm
    w[:,2]=head*torso
    w[:,1]=(torso-w[:,2])*np.maximum(smooth(.87,1.12,y),.97*(a>.16)*(y>1.12))
    w[:,0]=torso-w[:,2]-w[:,1]
    for i,side in [(3,x<0),(9,x>=0)]:
        if name=='sushi':side=((x<0)|right) if i==3 else ((x>=0)&~right)
        foot=1-smooth(.08,.164,y)
        thigh=smooth(.383,.554,y)
        upper=smooth(1.01,1.185,y)
        hand=1-smooth(.839,.933,y)
        if name=='commuter':hand=np.where(side&(x<-.185)&(y<.866),1,hand)
        if name=='ladle':
            # One rigid ladle, independently driven by forearm rotation.
            hand=np.zeros_like(hand)
            upper=1-smooth(.208,.275,-x)
        for j,val in enumerate([leg*thigh,leg*(1-foot-thigh),leg*foot,arm*upper,arm*(1-upper-hand),arm*hand]):
            w[:,i+j]=val*side
    ids=np.argsort(-w,axis=1)[:,:4]
    ws=np.take_along_axis(w,ids,axis=1)
    ws=np.rint(ws/ws.sum(axis=1,keepdims=True)*255).astype('i')
    ws[:,0]+=255-ws.sum(axis=1)
    assert np.min(ws)>=0 and np.max(ws)<=255
    return ids,ws

def figure(name,path):
    v,t,faces,albedo=read(path)
    v[:,1]-=v[:,1].min()
    v*=1.76/v[:,1].max()
    hip=v[(v[:,1]>.87)&(v[:,1]<.98)&(abs(v[:,0])<.14)]
    head=v[(v[:,1]>1.51)&(v[:,1]<1.66)]
    v[:,0]-=np.median(head[:,0])
    v[:,2]-=(hip[:,2].max()+hip[:,2].min())*.5
    ankle=v[(v[:,1]>.11)&(v[:,1]<.18)]
    offset=round(float(np.median(ankle[:,2])),4)
    bones=joints(name,offset)
    root=push('nodes',dict(name=name,children=[]))
    G['scenes'][0]['nodes'].append(root)
    js=[]; ib=[]
    for title,parent,origin in bones:
        relative=np.array(origin)-(np.array(bones[parent][2]) if parent>=0 else 0)
        node=push('nodes',dict(name=name+'_'+title,translation=relative.tolist()))
        G['nodes'][js[parent] if parent>=0 else root].setdefault('children',[]).append(node)
        js.append(node)
        inv=np.eye(4);inv[3,:3]=-np.array(origin)
        ib.append(inv.ravel())
    skin=push('skins',dict(joints=js,skeleton=js[0],inverseBindMatrices=accessor(ib,'MAT4')))
    image=push('images',dict(mimeType='image/jpeg',bufferView=buffer(albedo)))
    tex=push('textures',dict(source=image))
    mat=push('materials',dict(name=name,pbrMetallicRoughness=dict(baseColorTexture=dict(index=tex),metallicFactor=0,roughnessFactor=.8)))
    for lod,ratio in enumerate([1.,.20,.039]):
        pos,norm,uv,idx=simplify(v,t,faces,ratio)
        grip=None
        if name=='commuter':
            pos,norm,uv,idx,grip=separate_case(pos,norm,uv,idx)
        ix,w=weights(name,pos,idx,lod,grip)
        assert len(pos)<65535
        at=dict(POSITION=accessor(pos,'VEC3',min=pos.min(axis=0).tolist(),max=pos.max(axis=0).tolist()),
                NORMAL=accessor(norm,'VEC3'),TEXCOORD_0=accessor(np.rint(np.clip(uv,0,1)*65535),'VEC2',5123,normalized=True),
                JOINTS_0=accessor(ix,'VEC4',5121),WEIGHTS_0=accessor(w,'VEC4',5121,normalized=True))
        primitive=dict(attributes=at,indices=accessor(idx.ravel(),'SCALAR',5123),material=mat)
        mesh=push('meshes',dict(name=name+str(lod),primitives=[primitive]))
        node=push('nodes',dict(mesh=mesh,skin=skin,name=name+str(lod),extras=dict(figure=name,lod=lod)))
        G['nodes'][root]['children'].append(node)
    print(name,offset,len(data),flush=True)

for line in (BASE/'tools'/'people.tsv').read_text().splitlines():
    name,slug,digest=line.split()
    path=source/(slug+'.glb')
    assert hashlib.sha256(path.read_bytes()).hexdigest()==digest,slug
    figure(name,path)
data.extend(bytes((-len(data))%4))
G['buffers']=[dict(byteLength=len(data))]
meta=json.dumps(G,separators=(',',':')).encode()
meta+=b' '*((-len(meta))%4)
with (BASE/'public/models/crowd.glb').open('wb') as f:
    f.write(struct.pack('<4sIII4s',b'glTF',2,28+len(meta)+len(data),len(meta),b'JSON'))
    f.write(meta)
    f.write(struct.pack('<I4s',len(data),b'BIN\0'));f.write(data)

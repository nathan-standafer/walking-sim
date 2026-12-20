"""Rebuild the reusable mesh library with npm run models. Design units are metres.
Helpers accept Three coordinates (+y up), then rotate into Blender's Z-up axes.
"""
import bpy, math, os
from mathutils import Vector
from math import sin, cos, pi
root = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public', 'models')
bpy.ops.wm.read_factory_settings(use_empty=True)
verts, faces, colors = [], [], []
def face(points, c):
    faces.append(tuple(range(len(verts),len(verts)+len(points))))
    verts.extend((x,-z,y) for x,y,z in points)
    colors.extend([tuple(v/255 for v in bytes.fromhex(c)) + (1,)] * len(points))
def rings(a,b,col):
    for i in range(len(a)):
        face([a[i-1],a[i],b[i],b[i-1]],col if type(col)==str else col[i%len(col)])
def box(x,y,z,w,h,d,c):
    def corners(Y):
        return [(x+u*w/2,Y,z+v*d/2) for u,v in [(-1,1),(1,1),(1,-1),(-1,-1)]]
    a,b = corners(y-h/2),corners(y+h/2)
    rings(a,b,c)
    face(a[::-1],c);face(b,c)
def tube(a,b,r,c,n=8):
    a,b = Vector(a),Vector(b)
    t = (b-a).normalized()
    u = t.cross(Vector((0,0,1) if abs(t.z)<0.9 else (0,1,0))).normalized()
    v = t.cross(u)
    circle = [(u*cos(i*2*pi/n)+v*sin(i*2*pi/n))*r for i in range(n)]
    lo,hi = [[p+m for m in circle] for p in (a,b)]
    rings(lo,hi,c);face(lo[::-1],c if type(c)==str else c[0]);face(hi,c if type(c)==str else c[0])
def finish(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    layer=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
    for v,c in zip(layer.data,colors):
        v.color_srgb=c
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    verts.clear();faces.clear();colors.clear()
# Ebisubashi's bulging skirt and brushed-metal grille
def edge(x):
    return 5.5+1.35*(1-(x/11.5)**2) if abs(x)<11.5 else 5.5
for sign in (-1,1):
    for j in range(60):
        x = -15+.5*j
        def p(u,h,d=0):
            return (u,h,sign*(edge(u)+d))
        for y1,y2,c,d in [(4.18,4.29,'242849',0),(4.29,4.35,'64669b',.025),(4.35,5.39,'9290af',0),(5.4,5.53,'c8c2d5',.04),(5.53,5.71,'454c6c',0),(5.71,5.88,'8282ac',.01)]:
            face([p(x,y1,d),p(x+.5,y1,d),p(x+.5,y2,d),p(x,y2,d)],c)
        if j%2==0: tube(p(x,4.36,.003),p(x,5.4,.003),.012,'272239',4)
        face([p(x,5.71),p(x+.5,5.71),(x+.5,5.71,0),(x,5.71,0)],'766d79')
        face([p(x,4.18),p(x+.5,4.18),(x+.5,4.18,0),(x,4.18,0)],'151227')
        if 10.5 <= abs(x+.25) <= 13.5: continue
        for y,d,r,c in [(5.37,.05,.023,'accbff'),(5.84,0,.03,'d9c3de'),(6.66,0,.036,'969ac2'),(6.8,0,.065,'a9a2b7'),(6.75,.04,.015,'f9edff')]:
            tube(p(x,y,d),p(x+.5,y,d),r,c)
        for i in range(3):
            u=x+i/6
            def blade(y,w,z):
                return [p(u+a*w,y,b*.034+z) for a,b in [(1,0),(0,1),(-1,0),(0,-1)]]
            a,b,c = blade(5.84,.031,0),blade(6.46,.075,.09),blade(6.74,.049,0)
            rings(a,b,['454265','747292','b3bde4','626085'])
            rings(b,c,['888bac','bac9fa','eeeeff','a9b0dd'])
    for x in [-10,10]:
        box(x,3,sign*4.96,.76,2.5,.8,'262338')
        tube((x,3.42,sign*4.6),(x*.72,4.18,sign*4.6),.155,'39344b')
    for i in range(-6,7):
        box(0,4.08,sign*(i+6)*.46,20,.23,.12,'282538')
finish('Ebisu')
# Rescue buoy with four tape bands, rope and metal brackets
for i in range(64):
    def arc(t,r,depth=0):
        return (depth,cos(t)*r,sin(t)*r)
    t,u=i*pi/32,(i+1)*pi/32
    def section(t):
        return [arc(t,.306+.073*cos(a*pi/6),.078*sin(a*pi/6)) for a in range(12)]
    rings(section(t),section(u),'ffefda' if (i+2)%16<4 else 'f64110')
    tube(arc(t,.412-.031*cos(4*t)),arc(u,.412-.031*cos(4*u)),.009,'ff882f',5)
    if i%16==0: tube(arc(t,.315,.08),arc(t,.402),.011,'efe4bb')
for k in range(4):
    for i in range(20):
        def loop(t):
            return (.1+k*.013,-.245+.21*cos(t),-.25+.07*sin(t)+k*.012)
        tube(loop(i*pi/10),loop((i+1)*pi/10),.009,'e04713',5)
finish('Lifering')
# Ribbed chōchin
# Slightly rounded paper body. Fine ribbing is resolved per pixel in Three.
def rib(j):
    h=(j/10-.5)*.475
    w=.163*(1-(h/.263)**2)**.33
    return [(w*cos(t*pi/6),h,w*sin(t*pi/6)) for t in range(12)]
for i in range(10):
    rings(rib(i),rib(i+1),'ffac50' if i in (0,9) else 'ffda91')
for s in (-1,1):
    tube((0,.232*s,0),(0,.269*s,0),.103,'2a1c27',12)
finish('Lantern')
# Open river cruiser. Shaped hull, rubbing strake, guard rails, benches, cabin, lamps and life belts.
outline=[(-1.46,4.9),(1.46,4.9),(1.75,4.62),(1.75,-3.65),(1.52,-4.62),(.87,-5.07),(0,-5.21),(-.87,-5.07),(-1.52,-4.62),(-1.75,-3.65),(-1.75,4.62)]
last=None
for y,k,c in [(-.25,.83,''),(.16,.96,'2a2234'),(.25,.97,'bf4909'),(.82,1,'ffac12'),(.88,1.012,'543e21'),(.98,1.012,'261f2a'),(1,1,'ffce47')]:
    curr=[(x*k,y,z*k) for x,z in outline]
    if last: rings(last,curr,c)
    last=curr
face(curr,'655055')
for i,(x,z) in enumerate(outline):
    a,b=outline[i-1]
    for h,r,c in [(1.05,.02,'7972ff'),(1.4,.02,'b1843c'),(1.78,.032,'ffda66')]:
        tube((x,h,z),(a,h,b),r,c)
    n=math.ceil(math.hypot(x-a,z-b)/1.1)
    for j in range(n):
        X=x+(a-x)*j/n; Z=z+(b-z)*j/n
        tube((X,1,Z),(X,1.78,Z),.026,'f2b328')
        box(X,1.06,Z,.075,.05,.08,'60bcff')
for s in (-1,1):
    for i in range(7):
        z=-3.1+i*.93
        box(s*.91,1.26,z,1.2,.12,.53,'344c62')
        box(s*.91,1.47,z+.25,1.2,.42,.07,'273050')
        tube((s*.31,1.7,z+.25),(s*1.51,1.7,z+.25),.019,'c3c8e1')
    for z in [-3.2,-.4,2.4]:
        tube((s*1.77,.54,z),(s*1.77,1.22,z),.112,'232332')
    box(s*1.71,1.34,3.93,.1,.61,1.4,'ffb02d')
    box(s*1.55,2.41,3.68,.19,.1,.15,'fffaff')
    tube((s*1.55,1,3),(s*1.55,2.44,3),.036,'fbd262')
    tube((s*1.55,1,4.6),(s*1.55,2.44,4.6),.036,'fbd262')
box(0,2.45,3.85,3.34,.108,1.9,'ed9624')
box(0,1.42,4.86,3,.79,.12,'ffab11')
for side in (-1,1):
    for i in range(4):
        box(side*1.38,1.18+.14*i,4.946,.1,.056,.041,'e44821')
    for i in range(3):
        box(side*1.756,1.25+i*.05,3.83,.042,.019,.93,'141428')
    tube((side*1.05,1.2,4.953),(side*1.05,1.61,4.953),.039,'281923')
    for i in range(16):
        a,b=i*pi/8,(i+1)*pi/8
        tube((side*1.02+.2*cos(a),1.43+.2*sin(a),4.99),(side*1.02+.2*cos(b),1.43+.2*sin(b),4.99),.052,'ec4212' if i%4!=0 else 'ffeee4',6)
box(0,1.35,-4.08,2.72,.68,.25,'efa51a')
box(.72,1.68,-4.18,1.1,.43,.08,'293450')
finish('Cruiser')
bpy.ops.export_scene.gltf(filepath=os.path.join(root,'river.glb'), export_vertex_color='ACTIVE', export_normals=False,export_materials='NONE', export_yup=True)

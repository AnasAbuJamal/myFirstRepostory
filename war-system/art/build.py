"""Build the Ashen Pass vehicle kit. Local +Y is forward, Z is up."""
import bpy, math, os, random
from mathutils import Vector
from math import pi
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(431)
palette=['262924','414637','62684c','848567','151a18','857661','a8aaa0','40505a','efb144','f4f0d9','273633','586457','8d4031','5ba5a0']
materials=[]
for i,h in enumerate(palette):
    m=bpy.data.materials.new('Finish %02d'%i)
    m.diffuse_color=tuple((int(h[k:k+2],16)/255)**2.2 for k in (0,2,4))+(1,)
    m.roughness=.68
    materials.append(m)
parts=[]
def finish(m,b=0):
    o=bpy.context.object
    o.data.materials.append(materials[m])
    if b:
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        v=o.modifiers.new('Edge','BEVEL')
        v.width=b
        v.segments=1
    parts.append(o)
    return o
def box(m,x,y,z,w,l,h,b=0,r=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=(r,0,0))
    bpy.context.object.scale=(w,l,h)
    return finish(m,b)
def cyl(m,x,y,z,r,d,axis=2,n=12):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=d,location=(x,y,z),rotation=[(0,pi/2,0),(pi/2,0,0),(0,0,0)][axis])
    return finish(m)
def rod(m,a,b,r):
    v=Vector(b)-Vector(a)
    cyl(m,*((Vector(a)+Vector(b))*.5),r,v.length,2,8).rotation_euler=v.to_track_quat('Z','Y').to_euler()
def plate(m,points,z,h):
    verts=[(x,y,t) for t in (z,z+h) for x,y in points]
    n=len(points)
    faces=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh=bpy.data.meshes.new('Armor')
    mesh.from_pydata(verts,[],faces)
    o=bpy.data.objects.new('Armor',mesh)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o
    finish(m)
def assemble(name,x):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    o=bpy.context.object
    o.name=name
    o.location.x=x
    parts.clear()
box(1,0,0,1.04,3.4,6.7,1.18,.33)
box(2,0,-.15,1.58,3.88,6.75,.45,.13)
box(2,0,3.14,1.29,3.7,1.05,.28,.05,-.49)
for s in (-1,1):
    x=1.55*s
    box(4,x,0,.71,.81,6.96,1.39,.36)
    for j in range(8):
        y=(j-3.5)*.846
        z=.84 if j in (0,7) else .61
        cyl(0,x+s*.26,y,z,.47,.44,0)
        cyl(2,x+s*.49,y,z,.34,.06,0)
        cyl(1,x+s*.54,y,z,.16,.09,0,8)
        box(2 if j%3 else 11,x+s*.47,y,1.39,.19,.8,.76,.05)
    for j in range(23):
        y=(j-11)*.268
        box(0,x,y,.089,.9,.213,.17)
    for end in (-1,1):
        for j in range(6):
            a=j*pi/6
            box(0,x,end*(2.98+.57*math.sin(a)),.68-.57*math.cos(a),.89,.26,.14,0,end*a)
    box(0,x,-3.45,1.27,.9,.14,.78,.055)
    box(12,x,-3.54,1.48,.25,.05,.119)
    box(3,x,2.8,1.81,.44,.42,.16,.04)
    rod(1,(s*.5,-3.39,.8),(s*.97,-3.51,1.31),.058)
for j in range(10):
    box(0,0,-3.21+j*.132,1.82,2.15,.065,.045)
    box(4,0,-3.36,.8+j*.064,1.8,.13,.033)
cyl(0,0,0,1.86,1.39,.29,2,16)
box(2,0,.05,2.35,3.14,3.68,1.2,.36)
box(1,0,-1.88,2.31,3.13,.7,.81,.1)
for s in (-1,1):
    for i in range(5):
        box(2 if i%2 else 11,s*1.51,.97-i*.52,2.32,.37,.49,.72,.07)
    for i in range(3):
        box(1,s*1.69,.42+i*.25,2.61,.16,.12,.42,.02,-.45)
    box(3,.99*s,-2.22,2.34,.96,.18,.55,.035)
    box(10,1.01*s,-2.327,2.34,.62,.035,.31)
    cyl(1,.89*s,-1.15,2.99,.14,.41)
    rod(0,(s*.9,-1.15,3.16),(s*.98,-1.25,4.81),.017)
    cyl(1,s*.66,-.14,2.97,.49,.12)
    cyl(2,s*.66,-.14,3.05,.445,.07)
box(2,0,1.86,2.39,.92,.87,.72,.16)
for m,y,r,d in [(0,4.29,.131,4.9),(2,2.63,.224,1.17),(1,4.57,.18,.78),(1,6.61,.18,.37),(4,6.81,.114,.05)]:
    cyl(m,0,y,2.4,r,d,1)
box(1,.61,.54,3.21,.25,.22,.57,.032)
box(0,.61,.76,3.53,.27,.89,.21,.04)
cyl(4,.61,1.52,3.53,.055,.92,1)
box(1,.34,.73,3.5,.26,.38,.34,.028)
assemble('Bastion',0)
# Towed field gun
box(1,0,0,1.02,1.86,2.55,.61,.12)
for s in (-1,1):
    cyl(4,s*1.14,0,.77,.77,.46,0,16)
    cyl(2,s*1.39,0,.77,.46,.1,0)
    rod(1,(s*.61,0,.91),(s*1.96,-3.63,.14),.175)
    box(0,s*1.96,-3.63,.15,.69,.36,.3)
    box(2,s*.85,.49,1.75,1.02,.17,1.69,.046,.21)
box(0,0,.11,1.92,.8,1.63,.76,.13,.34)
rod(1,(0,.33,1.94),(0,5.6,3.94),.167)
rod(2,(0,.3,1.96),(0,2.86,2.91),.291)
rod(0,(0,5.42,3.86),(0,6,4.1),.237)
assemble('Hammer',8)
# Twin-engine close support jet
box(7,0,0,0,1.88,14.5,1.71,.78)
bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,location=(0,4.16,.68))
bpy.context.object.scale=(.74,2.14,.72)
finish(10)
for s in (-1,1):
    plate(7,[(s*.32,-3),(s*8,-3),(s*8,-1.94),(s*.32,2.65)],-.16,.27)
    plate(7,[(s*.3,-7),(s*3.91,-7.41),(s*3.91,-6.41),(s*.3,-4)],.46,.17)
    cyl(7,s*1.09,-1.9,.06,.75,8.04,1)
    cyl(4,s*1.09,-5.96,.06,.59,.26,1)
    cyl(8,s*1.09,-6.1,.06,.33,.04,1)
    box(7,s*1.24,-5.63,1.28,.19,1.96,3.21,.08,.49)
    box(9,s*1.24,-6.22,2.49,.21,1.94,.22,0,.49)
    box(8,s*7.41,-2.41,.01,.32,1.25,.32)
    for i in range(3):
        cyl(6,s*(3+1.36*i),-1,-.46,.2,2.84,1,8)
assemble('Kestrel',20)
# Infantry pieces share the same bind pose origin, at the hip.
def oval(m,x,y,z,w,d,h):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=5,location=(x,y,z))
    bpy.context.object.scale=(w,d,h)
    return finish(m)
oval(2,0,.05,.29,.247,.169,.365)
box(1,0,.045,.28,.43,.34,.46,.072,-.09)
box(0,0,.03,.03,.401,.31,.113,.031)
box(1,0,-.182,.313,.404,.216,.461,.059)
box(2,0,-.287,.357,.324,.083,.24,.025)
box(13,0,-.339,.378,.131,.018,.046)
for i in range(3):
    box(0,0,-.332,.195+i*.049,.309,.021,.019)
for side in (-1,1):
    box(0,side*.16,-.311,.298,.037,.05,.344)
    box(2,side*.231,-.012,.064,.099,.15,.167,.017)
    box(2,side*.219,-.192,.265,.079,.12,.24,.021)
    box(1,side*.115,.207,.24,.184,.08,.178,.022)
    elbow=(side*.277,.162,.244)
    hand=(.11,.32,.434) if side==1 else (.023,.632,.41)
    rod(2,(side*.188,.045,.482),elbow,.086)
    rod(2,elbow,hand,.069)
    oval(0,*hand,.067,.083,.075)
    oval(2,side*.204,.064,.461,.093,.099,.106)
oval(5,0,.111,.667,.115,.14,.171)
oval(1,0,.084,.744,.155,.174,.136)
box(0,0,.201,.674,.246,.075,.068,.021)
box(1,0,.212,.72,.26,.117,.043,.016)
box(4,.088,.452,.462,.087,.437,.091,.012)
rod(0,(.086,.131,.478),(.086,.956,.455),.031)
box(0,.088,.471,.367,.071,.091,.149)
assemble('Scout',28)
oval(1,0,.012,-.186,.106,.131,.279)
oval(2,0,-.019,-.594,.091,.108,.262)
box(1,0,-.105,-.218,.15,.092,.179,.016)
oval(0,0,.082,-.401,.084,.057,.102)
box(0,0,.035,-.806,.16,.294,.169,.036)
assemble('Stride',31)
base=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.save_as_mainfile(filepath=base+'/Vehicles.blend',compress=True)
bpy.ops.export_scene.gltf(filepath=base+'/kit.glb',export_format='GLB',export_yup=True)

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
# Wheeled infantry carrier
box(1,0,0,1.11,2.92,6.47,1.44,.32)
box(2,0,-.3,1.89,2.85,5.91,.65,.19)
box(10,0,2.59,1.95,2.46,.16,.42,.04,-.24)
for s in [-1,1]:
    for j in range(4):
        y=-2.33+j*1.52
        cyl(4,s*1.41,y,.643,.647,.45,0,16)
        cyl(2,s*1.65,y,.643,.369,.11,0,12)
        cyl(1,s*1.71,y,.643,.18,.04,0,8)
        box(11,s*1.46,y,1.61,.18,1.35,.46,.05)
        box(0,s*1.44,y,1.99,.07,.46,.14)
    box(1,s*.53,-3.24,1.36,.95,.1,1.32,.04)
    box(12,s*1.29,-3.22,1.46,.18,.06,.27)
    box(9,s*1.1,3.17,1.42,.28,.11,.17)
cyl(2,0,.49,2.33,.71,.43,2)
box(1,0,.72,2.69,.61,.8,.34,.07)
rod(4,(0,.94,2.72),(0,2.94,2.72),.082)
rod(0,(1,-2,2),(1,-2.15,4.34),.02)
assemble('Rook',37)
# Utility helicopter with separate rotor
oval(1,0,0,1.84,1.53,3.64,1.58)
oval(10,0,2.01,1.9,1.44,1.91,1.28)
rod(1,(0,-2,1.94),(0,-8.9,2.87),.35)
box(2,0,-8.66,3.28,.2,1.22,3.1,.09,-.33)
box(1,0,-7.33,2.76,4.15,.89,.14)
cyl(4,0,0,3.86,.19,1.62)
cyl(1,0,0,4.51,.42,.2)
for s in [-1,1]:
    cyl(1,s*.83,-.96,3.13,.48,2.89,1)
    cyl(4,s*.83,-2.43,3.13,.37,.11,1)
    box(2,s*1.41,-.22,1.85,.16,2.99,1.61,.04)
    for j in range(3):
        box(10,s*1.51,.71-j*.92,2.09,.07,.76,.68,.026)
    rod(2,(s*.84,1.93,.96),(s*1.2,1.93,.21),.081)
    rod(2,(s*.84,-1.61,.96),(s*1.2,-1.61,.21),.081)
    rod(0,(s*1.2,2.71,.14),(s*1.2,-2.79,.14),.108)
    rod(1,(s*.59,3.8,1.46),(s*.73,2.54,3.02),.066)
    box(4,.17,-8.82,3.23,.064,2.62,.14,0,s*.79)
assemble('Heron',44)
for s in [-1,1]:
    box(0,s*4,0,0,7.87,.41,.076)
    box(0,0,s*4,0,.41,7.87,.076)
    box(8,s*7.72,0,.041,.31,.41,.027)
    box(8,0,s*7.72,.041,.41,.31,.027)
assemble('Rotor',62)
# Patrol frigate
plate(7,[(-5,-27),(5,-27),(5.4,12),(0,30),(-5.4,12)],-.9,3.74)
box(0,0,-4,2.9,9.8,43,.23)
box(7,0,-1,4.38,8.29,25,3,.62)
box(6,0,3,7.44,7.77,11.53,3.92,.6)
box(10,0,6,8.42,7.84,5.91,1.01,.16)
box(7,0,4,9.51,8.34,10.1,.39)
box(7,0,-1.7,12,1.33,1.5,7.74)
box(7,0,-1.7,15.58,7,.64,.44)
cyl(6,0,3,10.63,1.24,2.21)
for s in [-1,1]:
    cyl(0,s*1.75,-7,7.17,1.01,4)
    box(9,s*2.5,-19,3.04,.26,6,.1)
    rod(6,(s*4.6,-25,4),(s*4.6,12,4),.074)
    for j in range(9):
        cyl(6,s*4.6,-25+j*4.6,3.54,.049,.96)
box(9,0,-19,3.04,5,.26,.1)
cyl(7,0,15,4,2,2,2)
rod(6,(0,16,4.43),(0,23,5.66),.23)
assemble('Tempest',82)
# Swept wing bomber
plate(7,[(-16,-6),(-5,-4),(0,-6),(5,-4),(16,-6),(0,10)],-.29,.64)
oval(7,0,1,.23,2.19,9,1.12)
oval(10,0,6,.79,1.36,2.64,.82)
for s in [-1,1]:
    for j in range(2):
        cyl(0,s*(3+j*1.42),-2,.47,.69,6,1)
        cyl(8,s*(3+j*1.42),-5.02,.47,.46,.08,1)
assemble('Eclipse',109)

# Wayfarer six-wheel supply carrier. Cab, rolled canvas, latches and lights.
box(0,0,0,.92,2.22,6.36,.46,.1)
box(2,0,1.88,1.87,2.46,2.12,1.82,.15)
box(10,0,2.942,2.14,2.18,.05,.65,.03)
box(1,0,2.998,2.14,.057,.06,.72)
box(4,0,2.98,1.43,1.35,.07,.51)
for i in range(4):
    box(2,0,3.04,1.25+i*.108,1.29,.07,.044)
box(1,0,3.09,.89,2.56,.24,.26,.03)
box(3,0,-1.24,1.42,2.53,4.10,.56,.05)
box(1,0,-1.24,2.14,2.47,4.05,1.53,.24)
for s in [-1,1]:
    box(7,s*1.24,1.9,2.16,.038,1.24,.6)
    box(1,s*1.26,1.9,1.58,.045,1.35,.35)
    box(4,s*1.30,1.45,1.70,.047,.25,.067)
    box(9,s*.98,2.98,1.38,.41,.079,.27)
    box(8,s*1.1,3,1.62,.17,.092,.11)
    box(12,s*.98,-3.32,1.27,.26,.12,.14)
    rod(4,(s*1.21,2.45,2.35),(s*1.56,2.48,2.43),.031)
    box(0,s*1.54,2.48,2.29,.16,.16,.34)
    for y in [1.94,-1.22,-2.57]:
        cyl(4,s*1.08,y,.58,.59,.49,0,18)
        cyl(1,s*1.347,y,.58,.31,.071,0,16)
        cyl(0,s*1.403,y,.58,.13,.08,0)
    for j in range(6):
        y=.64-.75*j
        box(0,s*1.243,y,2.14,.06,.049,1.21)
        box(0,0,y,2.91,2.1,.055,.035)
        box(5,s*1.275,y,1.36,.065,.097,.17)
box(8,0,-3.302,1.58,1.9,.08,.115)
box(8,0,1.94,2.80,.27,1.22,.053)
box(8,0,1.94,2.81,1.22,.27,.061)
assemble('Wayfarer',133)

base=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.save_as_mainfile(filepath=base+'/Vehicles.blend',compress=True)
bpy.ops.export_scene.gltf(filepath=base+'/kit.glb',export_format='GLB',export_yup=True)

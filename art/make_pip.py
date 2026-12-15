"""Articulated blue-grey rat built from the provided recording.
Run with factory settings in Blender. +Y along the snout, +Z up. The exported
glTF has -Z forward, +Y up. The game uses 0.125 metres per modelling unit.
Groomed curves in the .blend are replaced by live strand meshes in Three.js.
"""
from pathlib import Path
from math import cos, sin, pi, sqrt, exp, atan2, floor
import bpy
from mathutils import Vector
here = Path(__file__).resolve().parent
from sys import path as search_path
search_path.insert(0,str(here))
from paws import sculpt_paw
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name="Pip • Winter coat"
scene.render.fps=60
def srgb(c):
    x=int(c,16)/255
    return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
def paint(name, rgb, rough=.65, metal=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=tuple(srgb(rgb[i:i+2]) for i in (0,2,4))+(1,)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=m.diffuse_color
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    return m
fur=paint("BlueGrey","253A52",.91)
crown=paint("Slate","334F64",.90)
ivory=paint("Oat","738596",.94)
pink=paint("Blush","F29295",.72)
paw=paint("Rose","D96D79",.68)
dermis=paint("Fingers","FFFFFF",.673)
node=dermis.node_tree.nodes.new('ShaderNodeVertexColor')
node.layer_name='Dermis'
dermis.node_tree.links.new(node.outputs["Color"],dermis.node_tree.nodes.get("Principled BSDF").inputs["Base Color"])
tail=paint("Tail","DD7481",.6)
iris=paint("Espresso","230E16",.19)
nose=paint("Mulberry","D26577",.52)
glint=paint("Catchlight","FFFAEF",.12)
white=paint("White","EEDDD9",.42)
stitch=paint("InnerEar","DA5F70",.7)
brass=paint("Brass","FFBA40",.31,.48)
def attach(o,name,par,pos):
    o.name=name
    o.parent=par
    o.location=pos
    return o
def pivot(name,par=None,pos=(0,0,0)):
    obj=bpy.data.objects.new(name,None)
    scene.collection.objects.link(obj)
    obj.empty_display_size=.052
    obj.empty_display_type='PLAIN_AXES'
    return attach(obj,name,par,pos)
def finish(o,name,mat,par,pos):
    o.data.materials.append(mat)
    for poly in o.data.polygons: poly.use_smooth=True
    return attach(o,name,par,pos)
def puff(name,par,pos,rad,mat,r=(0,0,0),taper=0,n=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n, ring_count=n//2, radius=1)
    o=bpy.context.object
    for v in o.data.vertices:
        x,y,z=v.co
        v.co=(x*rad[0]*(1-y*taper),y*rad[1],z*rad[2]*(1-y*taper))
    o.rotation_euler=r
    return finish(o,name,mat,par,pos)
def loop(name,par,pos,major,minor,mat,r):
    bpy.ops.mesh.primitive_torus_add(major_segments=32,minor_segments=8,major_radius=major,minor_radius=minor)
    o=bpy.context.object
    o.rotation_euler=r
    return finish(o,name,mat,par,pos)
def arc(name,par,pts,mat,thick=0.005):
    cu=bpy.data.curves.new(name,'CURVE')
    cu.dimensions='3D'; cu.resolution_u=7
    cu.bevel_depth=thick; cu.bevel_resolution=1
    s=cu.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for b,pt in zip(s.bezier_points,pts):
        b.co=pt[:3]; b.radius=pt[3] if len(pt)>3 else 1
        b.handle_left_type=b.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,cu); scene.collection.objects.link(o)
    cu.materials.append(mat)
    if name.startswith('Whisker'):
        # Keep the centreline in Y-up glTF coordinates for the analytic
        # edge filter. Standard viewers still see ordinary bevelled curves.
        from mathutils.geometry import interpolate_bezier
        bpy.context.view_layer.update()
        guide=[]
        B=list(s.bezier_points)
        for i,(a,b) in enumerate(zip(B[:-1],B[1:])):
            points=interpolate_bezier(a.co,a.handle_right,b.handle_left,b.co,13)
            for k,point in enumerate(points):
                if i and not k:continue
                guide.extend((point.x,point.z,-point.y,thick*(a.radius+(b.radius-a.radius)*k/12)))
        o["vibrissa"]=guide
    return attach(o,name,par,(0,0,0))
# Continuous cross sections run from the back of the skull through the muzzle.
# The shoulders narrow at the neck, giving the forelegs room to articulate.
def sculpt(name,par,profile,mat,steps=4,side_count=44):
    rows=[]
    for i in range(len(profile)-1):
        for k in range(steps):
            t=k/steps
            def sample(v):
                a,b,c,d=[profile[max(0,min(len(profile)-1,q))][v] for q in (i-1,i,i+1,i+2)]
                return .5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3)
            rows.append([sample(v) for v in range(4)])
    rows.append(profile[-1])
    verts=[]; faces=[]
    for i,(y,w,z,r) in enumerate(rows):
        for j in range(side_count):
            a=2*pi*j/side_count
            px=cos(a)*max(w,.001); pz=z+sin(a)*max(.001,r)
            if name=='Cheeks':
                # Make the two vibrissal pads continuous with the muzzle.
                # A soft undercut above the chin lets a smile read in profile.
                pad=exp(-((y-.413)/.182)**2)*max(0,-sin(a))*.476
                px*=1+pad
                pz-=.029*pad+.007*exp(-((y-.317)/.157)**2)*cos(a)**4
                # Narrow the bridge between the two eyes. Keep cheekbones full below.
                px*=1-.247*exp(-((y-.327)/.118)**2)*max(0,sin(a))
                pz-=.036*exp(-((y-.373)/.112)**2)*max(0,sin(a))**1.678
                pz+=.018*exp(-((y-.332)/.143)**2)*cos(a)**4
                pz+=.021*exp(-((y-.231)/.149)**2)*cos(a)**2
                # The cheeks lift at the smile, dropping away beneath the
                # two pads. The upper bridge turns down into the nose leather.
                px*=1+.027*exp(-((y-.355)/.167)**2)*cos(a)**2
                pz+=.007*exp(-((y-.398)/.119)**2)*max(0,sin(a))
                pz-=.018*exp(-((y-.631)/.113)**2)*max(0,sin(a))
                # Let the skull turn down into the brow. The pads under
                # the nose sit ahead of a narrow, rising lower lip.
                crown=exp(-((y-.05)/.196)**2)*max(0,sin(a))**1.49
                pz-=.048*crown
                px*=1-.121*exp(-((y-.489)/.123)**2)
                pz+=.019*exp(-((y-.353)/.109)**2)*max(0,-sin(a))**1.4
                pz+=.016*exp(-((y-.588)/.118)**2)*max(0,-sin(a))
                # Sweep the cheeks up under the eyes and carry the two
                # whisker pads down over the upper lip with a short cleft.
                squint=exp(-((y-.359)/.108)**2-((abs(px)-.141)/.075)**2)
                pz+=.017*squint*max(0,sin(a))**.86
                pz-=.036*exp(-((y-.482)/.107)**2)*max(0,-sin(a))**1.56
                # Roll the underside of the paired vibrissal cushions back
                # up into the nose. Keep their volume to the sides of the cleft.
                pz-=.014*exp(-((y-.513)/.086)**2-((abs(px)-.068)/.072)**2)*max(0,-sin(a))
                px*=1+.047*exp(-((y-.496)/.102)**2)*max(0,-sin(a))
                pz+=.008*exp(-((y-.493)/.102)**2)*max(0,sin(a))
                pz+=.008*exp(-((y-.529)/.099)**2-(px/.031)**2)*max(0,-sin(a))
                pz+=.008*exp(-((y-.408)/.186)**2)*max(0,sin(a))**1.73
                px*=1-.073*exp(-((y-.173)/.197)**2)*max(0,-sin(a))
                px*=1-.075*exp(-((y-.373)/.113)**2)
                # Fall away towards the nose so its leather is fully visible
                # from the side. Keep a soft plane immediately under each eye.
                fall=exp(-((y-.584)/.092)**2)
                pz+=.017*fall*max(0,-sin(a))-.011*fall*max(0,sin(a))
                pz-=.012*exp(-((y-.397)/.092)**2)*max(0,sin(a))**1.64
                px*=1-.06*fall
            elif name=='Coat':
                # Softer flank over the hips, flat abdominal seam under the chest.
                px*=.921+.05*max(0,-sin(a))*exp(-((y+.341)/.396)**2)
                pz-=.014*max(0,sin(a))*exp(-((y+.39)/.33)**2)
                if sin(a)<0: pz+=.022*sin(a)**4
            verts.append((px,y,pz))
            if i:
                b=(i-1)*side_count+j; c=(i-1)*side_count+(j+1)%side_count
                faces.append((b,b+side_count,c+side_count,c))
    faces.append(tuple(range(side_count)))
    faces.append(tuple(reversed(range(len(verts)-side_count,len(verts)))))
    me=bpy.data.meshes.new(name+' surface')
    me.from_pydata(verts,[],faces);me.update()
    obj=bpy.data.objects.new(name,me);scene.collection.objects.link(obj)
    return finish(obj,name,mat,par,(0,0,0))
cranberry=paint("LidPink","8F4158",.81)
shadow=paint("Socket","182639",.91)
moss=paint("Brow","304357",.88)
lip=paint("Lip","2F1422",.71)
gum=paint("Tongue","C46471",.75)
tip=paint("Nail","DE9487",.54)
russet=paint("EarBase","BF475E",.71)
vein=paint("Vein","D66570",.84)
inner=paint("EarRim","FCB0AB",.7)
nostril=paint("Nostril","AC4859",.662)
iris_ring=paint("Hazel","753523",.23)
lash=paint("Eyelid","2C2539",.67)
fine=paint("Whisker","B6B0B2",.54)
# From the tucked pelvis through a rounded rib cage into the nape.
pip=pivot("Pip",None,(0,0,.432))
sculpt('Coat',pip,[
 (-.668,.002,-.061,.003),(-.65,.151,-.043,.159),(-.619,.233,-.019,.241),
 (-.553,.285,-.001,.312),(-.456,.311,.008,.344),(-.332,.313,.011,.353),
 (-.175,.289,.022,.331),(-.028,.257,.024,.301),(.101,.239,.033,.27),
 (.218,.224,.035,.246),(.313,.213,.037,.242),(.394,.196,.031,.225),
 (.461,.177,.025,.202),(.523,.138,.021,.163),(.578,.073,.018,.097),(.599,.002,.015,.003)
],fur,6,68)
head=pivot('Head',pip,(0,.42,.137))
sculpt('Cheeks',head,[
 (-.146,.002,.059,.004),(-.119,.096,.06,.116),(-.072,.167,.056,.191),
 (-.012,.221,.052,.233),(.062,.246,.04,.256),(.148,.255,.047,.263),
 (.22,.247,.032,.246),(.279,.233,.024,.21),(.324,.216,-.003,.166),
 (.385,.189,-.015,.144),(.448,.17,-.037,.139),(.512,.145,-.065,.123),
 (.565,.111,-.099,.11),(.613,.083,-.131,.088),(.651,.059,-.159,.061),
 (.673,.002,-.176,.005)
],crown,6,64)
# Undercut muzzle with raised mouth corners and a free chin.
jaw=pivot('Jaw',head,(0,.173,-.079))
sculpt('Chin',jaw,[
 (-.053,.004,-.024,.002),(-.026,.142,-.013,.056),(.018,.166,-.018,.092),
 (.085,.158,-.044,.071),(.145,.141,-.065,.064),(.208,.134,-.074,.061),
 (.254,.118,-.071,.053),(.279,.076,-.067,.042),(.299,.041,-.061,.026),
 (.308,.002,-.059,.003)
],crown,5,46)
puff('LowerLip',jaw,(0,.132,-.035),(.146,.133,.048),lip,(.037,0,0),taper=.219,n=42)
puff('Tongue',jaw,(0,.187,-.023),(.091,.063,.021),gum,(-.034,0,0),taper=.229,n=32)
snout=pivot('Snout',head,(0,.646,-.189))
bulb=puff('Nose',snout,(0,.009,-.025),(.07,.072,.091),nose,(.129,0,0),.017,86)
# Warm paired incisors. Their cross-section rounds off at the
# lower edge and the roots bow gently back behind the whisker pads.
enamel=paint("Ivory","FFF3D7",.344)
for s,name in [(-1,'IncisorL'),(1,'IncisorR')]:
    enamel_cap=puff(name,head,(s*.01784,.428,-.204),(.0174,.0145,.035),enamel,n=40)
    def bevel(x,n=.451):
        return (1 if x>0 else -1)*abs(x)**n
    for v in enamel_cap.data.vertices:
        x,y,z=v.co
        along=bevel(z/.035,.562)
        v.co.x=.0175*bevel(x/.0174)*(.927-.068*along)+s*.00077*along
        v.co.z=.034*along+.0026*abs(x/.0174)**3
        v.co.y=.0141*bevel(y/.0145,.68)+.006*along-.0042*along**2
# Paired nostril dimples, a low cleft and a plump ridge on the bridge.
for v in bulb.data.vertices:
    x,y,z=v.co
    socket=exp(-((abs(x)-.038)**2/.000132+(z+.053)**2/.000148))
    cleft=exp(-x*x/.000052-(z+.067)**2/.000512)
    if y>0:
        v.co.y-=.007*socket+.0029*cleft+.005*max(0,z/.1)**2
    v.co.x*=1.028-.391*z/.103+.064*socket
    v.co.z+=.007*max(0,-z/.092)**5-.0026*exp(-x*x/.000183)*max(0,z/.102)
for s,label in [(-1,'L'),(1,'R')]:
    arc("Smile"+label,head,[(s*.218,.242,-.013,.021),(s*.249,.262,-.036,.414),
        (s*.244,.299,-.084,.732),(s*.205,.336,-.13,1.031),
        (s*.154,.369,-.138,.924),(s*.078,.409,-.153,.742),(0,.434,-.161,.077)],lip,.0069)
    arc('Commissure'+label,head,[(s*.229,.248,-.017,.1),(s*.248,.268,-.046,.76),(s*.25,.278,-.067,.12)],lip,.0047)
    puff("Nostril"+label,snout,(s*.038,.059,-.069),(.0089,.0044,.0041),nostril,(-.415,s*.31,-s*.494),n=18)
    arc('NoseWing',snout,[(s*.052,.057,-.069,.2),(s*.047,.064,-.059),(s*.031,.069,-.058,.19)],pink,.0017)
    for i in range(5):
        root=[(.127,.498,-.072),(.122,.492,-.089),(.137,.476,-.095),(.122,.47,-.112),(.134,.443,-.13)][i]
        x,y,z=root
        puff('Follicle',head,(s*x,y,z),(.003,.003,.003),shadow,n=10)
        length=[.534,.592,.562,.482,.397][i]
        rise=[-.052,-.093,-.165,-.227,-.266][i]
        radius=[.00113,.00149,.00153,.00123,.00069][i]
        arc("Whisker"+label,head,[(s*(x-.034),y,z,.66),
          (s*.234,y-.017+.015*i,.706*z+.294*rise+.011,.971),
          (s*(.137+length*.542),y-.042+.024*i,.323*z+.677*rise+.013,.616),
          (s*length,y-.086+.032*i,rise,.061)],fine,radius)
# A tiny windswept crest separates the brows.
for i in range(9):
    q=(i-4)*.024
    puff("Crest",head,(q,.096+q*.153,.287-1.14*q*q),(.029,.104,.031),crown,(-.265+.052*cos(i),0,-q*1.28),taper=.627,n=26)
# Ear shells have a pinched root, a shallow concha, a rolled outer ridge and a
# gently curling upper tip. The front is facing +Y in the modelling space.
def pinna(par,label,s):
    steps=96
    # Trace the helix from the lower outside wall to the apex, over
    # the folded top rim and down behind the tragus. The outer edge
    # is taut, while the inner edge forms a soft fold at the skull.
    contour=[(.204,.121),(.221,.193),(.213,.262),(.165,.301),
        (.089,.292),(.017,.25),(-.057,.188),(-.103,.137),
        (-.114,.078),(-.092,.018),(-.044,-.041),(.011,-.069),
        (.072,-.065),(.119,-.039),(.157,.006),(.184,.066)]
    centre=(.055,.105)
    profile=[(.001,-.033),(.255,-.032),(.479,-.027),(.639,-.019),
        (.766,-.009),(.856,.004),(.915,.014),(.962,.021),
        (.989,.018),(1,.011),(.991,.003),(.966,-.002),(.922,-.006),
        (.844,-.014),(.66,-.032),(.466,-.039),(.22,-.044),(.001,-.045)]
    def pt(u,v,d):
        r=sqrt(u*u+v*v)
        f=atan2(v,u)*8/pi
        t=f-floor(f)
        def coord(j):
            a,b,c,e=[contour[(floor(f)+k)%16][j] for k in (-1,0,1,2)]
            dist=.5*(2*b+(c-a)*t+(2*a-5*b+4*c-e)*t*t+(3*(b-c)+e-a)*t**3)
            return centre[j]*(1-r)+r*dist
        x,z=coord(0),coord(1)
        fold=exp(-((u+.51)**2/.17+(v-.714)**2/.1))
        base=exp(-((u+.55)**2/.17+(v+.38)**2/.18))
        y=d+.028*v-.014*u+.019*u*u+.009*v*v+.025*base+.038*fold
        return (s*x,y,z)
    verts=[]; faces=[]; bands=[]
    for i,(r,d) in enumerate(profile):
        for j in range(steps):
            a=2*pi*j/steps
            verts.append(pt(r*cos(a),r*sin(a),d))
            if i>0:
                q=(i-1)*steps+j
                b=(i-1)*steps+(j+1)%steps
                face=(q,b,b+steps,q+steps)
                faces.append(face if s>0 else face[::-1])
                bands.append(0 if i<3 else 1 if i<6 else 2 if i<9 else 3)
    me=bpy.data.meshes.new("Pinna"+label)
    me.from_pydata(verts,[],faces);me.update()
    o=bpy.data.objects.new("Pinna"+label,me);scene.collection.objects.link(o)
    me.materials.append(paint('Petal'+label,'FFFFFF',.698))
    colors=me.color_attributes.new(name='Petal',type='FLOAT_COLOR',domain='POINT')
    shades=['D25B6B','D35A68','D05669','C44D61','B6465A','B24559','C56070','E28589','F2A49D','F6A59F','E98990','CE6776','B85367','B35168','AD526A','AF566D','AA556F','AA546D']
    coords=me.uv_layers.new(name="Auricle")
    for i,loop in enumerate(me.loops):
        row,col=divmod(loop.vertex_index,steps)
        coords.data[i].uv=(profile[row][0],row/17.)
    for i,v in enumerate(verts):
        rgb=shades[i//steps]
        var=(.958+.089*cos(i%steps/steps*2*pi))*(.56+.44*max(0,min(1,(v[2]+.024)/.177)))
        colors.data[i].color=tuple(srgb(rgb[c:c+2])*var for c in (0,2,4))+(1,)
    tree=me.materials[0].node_tree
    vertexColor=tree.nodes.new('ShaderNodeVertexColor')
    vertexColor.layer_name='Petal'
    tree.links.new(vertexColor.outputs["Color"],tree.nodes.get("Principled BSDF").inputs["Base Color"])
    for polygon,j in zip(me.polygons,bands):
        polygon.material_index=0;polygon.use_smooth=True
    attach(o,"Pinna"+label,par,(0,0,0))
    def branch(start):
        return [pt(u,v,z)+(r,) for u,v,z,r in start]
    arc("Antihelix"+label,par,branch([(-.583,-.478,-.011,.021),(-.492,-.306,-.019,.893),
       (-.292,-.099,-.031,.69),(-.26,.021,-.037,.013)]),pink,.0081)
    arc("InnerFold"+label,par,branch([(-.085,-.806,-.01,.043),(-.037,-.601,-.018,.78),
       (-.102,-.381,-.029,.794),(-.196,-.258,-.036,.082)]),stitch,.0062)
    for start in [[(-.121,-.334,-.032,.16),(-.096,-.038,-.033,.92),(-.189,.212,-.031,.91),(-.088,.431,-.028,.068)],
        [(-.136,.156,-.033,.21),(.052,.268,-.031,.66),(.247,.349,-.029,.02)],
        [(.299,-.297,-.028,.084),(.392,-.101,-.029,.72),(.487,.131,-.026,.821),(.641,.234,-.018,.014)]]:
        arc("Capillary"+label,par,branch(start),vein,.00107)
    puff('Tuft'+label,par,(-s*.071,.003,.023),(.043,.033,.057),crown,(-.347,.541*s,-s*.314),.21,24)
for s,label in [(-1,'L'),(1,'R')]:
    ear=pivot("Ear"+label,head,(s*.171,.027,.192))
    ear.rotation_euler=(.161,s*.251,-s*.269)
    pinna(ear,label,s)
    # The brow rests against the eye socket. Its high point is toward the bridge.
    eye=pivot("Eye"+label,head,(s*.109,.294,.147))
    eye.rotation_euler[2]=-s*.181
    puff("Socket"+label,eye,(0,-.031,.008),(.102,.078,.097),shadow,(0,.113*s,0),taper=.082,n=44)
    puff("Sclera"+label,eye,(0,.006,.003),(.095,.083,.091),white,(0,.117*s,0),taper=-.006,n=62)
    gaze=pivot("Gaze"+label,eye,(-s*.018,.083,-.008))
    puff("Iris"+label,gaze,(0,0,0),(.045,.011,.045),iris_ring,n=34)
    puff("Pupil"+label,gaze,(0,.004,0),(.033,.01,.035),iris,n=32)
    puff("Spark"+label,gaze,(-.011,.014,.015),(.0086,.0023,.0085),glint,n=16)
    puff("Waterline"+label,gaze,(.011,.013,-.012),(.0029,.002,.003),glint,n=12)
    arc("LowerLid"+label,eye,[(-.087,.019,-.033,.043),(-.047,.041,-.071,.692),
         (0,.048,-.081,.871),(.052,.04,-.066,.871),(.094,.009,-.019,.053)],moss,.01)
    brow=puff('Brow'+label,head,(.114*s,.226,.246),(.122,.081,.031),moss,(-.057,.174*s,-.238*s),taper=.015,n=48)
    for v in brow.data.vertices:
        x,y,z=v.co
        u=x/.122
        v.co.y+=.018-.014*u*u
        v.co.z+=.008-.039*u*u+.007*cos(u*3.14)
    arc('Eyebrow'+label,head,[(s*.011,.302,.251,.178),(s*.066,.305,.271,1.016),
         (s*.141,.284,.252,.876),(s*.211,.237,.208,.047)],moss,.0126)
    # Two articulated sections per limb. The web solver uses these pivot lengths.
    for fore,tag in [(True,'Front'),(False,'Back')]:
        if fore:
            origin=(s*.188,.195,-.053);u=.192;l=.19
        else:
            origin=(s*.221,-.342,-.041);u=.228;l=.212
        upper=pivot(tag+label,pip,origin)
        upper.rotation_euler.x=-.491 if fore else .45
        wide=.067 if fore else .137
        limb=puff(tag+'Arm'+label,upper,(0,.002,-u*.398),(wide,wide*1.242,u*.866),fur,taper=.007,n=32)
        for v in limb.data.vertices:
            t=v.co.z/u
            v.co.x*=1+.273*t;v.co.y*=1+.241*t
        lower=pivot(tag+'Elbow'+label,upper,(0,0,-u))
        lower.rotation_euler.x=.842 if fore else -.829
        b=.047 if fore else .067
        sleeve=puff(tag+'Sleeve'+label,lower,(0,.002,-l*.314),(b,b*1.076,l*.708),crown if fore else fur,n=32)
        for v in sleeve.data.vertices:
            v.co.x*=1+.408*v.co.z/l;v.co.y*=1+.437*v.co.z/l
        puff('Wrist',lower,(0,-.003,-l*.856),(.0261 if fore else .037,.0312 if fore else .043,l*.222),paw,(-.017,0,0),n=22)
        foot=pivot(tag+'Paw'+label,lower,(0,0,-l))
        foot.rotation_euler.x=-.351 if fore else .379
        sculpt_paw(foot,tag,label,s,dermis,tip,pivot,puff)
# Linked local pivots. Each one's neutral axis is -Y.
parent=pip
for i in range(14):
    joint=pivot('Tail%02d'%i,parent,(0,-.547,-.046) if not i else (0,-.113,0))
    a=.0375*(1-i/18)
    b=.0375*(1-(i+1)/18)
    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=a, radius2=b,depth=.114)
    o=bpy.context.object; o.rotation_euler[0]=pi/2
    finish(o,'Segment',tail,joint,(0,-.0565,0))
    puff('Joint',joint,(0,0,0),(a,a,a),tail,n=10)
    parent=joint
puff('Tip',joint,(0,-.1,0),(.01,.017,.01),pink,n=10)
# Convert bevel curves to portable geometry.
for o in list(scene.objects):
    if o.type=='CURVE':
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True); bpy.context.view_layer.objects.active=o
        bpy.ops.object.convert(target='MESH')
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=pip
pip.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(here/'Pip.glb'),export_format='GLB',export_animations=False,export_extras=True,export_cameras=False,export_lights=False)
if "--mesh-only" in __import__('sys').argv:
    raise SystemExit(0)
# Cycles reference coat. Keep true strands out of the runtime file.
from random import Random
from mathutils.noise import noise_vector
random=Random(7)
def comb(base,count,length,material):
    surface=bpy.data.objects[base]
    mesh=surface.data
    mesh.calc_loop_triangles()
    triangles=list(mesh.loop_triangles)
    roots=random.choices(triangles,weights=[t.area for t in triangles],k=count)
    geom=bpy.data.hair_curves.new(base+' fibers')
    geom.add_curves([4]*count)
    strand=bpy.data.objects.new(base+' groom',geom)
    scene.collection.objects.link(strand)
    strand.parent=surface
    points=[]; widths=[]
    for tri in roots:
        a,b,c=(mesh.vertices[i] for i in tri.vertices)
        u=random.random(); v=random.random()
        if u+v>1: u,v=1-u,1-v
        p=a.co*u+b.co*v+c.co*(1-u-v)
        n=(a.normal*u+b.normal*v+c.normal*(1-u-v)).normalized()
        approx=Vector((p.x*.68,-1,p.z*.13-.35))
        tangent=approx-n*approx.dot(n)
        tangent.normalize()
        shape=noise_vector(p*24)
        w=.00068*random.uniform(.55,1.42)
        size=length*random.uniform(.6,1.4)*(1+shape.y*.25)
        if base=='Cheeks' and p.y>.19: size*=.65
        sweep=tangent+Vector((random.uniform(-.14,.14),random.uniform(-.14,.14),random.uniform(-.11,.11)))+shape*.32
        for f,r in [(0,1),(.34,.91),(.74,.61),(1,.06)]:
            points.extend(p+n*(size*(.89*f-.43*f*f)-.001)+sweep*(size*f))
            widths.append(w*r)
    geom.attributes['position'].data.foreach_set("vector",points)
    rad=geom.attributes.get("radius") or geom.attributes.new('radius','FLOAT','POINT')
    rad.data.foreach_set("value",widths)
    geom.materials.append(material)
    geom.update_tag()
comb("Coat",88200,.053,fur)
comb("Cheeks",69100,.036,crown)
for tag in ['Front','Back']:
    for c in ['L','R']:
        comb(tag+'Arm'+c,6510 if tag=='Back' else 2710,.027,fur)
        comb(tag+'Sleeve'+c,2710,.022,crown if tag=='Front' else fur)
        comb('Brow'+c,3020,.022,moss)
for i in range(14):
    t=bpy.data.objects['Tail%02d'%i]
    t.rotation_euler[2]=.106*sin(i*.26+.51)
    t.rotation_euler[0]=-.085*cos(i*.35)
bpy.data.objects["Head"].rotation_euler=(.149,.065,.18)

# Studio setup used only in the Blender file, excluded from the game export.
def point(o,target): o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,pos,color,power,size):
    d=bpy.data.lights.new(name,'AREA'); d.energy=power; d.color=color; d.shape='DISK'; d.size=size
    o=bpy.data.objects.new(name,d); scene.collection.objects.link(o); o.location=pos; point(o,(0,0,.4))
world=bpy.data.worlds.new('Winter evening'); world.color=(.025,.042,.093); scene.world=world
area('Softbox',(1.8,2.5,3.7),(1,.74,.57),260,3.1)
area('Fill',(-2.5,1,1.3),(.53,.72,1),140,2.8)
area('Rim',(-.8,-1.9,1.7),(1,.48,.23),175,1.3)
bpy.ops.mesh.primitive_plane_add(size=1000,location=(0,0,-.007))
finish(bpy.context.object,'Cyclorama',paint("Ink","28405A",.64),None,(0,0,-.007))
bpy.ops.object.camera_add(location=(-2.74,3.67,1.59))
cam=scene.camera=bpy.context.object; cam.data.lens=54; point(cam,(0,-.105,.475))
scene.render.resolution_x=1000; scene.render.resolution_y=730; scene.render.resolution_percentage=100
scene.render.engine='CYCLES'; scene.cycles.samples=24; scene.cycles.use_denoising=True
scene.view_settings.view_transform='AgX'
scene.render.filepath=str(here/'Pip.png')
for a in bpy.context.screen.areas:
    if a.type=='VIEW_3D':
        a.spaces.active.region_3d.view_perspective='CAMERA'
        a.spaces.active.shading.color_type='MATERIAL'
        a.spaces.active.overlay.show_overlays=False
bpy.ops.object.select_all(action='DESELECT')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Pip.blend'),compress=True)
bpy.ops.render.render(write_still=True)

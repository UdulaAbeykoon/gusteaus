"""Two walk-by interiors for the roof windows.

Use Blender in background mode. The window is a boundary at y=0. A live,
off-axis camera looks into this mesh at runtime from the player's position.
Only the diffuse irradiance and the lamp shades are baked into its atlas.
"""
import bpy, math, os, sys, random, time, struct, argparse
from pathlib import Path
from math import sin,cos,pi,tau,radians,atan2,hypot
from mathutils import Vector

ROOT=Path(__file__).resolve().parent
OUT=ROOT.parent/'checks'/'apartments'
OUT.mkdir(parents=True,exist_ok=True)
arg=argparse.ArgumentParser()
arg.add_argument('--size',type=int,default=2048)
arg.add_argument('--samples',type=int,default=64)
arg.add_argument('--room',default='salon')
arg.add_argument('--cpu',action='store_true')
arg.add_argument('--preview',action='store_true')
arg.add_argument('--bake',action='store_true')
arg.add_argument('--save',action='store_true')
args=arg.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
N=args.size
prefix=OUT/args.room
rng=random.Random(12903138)
t0=time.time()
scene=bpy.context.scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=args.samples
scene.cycles.max_bounces=6
scene.cycles.diffuse_bounces=4
scene.cycles.use_denoising=True
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=.024
scene.cycles.adaptive_min_samples=4
scene.world=bpy.data.worlds.new('Hiver')
scene.world.color=(.088,.143,.342)
if not args.cpu:
    prefs=bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type='METAL'
        prefs.refresh_devices()
        for device in prefs.devices: device.use=device.type=='METAL'
        if any(d.use for d in prefs.devices):scene.cycles.device='GPU'
    except Exception:
        print('Cycles will use CPU')
def link(ob):
    scene.collection.objects.link(ob)
    return ob
def linear(c):
    def decode(n):
        u=n/255
        return (u/12.92 if u<=.04045 else ((u+.055)/1.055)**2.4)
    return tuple(decode((c>>s)&255) for s in (16,8,0)) if type(c)==int else c
def paint(col,strength):
    return tuple(x*strength for x in linear(col))
def lamp(x,y,z,power,radius=.073,hue=0xffcd85):
    data=bpy.data.lights.new('Ampoule','POINT')
    data.energy=power
    data.shadow_soft_size=radius
    data.color=linear(hue)
    ob=link(bpy.data.objects.new('Ampoule',data))
    ob.location=(x,y,z)
# Each sheet has a physical texel density and its own lightmap gutter.
# This also keeps the UVs of the fine cloth folds continuous.
sheets=[]
def sheet(w,h,fn,col,steps=(1,1),mat='',density=1.,smooth=False,uv=(1.,1.)):
    nx,ny=steps
    pos=[];tri=[];tex=[];colors=[]
    for j in range(ny+1):
        v=j/ny
        for i in range(nx+1):
            u=i/nx
            p=fn(u,v)
            if i and j:
                d=len(pos);c=d-1;b=d-nx-1;a=b-1
                tri.extend(((a,b,d),(a,d,c)))
            assert abs(p[0]) <= W+.09 and -.4<=p[1]<=D+.09 and -.04<=p[2]<=H+.03, p
            pos.append(p)
            colors.append((*linear(col(u,v) if callable(col) else col),1.))
            tex.append(uv(u,v) if callable(uv) else (u*uv[0],v*uv[1]))
    sheets.append(dict(w=w*density,h=h*density,pts=pos,tri=tri,colors=colors,
                         nx=nx,ny=ny,tex=tex,mat=mat,smooth=smooth))
def quad(p,a,b,col,**kwargs):
    A=Vector(a);B=Vector(b);P=Vector(p)
    sheet(A.length,B.length,lambda u,v:tuple(P+u*A+v*B),col,**kwargs)
def box(x,y,z,w,d,h,col,mat='',density=.65,angle=0,skip=''):
    def place(u,v,k):
        return (x+cos(angle)*u-sin(angle)*v,y+sin(angle)*u+cos(angle)*v,z+k)
    def point(u,v,k):
        return place((u-.5)*w,(v-.5)*d,(k-.5)*h)
    for face,W,H,fn in [('F',w,h,lambda u,v:point(u,0,v)),('B',w,h,lambda u,v:point(1-u,1,v)),
       ('R',d,h,lambda u,v:point(1,u,v)),('L',d,h,lambda u,v:point(0,1-u,v)),
       ('U',w,d,lambda u,v:point(u,v,1)),('D',w,d,lambda u,v:point(u,1-v,0))]:
        if face not in skip:sheet(W,H,fn,col,mat=mat,density=density,uv=(W*1.94,H*1.94))
def turn(x,y,z,profile,col,mat='',n=18,scale=1.,ratio=1.,density=.79,shape=None):
    m=len(profile)-1
    size=sum(hypot(u-a,v-b) for (u,v),(a,b) in zip(profile,profile[1:]))
    def point(u,v):
        r,h=profile[round(v*m)]
        r=max(.000057,r)*scale*(shape(u,v) if shape else 1.)
        return x+r*cos(tau*u),y+r*ratio*sin(tau*u),z+h*scale
    sheet(tau*max(p[0] for p in profile)*scale,size*scale,point,col,(n,m),mat,density,True)
def ball(x,y,z,w,d,h,col,mat='',n=14,density=.63):
    def point(u,v):
        b=(v-.5)*(pi-.001)
        return (x+w*cos(b)*cos(tau*u),y+d*cos(b)*sin(tau*u),z+h*sin(b))
    sheet(tau*max(w,d),pi*h,point,col,(n,max(6,n//2)),mat,density,True)
def rod(a,b,r,col,n=8,mat='',density=.61):
    p=Vector(a);D=Vector(b)-p
    if D.length<.00001:return
    h=D.normalized()
    l=h.orthogonal().normalized()
    t=h.cross(l)
    def at(u,v):
        return tuple(p+D*v+r*(cos(u*tau)*l+sin(u*tau)*t))
    sheet(tau*r,D.length,at,col,(n,1),mat,density,True)
def loft(x,y,z,rows,col,mat='',power=.44,n=44,density=.81):
    # Padded rounded rectangles with a set of welted edges.
    def s(a):return math.copysign(abs(a)**power,a)
    def point(u,v):
        a,b,c=rows[round(v*(len(rows)-1))]
        return x+a*s(cos(u*tau)),y+b*s(sin(u*tau)),z+c
    extent=max(max(a,b) for a,b,h in rows)
    size=sum(math.dist(a,b) for a,b in zip(rows,rows[1:]))
    sheet(tau*extent,size,point,col,(n,len(rows)-1),mat,density,True)

def layout():
    pad=3 if N>=1024 else 2
    # Rotating the charts before sorting gives much denser packing on
    # panelling, skirting boards and rounded wooden mouldings.
    def attempt(res):
        widths={}
        for i,d in enumerate(sheets):
            w=max(3,round(d['w']*res)+1)
            h=max(3,round(d['h']*res)+1)
            widths[i]=(max(w,h)+2*pad,min(w,h)+2*pad,w<h)
        rows=[]
        for i,(w,h,turn) in sorted(widths.items(),key=lambda item:(-item[1][1],-item[1][0])):
            if w>N:return False
            choices=[row for row in rows if row[0]+w<=N]
            if choices:
                q=max(choices,key=lambda r:r[0]-.94*(r[2]-h))
            else:
                y=(rows[-1][1]+rows[-1][2]) if rows else 0
                if y+h>N:return False
                q=[0,y,h];rows.append(q)
            sheets[i]['slot']=(q[0]+pad+.5,q[1]+pad+.5,w-2*pad-1,h-2*pad-1,turn)
            q[0]+=w
        return True
    lo,hi=0,700
    for _ in range(20):
        mid=(lo+hi)/2
        if attempt(mid):lo=mid
        else:hi=mid
    assert attempt(lo),'atlas too small'
    print('Atlas',N,len(sheets),'sheets',round(lo,1),'px per metre',flush=True)

def model():
    layout()
    vertices=[];triangles=[];colors=[];light=[];coordinates=[];ids=[]
    mats=[]
    for d in sheets:
        i=len(vertices)
        vertices.extend(d['pts'])
        triangles.extend((i+a,i+b,i+c) for a,b,c in d['tri'])
        colors.extend(d['colors'])
        coordinates.extend(d['tex'])
        if d['mat'] not in mats:mats.append(d['mat'])
        ids.extend([(mats.index(d['mat']),d['smooth'])]*len(d['tri']))
        x,y,w,h,rotate=d['slot']
        for b in range(d['ny']+1):
            for a in range(d['nx']+1):
                u,v=a/d['nx'],b/d['ny']
                if rotate:u,v=v,1-u
                light.append(((x+u*w)/N,(y+v*h)/N))
    mesh=bpy.data.meshes.new('Faubourg')
    mesh.from_pydata(vertices,[],triangles)
    mesh.update()
    bake=bpy.data.images.new('Éclairage',N,N,float_buffer=True,alpha=False)
    ob=link(bpy.data.objects.new('Appartement',mesh))
    for name in mats:
        mat=bpy.data.materials.new(name or 'Diffuse')
        mat.use_nodes=True
        tree=mat.node_tree
        tree.nodes.clear()
        new=tree.nodes.new
        def feed(a,b):tree.links.new(a,b)
        color=new('ShaderNodeAttribute');color.attribute_name='Pigment'
        shade=color.outputs['Color']
        if name and not name.startswith('emit'):
            uv=new('ShaderNodeUVMap');uv.uv_map='Textile'
            pic=new('ShaderNodeTexImage')
            path=ROOT/'materials'/(name+'_Diffuse.jpg') if name!='fresco' else ROOT/'fresco.png'
            pic.image=bpy.data.images.load(str(path),check_existing=True)
            feed(uv.outputs[0],pic.inputs[0])
            tint=new('ShaderNodeMixRGB');tint.blend_type='MULTIPLY'
            tint.inputs[0].default_value=1.
            feed(shade,tint.inputs[1]);feed(pic.outputs[0],tint.inputs[2])
            shade=tint.outputs[0]
        output=new('ShaderNodeOutputMaterial')
        if name.startswith('emit'):
            node=new('ShaderNodeEmission')
            node.inputs['Strength'].default_value=float(name[4:])
        else:
            node=new('ShaderNodeBsdfDiffuse')
        feed(shade,node.inputs['Color']);feed(node.outputs[0],output.inputs['Surface'])
        dest=new('ShaderNodeTexImage');dest.image=bake
        tree.nodes.active=dest
        mesh.materials.append(mat)
    pigment=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    for i,c in enumerate(colors):pigment.data[i].color=c
    uv=mesh.uv_layers.new(name='Textile')
    for i,loop in enumerate(mesh.loops):uv.data[i].uv=coordinates[loop.vertex_index]
    uv=mesh.uv_layers.new(name='Lightmap')
    for i,loop in enumerate(mesh.loops):uv.data[i].uv=light[loop.vertex_index]
    mesh.uv_layers.active_index=1;uv.active_render=True
    for poly,(m,smooth) in zip(mesh.polygons,ids):
        poly.material_index=m
        poly.use_smooth=smooth
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    print(len(vertices),'vertices',len(triangles),'triangles',flush=True)
    if args.bake:
        with open(str(prefix)+'.bin','wb') as f:
            f.write(struct.pack('<II',len(vertices),len(triangles)*3))
            # Convert Blender coordinates to a right-handed Three.js room.
            for (x,y,z),(u,v) in zip(vertices,light):
                f.write(struct.pack('<hhhHH',round(x*6000),round(z*6000),round(-y*6000),round(u*65535),round(v*65535)))
            for a,b,c in triangles:f.write(struct.pack('<III',a,b,c))
    return bake

def render():
    bake=model()
    camera=link(bpy.data.objects.new('Lucarne',bpy.data.cameras.new('Lucarne')))
    scene.camera=camera
    camera.location=(0.,-.53,1.52)
    camera.rotation_euler=(radians(90),0,0)
    camera.data.lens=23.
    scene.render.resolution_x=768;scene.render.resolution_y=640
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    if args.save:
        bpy.ops.file.pack_all()
        bpy.ops.wm.save_as_mainfile(filepath=str(prefix)+'.blend')
    if args.preview:
        scene.view_settings.view_transform='AgX'
        scene.render.filepath=str(prefix)+'-view.png'
        bpy.ops.render.render(write_still=True)
    if args.bake:
        scene.render.bake.target='IMAGE_TEXTURES'
        scene.render.bake.margin_type='EXTEND'
        scene.render.bake.margin=3 if N>=1024 else 2
        scene.render.bake.use_clear=True
        scene.render.bake.use_pass_glossy=False
        scene.render.bake.use_pass_transmission=False
        scene.render.bake.use_pass_emit=True
        bpy.ops.object.bake(type='COMBINED')
        scene.view_settings.view_transform='Standard'
        scene.view_settings.exposure=-2
        scene.render.image_settings.color_mode='RGB'
        scene.render.image_settings.color_depth='8'
        bake.save_render(str(prefix)+'-atlas.png',scene=scene)
    print('Done',time.time()-t0,flush=True)


gold=0xd59a46;umber=0x65372b;ebony=0x371f20;ivory=0xffe4bc
W,D,H=2.286,4.22,3.036

velvet='velour_velvet'
silk='quatrefoil_jacquard_fabric'
timber='lacquered_cherry_wood'
grain='kitchen_wood'
stone='marble_01'
plaster=0xffeed9
music=args.room=='music'

def shell():
    quad((-W,0,0),(2*W,0,0),(0,D,0),0xffead8,mat='herringbone_parquet',uv=(2.18,2.),density=.766)
    quad((-W,D,H),(2*W,0,0),(0,-D,0),0xffefdc,density=.66)
    paper=0x637269 if music else 0xd6a570
    quad((-W,D,0),(2*W,0,0),(0,0,H),paper)
    for s in [-1,1]:
        quad((s*W,0 if s<0 else D,0),(0,-s*D,0),(0,0,H),paper,density=.864)
        quad((s*W,0,0),(-s*(W-.673),0,0),(0,0,H),0xaba69a,density=.452)
    # A hand-run cornice and framed panels along three walls. The thinner
    # rails keep their silhouette at a glancing angle through the glass.
    def trim(z,w,d,c,extra=0):
        box(0,D-d*.5+extra,z,2*W,d,w,c,density=.591,skip='BLR')
        for s in [-1,1]:
            box(s*(W-d*.5+extra),D*.5,z,d,D,w,c,density=.531,skip='FB'+('R' if s>0 else 'L'))
    trim(H-.089,.178,.064,ivory)
    trim(H-.144,.018,.078,gold)
    trim(H-.128,.022,.08,plaster)
    trim(H-.045,.09,.112,plaster)
    trim(H-.021,.023,.152,ivory)
    panel=0x302d27 if music else 0x8c472e
    trim(.413,.826,.031,panel)
    trim(.067,.134,.081,ebony)
    trim(.137,.016,.086,umber)
    trim(.781,.061,.064,umber)
    trim(.812,.022,.074,gold)
    trim(.847,.061,.086,umber)
    for i in range(-3,4):
        box(i*.719,D-.043,.46,.048,.032,.676,umber,density=.6,skip='BUD')
    for s in [-1,1]:
        for i in range(6):
            box(s*(W-.044),.29+i*.7,.46,.031,.052,.661,umber,density=.6,skip='UD')
    for s in [-1,1]:
        x=s*(W-.032)
        for j in range(3):
            y=.69+j*1.34
            for t in [-1,1]:
                box(x,y+t*.561,1.863,.027,.028,1.687,0xe9c294,density=.5,skip='UD')
                box(x,y,1.863+t*.843,.029,1.15,.03,0xe9c294,density=.5,skip='FB')
    # The narrow edges of a rug remain visible beneath the table.
    quad((-1.708,.714,.012),(3.416,0,0),(0,2.784,0),0xffd8b2,mat=silk,uv=(2.65,2.19))
    for s in [-1,1]:
        for n in [0,1]:
            quad((s*(1.567+n*.074)-.017,.742,.013),(.034,0,0),(0,2.735,0),gold)
            quad((-1.672,2.093+s*(1.281+n*.074),.013),(3.344,0,0),(0,.034,0),gold)

def curtains():
    rod((-.976,.237,2.477),(.976,.237,2.477),.024,gold)
    for s in [-1,1]:
        ball(.997*s,.237,2.477,.061,.045,.043,gold)
        # Large gathered folds, separate silk lining and a smaller braid.
        def at(u,v,front=0):
            t=(u if s>0 else 1-u)
            z=.077+v*2.38
            gather=math.exp(-((v-.461)/.127)**2)
            opening=.213+.124*math.cos(3.1*(v-.451))+.061*math.sin(v*6.191)+(.09 if music else 0)
            inner=opening+.122*gather-.082*v
            lng=.948-.151*gather
            a=t*5.83*tau+.262*sin(v*5.7+3*t)
            x=s*(inner+(lng-inner)*t+.018*cos(a-.14)*(1-gather))
            y=.204+.041*cos(a)*(1-.585*gather)+.021*cos(1.43*a+3*v)+.039*cos(7.3*v)+front
            return (x,y,z+.012*sin(a)*((1.-v)**3))
        def col(u,v):
            silk=(.49+.51*cos(39*u+sin(22*v)))*(.5+.5*cos(69*v))
            return paint(0xd47457 if music else 0xffdc93,.782+.337*silk)
        sheet(.973,2.428,at,col,(78,34),density=1.479,smooth=True)
        sheet(.027,2.428,lambda u,v:at(.022*u if s>0 else 1-.022*(1-u),v,-.003),gold,
              (4,36),density=1.44,smooth=True)
        for i in range(6):
            x,y,z=at(i/5,1)
            rod((x,y,z),(x,.237,2.472),.011,umber)
        x,y,z=at(.5,.461)
        ball(x,y-.028,z,.172,.067,.044,gold)
        end=(x-.051*s,y-.088,z-.223)
        rod((x,y-.067,z),end,.009,gold)
        turn(*end,[(.039,-.083),(.018,-.014),(.022,.005),(.012,.027)],gold,n=16)
        # A cool tint from outside falls over the curtain and brass moulding.
    lamp(-.09,-.66,1.73,38,.67,0xb2ceff)
    for s in [-1,1]:
        lamp(s*.529,-.119,1.093,6.4,.293,0xffc268)
        # Pin lights and brass rings on the curtain rod.
        for n in range(8):
            x=s*(.254+.088*n)
            ball(x,.232,2.442,.015,.015,.015,0xffbb67,'emit3.1',n=8)

def shades(x,y,z,r,base=0,colour=0xffc673,style=0):
    stem=z-base
    turn(x,y,base,[(.012,.001),(.131,.001),(.134,.019),(.125,.042),(.089,.054),
            (.062,.086),(.023,.091),(.019,.103),(.018,stem-.1),(.073,stem-.03),
            (.056,stem+.027)],gold,n=20)
    turn(x,y,base+.09,[(.037,0),(.067,.054),(.034,.122),(.031,.211),(.066,.25),(.034,.31)],umber,n=18)
    # A pleated shade and its two rolled silk edges, open at both ends.
    turn(x,y,z,[(r,-r*.569),(.73*r,.569*r)],lambda u,v:paint(colour,1.13+.394*cos(44.*tau*u)),'emit3.4',n=88,density=1.52,
         shape=lambda u,v:1+.033*cos(44*tau*u))
    for h,R in ((-r*.569,r),(.569*r,.73*r)):
        turn(x,y,z+h,[(R,-.0065),(R+.005,0),(R,.0065)],gold,n=36)
    lamp(x,y,z+.099,52 if style else 41,r*.33,0xffbb72)
    lamp(x,y,z-.166,36,r*.319,0xffc47d)


def painting(x,y,z,w,h,variant=0):
    sheet(w,h,lambda u,v:(x+w*(u-.5),y,z+h*(v-.5)),paint(ivory,1.17),mat='fresco',
          density=1.59,uv=lambda u,v:(variant*.5+.032+.439*u,.204+v*.619))
    for a,b,offset,tint in [(.061,.037,.07,umber),(.049,.023,.057,0xeeae47),(.037,.043,.036,0xeec57a),
                                (.013,.046,.013,ebony),(.027,.039,.001,0xf8c55a)]:
        for s in [-1,1]:
            box(x,y-b*.39,z+s*(h*.5+offset),w+offset*2+a,b,a,tint,density=.63,skip='B')
            box(x+s*(w*.5+offset),y-b*.39,z,a,b,h+2*offset,tint,density=.63,skip='BUD')
    for i in (-1,1):
        for j in (-1,1):
            ball(x+i*(w*.5+.048),y-.037,z+j*(h*.5+.048),.051,.028,.051,gold,n=10)
def lounge(x,y):
    red=0x901b2c if not music else 0x306268
    # French settee. A turned leg under each roll and a low hardwood rail.
    for s in [-1,1]:
        for f in [-1,1]:
            turn(x+s*.821,y+f*.341,.015,[(.031,0),(.049,.032),(.031,.051),(.056,.138),(.077,.174)],ebony,n=12)
    box(x,y,.217,1.857,.854,.135,umber)
    box(x,y-.428,.259,1.817,.028,.03,gold)
    for s in [-1,1]:
        loft(x+s*.417,y-.056,.287,[(.001,.001,0),(.364,.337,.006),(.397,.362,.016),
            (.407,.382,.034),(.415,.391,.079),(.413,.388,.138),(.406,.372,.154),
            (.386,.369,.173),(.222,.221,.206),(.001,.001,.222)],red,n=28)
        # Scrolled arms flare out above a shallow gold band.
        loft(x+s*.892,y,.285,[(.13,.421,0),(.121,.427,.255),(.12,.448,.323),
            (.14,.453,.381),(.164,.476,.401),(.149,.453,.44),(.103,.36,.476),(.001,.001,.502)],red,n=28)
        ball(x+s*.889,y-.412,.689,.149,.068,.12,umber)
        ball(x+s*.889,y-.472,.69,.112,.03,.086,gold,n=12)
        ball(x+s*.889,y-.501,.695,.073,.03,.063,red,n=12)
        ball(x+s*.889,y-.529,.695,.014,.01,.014,gold,n=8)
    def tuft(u,v):
        a=(u-.5)*1.732
        edge=.104*cos(u*tau*1.28-.88)
        poke=(.5+.5*cos(u*10*tau+v*tau))*(.5+.5*cos(v*4*tau))
        return x+a,y+.22+.173*v+.037*poke,yBack(v,edge)
    def yBack(v,edge):return .365+(.651+edge)*v
    sheet(1.73,.811,tuft,lambda u,v:paint(red,.937+.093*sin(39.*u)*sin(29*v)),(74,24),density=1.09,smooth=True)
    for i in range(10):
        for j in range(1,4):
            t=(i+.6-j*.111)/10.
            a,b,c=tuft(t,j/4)
            ball(a,b-.024,c,.012,.012,.012,0xc77b51,n=8)
    for i in range(12):
        a,b,c=tuft(i/12,1)
        l,m,n=tuft((i+1)/12,1)
        rod((a,b,c),(l,m,n),.035,umber)
        rod((a,b-.022,c+.007),(l,m-.022,n+.007),.021,gold)
    # A pair of piped cushions in lighter velvet.
    for s in [-1,1]:
        def point(u,v):
            w=(u-.5)*.47
            h=(v-.5)*.437
            return x+s*.536+w+s*h*.26,y+.04-.105*sin(pi*v)*sin(pi*u)+h*.41,.689+h-s*w*.311
        sheet(.533,.51,point,0xffb947 if s>0 else 0xffd6ab,(13,13),density=.971,smooth=True)
        for edge in [0.,1.]:
            rod(point(0,edge),point(1,edge),.01,gold)
            rod(point(edge,0),point(edge,1),.01,gold)

def fire():
    x,y=.21,D-.288
    # Carved stone fire surround with a brass recirculating grate.
    box(x,y-.125,.046,1.834,.813,.092,0xc88e68,stone)
    box(x,D-.108,.621,1.17,.088,1.11,0x24131a)
    for s in [-1,1]:
        u=x+s*.616
        box(u,y,.617,.258,.478,1.154,0xfdd7a5,stone)
        box(u,y-.207,.51,.183,.083,.772,ivory,stone)
        for i in [-1,0,1]:rod((u+.059*i,y-.259,.211),(u+.059*i,y-.259,.899),.016,gold)
        for z,w,d,h,col in [(.154,.311,.54,.171,0xebcea0),(.986,.326,.56,.223,plaster),(1.09,.371,.583,.053,gold)]:
            box(u,y,z,w,d,h,col,stone)
        ball(u,y-.299,.988,.081,.033,.081,0xd8a159,n=12)
        box(x+s*.509,y+.021,.556,.054,.411,.841,ebony)
        turn(x+s*.41,y-.272,.072,[(.056,0),(.062,.042),(.022,.088),(.012,.261),(.035,.301),(.02,.337)],gold,n=12)
    for z,w,d,h,col in [(.961,1.437,.433,.292,ivory),(1.112,1.583,.537,.057,gold),(1.164,1.701,.622,.063,plaster)]:
        box(x,y,z,w,d,h,col,stone)
    for i in range(-5,6):
        box(x+.087*i,y-.218,.291,.018,.014,.39,ebony,density=.581)
        a=.06+rng.random()*.106
        turn(x+.087*i,y-.206,.122,[(.024,0),(.062,.035),(.055,.089),(.037,.127),(.001,.137+a)],0xff5712,'emit5.8',n=8)
    for h in [.144,.347,.467]:rod((x-.467,y-.234,h),(x+.467,y-.234,h),.017,umber)
    lamp(x,y-.124,.351,51,.17,0xff691a)
    painting(x,D-.081,1.965,1.271,1.106,int(music))
    for s in [-1,1]:
        X=x+s*.619
        turn(X,y-.073,1.195,[(.06,0),(.063,.017),(.012,.057),(.013,.209),(.041,.243)],gold,n=12)
        turn(X,y-.073,1.438,[(.019,0),(.019,.133),(.001,.133)],ivory,n=10)
        ball(X,y-.073,1.609,.012,.012,.033,0xffc479,'emit11',n=10)
        lamp(X,y-.073,1.634,3.9,.031,0xffa449)



def piano():
    # Upright with inlaid fallboard, offset ebony sharps and brass pedals.
    X,Y=.146,3.143
    def at(x,y,z,w,d,h,col,mat='',**kw):
        box(X+x,Y+y,z,w,d,h,col,mat,**kw)
    at(0,.122,.786,1.614,.355,1.514,0x4d291d)
    at(0,-.078,.375,1.507,.123,.581,0x754226,timber)
    for s in (-1,1):
        at(.766*s,-.122,.402,.137,.556,.808,umber)
        at(.756*s,-.117,.808,.178,.585,.096,0xa86641)
        turn(X+.701*s,Y-.474,.013,[(.044,0),(.036,.044),(.056,.092),(.031,.166),
                                      (.017,.45),(.062,.624),(.084,.689)],ebony,n=14)
        ball(X+.701*s,Y-.481,.541,.059,.059,.051,gold,n=10)
        at(.786*s,.057,1.097,.067,.294,.812,0x633526)
        at(.783*s,-.092,1.133,.062,.045,.583,gold)
    at(0,-.327,.693,1.617,.588,.076,ebony)
    at(0,-.623,.681,1.645,.027,.062,gold)
    at(0,-.341,.724,1.377,.54,.027,ebony)
    for i in range(52):
        u=(i-25.5)*.02572
        at(u,-.428,.749,.024,.38,.027,0xffedbc,density=.831,skip='BLRD')
        if i%7 not in (1,4) and i<51:
            at(u+.01286,-.347,.773,.0142,.231,.043,0x180e0a,density=.813,skip='BD')
    at(0,-.19,.832,1.451,.265,.106,0x693521)
    for h in [.893,1.424,1.49]:
        at(0,-.071,h,1.585,.047,.014,gold)
    for i in [-1,0,1]:
        at(i*.125,-.292,.073,.048,.366,.027,gold)
        ball(X+i*.125,Y-.479,.073,.024,.043,.015,gold,n=10)
    at(0,-.09,1.037,.638,.081,.28,0x391f20)
    at(0,-.134,.904,.685,.166,.047,gold)
    for s in [-1,1]:
        sheet(.208,.315,lambda u,v:(X+.21*(u if s>0 else u-1),Y-.202+v*.081+.019*cos(pi*u),.931+.288*v),
             0xffeedb,density=1.76)
        for j in range(10):
            y=-.228+j*.007
            at(s*.107,y,.965+j*.024,.168,.006,.0031,0x62574b,skip='BLRUD')
            for k in range(3):
                at(s*(.039+(.149*rng.random())),y-.004,.969+j*.024,.009,.007,.009,ebony,skip='BLRUD')
    at(0,.099,1.558,1.706,.493,.051,0x69422c)
    at(0,.095,1.531,1.688,.432,.021,gold)
    loft(X,Y-1.122,.422,[(.271,.126,0),(.389,.184,.029),(.411,.196,.084),
                 (.392,.191,.126),(.32,.144,.147),(.01,.01,.152)],0x5e3926,n=32)
    for sx in (-1,1):
        for sy in (-1,1):turn(X+sx*.288,Y-1.122+sy*.101,.01,
            [(.027,0),(.033,.033),(.022,.108),(.029,.256),(.043,.331),(.037,.453)],umber,n=10)
    painting(-.299,D-.077,2.014,1.24,1.081,1)
    shades(.703,Y+.164,2.115,.171,1.587,0xffcd79)
    lamp(-.12,Y-.324,1.29,11,.094,0xffd691)


def library(x,y):
    # Vellum, cloth and stamped leather spines.
    books=[0x8b3527,0x502421,0x353931,0x56572d,0xb36732,0x2c3e47,0x885a35,0xce9151]
    box(x,y+.123,1.18,1.006,.088,2.322,0x2d1012)
    for s in [-1,1]:
        box(x+.497*s,y,1.219,.079,.418,2.413,0x3b2324)
        box(x+.497*s,y-.201,1.219,.025,.046,2.413,0xcca56a)
    box(x,y,2.424,1.164,.489,.071,0x583329)
    box(x,y-.004,2.369,1.105,.453,.041,gold)
    for i in range(6):
        h=.091+i*.381
        box(x,y,h,.991,.41,.061,umber)
        j=x-.437
        while j<x+.391:
            width=.041+rng.random()*.061
            height=.187+rng.random()*.117
            z=h+.031+.5*height
            Y=y-.064+rng.random()*.033
            X=j+width*.5
            box(X,Y,z,width,.234,height,books[rng.randrange(len(books))],density=.851,skip='BD')
            if rng.random()>.44:
                box(X,Y-.119,z+.233*height,width*.856,.006,.03,0xcd9a4a,density=1.,skip='BLRUD')
            j+=width+.004

def table(x,y):
    turn(x,y,0,[(.012,.01),(.224,.012),(.231,.02),(.148,.051),(.092,.063),(.073,.082),
            (.047,.114),(.027,.193),(.061,.329),(.03,.446),(.071,.542),(.216,.587)],umber,n=20)
    turn(x,y,.586,[(.067,0),(.362,0),(.369,.031),(.36,.049),(.027,.051)],0x966532,n=36)
    turn(x,y,.636,[(.365,-.014),(.364,.001),(.289,.003),(.001,.003)],0xffdbc3,stone,n=32,density=1.)
    for i in range(3):
        c=[0x4a3831,0xa04229,0x786632][i]
        z=.644+.037*i
        for s in [0,.031]:
            box(x-.106,y-.097,z+s,.219,.145,.008,c,angle=.22*i)
        box(x-.105,y-.098,z+.016,.21,.136,.026,ivory,angle=.22*i)
    turn(x+.134,y,.639,[(.063,0),(.051,.016),(.046,.061),(.081,.129),(.078,.174),(.028,.217),
         (.024,.296),(.033,.309),(.024,.315)],0x83998d,n=22,density=.985)
    for i in range(10):
        a=i*2.39996
        p=(x+.134+(.117 if i>3 else .068)*cos(a),y+.115*sin(a),1.095+.116*rng.random())
        rod((x+.134,y,.919),p,.003,0x364529,n=5)
        ball(*p,.047,.033,.041,[0xd65437,0xffd4bb,0xefbf51,0xa71b1e][i%4],n=9)
def ceiling():
    x,y=-.033,2.399
    turn(x,y,2.474,[(.031,0),(.046,.025),(.017,.123),(.012,.47),(.093,.514),(.165,.551)],gold,n=20)
    for i in range(5):
        a=i*tau/5
        def loc(r,z):return (x+r*cos(a),y+r*sin(a),z)
        chain=[loc(.026,2.552),loc(.179,2.461),loc(.263,2.472),loc(.32,2.571)]
        for p,q in zip(chain,chain[1:]):rod(p,q,.012,gold)
        turn(*loc(.32,2.563),[(.015,0),(.067,.031),(.069,.071),(.081,.091),(.016,.114)],
              0xffcc83,'emit4.7',n=14)
        ball(*loc(.32,2.718),.019,.019,.06,0xffdc94,'emit8.5',n=8)
        ball(*loc(.235,2.401),.014,.014,.056,0xffb147,n=10)
    lamp(x,y,2.628,56,.287,0xffca8c)

def furnish():
    if music:
        library(-1.523,3.61)
        library(1.555,3.843)
        piano()
        table(-1.028,1.596)
        shades(-.737,2.291,1.56,.221,colour=0xffb864)
        lamp(-.121,.648,1.476,13,.212,0xffc772)
    else:
        fire()
        lounge(-.909,2.292)
        library(1.613,3.699)
        library(-1.526,3.731)
        table(-.272,1.38)
        shades(.729,2.525,1.619,.263)
        lamp(0,3.385,2.332,17,.171)
    ceiling()

shell()
curtains()
furnish()
render()

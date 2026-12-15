"""Plantar and dorsal sculpt in Blender coordinates, +Y towards the nails.
Each pad, web and toe belongs to one closed surface. The digital pivots
and nail beds transfer to the run-time flexor rig in src/hero/paws.js.
The dimensions are stylized, especially the breadth of the foot.
"""
import numpy as np
import bpy
from math import pi, sin, cos, sqrt

def surface_net(field, step, start):
    # Put each vertex at the mean signed zero crossing of the cell's edges.
    grid=np.zeros((*field.shape,4),np.float32)
    hits=[]
    for a in range(3):
        u=(a+1)%3;v=(a+2)%3
        neighbour=np.roll(field,-1,a)
        edge=(field<0)!=(neighbour<0)
        p=np.argwhere(edge)
        t=field[edge]/(field[edge]-neighbour[edge])
        q=p.astype(np.float32)
        q[:,a]+=t
        crossing=np.column_stack((q,np.ones(len(q))))
        ring=[]
        for j,k in [(0,0),(1,0),(1,1),(0,1)]:
            x=p.copy()
            x[:,u]-=j;x[:,v]-=k
            grid[tuple(x.T)]+=crossing
            ring.append(x)
        hits.append((ring,field[edge]<0))
    mask=grid[:,:,:,3]>0
    look=np.zeros_like(field,dtype=np.int32)
    look[mask]=np.arange(mask.sum())
    verts=grid[mask]
    coords=verts[:,:3]/verts[:,3:]
    faces=[]
    for ring,side in hits:
        loop=np.stack([look[tuple(x.T)] for x in ring],axis=1)
        loop[~side]=loop[~side,::-1]
        faces.append(loop)
    # Integrate self-occlusion at two radii. Extra darkening around
    # interdigital folds travels with the skin when the digits curl.
    shade=np.zeros(len(verts))
    for j in range(52):
        a=2.39996323*j;h=1-(j+.5)/26;r=sqrt(1-h*h)
        shift=np.array([cos(a)*r,h,sin(a)*r])*(.0061 if j%2 else .0147)/step
        q=np.clip(np.rint(coords+shift).astype(np.int32),0,np.array(field.shape)-1)
        shade+=np.clip(.5-field[tuple(q.T)]/.0028,0,1)
    tone=np.clip((shade-21.)/22,0,1)
    quads=np.concatenate(faces)
    # Ambiguous diagonal crossings in a web can leave four incident
    # faces on one edge even when the Euler characteristic is two.
    edges=np.sort(np.stack([quads.ravel(),np.roll(quads,-1,axis=1).ravel()],axis=1),axis=1)
    unique,counts=np.unique(edges,axis=0,return_counts=True)
    if np.any(counts!=2) or len(verts)-len(unique)+len(quads)!=2:
        raise ValueError('Unresolved pad topology at '+str(step)+' m per grid cell')
    return coords*step+start,quads,tone

def sculpt_paw(foot,tag,label,side,material,nail,pivot,puff):
    fore=tag=='Front'
    step=.0028 if fore else .00326
    start=np.array([-step*(36 if fore else 31),-.055 if fore else -.12,-.06])
    end=np.array([.101,.162 if fore else .224,.062])
    x,y,z=np.ogrid[tuple(slice(a,b,step) for a,b in zip(start,end))]
    field=np.full((x.shape[0],y.shape[1],z.shape[2]),.1,dtype=np.float32)
    def smooth(f,k):
        d=np.maximum(0,k-np.abs(field-f))
        field[:]=np.minimum(field,f)-(.25/k)*d*d
    def oval(c,r,k=.005):
        a,b,h=c;w,d,t=r
        f=np.sqrt(((x-a)/w)**2+((y-b)/d)**2+((z-h)/t)**2)-1
        smooth(f*min(r),k)
    if fore:
        oval((0,.016,.0007),(.041,.044,.0216))
        oval((0,.038,.0006),(.049,.025,.0193),.006)
        # A vestigial radial tubercle sits on the medial side.
        oval((-side*.034,.016,-.006),(.0127,.019,.014),.006)
        for a in [-1,1]:
            oval((a*.015,.003,-.0187),(.0126,.015,.0134))
        for a in [-1,0,1]:
            oval((a*.024,.038-abs(a)*.002,-.0189),(.0131,.0149,.0141))
        lengths=[.087,.103,.097,.076]
        roots=[.032,.042,.041,.031]
    else:
        oval((0,-.027,.002),(.036,.062,.0229))
        oval((0,.036,.0013),(.046,.067,.0225),.007)
        oval((0,.08,.0001),(.058,.037,.02),.007)
        oval((-side*.005,-.047,-.0164),(.0182,.026,.0184))
        for a in [-2,-1,0,1,2]:
            oval((a*.0204,.082-abs(a)**2*.0061,-.0191),(.0124,.0184,.0161))
        lengths=[.063,.085,.098,.091,.072]
        roots=[.071,.088,.094,.091,.076]
    for j,L in enumerate(lengths):
        q=j-(len(lengths)-1)*.5
        by=roots[j]
        # The left and right feet are anatomical mirrors. In the glTF
        # file the digital index still runs from medial to lateral.
        bx=q*(.0263 if fore else .0268)*side
        bz=-.0049 if fore else -.0057
        spread=q*side*(.097 if fore else .092)
        tangent=x-bx
        radial=tangent*cos(spread)-(y-by)*sin(spread)
        forward=(tangent*sin(spread)+(y-by)*cos(spread))
        mid=np.clip(forward/L,0,.872)
        joint=np.exp(-((mid-.51)/.129)**2)
        tip=np.exp(-((mid-.862)/.168)**2)
        crease=np.exp(-((mid-.604)/.024)**2)+.64*np.exp(-((mid-.363)/.027)**2)
        distance=forward-L*mid
        base=(.01169 if fore else .01169)*(1-.043*abs(q))
        radius=base*(1+.116*joint+.177*tip-.082*crease-.083*mid)
        arch=.0032*np.sin(mid*pi*1.497)-.0042*mid
        height=z-bz-arch
        f=np.sqrt(radial**2+distance**2+(height/(1.104+.211*tip))**2)-radius
        # Blend only the first few millimetres into the palm. Gaps
        # between the long digits must survive at full extension.
        smooth(f,.00004+.0094*np.clip(1-forward/.026,0,1))
        X=bx+L*.851*sin(spread);Y=by+L*.851*cos(spread)
        oval((X,Y,-.0175 if fore else -.0184),(base*.924,L*.174,.0147 if fore else .0159),.0033)
        P=pivot(tag+'Digit'+label+str(j),foot,(bx,by,bz))
        P.rotation_euler[2]=-spread
        P["span"]=L
        joint=pivot(tag+'Tip'+label+str(j),P,(0,L*.51,.001))
        # Bed just under the dorsal skin. The old pad-centre height
        # buried the horn inside the finger when the tip curled.
        cap=puff('Nail',joint,(0,L*.434,.0049),(.0056 if fore else .0058,.0119,.0041),nail,(-.433,0,0),taper=.531,n=18)
        for v in cap.data.vertices:
            v.co.z-=.00456*(v.co.y/.0119)**2
    verts,faces,ao=surface_net(field,step,start)
    name='Pad'+tag+label
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts.tolist(),[],faces.tolist())
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent=foot
    for poly in mesh.polygons:poly.use_smooth=True
    colors=mesh.color_attributes.new(name='Dermis',type='FLOAT_COLOR',domain='POINT')
    on_palm=np.clip((-verts[:,2]-.011)/.013,0,1)
    joint_fold=np.exp(-((verts[:,1]-(.036 if fore else .074))/.011)**2)
    vein=.5+.5*np.sin(verts[:,0]*416+verts[:,1]*122+np.cos(verts[:,2]*266))
    light=1-ao*.592-joint_fold*.073+vein*.062
    color=np.stack((light*(1+.102*on_palm),light*(.971-.269*ao-.039*on_palm),light*(1-.231*ao),np.ones(len(verts))),axis=1)
    color[:,:3]*=np.array([.629,.142,.176])
    colors.data.foreach_set("color",color.astype(np.float32).ravel())
    mesh.materials.append(material)
    return obj


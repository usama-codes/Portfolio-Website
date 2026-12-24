import bpy, math, random, os
from mathutils import Vector, Matrix
T=os.path.expanduser('~/.cache/walls-render/tex/')
def reset(samples=32,w=960,h=600,pct=100):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles
    c.device='CPU'; c.samples=samples; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=5; c.diffuse_bounces=3; c.glossy_bounces=2; c.transmission_bounces=2; c.caustics_reflective=False; c.caustics_refractive=False
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=pct; s.render.threads_mode='FIXED'; s.render.threads=10
    s.view_settings.view_transform='AgX'; s.render.image_settings.file_format='PNG'
    return s
def sky(name,strength,rot=0,visible_strength=None):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; n=w.node_tree; N=n.nodes; L=n.links
    bg=N['Background']; e=N.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load(T+name+'.hdr')
    m=N.new('ShaderNodeMapping'); t=N.new('ShaderNodeTexCoord'); m.inputs['Rotation'].default_value[2]=math.radians(rot)
    L.new(t.outputs['Generated'],m.inputs[0]); L.new(m.outputs[0],e.inputs[0]); L.new(e.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=strength
    if visible_strength is not None:
        b2=N.new('ShaderNodeBackground'); L.new(e.outputs[0],b2.inputs[0]); b2.inputs[1].default_value=visible_strength
        lp=N.new('ShaderNodeLightPath'); mx=N.new('ShaderNodeMixShader'); L.new(lp.outputs['Is Camera Ray'],mx.inputs[0]); L.new(bg.outputs[0],mx.inputs[1]); L.new(b2.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],N['World Output'].inputs[0])
def sun(energy,direction,angle=.6,color=(1,.93,.82)):
    l=bpy.data.lights.new('sun','SUN'); l.energy=energy; l.angle=math.radians(angle); l.color=color
    o=bpy.data.objects.new('sun',l); bpy.context.collection.objects.link(o); o.rotation_euler=Vector(direction).to_track_quat('-Z','Y').to_euler(); return o
def mat(name,tex=None,size=4,color=None,sat=1,val=1,rough=None,bump=1,coord='UV',macro=0,streak=0,tint=None,box=False,emit=None,disp=.05,contrast=0,course=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; N=n.nodes; L=n.links; p=N['Principled BSDF']; p.inputs['Specular IOR Level'].default_value=.3
    if emit: p.inputs['Emission Color'].default_value=(*emit[0],1); p.inputs['Emission Strength'].default_value=emit[1]
    if color: p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Roughness'].default_value=rough or .85
    if not tex: return m
    tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/size,)*3; L.new(tc.outputs[coord],mp.inputs[0])
    def img(k,cs,vec=mp):
        i=N.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(T+f'{tex}_{k}.jpg',check_existing=True); i.image.colorspace_settings.name=cs
        if box: i.projection='BOX'; i.projection_blend=.2
        L.new(vec.outputs[0],i.inputs[0]); return i
    d=img('d','sRGB'); col=d.outputs[0]
    def noise(scale,vscale=(1,1,1),detail=6):
        q=N.new('ShaderNodeMapping'); q.inputs['Scale'].default_value=vscale; L.new(tc.outputs[coord],q.inputs[0]); z=N.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=scale; z.inputs['Detail'].default_value=detail; L.new(q.outputs[0],z.inputs[0]); return z
    def ramp(src,a,b,c0,c1):
        r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=a; r.color_ramp.elements[1].position=b; r.color_ramp.elements[0].color=(*c0,1); r.color_ramp.elements[1].color=(*c1,1); L.new(src,r.inputs[0]); return r
    def mix(a,b,f,mode='MIX'):
        x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type=mode; x.inputs[0].default_value=f if isinstance(f,(int,float)) else 1
        if not isinstance(f,(int,float)): L.new(f,x.inputs[0])
        L.new(a,x.inputs[6]); 
        if isinstance(b,tuple): x.inputs[7].default_value=(*b,1)
        else: L.new(b,x.inputs[7])
        return x.outputs[2]
    if macro:
        mp2=N.new('ShaderNodeMapping'); mp2.inputs['Scale'].default_value=(1/size,)*3; mp2.inputs['Location'].default_value=(.37,.5,.21); L.new(tc.outputs[coord],mp2.inputs[0]); d2=img('d','sRGB',mp2)
        col=mix(col,d2.outputs[0],ramp(noise(.06).outputs[0],.49,.51,(0,0,0),(1,1,1)).outputs[0]) if not course else col
    if course:
        for k,(sc,rot,loc,nsc) in enumerate(((.61,0,(.31,.77,0),.045),(1.37,math.pi,(.13,.41,0),.09))):
            m3=N.new('ShaderNodeMapping'); m3.inputs['Scale'].default_value=(sc/size,)*3; m3.inputs['Rotation'].default_value[2]=rot; m3.inputs['Location'].default_value=loc; L.new(tc.outputs[coord],m3.inputs[0])
            col=mix(col,img('d','sRGB',m3).outputs[0],ramp(noise(nsc,(1,1.3+k,1)).outputs[0],.4,.6,(.15,)*3,(.8,)*3).outputs[0])
    if contrast:
        bc=N.new('ShaderNodeBrightContrast'); bc.inputs['Contrast'].default_value=contrast; L.new(col,bc.inputs[0]); col=bc.outputs[0]
    hs=N.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=sat; hs.inputs['Value'].default_value=val; L.new(col,hs.inputs['Color']); col=hs.outputs[0]
    if tint: col=mix(col,tint,.5,'MULTIPLY')
    if macro: col=mix(col,ramp(noise(.035,detail=8).outputs[0],.3,.68,(1-macro,)*3,(1.0,)*3).outputs[0],1,'MULTIPLY')
    if streak: col=mix(col,ramp(noise(1,(.55,.022,.022),5).outputs[0],.38,.62,(1-streak,1-streak,1-streak*.95),(1,1,1)).outputs[0],1,'MULTIPLY')
    ck=None
    if course:
        bw,bh=course; bk=N.new('ShaderNodeTexBrick'); bk.offset=.5; bk.inputs['Scale'].default_value=1; bk.inputs['Brick Width'].default_value=bw; bk.inputs['Row Height'].default_value=bh; bk.inputs['Mortar Size'].default_value=.07; bk.inputs['Mortar Smooth'].default_value=.35; bk.inputs['Bias'].default_value=0
        bk.inputs['Color1'].default_value=(.80,.795,.79,1); bk.inputs['Color2'].default_value=(1.1,1.08,1.05,1); bk.inputs['Mortar'].default_value=(.42,.42,.43,1)
        wv=N.new('ShaderNodeTexNoise'); wv.inputs['Scale'].default_value=.35; L.new(tc.outputs[coord],wv.inputs[0]); va=N.new('ShaderNodeVectorMath'); va.operation='MULTIPLY_ADD'; va.inputs[1].default_value=(.22,.16,0); L.new(wv.outputs[1],va.inputs[0]); L.new(tc.outputs[coord],va.inputs[2])
        L.new(va.outputs[0],bk.inputs[0]); col=mix(col,bk.outputs[0],1,'MULTIPLY'); ck=bk.outputs[1]
    L.new(col,p.inputs['Base Color'])
    if rough is None: L.new(img('r','Non-Color').outputs[0],p.inputs['Roughness'])
    if box or bump:
        b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=min(bump,1); b.inputs['Distance'].default_value=disp*max(bump,1); L.new(img('h','Non-Color').outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal'])
        if ck:
            b2=N.new('ShaderNodeBump'); b2.invert=True; b2.inputs['Distance'].default_value=.25; b2.inputs['Strength'].default_value=1; L.new(ck,b2.inputs['Height']); L.new(b.outputs[0],b2.inputs['Normal']); L.new(b2.outputs[0],p.inputs['Normal'])
    return m
def mesh(name,v,f,mats=None,uv=None,mi=None):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); 
    if uv:
        l=me.uv_layers.new(name='UVMap')
        for lp in me.loops: l.data[lp.index].uv=uv[lp.vertex_index]
    for m in (mats or []): me.materials.append(m)
    if mi: me.polygons.foreach_set('material_index',mi)
    me.update(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o
def cube(c,s): 
    x,y,z=c; a,b,d=[q/2 for q in s]
    v=[(x+i*a,y+j*b,z+k*d) for i in(-1,1) for j in(-1,1) for k in(-1,1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    return v,f
def camera(loc,rot,lens=30,shift=(0,0)):
    c=bpy.data.cameras.new('c'); c.lens=lens; c.shift_x,c.shift_y=shift; c.clip_end=20000; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]; bpy.context.scene.camera=o; return o
def fog(start,depth,color,strength=1):
    # distance haze inside every material, so edges stay clean and alpha works
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        n=m.node_tree; N=n.nodes; L=n.links; out=[q for q in N if q.type=='OUTPUT_MATERIAL'][0]; src=out.inputs[0].links[0].from_socket
        cd=N.new('ShaderNodeCameraData'); mr=N.new('ShaderNodeMapRange'); mr.inputs[1].default_value=start; mr.inputs[2].default_value=start+depth; mr.inputs[4].default_value=strength; L.new(cd.outputs['View Distance'],mr.inputs[0])
        lp=N.new('ShaderNodeLightPath'); mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; L.new(mr.outputs[0],mu.inputs[0]); L.new(lp.outputs['Is Camera Ray'],mu.inputs[1])
        e=N.new('ShaderNodeEmission'); e.inputs[0].default_value=(*color,1); mx=N.new('ShaderNodeMixShader'); L.new(mu.outputs[0],mx.inputs[0]); L.new(src,mx.inputs[1]); L.new(e.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],out.inputs[0])
# --- houses
def house_mesh(w,d,h,pitch,M,lit,seed):
    r=random.Random(seed); V=[];F=[];I=[]
    def add(v,f,m): b=len(V); V.extend(v); F.extend([tuple(i+b for i in q) for q in f]); I.extend([m]*len(f))
    add(*cube((0,0,h/2),(w,d,h)),0); rh=w/2*pitch
    add([(-w/2,-d/2,h),(w/2,-d/2,h),(0,-d/2,h+rh),(-w/2,d/2,h),(w/2,d/2,h),(0,d/2,h+rh)],[(0,1,2),(3,5,4)],0)
    ov=.45; t=.22
    for sx in(-1,1):
        x0=sx*(w/2+ov); z0=h-ov*pitch; q=[(x0,-d/2-ov,z0),(x0,d/2+ov,z0),(0,d/2+ov,h+rh),(0,-d/2-ov,h+rh)]; q=q+[(a,b,c+t) for a,b,c in q]
        add(q,[(4,5,6,7) if sx<0 else (7,6,5,4),(0,3,2,1),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],1)
    add(*cube((w*.22,r.uniform(-.3,.3)*d,h+rh*.85),(.7,.7,rh*.9)),4)
    fl=max(2,int(h/2.7))
    for sy in(-1,1):
        y=sy*(d/2+.03)
        for k in range(fl+1): add(*cube((0,y,min(h-.1,k*h/fl+.12)),(w,.12,.2)),2)
        nx=max(2,int(w/1.9))
        for i in range(nx+1): add(*cube((-w/2+i*w/nx,y,h/2),(.18,.12,h)),2)
        add(*cube((0,y,h+rh*.45),(.18,.12,rh*.9)),2)
        for k in range(fl):
            for i in range(nx):
                if r.random()<.72: add(*cube((-w/2+(i+.5)*w/nx,y,(k+.55)*h/fl),(.75,.16,1.15)),3 if r.random()>lit else 5)
    for sx in(-1,1):
        x=sx*(w/2+.03); nx=max(2,int(d/2.1))
        for k in range(fl+1): add(*cube((x,0,min(h-.1,k*h/fl+.12)),(.12,d,.2)),2)
        for i in range(nx+1): add(*cube((x,-d/2+i*d/nx,h/2),(.12,.18,h)),2)
        for k in range(fl):
            for i in range(nx):
                if r.random()<.65: add(*cube((x,-d/2+(i+.5)*d/nx,(k+.55)*h/fl),(.16,.75,1.15)),3 if r.random()>lit else 5)
    me=bpy.data.meshes.new('house'); me.from_pydata(V,[],F)
    for m in M: me.materials.append(m)
    me.polygons.foreach_set('material_index',I)
    # roof tiles run down the slope: u along the ridge, v along the slope
    l=me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        n=p.normal
        for li in p.loop_indices:
            c=me.vertices[me.loops[li].vertex_index].co
            l.data[li].uv=(c.y,(w/2-abs(c.x))*math.sqrt(1+pitch*pitch)) if I[p.index]==1 else ((c.x if abs(n.y)>.5 else c.y),c.z)
    me.update(); return me
def town(zone,M,lit=0,seed=3,variants=14,gap=1.0,S=1):
    r=random.Random(seed); ms=[house_mesh(r.uniform(6,8.5),r.uniform(8,13),r.uniform(5.2,8.8),r.uniform(1.0,1.35),[M['plaster'][i%len(M['plaster'])],M['roof'][i%len(M['roof'])],M['wood'],M['glass'],M['stone'],M['lit']],lit,i) for i in range(variants)]
    x0,x1,y0,y1=zone; y=y0
    while y<y1:
        x=x0+r.uniform(0,6)
        while x<x1:
            if not (abs(x)<(5 if y<-50 else 10)):
                o=bpy.data.objects.new('h',r.choice(ms)); bpy.context.collection.objects.link(o); o.location=(x+r.uniform(-.8,.8),y+r.uniform(-1.6,1.6),r.uniform(-.8,0)); o.rotation_euler[2]=r.choice([0,math.pi/2,math.pi,-math.pi/2])+r.uniform(-.09,.09); q=S*r.uniform(.9,1.12); o.scale=(q,q,q*r.uniform(.92,1.12))
            x+=r.uniform(9.2,11.8)*gap*S
        y+=r.uniform(12.5,14.5)*gap*S
def town_mats():
    return dict(plaster=[mat('pl%d'%i,'plastered_wall_04',5,sat=.6,val=v,tint=t,box=True,coord='Object',macro=.35,bump=.5) for i,(v,t) in enumerate([(1.7,(1,.93,.8)),(1.35,(.95,.86,.72)),(1.55,(.92,.9,.84))])],
      roof=[mat('rf0','ceramic_roof_01',6.2,sat=.72,val=.8,macro=.4,disp=.12,tint=(1,.86,.78)),mat('rf1','roof_07',4.6,sat=.75,val=1.15,macro=.35,disp=.12),mat('rf2','ceramic_roof_01',6.2,sat=.5,val=.58,macro=.45,disp=.12,tint=(1,.84,.76)),mat('rf4','ceramic_roof_01',6.2,sat=.95,val=.75,macro=.3,disp=.12,tint=(1,.78,.66)),mat('rf3','roof_slates_02',7,sat=.5,val=.5,macro=.35,disp=.1)],
      wood=mat('wd',color=(.045,.028,.018),rough=.8),glass=mat('gl',color=(.02,.024,.03),rough=.15),stone=mat('ch','rock_wall_08',3,sat=.4,val=1.5,box=True,coord='Object'),lit=mat('lit',color=(.9,.5,.2),emit=((1,.52,.18),9)))
# --- the scout: a hooded, cloaked figure from behind
def scout(loc,scale=1,wind=.5,facing=0,phase=0):
    ph=phase*2*math.pi; rings=44; seg=140; V=[];F=[]
    for i in range(rings):
        t=i/(rings-1); z=1.50-1.0*t
        for j in range(seg):
            a=j/seg*2*math.pi; c,q=math.cos(a),math.sin(a)
            rx=.085+.17*min(1,t*4.5)**.55+.10*t; ry=.07+.075*min(1,t*4.5)**.55+.12*t
            fold=1+t**.8*(.10*math.sin(a*8+1.2*math.sin(a*2))+.05*math.sin(a*15+2))
            x=c*rx*fold; y=q*ry*fold; lee=max(0,c*.75+.35*max(0,-q)) # cloth on the lee side lifts
            b=wind*t**1.5*lee; x+=b*.95+.05*b*math.sin(ph-t*7+a*2); zz=z+b*.42+b*.13*math.sin(ph-t*6+a); y+=b*.22*math.sin(ph-t*8+x*5)
            V.append((x,y,zz))
    for i in range(rings-1):
        for j in range(seg): F.append((i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j))
    cl=mat('cloak',color=(.030,.062,.040),rough=.95); dk=mat('dark',color=(.035,.022,.014),rough=.7); hair=mat('hair',color=(.012,.009,.008),rough=.6); pale=mat('trs',color=(.36,.32,.27),rough=.9); sk=mat('sk',color=(.5,.32,.23))
    n=cl.node_tree.nodes; l=cl.node_tree.links; tc=n.new('ShaderNodeTexCoord'); b=None # wrinkled, worn wool
    for sc,ds in((5,.05),(16,.018),(420,.0016)):
        z=n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=sc; z.inputs['Detail'].default_value=5; l.new(tc.outputs['Object'],z.inputs[0]); q=n.new('ShaderNodeBump'); q.inputs['Distance'].default_value=ds; q.inputs['Strength'].default_value=.8; l.new(z.outputs[0],q.inputs['Height'])
        if b: l.new(b.outputs[0],q.inputs['Normal'])
        b=q
    l.new(b.outputs[0],n['Principled BSDF'].inputs['Normal']); z=n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=3; l.new(tc.outputs['Object'],z.inputs[0]); r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[1].position=.7; r.color_ramp.elements[0].color=(.018,.034,.021,1); r.color_ramp.elements[1].color=(.04,.066,.04,1); l.new(z.outputs[0],r.inputs[0]); l.new(r.outputs[0],n['Principled BSDF'].inputs['Base Color']); n['Principled BSDF'].inputs['Sheen Weight'].default_value=.25
    e=bpy.data.objects.new('scout',None); bpy.context.collection.objects.link(e); parts=[mesh('cl',V,F,[cl])]
    def ball(c,s,m):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=18,location=c); o=bpy.context.object; o.scale=s; o.data.materials.append(m); parts.append(o)
    def tube(a,b,ra,rb,m):
        a,b=Vector(a),Vector(b); bpy.ops.mesh.primitive_cone_add(vertices=20,radius1=ra,radius2=rb,depth=(b-a).length,location=(a+b)/2); o=bpy.context.object; o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler(); o.data.materials.append(m); parts.append(o)
    # hood up: one lathe-turned shape running from the crown into the shoulders
    prof=[(0,1.835),(.045,1.828),(.085,1.80),(.112,1.755),(.124,1.70),(.122,1.64),(.108,1.58),(.10,1.545),(.118,1.51),(.165,1.475),(.205,1.43),(.225,1.37)]; V=[];F=[];sg=96
    for i,(rr,z) in enumerate(prof):
        for j in range(sg):
            a=j/sg*2*math.pi; t=i/(len(prof)-1); f=1+.05*t*math.sin(a*7+z*9)+.022*math.sin(a*4+z*30); deep=1.16-.5*max(0,t-.6); back=.02*(1-t)
            V.append((math.cos(a)*rr*f,math.sin(a)*rr*f*deep-back,z+.012*math.sin(a*3+z*20)*t))
    for i in range(len(prof)-1):
        for j in range(sg): F.append((i*sg+j,(i+1)*sg+j,(i+1)*sg+(j+1)%sg,i*sg+(j+1)%sg))
    parts.append(mesh('hood',V,F,[cl]))
    for sx in(-1,1):
        tube((sx*.085,0,.5),(sx*.075,0,.95),.062,.088,pale); tube((sx*.115,0,.05),(sx*.09,0,.52),.047,.068,dk); ball((sx*.12,.05,.04),(.05,.125,.04),dk)
    for o in parts:
        o.parent=e
        for p in o.data.polygons: p.use_smooth=True
    e.location=loc; e.scale=(scale,)*3; e.rotation_euler[2]=facing; return e
def smallhouse(rm,wm,k):
    r=random.Random(k); w,d,h=r.uniform(.8,1.1),r.uniform(1.1,1.8),r.uniform(.7,1); v,f=cube((0,0,h/2),(w,d,h)); a=w/2+.08; b=d/2+.08; t=h+w*.55
    v+= [(-a,-b,h-.05),(-a,b,h-.05),(0,b,t),(0,-b,t),(a,-b,h-.05),(a,b,h-.05)]; f+=[(8,11,10,9),(12,13,10,11),(8,12,11),(9,10,13)]
    me=bpy.data.meshes.new('sh'); me.from_pydata(v,[],f); me.materials.append(wm); me.materials.append(rm); me.polygons.foreach_set('material_index',[0]*6+[1]*4); me.update(); return me
def render(path):
    s=bpy.context.scene; s.render.filepath=path; bpy.ops.render.render(write_still=True)

def frames(e_loc,scale,make,n,path):
    """The scout alone, cropped, as n frames of a seamless flutter."""
    from bpy_extras.object_utils import world_to_camera_view as wc
    s=bpy.context.scene; s.render.film_transparent=True; bpy.context.view_layer.update()
    pts=[wc(s,s.camera,Vector(e_loc)+Vector((x,0,z))*scale) for x in(-.55,1.35) for z in(-.12,1.95)]
    x0,x1=min(p.x for p in pts),max(p.x for p in pts); y0,y1=min(p.y for p in pts),max(p.y for p in pts); r=s.render
    r.use_border=True; r.use_crop_to_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=x0,x1,y0,y1
    print('PTS box',path,[round(q*100,3) for q in(x0,1-y1,x1-x0,y1-y0)])
    for i in range(n):
        for o in [o for o in bpy.data.objects if o.type in('MESH','EMPTY')]: bpy.data.objects.remove(o)
        make(i/n); render(f'{path}_{i:02d}.png')

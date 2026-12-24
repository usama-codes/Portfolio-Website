import sys,os; sys.path.insert(0,os.path.expanduser('~/.cache/walls-render')); from lib import *
A=dict(a.split('=') for a in sys.argv[sys.argv.index('--')+1:]); night=A.get('night')=='1'; tall=A.get('tall')=='1'
w,h=(int(q) for q in A.get('size','960x600').split('x')); s=reset(int(A.get('spp',24)),w,h)
def N_(m): return m.node_tree.nodes,m.node_tree.links
# sand falls gently into the sea, wet near the water
sand=mat('sand','coast_sand_01',3.2,sat=.75,val=1.25,coord='Object',macro=.15,disp=.06,tint=(1,.95,.86)); n,l=N_(sand); p=n['Principled BSDF']; geo=n.new('ShaderNodeNewGeometry'); sp=n.new('ShaderNodeSeparateXYZ'); l.new(geo.outputs['Position'],sp.inputs[0])
wet=n.new('ShaderNodeMapRange'); wet.inputs[1].default_value=.32; wet.inputs[2].default_value=.12; l.new(sp.outputs[2],wet.inputs[0])
for inp,val in(('Base Color',(.42,.38,.34)),('Roughness',None)):
    src=p.inputs[inp].links[0].from_socket
    if val: mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; l.new(wet.outputs[0],mx.inputs[0]); l.new(src,mx.inputs[6]); mx.inputs[7].default_value=(*val,1); l.new(mx.outputs[2],p.inputs[inp])
    else: mx=n.new('ShaderNodeMix'); l.new(wet.outputs[0],mx.inputs[0]); l.new(src,mx.inputs[2]); mx.inputs[3].default_value=.12; l.new(mx.outputs[0],p.inputs[inp])
import mathutils.noise as mn
nx,ny=220,150; V=[]
for j in range(ny):
    for i in range(nx):
        x=(i/(nx-1)-.5)*90; y=-13+j/(ny-1)*41; z=.62-.062*max(y+2,-3)+.07*mn.noise((x*.25,y*.3,0))+.03*mn.noise((x*1.3,y*1.1,3))+.10*mn.noise((x*.07,y*.05,8)); V.append((x,y,z))
o=mesh('sand',V,[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)],[sand]); 
for q in o.data.polygons: q.use_smooth=True
# footprints would be too small to read; the sea carries the scene
bpy.ops.mesh.primitive_plane_add(size=1); oc=bpy.context.object; m=oc.modifiers.new('o','OCEAN'); m.geometry_mode='GENERATE'; m.repeat_x=9; m.repeat_y=14; m.resolution=2 if A.get('part')=='scout' else 9; m.viewport_resolution=m.resolution; m.spatial_size=60; m.wave_scale=.62; m.choppiness=1.15; m.wind_velocity=7; m.wave_alignment=.45; m.wave_direction=math.radians(-90); m.random_seed=6; m.time=3.1; m.use_normals=False
oc.location=(-240,8,-.02)
wm=bpy.data.materials.new('water'); wm.use_nodes=True; n,l=N_(wm); p=n['Principled BSDF']; p.inputs['Base Color'].default_value=(.008,.05,.062,1) if not night else (.004,.012,.02,1); p.inputs['Roughness'].default_value=.07; p.inputs['IOR'].default_value=1.33
tc=n.new('ShaderNodeNewGeometry'); nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=2.2; nz.inputs['Detail'].default_value=8; l.new(tc.outputs['Position'],nz.inputs[0]); b=n.new('ShaderNodeBump'); b.inputs['Distance'].default_value=.05; b.inputs['Strength'].default_value=.6; l.new(nz.outputs[0],b.inputs['Height']); l.new(b.outputs[0],p.inputs['Normal'])
# foam: a lacy band along the shore, and on the breaking lines behind it
sp=n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Position'],sp.inputs[0]); big=n.new('ShaderNodeTexNoise'); big.inputs['Scale'].default_value=.16; big.inputs['Detail'].default_value=5; l.new(tc.outputs['Position'],big.inputs[0])
def M(op,a,bv):
    q=n.new('ShaderNodeMath'); q.operation=op
    for i,v in enumerate((a,bv)):
        if v is None: continue
        if isinstance(v,(int,float)): q.inputs[i].default_value=v
        else: l.new(v,q.inputs[i])
    return q.outputs[0]
yy=M('ADD',sp.outputs[1],M('MULTIPLY',big.outputs[0],-7)); band=None
for c,wd,am in((7.2,2.6,1.0),(12.5,.8,.8),(20.5,.9,.62),(33,1.1,.5)):
    g=M('MULTIPLY',M('SUBTRACT',1,M('DIVIDE',M('ABSOLUTE',M('SUBTRACT',yy,c),None),wd)),am); g=M('MAXIMUM',g,0); band=g if band is None else M('MAXIMUM',band,g)
vo=n.new('ShaderNodeTexVoronoi'); vo.feature='DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value=2.4; dn=n.new('ShaderNodeVectorMath'); dn.operation='MULTIPLY_ADD'; dn.inputs[1].default_value=(.7,.7,0); l.new(nz.outputs[1],dn.inputs[0]); l.new(tc.outputs['Position'],dn.inputs[2]); l.new(dn.outputs[0],vo.inputs[0])
lace=M('SUBTRACT',1,M('MULTIPLY',vo.outputs[0],5)); fo=M('MULTIPLY',M('SUBTRACT',M('ADD',band,M('MULTIPLY',lace,.42)),.62),3.2); fo=M('MINIMUM',M('MAXIMUM',M('MULTIPLY',fo,M('MINIMUM',M('MULTIPLY',band,5),1)),0),1)
d=n.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value=(.86,.88,.88,1); mx=n.new('ShaderNodeMixShader'); l.new(fo,mx.inputs[0]); l.new(p.outputs[0],mx.inputs[1]); l.new(d.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],n['Material Output'].inputs[0])
oc.data.materials.append(wm)
sx=.9 if tall else 3.1
if A.get('scout','1')=='1': scout((sx,.2,.45),1.0,wind=.7,facing=.25,phase=.15)
camera((0,-10.5,2.35),(90,0,0),lens=30 if not tall else 27,shift=(0,.09 if not tall else .15))
if night: sky('qwantani_moonrise_puresky',.10,float(A.get('rot',300)),.22); sun(.5,(.25,-.8,-.42),1.0,(.62,.75,1)); s.view_settings.exposure=.3; fog(60,420,(.05,.08,.14),.7)
else: sky(A.get('hdr','qwantani_sunset_puresky'),.8,float(A.get('rot',300)),.8); s.view_settings.look='AgX - Medium High Contrast'; s.view_settings.exposure=float(A.get('ev',-.7)); fog(80,420,(.75,.62,.52),.5)
if A.get('part')=='scout':
    frames((sx,.2,.45),1.0,lambda ph:scout((sx,.2,.45),1.0,wind=.7,facing=.25,phase=ph),20,os.path.abspath(A['out'])); sys.exit()
if A.get('part')=='sea':
    for o in bpy.data.objects:
        if o.parent and o.parent.name.startswith('scout'): o.visible_camera=False
render(os.path.abspath(A.get('out','out.png')))

import bpy, math, json, sys, os
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; ROOT=os.path.abspath(HERE+'../..')+'/'; WORK=os.environ.get('SCENE_WORK',ROOT+'.scenes')+'/'; OUT=WORK; os.makedirs(WORK,exist_ok=True)
# Muted, natural tones: honey, sea glass, dusty blue, terracotta, sage, soft mauve
GLAZE={'cobalt':(.095,.17,.315),'turquoise':(.10,.29,.285),'saffron':(.70,.39,.13),'pomegranate':(.43,.135,.085),'leaf':(.165,.265,.12),'plum':(.255,.145,.24)}
SURAHS=json.load(open(ROOT+'src/data/surahs.json'))
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.use_denoising=True; s.cycles.denoiser='OPENIMAGEDENOISE'; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.03
    s.cycles.max_bounces=6; s.cycles.diffuse_bounces=3; s.cycles.glossy_bounces=3; s.cycles.transmission_bounces=4; s.cycles.sample_clamp_indirect=4; s.cycles.caustics_reflective=False; s.cycles.caustics_refractive=False
    s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True; s.render.use_persistent_data=True
    return s
def look(s,name='AgX - Medium High Contrast',exposure=0):
    try: s.view_settings.view_transform='AgX'
    except Exception as e: print('view',e)
    for n in (name,'Medium High Contrast','AgX - Punchy'):
        try: s.view_settings.look=n; break
        except Exception: pass
    s.view_settings.exposure=exposure
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def khatam(x,y,r): ax,ay=np.abs(x),np.abs(y); return np.minimum(np.maximum(ax,ay),(ax+ay)*.70710678)-r*.70710678
def arch(x,y,w,spring,foot):
    R=w*1.62; qx=np.abs(x); qy=y-spring; d=np.where(qy>0,np.hypot(qx-(w-R),qy)-R,qx-w); return np.maximum(d,foot-y)
def grid(name,co,attrs,closed_u=False,smooth=True):
    """co: (rows, cols, 3)."""
    R,C,_=co.shape; me=bpy.data.meshes.new(name); n=R*C; me.vertices.add(n); me.vertices.foreach_set('co',co.astype(np.float32).ravel())
    i=np.arange((R-1)*C).reshape(R-1,C); c2=np.roll(i,-1,1) if closed_u else None
    a=(i if closed_u else i[:,:-1]).ravel(); b=(c2 if closed_u else i[:,1:]).ravel(); f=np.stack([a,b,b+C,a+C],1).astype(np.int32); m=len(f)
    me.loops.add(m*4); me.loops.foreach_set('vertex_index',f.ravel()); me.polygons.add(m); me.polygons.foreach_set('loop_start',np.arange(0,m*4,4,dtype=np.int32))
    try: me.polygons.foreach_set('loop_total',np.full(m,4,np.int32))
    except Exception: pass
    if smooth: me.polygons.foreach_set('use_smooth',np.ones(m,bool))
    for k,v in attrs.items():
        if v.ndim==3: at=me.attributes.new(k,'FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.concatenate([v,np.ones((R,C,1))],2).astype(np.float32).ravel())
        else: at=me.attributes.new(k,'FLOAT','POINT'); at.data.foreach_set('value',v.astype(np.float32).ravel())
    me.update(calc_edges=True); return me
def obj(name,me,mat=None,loc=(0,0,0),rot=(0,0,0),scale=(1,1,1)):
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=scale
    if mat and me is not None and hasattr(me,'materials') and not len(me.materials): me.materials.append(mat)
    return o
class N:
    """Tiny node helper."""
    def __init__(s,name): s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.t.nodes.clear(); s.out=s.t.nodes.new('ShaderNodeOutputMaterial')
    def n(s,kind,**kw):
        x=s.t.nodes.new('ShaderNode'+kind)
        for k,v in kw.items():
            if k.startswith('i_'): s.set(x.inputs[k[2:].replace('_',' ')],v)
            else: setattr(x,k,v)
        return x
    def set(s,sock,v):
        if hasattr(v,'is_output'): s.t.links.new(v,sock)
        else: sock.default_value=v if not (isinstance(v,tuple) and len(v)==3 and sock.type=='RGBA') else (*v,1)
    def math(s,op,a,b=None,c=None):
        x=s.t.nodes.new('ShaderNodeMath'); x.operation=op; s.set(x.inputs[0],a)
        if b is not None: s.set(x.inputs[1],b)
        if c is not None: s.set(x.inputs[2],c)
        return x.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        x=s.t.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type=mode; s.set(x.inputs[0],f); s.set(x.inputs[6],a); s.set(x.inputs[7],b); return x.outputs[2]
    def mixf(s,f,a,b): x=s.t.nodes.new('ShaderNodeMix'); s.set(x.inputs[0],f); s.set(x.inputs[2],a); s.set(x.inputs[3],b); return x.outputs[0]
    def attr(s,name,out='Fac'): return s.n('Attribute',attribute_name=name).outputs[out]
    def noise(s,scale,detail=4,rough=.6,vec=None,dist=0):
        x=s.n('TexNoise'); x.inputs['Scale'].default_value=scale; x.inputs['Detail'].default_value=detail; x.inputs['Roughness'].default_value=rough; x.inputs['Distortion'].default_value=dist
        s.set(x.inputs['Vector'],vec if vec is not None else s.coord()); return x.outputs['Fac'] if 'Fac' in x.outputs else x.outputs[0]
    def coord(s,k='Object'): return s.n('TexCoord').outputs[k]
    def ramp(s,f,a,b): return s.n('MapRange',i_Value=f,i_From_Min=a,i_From_Max=b).outputs[0]
    def bump(s,h,strength=.3,dist=.02): return s.n('Bump',i_Height=h,i_Strength=strength,i_Distance=dist).outputs[0]
    def done(s,sh): s.t.links.new(sh.outputs[0] if hasattr(sh,'outputs') else sh,s.out.inputs[0]); return s.m
def bsdf(n,**kw):
    x=n.t.nodes.new('ShaderNodeBsdfPrincipled')
    for k,v in kw.items(): n.set(x.inputs[k.replace('_',' ')],v)
    return x
def gold(name='gold',tone=(.86,.54,.17),rough=.24):
    n=N(name); a=n.noise(9,6); b=n.noise(70,3); return n.done(bsdf(n,Base_Color=n.mix(n.ramp(a,.35,.72),(tone[0]*.62,tone[1]*.55,tone[2]*.45),tone),Metallic=1.0,Roughness=n.math('ADD',rough*.6,n.math('MULTIPLY',a,rough*1.1)),Normal=n.bump(b,.10,.01)))
def marble(name='marble',base=(.80,.76,.70),vein=(.62,.56,.50),scale=1.4,rough=.16):
    n=N(name); v=n.noise(scale,9,.62,dist=1.6); return n.done(bsdf(n,Base_Color=n.mix(n.ramp(n.math('ABSOLUTE',n.math('SUBTRACT',v,.5)),0,.07),vein,base),Roughness=n.math('ADD',rough,n.math('MULTIPLY',n.noise(18,4),.18))))
def lathe(name,prof,seg=48):
    p=np.array(prof); a=np.linspace(0,2*np.pi,seg,endpoint=False); co=np.stack([p[:,0:1]*np.cos(a),p[:,0:1]*np.sin(a),np.repeat(p[:,1:2],seg,1)],2); return grid(name,co,{},closed_u=True)
def area(name,loc,target,size,power,color=(1,1,1)):
    from mathutils import Vector
    l=bpy.data.lights.new(name,'AREA'); l.size=size; l.energy=power; l.color=color; o=bpy.data.objects.new(name,l); bpy.context.scene.collection.objects.link(o); o.visible_camera=False; o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def render(s,path,w,h,samples):
    s.render.resolution_x=w; s.render.resolution_y=h; s.cycles.samples=samples; s.render.filepath=path; s.render.image_settings.file_format='PNG'; import time; t=time.time(); bpy.ops.render.render(write_still=True); print('RENDERED',os.path.basename(path),round(time.time()-t,1),'s',flush=True)
def args(): return dict(a.split('=') for a in sys.argv[1:] if '=' in a)
def id_mat(i):
    n=N(f'id{i}'); e=n.n('Emission'); v=i/255; e.inputs[0].default_value=(v,v,v,1); return n.done(e)

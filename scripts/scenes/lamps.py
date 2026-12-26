import warnings; warnings.filterwarnings('ignore')
import sys; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
from mathutils import Matrix,Vector
from bpy_extras.object_utils import world_to_camera_view as wc
A=args(); lit=A.get('lit','1')=='1'; W,H=int(A.get('w',700)),int(A.get('h',700)); SPP=int(A.get('spp',48)); mode=A.get('mode','beauty'); tag=A.get('tag','lamps'); rng=np.random.default_rng(7)
P=json.load(open(HERE+'plan.json')); s=reset(); look(s,exposure=float(A.get('ev',0))); ID=mode=='id'
aspect=W/H; tall=aspect<1
# ---- camera at the head of the pool, looking down its length
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); s.collection.objects.link(co); s.camera=co; eye=Vector((0,-15.5,1.25 if tall else .85)); HZ=.60; co.location=eye; co.rotation_euler=(math.pi/2,0,0); cam.sensor_fit='VERTICAL'; cam.angle_y=math.radians(62 if tall else 44); tan=math.tan(cam.angle_y/2); cam.shift_y=HZ-.5; cam.clip_end=300; bpy.context.view_layer.update(); MW=co.matrix_world.copy()
def ray(u,v): return Vector(((u*2-1)*tan*aspect,1,(HZ-v)*2*tan))
HOLD=id_mat(0) if ID else None
M=lambda m: HOLD if ID else m
def plaster(name,base,sc=5.):
    n=N(name); a=n.noise(sc,8,.65); b=n.noise(sc*9,5); ao=n.n('AmbientOcclusion',samples=5,i_Distance=.5).outputs['AO']; c=n.mix(n.ramp(a,.3,.75),tuple(v*.62 for v in base),base); c=n.mix(ao,tuple(v*.30 for v in base),c); return n.done(bsdf(n,Base_Color=c,Roughness=.82,Normal=n.bump(n.math('ADD',a,n.math('MULTIPLY',b,.4)),.35,.04)))
stone=None if ID else plaster('stone',(.60,.47,.34)); wallm=None if ID else plaster('wall',(.52,.40,.29),2.2); mb=None if ID else marble(rough=.12); g=None if ID else gold(rough=.3)
# ---- arcades: carved wall panels with a pointed opening, real depth, tile above
def bay(width=3.2,height=5.6):
    """One bay as displaced relief; the opening is cut out."""
    R,C=560,320; y=np.linspace(0,height,R)[:,None]*np.ones((1,C)); X=np.linspace(-width/2,width/2,C)[None,:]*np.ones((R,1)); d=arch(X,y,1.18,2.7,-1); o=np.zeros((R,C)); paint=np.ones((R,C,3))*np.array([.58,.45,.32]); gd=np.zeros((R,C))
    for c,w,h in ((.05,.045,.09),(.17,.03,.05),(.42,.022,.04)): o+=h*np.exp(-((d-c)/w)**2)
    vr=ss(.20,.23,d)*ss(.41,.38,d); ang=np.arctan2(y-2.7,X); v=(np.floor(ang*9/np.pi*2)%2); paint=np.where((vr*(y>2.7)>.5)[...,None],np.where((v>0)[...,None],np.array([.78,.68,.54]),np.array([.34,.13,.08])),paint)
    sp=ss(.46,.50,d)*ss(2.75,2.85,y)*ss(4.62,4.55,y); cs=.34; fx,fy=(X/cs+.5)%1-.5,(y/cs)%1-.5; st=khatam(fx,fy,.46); s2=khatam(fx,fy,.2); o+=sp*(.045*ss(.05,-.05,st)-.03*ss(.05,-.05,s2)); paint=np.where((sp>.5)[...,None],np.where((st<0)[...,None],np.array([.70,.58,.43]),np.array([.05,.13,.19])),paint)
    fr=ss(4.70,4.74,y)*ss(5.26,5.22,y); fx,fy=(X/.5+.5)%1-.5,(y-4.98)/.5; st=khatam(fx,fy,.47); s2=khatam(fx,fy,.22); paint=np.where((fr>.5)[...,None],np.where((s2<0)[...,None],np.array([.86,.70,.36]),np.where((st<0)[...,None],np.array([.07,.20,.20]),np.array([.05,.09,.18]))),paint); o+=fr*.012*np.exp(-(st/.03)**2)
    for yb in (4.66,5.32): o+=.09*np.exp(-((y-yb)/.05)**2)
    o+=.10*ss(5.36,5.40,y)
    co_=np.stack([X,-o,y],2); me=grid('bay',co_,{'paint':paint,'hide':(d<0).astype(float)}); 
    import bmesh; bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); dv=d.ravel(); bmesh.ops.delete(bm,geom=[v for v in bm.verts if dv[v.index]<-.012],context='VERTS'); bm.to_mesh(me); bm.free(); return me
def soffit(depth=.7):
    w=1.18; R_=w*1.62; th=math.acos((R_-w)/R_); half=[(w,0),(w,1.35),(w,2.7)]+[(w-R_+R_*math.cos(th*i/20),2.7+R_*math.sin(th*i/20)) for i in range(1,21)]; pts=half+[(-a,b) for a,b in reversed(half[:-1])]; co_=np.array([[(a,q,b) for a,b in pts] for q in (0,depth)]); return grid('soffit',co_,{},smooth=False)
if not ID:
    n=N('baym'); p=n.attr('paint','Color'); a=n.noise(4,7,.65); b=n.noise(40,4); ao=n.n('AmbientOcclusion',samples=5,i_Distance=.4).outputs['AO']; c=n.mix(n.ramp(a,.28,.7),n.mix(.45,p,(.22,.16,.10)),p); bm_=n.done(bsdf(n,Base_Color=n.mix(ao,(.05,.03,.02),c),Roughness=n.math('ADD',.42,n.math('MULTIPLY',a,.4)),Normal=n.bump(b,.25,.02)))
else: bm_=HOLD
B=bay(); S_=soffit(); shaft=lathe('shaft',[(.0,.0),(.24,.0),(.24,.10),(.17,.16),(.20,.23),(.155,.30),(.145,.42),(.13,2.25),(.15,2.30),(.13,2.34),(.21,2.56),(.25,2.60),(.25,2.70),(.0,2.70)],28)
X0,Y0,Y1=(6.4 if tall else 9.6),-12.8,16.0; nb=int((Y1-Y0)/3.2)
for i in range(nb):
    yy=Y0+3.2*(i+.5)
    for sx,rz in ((-1,-math.pi/2),(1,math.pi/2)):
        pass
def wall_run(cx,cy,rot,count):
    for i in range(count):
        off=(i-(count-1)/2)*3.2; d=Vector((math.cos(rot),math.sin(rot),0)); back=Vector((-math.sin(rot),math.cos(rot),0)); p=Vector((cx,cy,0))+d*off
        obj('bay',B,bm_,loc=p,rot=(0,0,rot)); obj('sof',S_,M(stone),loc=p,rot=(0,0,rot))
        for q in (-1.6,1.6): obj('sh',shaft,M(mb),loc=p+d*q+back*-.02,rot=(0,0,rot)); 
        # glowing hall behind
wall_run(-X0,(Y0+Y1)/2,-math.pi/2*-1,nb); wall_run(X0,(Y0+Y1)/2,-math.pi/2,nb); wall_run(0,Y1,0,round(X0/1.6))
def box(name,a,b,mat): 
    me=bpy.data.meshes.new(name); x0,y0,z0=a; x1,y1,z1=b; me.from_pydata([(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)],[],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]); return obj(name,me,mat)
D=3.6
box('bl',(-X0-D-.2,Y0,0),(-X0-D,Y1+D,5.6),M(wallm)); box('br',(X0+D,Y0,0),(X0+D+.2,Y1+D,5.6),M(wallm)); box('bb',(-X0-D,Y1+D,0),(X0+D,Y1+D+.2,5.6),M(wallm)); box('rl',(-X0-D-.2,Y0,5.55),(-X0,Y1+D,5.75),M(stone)); box('rr',(X0,Y0,5.55),(X0+D+.2,Y1+D,5.75),M(stone)); box('rb',(-X0-D,Y1,5.55),(X0+D,Y1+D,5.75),M(stone))
# merlons along the parapet
mer=bpy.data.meshes.new('mer'); prof=[(-.26,0),(.26,0),(.26,.18),(.15,.24),(.21,.36),(0,.72),(-.21,.36),(-.15,.24),(-.26,.18)]; k=len(prof); mer.from_pydata([(a,-.09,b) for a,b in prof]+[(a,.09,b) for a,b in prof],[],[tuple(range(k)),tuple(range(2*k-1,k-1,-1))]+[(i,(i+1)%k+0,(i+1)%k+k,i+k)[::-1] for i in range(k)])
for i in range(int((Y1-Y0)/.64)):
    for sx in (-1,1): obj('m',mer,M(stone),loc=(sx*(X0+.12),Y0+.64*(i+.5),5.74),rot=(0,0,math.pi/2))
for i in range(round(X0/.32)): obj('m',mer,M(stone),loc=(-X0+.32+.64*i,Y1+.12,5.74))
# ---- paving and pool
PW,PY0,PY1=(2.55 if tall else 4.1),-13.4,11.5
if not ID:
    n=N('pave'); xyz=n.n('SeparateXYZ',i_Vector=n.coord('Object')); br=n.n('TexBrick',offset=0.0,i_Scale=1.0,i_Mortar_Size=.012,i_Brick_Width=.8,i_Row_Height=.8); n.set(br.inputs['Vector'],n.coord('Object')); br.inputs['Color1'].default_value=(.42,.34,.26,1); br.inputs['Color2'].default_value=(.52,.44,.35,1); br.inputs['Mortar'].default_value=(.10,.08,.06,1); a=n.noise(1.6,8,.65); wet=n.ramp(a,.42,.62); pave=n.done(bsdf(n,Base_Color=n.mix(n.math('MULTIPLY',n.ramp(a,.3,.8),.35),br.outputs[0],(.20,.15,.11)),Roughness=n.mixf(wet,.13,.46),Normal=n.bump(n.math('ADD',n.math('MULTIPLY',n.noise(22,5),.3),n.math('MULTIPLY',br.outputs[1],-1.)),.25,.012)))
    n=N('water'); wv=n.noise(1.1,3,.5,dist=.4); wv2=n.noise(5,2,.5); water=n.done(bsdf(n,Base_Color=(.004,.012,.022),Roughness=.012,IOR=1.33,Specular_IOR_Level=.9,Normal=n.bump(n.math('ADD',wv,n.math('MULTIPLY',wv2,.14)),  .030,.10)))
else: pave=HOLD; water=id_mat(200)
for a,b in (((-X0-D,Y0-8,-.2),(-PW-.42,Y1+D,0)),((PW+.42,Y0-8,-.2),(X0+D,Y1+D,0)),((-PW-.42,PY1+.42,-.2),(PW+.42,Y1+D,0)),((-PW-.42,Y0-8,-.2),(PW+.42,PY0-.42,0))): box('pv',a,b,pave)
for a,b in (((-PW-.42,PY0-.42,-.2),(-PW,PY1+.42,.09)),((PW,PY0-.42,-.2),(PW+.42,PY1+.42,.09)),((-PW,PY1,-.2),(PW,PY1+.42,.09)),((-PW,PY0-.42,-.2),(PW,PY0,.09))): o=box('rim',a,b,M(mb)); b_=o.modifiers.new('b','BEVEL'); b_.width=.025; b_.segments=3
me=bpy.data.meshes.new('wat'); me.from_pydata([(-PW,PY0,-.03),(PW,PY0,-.03),(PW,PY1,-.03),(-PW,PY1,-.03)],[],[(0,1,2,3)]); 
obj('wat',me,water)
# ---- the lamps. Short surahs hang low and far over the water, longer ones rise toward the viewer.
prof=[(.30,0),(.31,.02),(.25,.09),(.17,.20),(.155,.27),(.22,.33),(.36,.44),(.455,.58),(.47,.70),(.42,.83),(.32,.93),(.255,1.0),(.27,1.08),(.34,1.26),(.42,1.44),(.43,1.46)]
LM=lathe('lamp',prof,56); cap=lathe('rims',[(.435,1.44),(.452,1.45),(.452,1.475),(.43,1.485),(.41,1.475)],56); foot=lathe('foot',[(.0,-.01),(.31,-.01),(.325,.0),(.325,.025),(.30,.03)],56); belt=lathe('belt',[(.262,.985),(.285,.99),(.285,1.015),(.262,1.02)],56); chain=lathe('ch',[(.011,0),(.011,1)],6)
def enamel(gl,on):
    n=N(f'lamp_{gl}_{on}'); xyz=n.n('SeparateXYZ',i_Vector=n.coord('Object')); x,y,z=xyz.outputs; an=n.math('ARCTAN2',y,x); u=n.math('MULTIPLY',an,8/math.pi); v=n.math('MULTIPLY',z,5.6)
    fx=n.math('ABSOLUTE',n.math('SUBTRACT',n.math('FRACT',n.math('ADD',u,40.5)),.5)); fy=n.math('ABSOLUTE',n.math('SUBTRACT',n.math('FRACT',n.math('ADD',v,.5)),.5)); sq=n.math('MAXIMUM',fx,fy); di=n.math('MULTIPLY',n.math('ADD',fx,fy),.7071); st=n.math('MINIMUM',sq,di)
    line=n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',st,.27)),.028); inn=n.math('LESS_THAN',st,.12); band=n.math('ADD',n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',z,.36)),.018),n.math('ADD',n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',z,.88)),.016),n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',z,1.34)),.014)))
    gm=n.math('MINIMUM',n.math('ADD',n.math('ADD',line,inn),band),1.); c=GLAZE[gl]; heart=n.math('POWER',n.math('MAXIMUM',n.math('SUBTRACT',1.,n.math('MULTIPLY',n.math('ABSOLUTE',n.math('SUBTRACT',z,.66)),1.25)),0.),1.6); star=n.math('LESS_THAN',st,.27)
    glass=n.mix(star,tuple(v_*.80+.17*k_ for v_,k_ in zip(c,(1.,.60,.26))),tuple(min(1,v_*.42+.50*k_) for v_,k_ in zip(c,(1.,.64,.30)))); fres=n.n('LayerWeight',i_Blend=.42).outputs['Facing']; core=n.math('MULTIPLY',heart,n.math('POWER',n.math('SUBTRACT',1.,fres),1.7)); em=n.mix(n.math('MULTIPLY',core,.75),glass,(1.,.66,.24)); em=n.mix(gm,em,(.10,.045,.01))
    st_=n.math('ADD',.17,n.math('MULTIPLY',heart,.86)) if on else .0
    return n.done(bsdf(n,Base_Color=n.mix(gm,tuple(v_*(.5 if on else .62)+.03 for v_ in c),(.72,.44,.14)),Metallic=n.math('MULTIPLY',gm,.95),Roughness=n.mixf(gm,.09,.28),Specular_IOR_Level=.75,Coat_Weight=.6,Coat_Roughness=.05,Emission_Color=em,Emission_Strength=st_))
mats={}
rows=[(12,.020),(11,.026)]
# rows from the horizon up: how many lamps, and their half-width on screen as a share of the frame width
if tall: rowsN=[16,16,15,15,14,13,13,12]; v0,v1=.530,.100; half0,half1=.0205,.0285
else: rowsN=[22,21,20,18,17,16]; v0,v1=.505,.095; half0,half1=.0150,.0200
assert sum(rowsN)==114,sum(rowsN)
order=[1]+list(range(114,1,-1)); centers={}; refl={}; k=0
hs=[half0+(half1-half0)*(i/(len(rowsN)-1))**1.25 for i in range(len(rowsN))]; steps=[ (hs[i]+hs[i+1]) for i in range(len(hs)-1)]; cum=np.concatenate([[0],np.cumsum(steps)]); vs=[v0+(v1-v0)*c/cum[-1] for c in cum]
for ri,cnt in enumerate(rowsN):
    h=hs[ri]; pitch_=min(((.905 if tall else .87)-2*h)/(cnt-.5),h*2.95)
    for j in range(cnt):
        n_=order[k]; k+=1; t=(j-(cnt-1)/2); u=.5-t*pitch_+(pitch_*.25 if ri%2 else -pitch_*.25); v=vs[ri]+.0045*math.sin(j*2.4+ri*1.7)
        size=.62+.62*math.sqrt(SURAHS[n_-1]['words']/6200); dist=(18.6 if tall else 18.2)-2.2*(ri/(len(rowsN)-1)); size=dist*h*2*tan*aspect/.46; dr=ray(u,v); pos=eye+dr*dist
        gl=P['glaze'][n_-1]; key=(gl,lit); mt=id_mat(n_) if ID else mats.setdefault(key,enamel(*key)); lm=LM.copy() if ID else LM
        if ID: lm.materials.clear(); lm.materials.append(mt); obj('L',lm,None,loc=pos-Vector((0,0,.72*size)),scale=(size,)*3)
        else:
            o=obj('L',LM,None,loc=pos-Vector((0,0,.72*size)),scale=(size,)*3,rot=(0,0,rng.uniform(0,6))); 
            if not len(LM.materials): LM.materials.append(mt)
            o.material_slots[0].link='OBJECT'; o.material_slots[0].material=mt
        base=pos-Vector((0,0,.72*size))
        if not ID:
            for me_ in (cap,foot,belt): obj('r',me_,g,loc=base,scale=(size,)*3)
            topz=base.z+1.46*size; apex=topz+size*1.0
            for q in range(3):
                a=q*2.0944+.4; p0=base+Vector((.42*size*math.cos(a),.42*size*math.sin(a),1.45*size)); p1=Vector((pos.x,pos.y,apex)); dv=p1-p0; o=obj('c',chain,g,loc=p0,scale=(size*.8,size*.8,dv.length)); o.rotation_euler=dv.to_track_quat('Z','Y').to_euler()
            obj('c',chain,g,loc=(pos.x,pos.y,apex),scale=(size*.7,size*.7,30))
            if lit:
                l=bpy.data.lights.new('f','POINT'); l.shadow_soft_size=.30*size; c=GLAZE[gl]; l.color=tuple(min(1,.80*w+.20*c_/max(c)) for w,c_ in zip((1.,.62,.30),c)); l.energy=36*size*size; lo=bpy.data.objects.new('f',l); s.collection.objects.link(lo); lo.location=pos-Vector((0,0,1.15*size)); lo.visible_camera=False; lo.visible_glossy=False
        centers[n_]=[round(u,4),round(v,4),round(h,4),round(h*1.62*aspect,4)]
        # where its reflection falls in the pool
        m=wc(s,co,Vector((pos.x,pos.y,-.06-pos.z))); refl[n_]=[round(m.x,4),round(1-m.y,4)]
json.dump({'centers':centers,'mirror':refl},open(OUT+f'{tag}-centers.json','w'))
nt=s.world.node_tree; bg=nt.nodes['Background']
if ID: bg.inputs[1].default_value=0; s.cycles.use_denoising=False; s.cycles.pixel_filter_type='BOX'; s.cycles.filter_width=.01; s.view_settings.view_transform='Raw'; s.view_settings.look='None'; s.view_settings.exposure=0; s.render.dither_intensity=0; render(s,OUT+f'{tag}-id.png',W,H,1)
else:
    # last light: warm at the horizon, deep blue overhead, first stars
    tc=nt.nodes.new('ShaderNodeTexCoord'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'],sx.inputs[0]); cr=nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(sx.outputs[2],cr.inputs[0]); e=cr.color_ramp.elements; e[0].position=.0; e[0].color=(.50,.27,.16,1); e[1].position=1.; e[1].color=(.008,.014,.040,1)
    for p,c in ((.10,(.40,.22,.18,1)),(.22,(.165,.135,.195,1)),(.42,(.050,.068,.140,1)),(.70,(.018,.030,.076,1))): x=e.new(p); x.color=c
    vo=nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=95; nt.links.new(tc.outputs['Generated'],vo.inputs['Vector']); lt=nt.nodes.new('ShaderNodeMath'); lt.operation='LESS_THAN'; nt.links.new(vo.outputs['Distance'],lt.inputs[0]); lt.inputs[1].default_value=.045; ml=nt.nodes.new('ShaderNodeMix'); ml.data_type='RGBA'; ml.blend_type='ADD'; mm=nt.nodes.new('ShaderNodeMath'); mm.operation='MULTIPLY'; nt.links.new(lt.outputs[0],mm.inputs[0]); mr=nt.nodes.new('ShaderNodeMapRange'); nt.links.new(sx.outputs[2],mr.inputs[0]); mr.inputs[1].default_value=.25; mr.inputs[2].default_value=.7; nt.links.new(mr.outputs[0],mm.inputs[1]); nt.links.new(mm.outputs[0],ml.inputs[0]); nt.links.new(cr.outputs[0],ml.inputs[6]); ml.inputs[7].default_value=(.8,.85,1,1); nt.links.new(ml.outputs[2],bg.inputs[0]); bg.inputs[1].default_value=.62
    area('sky',(0,0,22),(0,0,0),18,1500,(.56,.66,1.)); area('front',(0,-19,7),(0,2,7.5),12,1250,(.80,.84,1.)).visible_glossy=False
    for yy in (-6,3,12):
        for sx_ in (-1,1): area('hall',(sx_*(X0+D*.55),yy,4.9),(sx_*(X0+D*.5),yy,0),2.2,60 if not lit else 170,(1.,.60,.30))
    [area('hb',(x_,Y1+D*.5,4.9),(x_,Y1+D*.5,0),3,110 if not lit else 330,(1.,.60,.30)) for x_ in ((-3.2,3.2) if tall else (-6.4,0,6.4))]
    render(s,OUT+f'{tag}-{"lit" if lit else "night"}.png',W,H,SPP)

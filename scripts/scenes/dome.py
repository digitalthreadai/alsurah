import warnings; warnings.filterwarnings('ignore')
import sys; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
A=args(); lit=A.get('lit','1')=='1'; W,H=int(A.get('w',700)),int(A.get('h',700)); SPP=int(A.get('spp',48)); Q=float(A.get('q',.5)); mode=A.get('mode','beauty'); tag=A.get('tag','dome')
P=json.load(open(HERE+'plan.json')); rings=P['rings']; s=reset(); look(s,exposure=float(A.get('ev',0)))
RAD,SPR,RISE=10.,9.,9.6
def curve(t): a=t*np.pi/2; return RAD*np.sin(a)**.94, SPR+RISE*(np.cos(a).clip(0)**1.06+.05*(1-t)**3)
def ident(x,z):  # app space (x right, y up, z toward) to Blender (x, -z, y)
    return x,-z
# ---- carved dome, one eighth, instanced round
def dome():
    R,C=int(2600*Q),int(1100*Q); t=np.linspace(.0,1,R)[:,None]*np.ones((1,C)); phi=(np.linspace(0,1,C)*np.pi/4)[None,:]*np.ones((R,1)); r,y=curve(t); e=1e-3; r2,y2=curve(np.clip(t+e,0,1)); r1,y1=curve(np.clip(t-e,0,1)); tx,ty=r2-r1,y2-y1; L=np.hypot(tx,ty)+1e-9; nr,ny=-ty/L*-1,tx/L*-1  # outward from room
    nr,ny=-(ty/L),(tx/L); flip=np.where(nr<0,-1,1); nr,ny=nr*flip,ny*flip
    arc=np.concatenate([[0],np.cumsum(np.hypot(np.diff(r[:,0]),np.diff(y[:,0])))]); T=t[:,0]; Af=lambda q:np.interp(q,T,arc)
    out=np.zeros((R,C)); gd=np.zeros((R,C)); paint=np.zeros((R,C,3)); plaster=np.array([.66,.58,.46]); paint[:]=plaster
    for k,g in enumerate(rings):
        m=(t>g['from'])&(t<=g['to']) if k<len(rings)-1 else (t>g['from']); a0,a1=Af(g['from']),Af(g['to']); tall=a1-a0; Y=(a0+a1)/2-Af(t); n=g['count']; u=(phi/(2*np.pi)*n+g['shift']+.5)%1-.5; wide=2*np.pi*r/n; X=u*wide
        w=wide*.465; d=arch(X,Y,w,tall*.5-w*1.2,-tall*.5+.05*tall); sc=np.minimum(wide,2.4)
        pane=next(p for p in P['panes'] if p['ring']==k); st=pane['size']; tm=g['from']+(g['to']-g['from'])*.54; yo=(a0+a1)/2-Af(tm); ds=khatam(X,Y-yo,st*1.02); rad=np.hypot(X,Y-yo); ang=np.arctan2(Y-yo,X)
        bowl=ss(0,1,(-d/(w*.62)).clip(0,1)); o=sc*.20*bowl
        # shell fluting radiating from the star, stepped mouldings and bead at the edge
        fl=np.abs(np.cos(ang*12)); o+=sc*.034*(fl**.7)*ss(st*1.12,st*1.35,rad)*ss(.02,.16,-d/w)
        ridge=np.exp(-((d-.035*sc)/(.022*sc))**2); o-=sc*.050*ridge; ridge2=np.exp(-((d+.055*sc)/(.010*sc))**2); o-=sc*.018*ridge2
        # star frame and the opening behind it
        fr=np.exp(-((ds-.045*st)/(.055*st))**2); o-=sc*.035*fr; hole=ss(.0,-.05*st,ds); o+=hole*.10*sc
        # carved field between the arches: small raised stars on a sunk ground
        cs=wide/7.0; fx,fy=(X/cs+.5)%1-.5,(Y/cs+.5)%1-.5; sp=khatam(fx,fy,.40); field=ss(.05,.09,d/sc); star=ss(.05,-.05,sp); o+=field*sc*.028*(1-star); lat=np.exp(-(np.minimum(np.abs(np.abs(fx)-.5),np.abs(np.abs(fy)-.5))/.05)**2); o-=field*(1-star)*sc*.02*lat
        G=np.clip(ridge*1.5+ridge2*1.3+fr*1.5+field*star*1.2+field*(1-star)*lat*.8,0,1); G=ss(.35,.65,G)
        deep=np.array([.060,.105,.185]); teal=np.array([.150,.225,.215]); inside=ss(0,.03,-d/w)[...,None]; q=ss(.05,.62,-d/w)[...,None]; col=plaster*(1-inside)+inside*(teal*(1-q)+deep*q)
        col=col*(1-(field*(1-star))[...,None])+np.array([.050,.080,.135])*(field*(1-star))[...,None]; flute=(fl>.55)*1.; col=col+inside*np.array([.16,.15,.12])*(flute*ss(st*1.12,st*1.35,rad)*.35)[...,None]
        out=np.where(m,o,out); gd=np.where(m,G,gd); paint=np.where(m[...,None],col,paint)
    # collar of petals round the opening
    m=t<=rings[0]['from']; pr=r/curve(np.array(rings[0]['from']))[0]; pet=np.abs(np.cos(phi*8)); o=-.10*np.exp(-((pr-.93)/.045)**2)-.06*pet*ss(.72,.80,pr)*ss(.93,.86,pr); out=np.where(m,o,out); gd=np.where(m,ss(.3,.5,np.exp(-((pr-.93)/.05)**2)+pet*ss(.74,.8,pr)),gd); paint=np.where(m[...,None],np.array([.055,.095,.170]),paint)
    seam=np.exp(-((t-np.array([g['from'] for g in rings])[None,None,:].reshape(1,1,-1)*np.ones(1))/.0045)**2).sum(2) if False else 0
    rr=r+nr*out; yy=y+ny*out; co=np.stack([rr*np.cos(phi),rr*np.sin(phi),yy],2); return grid('dome',co,{'gold':gd,'paint':paint})
def carved(name='carved'):
    n=N(name); g=n.attr('gold'); p=n.attr('paint','Color'); a=n.noise(3.2,7,.62); b=n.noise(26,6,.65); c=n.noise(150,2); ao=n.n('AmbientOcclusion',samples=6,i_Distance=.35).outputs['AO']; worn=n.math('MULTIPLY',g,n.ramp(n.math('ADD',n.math('MULTIPLY',a,.55),n.math('MULTIPLY',b,.45)),.34,.44))
    paint=n.mix(n.ramp(b,.30,.72),n.mix(.42,p,(.30,.25,.19)),p); paint=n.mix(n.ramp(ao,.25,.95),n.mix(.72,paint,(.02,.014,.01)),paint)
    leaf=n.mix(n.ramp(a,.3,.75),(.42,.21,.045),(.92,.60,.20)); leaf=n.mix(n.ramp(ao,.2,.8),(.10,.045,.012),leaf)
    bp=n.bump(n.math('ADD',n.math('MULTIPLY',b,.7),n.math('MULTIPLY',c,.3)),.22,.03); rough=n.mixf(worn,n.math('ADD',.42,n.math('MULTIPLY',b,.4)),n.math('ADD',.16,n.math('MULTIPLY',b,.34)))
    return n.done(bsdf(n,Base_Color=n.mix(worn,paint,leaf),Metallic=worn,Roughness=rough,Normal=bp))
def star_tex():
    S=768; yy,xx=np.mgrid[0:S,0:S]; x=(xx/S-.5)*2.1; y=(yy/S-.5)*2.1; r=np.hypot(x,y); a=np.arctan2(y,x); sec=np.pi/4; f=np.abs((a+sec/2)%sec-sec/2); qx,qy=np.cos(f)*r,np.sin(f)*r; i1=khatam(np.cos(a+np.pi/8)*r,np.sin(a+np.pi/8)*r,.66); c0=khatam(x,y,.42); ln=lambda d,w:np.clip(1-(np.abs(d)-w)/.008,0,1)
    lead=np.max([ln(i1,.012),ln(c0,.012),ln(qy,.008)*(r>.42),ln(qy-(qx-.46)*.72,.008)*(r>.5)],0); key=np.floor((a+np.pi)/(sec/2))*7+(i1<0)*3+(c0<0)*11+((qy-(qx-.46)*.72)<0)*17; rnd=(np.sin(key*12.9898)*43758.5453)%1; streak=.5+.5*np.sin((x*3+y*1.3)*9+rnd*30+np.sin(y*14)*1.2)
    im=bpy.data.images.new('star',S,S,float_buffer=True); px=np.stack([lead,rnd*.8+.2*streak,np.exp(-r*r*2.6),np.ones_like(r)],2); im.pixels.foreach_set(px.astype(np.float32).ravel()); im.colorspace_settings.name='Non-Color'; im.pack(); return im
TEXI=star_tex()
def glass(g,on,power=1.):
    n=N(f'glass_{g}_{on}'); uv=n.coord('UV'); im=n.n('TexImage',image=TEXI,i_Vector=uv); sp=n.n('SeparateColor',i_Color=im.outputs[0]); lead,var,core=sp.outputs[0],sp.outputs[1],sp.outputs[2]; c=GLAZE[g]; dark=tuple(v*.28 for v in c); hot=tuple(min(1.,v*1.2+.035) for v in c)
    tint=n.mix(var,dark,hot); tint=n.mix(n.math('MULTIPLY',core,.30),tint,(1.,.72,.30)); bp=n.bump(n.noise(14,4),.35,.03)
    pane=bsdf(n,Base_Color=n.mix(.8,tint,(.008,.012,.03)) if not on else tint,Roughness=.34,Normal=bp,Specular_IOR_Level=.22,Emission_Color=tint,Emission_Strength=(1.12*power if on else .02)); came=bsdf(n,Base_Color=(.10,.085,.07),Metallic=.9,Roughness=.45); mx=n.n('MixShader'); n.set(mx.inputs[0],lead); n.t.links.new(pane.outputs[0],mx.inputs[1]); n.t.links.new(came.outputs[0],mx.inputs[2]); return n.done(mx)
def star_mesh(name,size):
    v=[(0,0,0)]; 
    for i in range(16): a=i*np.pi/8; q=1. if i%2==0 else .7071/np.cos(np.pi/8); v.append((np.cos(a)*q*size,np.sin(a)*q*size,0))
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],[(0,i+1,(i+1)%16+1) for i in range(16)]); uv=me.uv_layers.new(); 
    for l in me.loops: c=v[l.vertex_index]; uv.data[l.index].uv=(c[0]/size/2.1+.5,c[1]/size/2.1+.5)
    return me
from mathutils import Matrix,Vector
def to_b(v): return Vector((v[0],-v[2],v[1]))
centers={}
def place():
    for p in P['panes']:
        if p['n']==2: continue
        up,nn=to_b(p['up']),to_b(p['normal']); right=up.cross(nn).normalized(); pos=to_b(p['pos'])-nn*(.16+ (0 if p['n']==1 else .20*min(2*np.pi*np.hypot(p['pos'][0],p['pos'][2])/(rings[p['ring']]['count'] if p['ring']>=0 else 8),2.4)+.03))
        me=star_mesh(f"s{p['n']}",p['size']); o=obj(f"S{p['n']}",me,id_mat(p['n']) if mode=='id' else glass(p['glaze'],lit,1.5 if p['n']==1 else 1.)); o.matrix_world=Matrix.Translation(pos)@Matrix((right,up,nn)).transposed().to_4x4(); centers[p['n']]=(pos,p['size'])
        if lit and mode!='id':
            l=bpy.data.lights.new('g','POINT'); l.shadow_soft_size=p['size']*.35; c=GLAZE[p['glaze']]; m_=max(c); l.color=tuple(min(1,v/m_*.42+.58*k_) for v,k_ in zip(c,(1.,.80,.58))); l.energy=58*p['size']**2*(1.6 if p['n']==1 else 1); lo=bpy.data.objects.new('g',l); s.collection.objects.link(lo); lo.location=pos+nn*p['size']*1.15; lo.visible_camera=False; lo.visible_glossy=False
# ---- drum: arches with pierced screens, tiled dado, inscriptional band left as pure geometry
def drum():
    R,C=int(1500*Q),int(1300*Q); y=np.linspace(0,SPR,R)[:,None]*np.ones((1,C)); u=np.linspace(-.5,.5,C)[None,:]*np.ones((R,1)); X=u*2*np.pi*RAD/8; d=arch(X,y,2.62,3.9,-1.); o=np.zeros((R,C)); gd=np.zeros((R,C)); pl=np.array([.62,.54,.43]); paint=np.ones((R,C,1))*pl
    ins=ss(0,.05,-d); o+=.75*ins; fr=np.exp(-((d-.10)/.07)**2); o-=.13*fr; fr2=np.exp(-((d-.30)/.03)**2); o-=.06*fr2; gd=np.maximum(gd,ss(.4,.7,fr+fr2))
    q=1.25; fx,fy=(X*q+.5)%1-.5,(y*q)%1-.5; sk=khatam(fx,fy,.46); bar=np.maximum(np.exp(-(sk/.045)**2),np.exp(-(np.minimum(np.abs(fx),np.abs(fy))/.035)**2)*(sk>0)); scr=ss(-.03,-.10,d); o-=scr*.10*ss(.3,.7,bar); hole=scr*(1-ss(.25,.55,bar)); paint=paint*(1-scr[...,None])+scr[...,None]*np.array([.16,.085,.04])
    sp=ss(.40,.46,d)*ss(2.05,2.12,y)*ss(7.85,7.75,y); cs=.52; ax,ay=(X/cs+.5)%1-.5,(y/cs)%1-.5; st=khatam(ax,ay,.42); up=ss(.04,-.04,st); o+=sp*.045*(1-up); gd=np.maximum(gd,sp*np.exp(-(st/.05)**2)); paint=paint*(1-(sp*(1-up))[...,None])+np.array([.055,.095,.165])*(sp*(1-up))[...,None]
    dado=ss(2.0,1.95,y)*(1-ins); tx,ty=(X*1.6+.5)%1-.5,(y*1.6)%1-.5; ts=khatam(tx,ty,.47); tile=np.where((ts<0)[...,None],np.array([.060,.115,.215]),np.array([.10,.215,.205])); tile=np.where((khatam(tx,ty,.2)<0)[...,None],np.array([.85,.78,.62]),tile); paint=paint*(1-dado[...,None])+tile*dado[...,None]; o+=dado*.012*np.exp(-(ts/.02)**2)
    for yb,wd in ((2.02,.05),(7.9,.06),(8.86,.07)): e=np.exp(-((y-yb)/wd)**2); o-=.12*e; gd=np.maximum(gd,ss(.3,.6,e))
    bd=ss(7.98,8.04,y)*ss(8.8,8.74,y); bs=khatam((X*1.27+.5)%1-.5,(y-8.38)*1.27,.46); o+=bd*.05*ss(-.04,.04,bs); gd=np.maximum(gd,bd*(np.exp(-(bs/.05)**2)+ (khatam((X*1.27+.5)%1-.5,(y-8.38)*1.27,.2)<0))); paint=paint*(1-bd[...,None])+np.array([.050,.085,.155])*bd[...,None]
    r=RAD+o; a=u*np.pi/4; co=np.stack([r*np.sin(a),r*np.cos(a),y],2)[:,::-1]; return grid('drum',co,{'gold':np.clip(gd,0,1)[:,::-1],'paint':paint[:,::-1],'hole':hole[:,::-1]})
def drum_mat():
    m=carved('drum'); t=m.node_tree; out=[x for x in t.nodes if x.type=='OUTPUT_MATERIAL'][0]; base=out.inputs[0].links[0].from_node; at=t.nodes.new('ShaderNodeAttribute'); at.attribute_name='hole'; em=t.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value=(.20,.27,.40,1); em.inputs[1].default_value=.26 if not lit else .55; mx=t.nodes.new('ShaderNodeMixShader'); t.links.new(at.outputs['Fac'],mx.inputs[0]); t.links.new(base.outputs[0],mx.inputs[1]); t.links.new(em.outputs[0],mx.inputs[2]); t.links.new(mx.outputs[0],out.inputs[0]); return m
aspect=W/H
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); s.collection.objects.link(co); s.camera=co; tall=aspect<1; pitch=1.40 if tall else 1.42; f=Vector((0,math.cos(pitch),math.sin(pitch))); upv=Vector((0,-math.cos(pitch)*0-math.sin(pitch),math.cos(pitch))); z=-f; x=upv.cross(z).normalized(); yv=z.cross(x); co.matrix_world=Matrix.Translation((0,-(1.2 if tall else .6),-13))@Matrix((x,yv,z)).transposed().to_4x4()
tan=(.545/aspect if tall else .68); cam.shift_y=0 if tall else .04; cam.sensor_fit='VERTICAL'; cam.angle_y=2*math.atan(tan); cam.clip_end=100
if mode=='id':
    R,C=420,1920; t=np.linspace(0,1,R)[:,None]*np.ones((1,C)); phi=(np.linspace(0,2*np.pi,C,endpoint=False))[None,:]*np.ones((R,1)); r,y=curve(t); r=r+.05; idv=np.zeros((R,C)); top=114
    for k,g in enumerate(rings):
        # Blender angle b relates to the app's angle a by b = -a
        a=-phi; turn=(a+np.pi/2)/(2*np.pi)*g['count']; i=np.floor(-turn-g['shift']+.5)%g['count']; m=(t>g['from'])&(t<=g['to']); idv=np.where(m,top-i,idv); top-=g['count']
    idv=np.where(t<=rings[0]['from'],1,idv); me=grid('idd',np.stack([r*np.cos(phi),r*np.sin(phi),y],2),{},closed_u=True,smooth=False); n=N('ida'); 
    fc=idv[:-1,:].ravel(); at=me.attributes.new('sid','FLOAT','FACE'); at.data.foreach_set('value',(fc/255).astype(np.float32)); e=n.n('Emission'); n.set(e.inputs[0],n.attr('sid','Color')); obj('idd',me,n.done(e))
else:
    d=dome(); M=carved()
    for i in range(8): obj(f'd{i}',d,M,rot=(0,0,i*math.pi/4))
    w=drum(); WM=drum_mat()
    for i in range(8): obj(f'w{i}',w,WM,rot=(0,0,i*math.pi/4))
    g=gold(); mb=marble()
    R2,C2=int(900*Q)+60,int(900*Q)+60; y=np.linspace(-9,.02,R2)[:,None]*np.ones((1,C2)); u=np.linspace(-.5,.5,C2)[None,:]*np.ones((R2,1)); X=u*2*np.pi*RAD/8; tx,ty=(X*1.02+.5)%1-.5,(y*1.02)%1-.5; ts=khatam(tx,ty,.47); t2=khatam(tx,ty,.24); pc=np.where((ts<0)[...,None],np.array([.060,.115,.200]),np.array([.105,.205,.195])); pc=np.where((t2<0)[...,None],np.array([.62,.54,.40]),pc); e_=np.exp(-((y+.10)/.09)**2); o_=-.16*e_+.02*np.exp(-(ts/.03)**2); a_=u*np.pi/4; sk=grid('skirt',np.stack([(RAD-.05+o_)*np.sin(a_),(RAD-.05+o_)*np.cos(a_),y],2)[:,::-1],{'gold':ss(.3,.6,e_)[:,::-1],'paint':pc[:,::-1]})
    for i in range(8): obj(f'k{i}',sk,M,rot=(0,0,i*math.pi/4))
    for R_,tb,yy in ((RAD-.02,.20,SPR),(RAD-.05,.09,SPR-.42),(1.86,.11,curve(np.array(.118))[1]-.02),(1.42,.07,curve(np.array(.09))[1]-.1)): 
        a=np.linspace(0,2*np.pi,256,endpoint=False); b=np.linspace(0,2*np.pi,25); co_=np.stack([(R_+tb*np.cos(b)[:,None])*np.cos(a),(R_+tb*np.cos(b)[:,None])*np.sin(a),(yy+tb*np.sin(b)[:,None])*np.ones_like(a)],2); obj('ring',grid('ring',co_,{},closed_u=True),g)
    col=lathe('col',[(.30,0),(.34,.05),(.34,.16),(.25,.22),(.29,.30),(.24,.40),(.205,.55),(.19,3.6),(.175,6.3),(.20,6.38),(.17,6.44)]); cap=lathe('cap',[(.17,6.42),(.21,6.5),(.19,6.56),(.27,6.78),(.40,7.02),(.42,7.08),(.46,7.10),(.46,7.24),(.0,7.24)],40); arc_=lathe('base',[(.42,0),(.42,.14),(.32,.18)],8)
    for i in range(8):
        for k in (-3.62,-3.12+.0,3.12,3.62):
            a=i*math.pi/4; r0=RAD-.62; px,py=r0*math.sin(a)+k*math.cos(a),r0*math.cos(a)-k*math.sin(a); 
            for me,mt in ((col,mb),(cap,g),(arc_,g)): obj('c',me,mt,loc=(px,py,0),rot=(0,0,-a))
    # the great arch, Al-Baqarah
def great():
    S1,S2=700,1100; y=np.linspace(.12,8.3,S2)[:,None]*np.ones((1,S1)); X=np.linspace(-2.6,2.6,S1)[None,:]*np.ones((S2,1)); d=arch(X,y,2.5,3.9,.1); q=.95; fx,fy=(X*q+.5)%1-.5,(y*q)%1-.5; s1=khatam(fx,fy,.5); s2=khatam(fx,fy,.28); big=khatam(X/1.7,(y-4.7)/1.7,1.); b2=khatam(X/1.7,(y-4.7)/1.7,.55); key=np.floor(X*q+.5)*3.1+np.floor(y*q)*7.3+(s1<0)*13+(s2<0)*29+np.floor((np.arctan2(fy,fx)+np.pi)/(np.pi/4))*5.7; rnd=(np.sin(key*12.9898)*43758.5453)%1
    ln=lambda v,w:np.clip(1-(np.abs(v)-w)/.012,0,1); lead=np.maximum(ln(s1,.022),ln(s2,.02)); inb=big<0; lead=np.where(inb,np.maximum(ln(big,.02),ln(b2,.018)),lead)
    pal=np.array([GLAZE['pomegranate'],GLAZE['saffron'],GLAZE['turquoise'],GLAZE['cobalt'],GLAZE['leaf']]); ix=np.where(s2<0,1,np.where(s1<0,0,np.where(((np.floor(X*q+.5)+np.floor(y*q))%2)==0,2,3))); c=pal[ix]; c=np.where((inb&(b2<0))[...,None],pal[1],np.where((inb)[...,None],pal[3],c)); c=c*(.45+.8*rnd)[...,None]
    out=[]
    for nm,px in (('great',c),('lead',np.repeat(lead[...,None],3,2))): im=bpy.data.images.new(nm,S1,S2,float_buffer=True); im.colorspace_settings.name='Non-Color'; im.pixels.foreach_set(np.concatenate([px,np.ones((S2,S1,1))],2).astype(np.float32).ravel()); im.pack(); out.append(im)
    return out
R_=RAD+.42; pts=[]; w=2.5; RR=w*1.62; th=math.acos((RR-w)/RR); pts=[(w,.1),(w,3.9)]+[(w-RR+RR*math.cos(th*i/24),3.9+RR*math.sin(th*i/24)) for i in range(1,25)]; pts=pts+[(-x_,y_) for x_,y_ in reversed(pts[:-1])]
me=bpy.data.meshes.new('great'); me.from_pydata([(x_,R_,y_) for x_,y_ in pts],[],[tuple(range(len(pts)))]); uv=me.uv_layers.new()
for l in me.loops: v=me.vertices[l.vertex_index].co; uv.data[l.index].uv=((v[0]+2.6)/5.2,(v[2]-.12)/8.18)
if mode=='id': mt=id_mat(2)
else:
    n=N('great'); gi,li=great(); im=n.n('TexImage',image=gi,i_Vector=n.coord('UV')); ld=n.n('TexImage',image=li,i_Vector=n.coord('UV')); pane=bsdf(n,Base_Color=n.mix(.0 if lit else .8,im.outputs[0],(.008,.012,.03)),Roughness=.34,Specular_IOR_Level=.22,Normal=n.bump(n.noise(6,4),.3,.03),Emission_Color=im.outputs[0],Emission_Strength=.95 if lit else .02); came=bsdf(n,Base_Color=(.1,.085,.07),Metallic=.9,Roughness=.45); mx=n.n('MixShader'); n.set(mx.inputs[0],ld.outputs[0]); n.t.links.new(pane.outputs[0],mx.inputs[1]); n.t.links.new(came.outputs[0],mx.inputs[2]); mt=n.done(mx)
obj('great',me,mt); place()
# a gallery ring at the foot of the wall, seen from beneath
r_=np.linspace(8.95,10.6,90)[:,None]*np.ones((1,1440)); a_=np.linspace(0,2*np.pi,1440,endpoint=False)[None,:]*np.ones((90,1)); u_=(a_/(2*np.pi)*48+.5)%1-.5; v_=(r_-9.62)/1.24; k_=khatam(u_,v_,.44); k2_=khatam(u_,v_,.21); pc_=np.where((k_<0)[...,None],np.array([.060,.110,.190]),np.array([.50,.43,.33])); pc_=np.where((k2_<0)[...,None],np.array([.62,.54,.40]),pc_); gm_=np.clip(np.exp(-(k_/.045)**2)+np.exp(-((r_-9.03)/.05)**2),0,1)
obj('gal',grid('gal',np.stack([r_*np.cos(a_),r_*np.sin(a_),-.02*np.exp(-(k_/.05)**2)],2),{'gold':gm_,'paint':pc_},closed_u=True),id_mat(0) if mode=='id' else M)
if mode!='id':
    b_=np.linspace(0,2*np.pi,25); a_=np.linspace(0,2*np.pi,360,endpoint=False); obj('gr',grid('gr',np.stack([(8.95+.10*np.cos(b_)[:,None])*np.cos(a_),(8.95+.10*np.cos(b_)[:,None])*np.sin(a_),(.03+.10*np.sin(b_)[:,None])*np.ones_like(a_)],2),{},closed_u=True),g)
bg=s.world.node_tree.nodes['Background']
if mode=='id': bg.inputs[1].default_value=0; s.cycles.use_denoising=False; s.cycles.pixel_filter_type='BOX'; s.cycles.filter_width=.01; s.view_settings.view_transform='Raw'; s.view_settings.look='None'; s.view_settings.exposure=0; s.render.dither_intensity=0; render(s,OUT+f'{tag}-id.png',W,H,1)
else:
    bg.inputs[0].default_value=(.10,.16,.42,1); bg.inputs[1].default_value=.0
    # moonlight on the carving, and a warmer fill that grows as the dome fills
    area('moon',(-5,-4,1.5),(3,3,15),5,980,(.72,.80,1.)); area('moon2',(6,5,.5),(-3,-2,14),4,420,(.76,.82,1.))
    area('low',(0,0,-14),(0,0,0),15,900 if not lit else 1300,(1.,.88,.74))
    if lit: area('warm',(0,0,.5),(0,0,18),9,1150,(1.,.82,.62))
    else: area('ember',(0,0,.5),(0,0,18),6,330,(1.,.78,.55))
    render(s,OUT+f'{tag}-{"lit" if lit else "night"}.png',W,H,SPP)
from bpy_extras.object_utils import world_to_camera_view as wc
bpy.context.view_layer.update(); J={}
for k,(p,z_) in centers.items(): a=wc(s,co,p); b=wc(s,co,p+co.matrix_world.to_3x3()@Vector((z_,0,0))); J[k]=[round(a.x,4),round(1-a.y,4),round(abs(b.x-a.x),4)]
a=wc(s,co,Vector((0,R_,4.6))); b=wc(s,co,Vector((2.4,R_,4.6))); J[2]=[round(a.x,4),round(1-a.y,4),round(abs(b.x-a.x),4)]; J={k:[v[0],v[1],v[2],round(v[2]*W/H,4)] for k,v in J.items()}; json.dump({'centers':J},open(OUT+f'{tag}-centers.json','w'))

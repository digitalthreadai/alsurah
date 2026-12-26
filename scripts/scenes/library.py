import warnings; warnings.filterwarnings('ignore')
import sys; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
from mathutils import Matrix,Vector
A=args(); lit=A.get('lit','1')=='1'; W,H=int(A.get('w',560)),int(A.get('h',840)); SPP=int(A.get('spp',48)); mode=A.get('mode','beauty'); tag=A.get('tag','library'); ID=mode=='id'; tall=W<H; rng=np.random.default_rng(3)
P=json.load(open(HERE+'plan.json'))
# ---- shelf plan. Each spine is as thick as its surah is long (square-root scale), in mushaf order from the top right.
# The short surahs that children learn first end up on the lowest shelves, within reach.
raw={x['n']:.0270+.00135*math.sqrt(x['words']) for x in SURAHS}
def shelve(rows,inner):
    tot=sum(raw.values()); out=[]; n=1; left=tot
    for r in range(rows):
        want=left/(rows-r); acc=0; row=[]
        while n<=114 and (r==rows-1 or acc+raw[n]/2<=want or not row): row.append(n); acc+=raw[n]; n+=1
        out.append(row); left-=acc
    return out
ROWS=6 if tall else 4; rows=shelve(ROWS,1); widest=max(sum(raw[n] for n in r)+.0012*len(r) for r in rows); IN=widest+.03; BH=.250; GAP=.305; SHELF=.026
json.dump({n:raw[n]/BH for n in raw},open(WORK+'widths.json','w'))
if A.get('plan'): print([len(r) for r in rows],'inner width',round(IN,3)); sys.exit()
s=reset(); look(s,exposure=float(A.get('ev',0))); HOLD=id_mat(0) if ID else None
top=ROWS*GAP; hw=IN/2
# ---- materials
if not ID:
    n=N('walnut'); o_=n.coord('Object'); mp=n.n('Mapping'); n.set(mp.inputs['Vector'],o_); mp.inputs['Scale'].default_value=(9,9,1.1) ; gr=n.noise(3.2,9,.62,vec=mp.outputs[0],dist=1.1); fine=n.noise(34,4,.6,vec=mp.outputs[0]); ao=n.n('AmbientOcclusion',samples=6,i_Distance=.08).outputs['AO']; c=n.mix(n.ramp(gr,.32,.70),(.050,.022,.010),(.190,.092,.042)); c=n.mix(n.math('MULTIPLY',n.ramp(fine,.4,.7),.35),c,(.035,.015,.007)); c=n.mix(ao,(.012,.006,.003),c); wood=n.done(bsdf(n,Base_Color=c,Roughness=n.math('ADD',.26,n.math('MULTIPLY',fine,.26)),Coat_Weight=.25,Coat_Roughness=.18,Normal=n.bump(n.math('ADD',gr,fine),.10,.002)))
    n=N('wall'); a=n.noise(2.2,9,.68); b=n.noise(30,5); wall=n.done(bsdf(n,Base_Color=n.mix(n.ramp(a,.3,.72),(.44,.37,.29),(.64,.565,.46)),Roughness=.86,Normal=n.bump(n.math('ADD',a,n.math('MULTIPLY',b,.35)),.35,.012))); brass=gold('brass',(.70,.47,.21),.30); mb=marble(rough=.25)
else: wood=wall=brass=mb=HOLD
def box(a,b,mat,bev=.003,name='b'):
    me=bpy.data.meshes.new(name); x0,y0,z0=a; x1,y1,z1=b; me.from_pydata([(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)],[],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]); o=obj(name,me,mat)
    if bev and not ID: m=o.modifiers.new('b','BEVEL'); m.width=bev; m.segments=3
    return o
DEP=.20
for r in range(ROWS+1): z=top-r*GAP; box((-hw,-.012,z-SHELF),(hw,DEP,z),wood,.004,'shelf') if r else None
box((-hw,DEP,-.03),(hw,DEP+.02,top+.02),wood,0,'back')
# ---- carved surround: stiles, and a pointed arch with interlaced stars cut into the walnut
def surround():
    X1=hw+(.135 if tall else .20); zt=top+(.40 if tall else .36); R,C=int((zt+.10)*620),int(2*X1*620); z=np.linspace(-.10,zt,R)[:,None]*np.ones((1,C)); x=np.linspace(-X1,X1,C)[None,:]*np.ones((R,1)); o=np.zeros((R,C)); inl=np.zeros((R,C))
    inner=np.maximum(np.abs(x)-hw,np.maximum(z-top,-.03-z)); keep=inner>0
    e=lambda d,w:np.exp(-(d/w)**2); o+=.016*e(inner-.016,.010)+.008*e(inner-.040,.005)
    fr=np.minimum(X1-np.abs(x),np.minimum(zt-z,z+.10)); o+=.018*e(fr-.018,.012)
    SM=(X1-hw); st=(np.abs(x)>hw+.050)&(z<top+.03)&(fr>.030); cs=(.056 if tall else .094); fx,fy=((np.abs(x)-(hw+(.077 if tall else .110)))/cs+.5)%1-.5,(z/cs)%1-.5; k=khatam(fx,fy,.47); k2=khatam(fx,fy,.24); cut=ss(.03,-.03,k); o+=np.where(st,.011*cut-.009*ss(.04,-.04,k2)+.004*e(k2,.05),0); inl=np.where(st,ss(-.05,-.09,k2),inl)
    head=(z>top+.045)&(fr>.045); cy=top+.10; ax=x/1.; w=hw*.80; d=np.maximum(np.where(True,np.abs(x)/(w)+0*z,0),0); 
    cs=.150; fx,fy=(x/cs+.5)%1-.5,((z-(top+(.21 if tall else .19)))/cs+.5)%1-.5; k=khatam(fx,fy,.485); k2=khatam(fx,fy,.31); k3=khatam(fx,fy,.13); o+=np.where(head,.016*ss(.03,-.03,k)-.014*ss(.03,-.03,k2)+.012*ss(.03,-.03,k3)+.004*e(k2,.03),0); inl=np.where(head,ss(-.0,-.04,k3),inl)
    co=np.stack([x,-.018-o,z],2); me=grid('sur',co,{'inlay':inl}); import bmesh; bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); kv=keep.ravel(); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not kv[v.index]],context='VERTS'); bm.to_mesh(me); bm.free(); return me,X1,zt
me,X1,zt=surround()
if not ID:
    wm=wood.copy(); t=wm.node_tree; out=[q for q in t.nodes if q.type=='OUTPUT_MATERIAL'][0]; base=out.inputs[0].links[0].from_node; at=t.nodes.new('ShaderNodeAttribute'); at.attribute_name='inlay'; pearl=t.nodes.new('ShaderNodeBsdfPrincipled'); pearl.inputs['Base Color'].default_value=(.70,.64,.54,1); pearl.inputs['Roughness'].default_value=.22; pearl.inputs['Coat Weight'].default_value=.5; mx=t.nodes.new('ShaderNodeMixShader'); t.links.new(at.outputs['Fac'],mx.inputs[0]); t.links.new(base.outputs[0],mx.inputs[1]); t.links.new(pearl.outputs[0],mx.inputs[2]); t.links.new(mx.outputs[0],out.inputs[0])
else: wm=HOLD
obj('sur',me,wm); box((-X1,-.018,-.10),(-hw,DEP,zt),wood,0,'l'); box((hw,-.018,-.10),(X1,DEP,zt),wood,0,'r'); box((-X1-.02,-.07,zt),(X1+.02,DEP,zt+.05),wood,.012,'cor'); box((-X1-.03,-.10,-.19),(X1+.03,DEP,-.10),wood,.012,'plinth')
box((-6,DEP+.02,-1.2),(6,DEP+.06,6),wall,0,'wall'); box((-6,-6,-.24),(6,DEP+.02,-.19),mb,0,'floor')
# ---- books
AT=json.load(open(WORK+'spines.json')) if not ID else None; TX=bpy.data.images.load(WORK+'spines.png') if not ID else None
if not ID: TX.colorspace_settings.name='Non-Color'
def spine_mesh(w,h,dp,n_):
    """Rounded back with raised bands, square boards."""
    C,R=18,90; u=np.linspace(-1,1,C); z=np.linspace(0,h,R); bulge=min(w*.30,.010); y=-bulge*np.sqrt(np.clip(1-u**2,0,1))[None,:]*np.ones((R,1)); band=sum(np.exp(-((z-h*q)/.0030)**2) for q in (.215,.355,.645,.785)); y=y-(band*.0019)[:,None]*np.sqrt(np.clip(1-u**4,0,1)); edge=np.minimum(z,h-z); y=y+(.0028*np.exp(-(edge/.003)**2))[:,None]
    co=np.stack([np.ones((R,1))*u*w/2,y,z[:,None]*np.ones((1,C))],2); me=grid('spine',co,{}); uv=me.uv_layers.new(); x0,pw,rw=(AT['pos'][str(n_)] if AT else (0,1,0)); aw=AT['width'] if AT else 1; nr_=AT['rows'] if AT else 1; vx=np.zeros(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',vx); uu=(x0+(u[vx%C]*.5+.5)*pw)/aw; vv=(nr_-1-rw+z[vx//C]/h)/nr_; uv.data.foreach_set('uv',np.stack([uu,vv],1).astype(np.float32).ravel()); return me
LEA={'cobalt':(.050,.082,.135),'turquoise':(.052,.112,.106),'saffron':(.330,.190,.085),'pomegranate':(.170,.052,.036),'leaf':(.082,.105,.050),'plum':(.110,.058,.078)}
def leather(gl,var):
    n=N(f'lea_{gl}_{var}'); c=tuple(v*(.82+.12*var) for v in LEA[gl]); im=n.n('TexImage',image=TX,i_Vector=n.coord('UV')).outputs[0]; m=n.n('SeparateColor',i_Color=im).outputs[0]; a=n.noise(26,6,.6); pore=n.n('TexVoronoi'); pore.inputs['Scale'].default_value=620; rub=n.ramp(n.noise(70,4,.6),.30,.50); g_=n.math('MULTIPLY',m,n.mixf(rub,.62,1.)); oi=n.n('ObjectInfo').outputs['Random']
    col=n.mix(n.ramp(a,.3,.75),tuple(v*.58 for v in c),tuple(min(1,v*1.30) for v in c)); return n.done(bsdf(n,Base_Color=n.mix(g_,col,(.86,.60,.27)),Metallic=g_,Roughness=n.mixf(g_,n.math('ADD',.36,n.math('MULTIPLY',a,.24)),.27),Normal=n.bump(n.math('SUBTRACT',n.math('MULTIPLY',pore.outputs[0],.35),n.math('MULTIPLY',m,.5)),.28,.0009)))
def cloth(var):
    """Not learned yet: plain, undyed boards waiting for their binding."""
    n=N(f'cloth{var}'); c=[(.235,.205,.170),(.215,.190,.160),(.250,.222,.186)][var]; im=n.n('TexImage',image=TX,i_Vector=n.coord('UV')).outputs[0]; m=n.n('SeparateColor',i_Color=im).outputs[0]; wv=n.n('TexWave',i_Scale=260.); a=n.noise(18,6,.62); return n.done(bsdf(n,Base_Color=n.mix(n.math('MULTIPLY',m,.34),n.mix(n.ramp(a,.3,.75),tuple(v*.78 for v in c),c),(.115,.098,.080)),Roughness=.93,Normal=n.bump(n.math('ADD',wv.outputs[1],n.noise(300,2)),.22,.0006)))
if not ID:
    n=N('pages'); wv=n.n('TexNoise'); mp=n.n('Mapping'); n.set(mp.inputs['Vector'],n.coord('Object')); mp.inputs['Scale'].default_value=(900,2,2); n.set(wv.inputs['Vector'],mp.outputs[0]); pages=n.done(bsdf(n,Base_Color=n.mix(wv.outputs[0],(.40,.32,.20),(.72,.62,.45)),Roughness=.85))
cache={}; centers={}
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); s.collection.objects.link(co); s.camera=co
for r,row in enumerate(rows):
    z=top-(r+1)*GAP; used=sum(raw[n]+.0012 for n in row); x=used/2; 
    for n_ in row:
        w=raw[n_]; h=BH*(1-.045*((n_*37%11)/10)); dp=.150; gl=P['glaze'][n_-1]; cx=x-w/2; x-=w+.0012; 
        if ID: m1=id_mat(n_)
        elif lit: m1=cache.setdefault((gl,n_%3),None) or cache.__setitem__((gl,n_%3),leather(gl,n_%3)) or cache[(gl,n_%3)]
        else: m1=cache.setdefault(n_%3,None) or cache.__setitem__(n_%3,cloth(n_%3)) or cache[n_%3]
        yf=.014+.004*((n_*53)%7)/7; o=obj('sp',spine_mesh(w-.0004,h,dp,n_),m1,loc=(cx,yf,z)); 
        t_=min(.0032,w*.16)
        for sx in (-1,1): box((cx+sx*(w/2)-(t_ if sx>0 else 0),yf,z),(cx+sx*(w/2)+(t_ if sx<0 else 0),yf+dp,z+h),m1,.0008 if w>.03 else 0,'board')
        box((cx-w/2+t_,yf+.004,z+.004),(cx+w/2-t_,yf+dp-.004,z+h-.005),m1 if ID else pages,0,'pg'); centers[n_]=(cx,yf-.008,z+h/2,w/2)
# ---- camera
midz=(top+.20)/2; dist=5.2; co.location=(0,-dist,midz+.02); co.rotation_euler=(math.pi/2,0,0); cam.sensor_fit='VERTICAL'
need=max((top+.62)/2*(1.10 if tall else 1.02),(X1+.03)/(W/H)*1.095); cam.angle_y=2*math.atan(need/dist); s.render.film_transparent=False
bg=s.world.node_tree.nodes['Background']; bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as wc
J={}
for k,(x,y,z,hw_) in centers.items(): a=wc(s,co,Vector((x,y,z))); b=wc(s,co,Vector((x+hw_,y,z+BH/2))); J[k]=[round(a.x,4),round(1-a.y,4),round(b.x-a.x,4),round(b.y-a.y,4)]
json.dump({'centers':J},open(OUT+f'{tag}-centers.json','w'))
if ID: bg.inputs[1].default_value=0; s.cycles.use_denoising=False; s.cycles.pixel_filter_type='BOX'; s.cycles.filter_width=.01; s.view_settings.view_transform='Raw'; s.view_settings.look='None'; s.view_settings.exposure=0; s.render.dither_intensity=0; render(s,OUT+f'{tag}-id.png',W,H,1)
else:
    bg.inputs[0].default_value=(.62,.70,.86,1); bg.inputs[1].default_value=.16
    # late sun through a pierced screen, falling across the shelves
    sun=bpy.data.lights.new('sun','SUN'); sun.energy=4.0; sun.angle=.040; sun.color=(1.,.80,.56); so=bpy.data.objects.new('sun',sun); s.collection.objects.link(so); so.rotation_euler=Vector((.62,.86,-.42)).to_track_quat('-Z','Y').to_euler()
    n_=9; q=.33; me=bpy.data.meshes.new('screen'); V=[];F=[]
    def bar(a,b,w=.030):
        d=Vector((b[0]-a[0],b[1]-a[1])); L=d.length; nn=Vector((-d.y,d.x))/L*w/2; i=len(V); V.extend([(a[0]+nn.x,a[1]+nn.y,0),(b[0]+nn.x,b[1]+nn.y,0),(b[0]-nn.x,b[1]-nn.y,0),(a[0]-nn.x,a[1]-nn.y,0)]); F.append((i,i+1,i+2,i+3))
    for i in range(-12,13):
        for j in range(-12,13):
            cx,cy=i*q,j*q; r_=q*.5; pts=[(cx+math.cos(a*math.pi/8)*(r_ if a%2==0 else r_*.7654),cy+math.sin(a*math.pi/8)*(r_ if a%2==0 else r_*.7654)) for a in range(16)]
            for a in range(16): bar(pts[a],pts[(a+1)%16])
    me.from_pydata(V,[],F); dr=Vector((.62,.86,-.42)).normalized(); scr=obj('screen',me,wood); scr.location=Vector((0,0,midz))-dr*3.1; scr.rotation_euler=dr.to_track_quat('-Z','Y').to_euler(); scr.visible_camera=False
    area('win',(-3.2,-3.0,midz+1.2),(0,0,midz),2.6,84,(.84,.90,1.)); area('fill',(2.6,-3.6,midz),(0,0,midz*.8),3.0,24,(1.,.84,.64))
    render(s,OUT+f'{tag}-{"lit" if lit else "night"}.png',W,H,SPP)

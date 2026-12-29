"""Mały zestaw do modelowania obiektów w Blenderze (moduł bpy) i renderowania ich w Cycles na przezroczystym tle."""
import bpy, math, numpy as np, random
from mathutils import Matrix, Vector, Euler
pi=math.pi; R=math.radians; F=(pi/2,0,0); OB=[]; _m={}
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); OB.clear(); _m.clear(); random.seed(3); np.random.seed(3)
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return tuple((v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in c)+(1,)
def M(c='#cccccc',rough=.4,metal=0,trans=0,coat=0,ior=1.45,bump=None,emit=0,sss=0,wood=None,brush=False,vcol=False,sheen=0):
    k=str((c,rough,metal,trans,coat,ior,bump,emit,sss,wood,brush,vcol,sheen))
    if k in _m: return _m[k]
    m=bpy.data.materials.new('m'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); I=b.inputs
    I['Base Color'].default_value=lin(c); I['Roughness'].default_value=rough; I['Metallic'].default_value=metal; I['IOR'].default_value=ior
    I['Transmission Weight'].default_value=trans; I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.05
    if sss: I['Subsurface Weight'].default_value=sss; I['Subsurface Radius'].default_value=(.3,.15,.1); I['Subsurface Scale'].default_value=.15
    if sheen: I['Sheen Weight'].default_value=sheen
    if emit: I['Emission Color'].default_value=lin(c); I['Emission Strength'].default_value=emit
    tc=n.new('ShaderNodeTexCoord')
    if vcol: a=n.new('ShaderNodeVertexColor'); a.layer_name='Col'; l.new(a.outputs[0],I['Base Color'])
    if wood or brush:
        mp=n.new('ShaderNodeMapping'); l.new(tc.outputs['Object'],mp.inputs[0]); t=n.new('ShaderNodeTexNoise'); l.new(mp.outputs[0],t.inputs['Vector']); mp.inputs['Scale'].default_value=(wood[1] if wood else (2,2,90)); t.inputs['Scale'].default_value=2.2; t.inputs['Detail'].default_value=8; t.inputs['Distortion'].default_value=.7 if wood else 0
        rp=n.new('ShaderNodeValToRGB'); l.new(t.outputs[0],rp.inputs[0])
        if wood: rp.color_ramp.elements[0].color=lin(wood[0]); rp.color_ramp.elements[1].color=lin(c); rp.color_ramp.elements[0].position=.36; rp.color_ramp.elements[1].position=.62; l.new(rp.outputs[0],I['Base Color'])
        bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.12; bp.inputs['Distance'].default_value=.02; l.new(t.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],I['Normal'])
    if bump:
        kind,sc,st=bump; t=n.new('ShaderNodeTexVoronoi' if kind=='v' else 'ShaderNodeTexNoise'); t.inputs['Scale'].default_value=sc; l.new(tc.outputs['Object'],t.inputs['Vector']); bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=st; bp.inputs['Distance'].default_value=.02; l.new(t.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],I['Normal'])
        if kind=='n': t.inputs['Detail'].default_value=8
    _m[k]=m; return m
STEEL=dict(c='#c9ced3',metal=1,rough=.22); 
def steel(r=.22,c='#c9ced3'): return M(c,r,1)
def chrome(): return M('#e4e8ec',.07,1)
def gold(r=.2): return M('#f2b632',r,1)
def brass(): return M('#d9a441',.25,1)
def rubber(c='#17181a'): return M(c,.6,bump=('n',60,.15))
def plast(c,r=.3): return M(c,r,coat=.35)
def paint(c): return M(c,.25,coat=1)
def glass(c='#ffffff',r=0,ior=1.45): return M(c,r,trans=1,ior=ior)
def woodm(c='#c98d4e',d='#7a4520',s=(1.2,1.2,9)): return M(c,.45,coat=.25,wood=(d,s))
def add(o,mat,loc=(0,0,0),rot=(0,0,0),sc=(1,1,1),ang=32):
    if o.name not in bpy.context.scene.collection.objects: bpy.context.scene.collection.objects.link(o)
    o.location=loc; o.rotation_euler=rot; o.scale=sc
    if o.type=='MESH':
        for p in o.data.polygons: p.use_smooth=True
        o.data.set_sharp_from_angle(angle=R(ang))
    if mat: o.data.materials.append(mat)
    OB.append(o); return o
def mesh(v,f,mat,loc=(0,0,0),rot=(0,0,0),sc=(1,1,1),ang=32):
    me=bpy.data.meshes.new('g'); me.from_pydata([tuple(map(float,x)) for x in v],[],[tuple(map(int,x)) for x in f]); me.validate(); me.update(); return add(bpy.data.objects.new('g',me),mat,loc,rot,sc,ang)
def bevel(o,w,s=4):
    if w: b=o.modifiers.new('b','BEVEL'); b.width=w; b.segments=s; b.limit_method='ANGLE'; b.angle_limit=R(40); b.harden_normals=True
    return o
def sub(o,n=2): s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=n; return o
def B(sx,sy,sz,loc,mat,bev=.04,rot=(0,0,0)):
    x,y,z=sx/2,sy/2,sz/2; v=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    return bevel(mesh(v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat,loc,rot),min(bev,min(sx,sy,sz)*.49))
def L(prof,mat,loc=(0,0,0),rot=(0,0,0),n=96,sc=(1,1,1),ang=32,fr=None):
    """Bryła obrotowa: profil [(promień, z)]; fr(kąt, z, r) pozwala falować promień."""
    v=[];f=[];k=len(prof)
    for i in range(n):
        a=2*pi*i/n
        for r,z in prof:
            q=fr(a,z,r) if fr else r; v.append((q*math.cos(a),q*math.sin(a),z))
    for i in range(n):
        j=(i+1)%n
        for t in range(k-1): f.append((i*k+t,j*k+t,j*k+t+1,i*k+t+1))
    if prof[0][0]>1e-6: f.append([i*k for i in range(n)][::-1])
    if prof[-1][0]>1e-6: f.append([i*k+k-1 for i in range(n)])
    o=mesh(v,f,mat,loc,rot,sc,ang); 
    import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); 
    for p in o.data.polygons: p.use_smooth=True
    o.data.set_sharp_from_angle(angle=R(ang)); return o
def sm(p,k=8):
    """Wygładza profil krzywą Catmulla-Roma."""
    o=[]; q=[p[0]]+list(p)+[p[-1]]
    for i in range(1,len(q)-2):
        a,b,c,d=(np.array(x,float) for x in q[i-1:i+3])
        for t in np.linspace(0,1,k,endpoint=False): o.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    o.append(tuple(p[-1])); return [(max(0,r),z) for r,z in o]
def ring(prof,mat,loc=(0,0,0),rot=(0,0,0),n=96,ang=32):
    """Pierścień: zamknięty profil."""
    v=[];f=[];k=len(prof)
    for i in range(n):
        a=2*pi*i/n
        for r,z in prof: v.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(n):
        j=(i+1)%n
        for t in range(k): f.append((i*k+t,j*k+t,j*k+(t+1)%k,i*k+(t+1)%k))
    o=mesh(v,f,mat,loc,rot,ang=ang); import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def C(r,h,loc,mat,rot=(0,0,0),bev=.02,r2=None,n=96):
    r2=r if r2 is None else r2; b=min(bev,h*.45,max(r,r2)*.45); return L([(0,-h/2),(max(r-b,0),-h/2),(r-b*.3,-h/2+b*.3),(r,-h/2+b),(r2,h/2-b),(max(r2-b*.3,0),h/2-b*.3),(max(r2-b,0),h/2),(0,h/2)],mat,loc,rot,n,ang=50)
def S(r,loc,mat,sc=(1,1,1),rot=(0,0,0),n=64):
    k=n//2; return L([(r*math.sin(pi*i/k),-r*math.cos(pi*i/k)) for i in range(k+1)],mat,loc,rot,n,sc,180)
def T(Rr,r,loc,mat,rot=(0,0,0),n=96,sc=(1,1,1)):
    o=ring([(Rr+r*math.cos(2*pi*i/24),r*math.sin(2*pi*i/24)) for i in range(24)],mat,loc,rot,n,180); o.scale=sc; return o
def W(pts,r,mat,closed=False,smooth=True,loc=(0,0,0),rot=(0,0,0),radii=None,res=12):
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=6; cu.resolution_u=res; cu.use_fill_caps=True
    s=cu.splines.new('NURBS' if smooth else 'POLY'); s.points.add(len(pts)-1)
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=radii[i] if radii else 1
    s.use_cyclic_u=closed
    if smooth: s.order_u=min(4,len(pts)); s.use_endpoint_u=not closed
    s.use_smooth=True; return add(bpy.data.objects.new('c',cu),mat,loc,rot)
def X(polys,d,mat,loc=(0,0,0),rot=F,bev=.02,smooth=False):
    """Kształt 2D (pierwszy obrys, kolejne to otwory) wyciągnięty na grubość d."""
    cu=bpy.data.curves.new('x','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; b=min(bev,d*.45); cu.extrude=d/2-b; cu.bevel_depth=b; cu.bevel_resolution=3; cu.offset=-b; cu.resolution_u=16
    for poly in (polys if isinstance(polys[0][0],(list,tuple)) else [polys]):
        s=cu.splines.new('NURBS' if smooth else 'POLY'); s.points.add(len(poly)-1)
        for i,p in enumerate(poly): s.points[i].co=(p[0],p[1],0,1)
        s.use_cyclic_u=True
        if smooth: s.order_u=4
    return add(bpy.data.objects.new('x',cu),mat,loc,rot)
def TX(t,size,d,mat,loc=(0,0,0),rot=F,bev=.006,font=None):
    cu=bpy.data.curves.new('t','FONT'); cu.body=t; cu.size=size; cu.extrude=d/2; cu.bevel_depth=bev; cu.align_x='CENTER'; cu.align_y='CENTER'
    if FONT: cu.font=bpy.data.fonts.load(FONT,check_existing=True)
    return add(bpy.data.objects.new('t',cu),mat,loc,rot)
FONT='/tmp/gf/LatoB.ttf'
def circ(r,n=48,cx=0,cy=0,a0=0,a1=2*pi): return [(cx+r*math.cos(a0+(a1-a0)*i/n),cy+r*math.sin(a0+(a1-a0)*i/n)) for i in range(n if abs(a1-a0-2*pi)<1e-6 else n+1)]
def rrect(w,h,r,cx=0,cy=0,n=8):
    o=[]
    for x,y,a in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,pi/2),(-w/2+r,-h/2+r,pi),(w/2-r,-h/2+r,1.5*pi)): o+=circ(r,n,cx+x,cy+y,a,a+pi/2)
    return o
def turn(rot=(0,0,0),loc=(0,0,0),since=0,s=1):
    """Obraca i przesuwa wszystko, co powstało od podanego indeksu."""
    m=Matrix.LocRotScale(Vector(loc),Euler(rot),Vector((s,s,s)))
    for o in OB[since:]: o.matrix_world=m@Matrix.LocRotScale(o.location,o.rotation_euler,o.scale) if not o.get('w') else m@o.matrix_world; o['w']=1
    for o in OB[since:]:
        l,r,sc=o.matrix_world.decompose(); o.location=l; o.rotation_euler=r.to_euler(); o.scale=sc; o['w']=0
def field(fn,mat,n=360,loc=(0,0,0),rot=(0,0,0),sc=(1,1,1)):
    """Kula z gęstej siatki: fn(kierunki) -> (promienie, kolory) liczone dla każdego wierzchołka."""
    k=n//2; th=np.linspace(0,pi,k+1); ph=np.linspace(0,2*pi,n,endpoint=False); t,p=np.meshgrid(th,ph,indexing='ij'); d=np.stack([np.sin(t)*np.cos(p),np.sin(t)*np.sin(p),np.cos(t)],-1).reshape(-1,3)
    rr,col=fn(d); v=d*rr[:,None]; i=np.arange(k)[:,None]*n+np.arange(n)[None]; j=np.arange(k)[:,None]*n+(np.arange(n)[None]+1)%n; f=np.stack([i,i+n,j+n,j],-1).reshape(-1,4)
    me=bpy.data.meshes.new('s'); me.from_pydata(v.tolist(),[],f.tolist()); a=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([col,np.ones((len(col),1))],1).astype('f4').ravel()); me.update()
    return add(bpy.data.objects.new('s',me),mat,loc,rot,sc,180)
def shape(fn,mat,n=128,**k):
    """Kula odkształcona funkcją punktów."""
    q=n//2; th=np.linspace(0,pi,q+1); ph=np.linspace(0,2*pi,n,endpoint=False); t,p=np.meshgrid(th,ph,indexing='ij'); d=np.stack([np.sin(t)*np.cos(p),np.sin(t)*np.sin(p),np.cos(t)],-1).reshape(-1,3); v=fn(d); i=np.arange(q)[:,None]*n+np.arange(n)[None]; j=np.arange(q)[:,None]*n+(np.arange(n)[None]+1)%n; f=np.stack([i,i+n,j+n,j],-1).reshape(-1,4); return mesh(v.tolist(),f.tolist(),mat,ang=180,**k)
def helix(prof,h,twist,mat,steps=120,**k):
    """Przekrój [(x,y)] wyciągany w górę ze skrętem – wiertła i frezy."""
    v=[];n=len(prof)
    for s in range(steps+1):
        a=twist*s/steps; c,q=math.cos(a),math.sin(a); v+=[(x*c-y*q,x*q+y*c,h*s/steps) for x,y in prof]
    f=[(s*n+i,s*n+(i+1)%n,(s+1)*n+(i+1)%n,(s+1)*n+i) for s in range(steps) for i in range(n)]+[list(range(n))[::-1],[steps*n+i for i in range(n)]]
    return mesh(v,f,mat,**k)
def render(path,cam=(.38,-1,.42),res=1280,spp=64,lens=80):
    sc=bpy.context.scene; dg=bpy.context.evaluated_depsgraph_get(); dg.update(); P=[]
    for o in OB:
        e=o.evaluated_get(dg); me=e.to_mesh(); co=np.empty(len(me.vertices)*3,'f4'); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); mw=np.array(e.matrix_world); P.append(co@mw[:3,:3].T+mw[:3,3]); e.to_mesh_clear()
    P=np.concatenate(P); mn,mx=P.min(0),P.max(0); ce=(mn+mx)/2; rad=float(np.linalg.norm(P-ce,axis=1).max())
    cd=bpy.data.cameras.new('k'); cd.lens=lens; co=bpy.data.objects.new('k',cd); sc.collection.objects.link(co); sc.camera=co; d=Vector(cam).normalized(); co.location=Vector(ce)+d*rad*6; co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    sc.render.resolution_x=sc.render.resolution_y=res; bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); s=P[::max(1,len(P)//20000)]; loc,_=co.camera_fit_coords(dg,s.ravel().tolist()); co.location=loc+(loc-Vector(ce))*.03; cd.clip_end=1000; cd.clip_start=.001
    def area(v,size,e,c=(1,1,1)):
        l=bpy.data.lights.new('l','AREA'); l.size=size*rad; l.energy=e*rad*rad; l.color=c; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); q=Vector(v).normalized(); o.location=Vector(ce)+q*rad*3.4; o.rotation_euler=(-q).to_track_quat('-Z','Y').to_euler()
    area((-1,-1.1,1.5),2.0,235); area((1.6,-.8,.5),2.6,110,(1,.97,.93)); area((.5,1.4,1.3),2,260,(.93,.97,1)); area((-1.6,.6,.1),1.4,60)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; n=w.node_tree.nodes; l=w.node_tree.links; bg=next(x for x in n if x.type=='BACKGROUND'); tc=n.new('ShaderNodeTexCoord'); sx=n.new('ShaderNodeSeparateXYZ'); rp=n.new('ShaderNodeValToRGB'); mr=n.new('ShaderNodeMapRange'); l.new(tc.outputs['Generated'],sx.inputs[0]); l.new(sx.outputs['Z'],mr.inputs[0]); mr.inputs[1].default_value=-1; l.new(mr.outputs[0],rp.inputs[0]); e=rp.color_ramp.elements; e[0].color=(.3,.31,.33,1); e[1].color=(1,1,1,1)
    for p_,c_ in((.40,(.55,.57,.6,1)),(.47,(.5,.52,.55,1)),(.50,(.10,.11,.13,1)),(.545,(.16,.17,.2,1)),(.58,(.72,.75,.8,1))): q=e.new(p_); q.color=c_
    nt=n.new('ShaderNodeTexNoise'); nt.inputs['Scale'].default_value=1.6; nt.inputs['Detail'].default_value=0; l.new(tc.outputs['Generated'],nt.inputs['Vector']); m2=n.new('ShaderNodeMapRange'); m2.inputs[1].default_value=.35; m2.inputs[2].default_value=.65; m2.inputs[3].default_value=.65; m2.inputs[4].default_value=1.7; l.new(nt.outputs[0],m2.inputs[0]); vm=n.new('ShaderNodeVectorMath'); vm.operation='SCALE'; l.new(rp.outputs[0],vm.inputs[0]); l.new(m2.outputs[0],vm.inputs['Scale']); l.new(vm.outputs[0],bg.inputs[0])
    for o in OB:
        for ms in getattr(o.data,'materials',[]):
            b=next((x for x in ms.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None)
            if b and b.inputs['Transmission Weight'].default_value>.2: o.visible_shadow=False; o.visible_diffuse=False
    bg.inputs[1].default_value=.75
    sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=spp; cy.use_denoising=True; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.06; cy.adaptive_min_samples=10; sc.render.use_persistent_data=False; sc.render.image_settings.color_depth="8"; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=9; cy.diffuse_bounces=2; cy.glossy_bounces=4; cy.transmission_bounces=9; cy.caustics_refractive=False; cy.caustics_reflective=False; cy.sample_clamp_indirect=6; cy.film_transparent_glass=True; cy.film_transparent_roughness=.3
    sc.render.film_transparent=True; sc.view_settings.view_transform='Khronos PBR Neutral'
    sc.view_settings.exposure=-.38; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=path; bpy.ops.render.render(write_still=True)

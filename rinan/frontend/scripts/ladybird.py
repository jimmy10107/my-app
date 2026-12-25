# blender -b -t 2 --factory-startup --python scripts/ladybird.py
import bpy,bmesh,os,math,collections
from math import sin,cos,pi,sqrt
from mathutils import Vector as V
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.unit_settings.length_unit='MILLIMETERS'
parts=collections.defaultdict(lambda:[[],[],[]])
def color(c):
 return tuple(((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in [0,2,4])+(1.,)
def add(p,f,c):
 vert,faces,cols=parts[name];offset=len(vert)
 vert.extend(p);faces.extend(tuple(offset+i for i in face) for face in f)
 cols.extend([color(c)]*len(p))
def grid(n,m,fn,c,loop=False):
 w=n if loop else n+1
 p=[fn(i/n,j/m) for j in range(m+1) for i in range(w)]
 f=[(j*w+i,j*w+(i+1)%w,(j+1)*w+(i+1)%w,(j+1)*w+i) for j in range(m) for i in range(n)]
 add(p,f,c)
def oval(center,r,c,n=12,m=7):
 x,y,z=center;rx,ry,rz=r
 grid(n,m,lambda u,v:(x+rx*cos(u*2*pi)*sin(pi*v),y+ry*cos(pi*v),z+rz*sin(u*2*pi)*sin(pi*v)),c,True)
def pipe(path,rad,c,n=9):
 p=[V(t) for t in path];verts=[];faces=[]
 axis=(p[-1]-p[0]).normalized();ref=V((0,1,0)) if abs(axis.y)<.9 else V((0,0,1))
 for i,t in enumerate(p):
  d=(p[min(len(p)-1,i+1)]-p[max(0,i-1)]).normalized()
  a=d.cross(ref).normalized();b=d.cross(a)
  for j in range(n):verts.append(t+rad[i]*(a*cos(2*pi*j/n)+b*sin(2*pi*j/n)))
  if i:
   for j in range(n):
    x=(i-1)*n+j;y=(i-1)*n+(j+1)%n
    faces.append((x,y,y+n,x+n))
 faces.extend([tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))])
 add(verts,faces,c)
black='14121a';char='2a2125';ink='0b0b10';ivory='fff0c5';rust='71351d'
name='Thorax'
oval((0,-.03,.45),(2.66,.77,2.95),black,36,18)
for j in range(5):
 z=-.68+j*.80;u=sqrt(1-((z-.45)/3.24)**2)
 oval((0,.4*u,z),(2.54*u,.43*u,.54),'31242a' if j%2 else '271d24',32,9)
for j in range(6):
 z=-.5+j*.62;w=2.55*sqrt(max(.12,1-((z-.35)/3.23)**2))
 oval((0,-.46,z),(w,.39,.5),char if j%2 else '20191e',24,9)
oval((0,.55,-2.10),(2.09,1.16,1.28),black,40,18)
oval((0,.32,-3.12),(1.22,.79,.93),ink,32,16)
oval((0,.55,-3.58),(.81,.38,.44),char,18,10)
for side in [-1,1]:
 key='R' if side==1 else 'L'
 name='Thorax'
 oval((side*1.884,.55,-.42),(.24,.36,.29),char,10,8)
 oval((side*1.44,1.08,-2.52),(.54,.43,.58),ivory,24,11)
 oval((side*.55,.92,-3.45),(.22,.15,.26),ivory,14,8)
 oval((side*.96,.53,-3.42),(.30,.36,.43),'151725',17,10)
 for a in range(5):
  for b in range(4):
   t=-.8+.38*a;f=.24+b*.34
   oval((side*(.96+.30*cos(t)*sin(f)),.53+.36*cos(f),-3.42+.43*sin(t)*sin(f)),(.043,.043,.043),'323140',6,4)
 pipe([(side*.44,.2,-3.77),(side*.49,.13,-4.02),(side*.28,.10,-4.22),(side*.19,.13,-4.18)],[.15,.12,.068,.016],rust)
 oval((side*.245,.43,-3.98),(.254,.18,.16),black,20,10)
 pipe([(side*.76,.26,-3.62),(side*.77,.14,-3.87),(side*.9,.14,-4.07)],[.062,.047,.037],char,10)
 oval((side*.9,.14,-4.07),(.057,.046,.073),rust,9,4)
 name='Antenna'+key
 p=V((side*.68,.48,-3.82))
 for j in range(11):
  t=j/10
  q=p+V((side*(.125 if j==0 else .073),.083-.105*t,-.1+.065*t))
  r=.058 if j<2 else .038 if j<8 else .068+(j-8)*.015
  pipe([p,p.lerp(q,.56),q],[r*.75,r,r*.7],black if j>6 else '422419',8);p=q
 for k in range(3):
  name='Leg'+key+str(k)
  z=[-1.89,-.28,1.48][k];f=k-1
  a=V((side*1.38,-.37,z));b=V((side*[2.68,3.34,2.78][k],-.22,z+f*.44))
  d=V((side*[2.97,3.52,3.13][k],-1.45,z+f*1.23))
  oval(a,(.25,.27,.24),char)
  pipe([a,a.lerp(b,.32),a.lerp(b,.74),b],[.14,.24,.2,.108],black,12)
  oval(b,(.145,.155,.15),char)
  pipe([b,b.lerp(d,.2),b.lerp(d,.86),d],[.1,.095,.135,.063],black,12)
  oval(d,(.104,.086,.11),char,16,10)
  for j in range(4):
   v=b.lerp(d,.42+j*.14)
   pipe([v,v+V((side*.22,-.12,f*.05))],[.032,.004],'563422',5)
  t=V((side*.145,-.035,f*.11-.06))
  for j in range(3):
   pipe([d,d+t*.55,d+t],[.066,.093-j*.013,.055],char,8);d+=t
  for e in [-1,1]:
   pipe([d,d+V((side*.12,-.03,e*.076)),d+V((side*.12,-.16,e*.095))],[.035,.025,.004],rust,7)
 name='Cover'+key
 def shell(a,b,r=1):
  return (side*(.024+r*2.92*sin(a)*cos(b)),.12+r*2.54*cos(a)*cos(b),.49+r*3.05*sin(b))
 # Rounded rim with a separately shaded concave underside.
 grid(48,64,lambda u,v:shell(u*pi*.5,-1.055+v*2.62),'ed3014')
 grid(33,35,lambda u,v:shell(u*pi*.5,-1.055+v*2.62,.939),'9f3514')
 for b in [-1.055,1.565]:
  grid(48,1,lambda u,v:shell(u*pi*.5,b,.939+.061*v),'9b250b')
 for a in [0,pi*.5]:
  grid(64,1,lambda u,v:shell(a,-1.055+u*2.62,.939+.061*v),'b82a0e')
 pipe([shell(0,-1.05+i*.046,1.002) for i in range(57)],[.018]*57,black,6)
 # Paired shoulders, lateral and posterior markings plus a shared scutellar spot.
 for a,b,rx,ry in [(1.02,-.52,.236,.182),(.47,.015,.218,.205),(.88,.66,.268,.214),(0,-.698,.247,.182)]:
  grid(34,5,lambda u,v:shell(a+rx*v*(sin(pi*u) if a==0 else cos(2*pi*u)),b+ry*v*(cos(pi*u) if a==0 else sin(2*pi*u)),1.003),ink,a!=0)
 name='Wing'+key
 def foil(u,v):
  bell=max(0,sin(pi*u))**.76
  w=1.44*bell*(.82+.4*u)
  # Arched leading spar, recessed trailing edge and twisted distal third.
  height=.83+bell*(.57-.405*v*v-.19*v+.063*sin(v*8+u*3))+.26*u-.48*u**4
  return (side*(2.1+5.12*u),height, -.42+2.61*u+w*v+.36*sin(pi*u))
 grid(22,48,lambda u,v:foil(v,2*u-1),'ffe5af')
 name='Veins'+key
 for start,end,a,b in [(0,.99,-.96,-.95),(.005,.96,-.35,-.37),(.01,.96,.7,.99),(.01,.66,.05,.35),(.36,.85,-.36,.18),(.58,.83,.03,.78),(.14,.28,-.95,-.35),(.39,.47,-.95,-.37),(.24,.32,.16,.82)]:
  pipe([foil(start+(end-start)*i/16,a+(b-a)*i/16) for i in range(17)],[.027-.016*i/16 for i in range(17)],'84451c',6)
def material(key):
 mat=bpy.data.materials.new(key);mat.use_nodes=True
 nodes=mat.node_tree.nodes;bs=nodes.get('Principled BSDF')
 vc=nodes.new('ShaderNodeVertexColor');vc.layer_name='Color'
 mat.node_tree.links.new(vc.outputs[0],bs.inputs['Base Color'])
 bs.inputs['Roughness'].default_value=.24 if key=='Lacquer' else .39
 if key=='Lacquer':bs.inputs['Coat Weight'].default_value=.46
 if key in ['Membrane','Venation']:
  bs.inputs['Alpha'].default_value=.57 if key=='Membrane' else .83
  mat.surface_render_method='BLENDED'
 return mat
mats={k:material(k) for k in ['Lacquer','Chitin','Membrane','Venation']}
for name,(vertices,faces,cols) in parts.items():
 me=bpy.data.meshes.new(name)
 me.from_pydata([(x*.001,-z*.001,y*.001) for x,y,z in vertices],[],faces)
 colors=me.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
 for v,c in zip(colors.data,cols):v.color=c
 me.color_attributes.active_color=colors
 bm=bmesh.new();bm.from_mesh(me)
 bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-9)
 bmesh.ops.triangulate(bm,faces=list(bm.faces))
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 bm.to_mesh(me);bm.free()
 for poly in me.polygons:poly.use_smooth=True
 ob=bpy.data.objects.new(name,me);scene.collection.objects.link(ob)
 me.materials.append(mats['Lacquer' if name.startswith('Cover') else 'Membrane' if name.startswith('Wing') else 'Venation' if name.startswith('Veins') else 'Chitin'])
 print(name,len(me.polygons))
print('TRIANGLES',sum(len(o.data.polygons) for o in scene.objects))
bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/forest/ladybird-v3.glb'),export_format='GLB',export_yup=True,export_texcoords=False,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)

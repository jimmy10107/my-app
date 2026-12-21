// Parametric botany in metres, Y up. Shared between the WebGL renderer and the Blender exporter.
export function specimens(T,far=false){
 const V=(...p)=>new T.Vector3(...p),C=h=>new T.Color(h),{sin,cos,PI,pow}=Math,axis=a=>V(cos(a),0,sin(a)),up=V(0,1,0)
 let seed=241227
 function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 function shape(){
  const pos=[],uv=[],rgb=[],ids=[],origins=[],organs=[]
  let anchor=V(0,0,0),meta=[0,0,0,0]
  function organ(role,p,birth=0,rank=birth,extra=0){anchor=p;meta=[role,birth,rank,extra]}
  function grid(w,h,sample){
   if(far&&w!==5&&!(w===3&&h===3)){w=Math.max(1,Math.ceil(w*.37));h=Math.max(1,Math.ceil(h*.34))}

   const base=pos.length/3
   for(let y=0;y<=h;y++)for(let x=0;x<=w;x++){
    const a=x/w,b=y/h,[p,c,u=a,v=b]=sample(a,b)
    pos.push(p.x,p.y,p.z);rgb.push(c.r,c.g,c.b);uv.push(u,v);origins.push(anchor.x,anchor.y,anchor.z);organs.push(...meta)
    if(x&&y){const i=base+y*(w+1)+x;ids.push(i-w-2,i-1,i,i-w-2,i,i-w-1)}
   }
  }
  function pipe(path,rad,color,n=7){
   const ref=path.at(-1).clone().sub(path[0]).normalize()
   const guide=Math.abs(ref.z)>.9?V(1,0,0):V(0,0,1)
   const rings=path.map((p,i)=>{
    const d=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(i-1,0)]).normalize()
    const x=d.clone().cross(guide).normalize(),y=d.clone().cross(x)
    return [p,x,y]
   })
   grid(far?8:n,far?3*(path.length-1)-1:path.length-1,(u,v)=>{
    const i=Math.round(v*(rings.length-1)),[p,x,y]=rings[i],a=2*PI*u
    const r=rad[i]*(1+.05*sin(a*5+v))
    return [p.clone().addScaledVector(x,r*cos(a)).addScaledVector(y,r*sin(a)),C(color).multiplyScalar(.74+.26*v)]
   })
  }
  function oval(p,r,h,z,c,n=6,m=4){
   grid(n,m,(u,v)=>{const t=v*PI,a=u*PI*2;return [p.clone().add(V(r*cos(a)*sin(t),-h*cos(t),z*sin(a)*sin(t))),C(c).multiplyScalar(.72+.28*v)]})
  }
  function finish(){
   const g=new T.BufferGeometry()
   for(const [key,arr,size] of [['position',pos,3],['color',rgb,3],['uv',uv,2],['organOrigin',origins,3],['organMeta',organs,4]])g.setAttribute(key,new T.Float32BufferAttribute(arr,size))
   g.setIndex(ids);g.computeVertexNormals();return g
  }
  return {grid,pipe,oval,organ,finish}
 }
 function meadow(wild){
  const m=shape(),H=wild?2.72:1.14,R=wild?.27:.115
  for(let i=0;i<(wild?83:63);i++){
   const a=i*2.399+rnd()*.35,d=axis(a),side=axis(a+PI/2),h=H*(.38+.55*rnd()),spread=H*(.09+.28*rnd())
   const root=d.clone().multiplyScalar(R*rnd()),base=C(wild?0x38642c:0x637d23),tip=C(wild?0xacc056:0xdbc04c)
   const width=(far?1.55:1)*(.008+.009*rnd())*(wild?1.5:1)
   if(far&&i%2)continue
   m.organ(1,root,i/(wild?82:62),i/(wild?82:62))
   m.grid(2,10,(u,t)=>{
    const q=2*u-1,w=width*pow(1-t,.64),p=root.clone().addScaledVector(d,spread*pow(t,1.54)+Math.abs(q)*w*.31).addScaledVector(side,q*w+.03*sin(t*3+i)*t)
    p.y=h*(t+.2*sin(PI*t))-.95*spread*pow(t,3)+q*w*sin(i+5*t)
    return [p,base.clone().lerp(tip,t*.77).multiplyScalar((.45+.55*t)*(u===.5?1.24:.85+.16*sin(i)))]
   })
  }
  for(let i=0;i<(wild?10:9);i++){
   const a=i*2.4,d=axis(a),side=axis(a+PI/2),h=H*(.72+rnd()*.26),r=R*(.55+1.25*rnd()),root=d.clone().multiplyScalar(.32*r)
   function stalk(t){return root.clone().addScaledVector(d,r*t*t).addScaledVector(up,t*h)}
   m.organ(3,root,i/10,i/10)
   m.pipe([root,stalk(.46),stalk(.8),stalk(1)],[.005,.004,.003,.002],wild?0x90a95b:0xa89938,5)
   const start=stalk(1)
   m.organ(2,start,i/10,i/10)
   if(wild){
    const plume=t=>start.clone().addScaledVector(up,.46*t).addScaledVector(d,.16*t*t)
    m.pipe([start,plume(.5),plume(1)],[.003,.002,.0006],0xdcc8ac,4)
    for(let j=0;j<100;j++){
     const t=rnd(),p=plume(t),dir=axis(2.4*j),len=(.04+.068*rnd())*(1-.54*t)
     if(far&&j%4)continue
     m.organ(2,p,((i*7+j)%10)/10,((j*13+i)%99)/99,1)
     if(!far&&j%2===0){
      for(let n=0;n<3;n++){
       const tuft=axis(j*2.4+n*.28)
       m.grid(1,2,(u,v)=>[p.clone().addScaledVector(tuft,len*(.65*v+.2*sin(PI*v))).addScaledVector(up,1.3*len*v).addScaledVector(side,(u-.5)*.003*(1-.94*v)),C(0xfff4cf).multiplyScalar(1.25)])
      }
     }
     m.grid(1,3,(u,v)=>[p.clone().addScaledVector(dir,len*(.56*v+.16*sin(PI*v))).addScaledVector(up,len*v).addScaledVector(side,(u-.5)* (far?.046:.021)*(1-v*v)),C(0xe4d4bb).lerp(C(0xfffae3),.45+.55*v).multiplyScalar(1.36)])
    }
   }else{
    const pan=t=>start.clone().addScaledVector(d,.226*sin(t*1.54)).addScaledVector(up,.09*t-.245*t*t)
    m.pipe(Array.from({length:8},(_,j)=>pan(j/7)),Array(8).fill(.0019),0xc9a04a,4)
    for(let j=0;j<10;j++){
     const t=(j+1)/11,p=pan(t),end=pan(t+.08).addScaledVector(side,(j%2?1:-1)*(.012+.022*rnd())).addScaledVector(up,-.048)
     m.organ(2,start,i/10,((j*7+i)%99)/99,1)
     if(far){m.oval(p.clone().lerp(end,.6),.010,.026,.009,0xffd578,8,5);continue}
     m.pipe([p,end],[.001,.0006],0xd1ae52,3)
     for(let b=0;b<5;b++){
      const q=p.clone().lerp(end,.3+.19*b).addScaledVector(side,b%2?.004:-.004)
      m.oval(q,.0043,.009,.0042,[0xe9b445,0xf5d883,0xd99f36][(j+b)%3],5,3)
     }
    }
   }
  }
  return m.finish()
 }
 function taro(){
  const leaves=shape(),stems=shape()
  for(let i=0;i<9;i++){
   const a=i*2.4,d=axis(a),s=axis(a+PI/2),h=.64+.40*(i/8)+.22*rnd(),L=.58+.18*(1-i/8)+.10*rnd(),r=.88-.48*h
   const p=d.clone().multiplyScalar(r).addScaledVector(up,h)
   // Outer, long-lived leaves age first; replacement inner leaves emerge later.
   const birth=i/8,rank=1-birth
   stems.organ(3,V(0,0,0),birth,rank)
   stems.pipe([d.clone().multiplyScalar(.04),p.clone().multiplyScalar(.42).addScaledVector(d,-.087),p.clone().multiplyScalar(.81).addScaledVector(d,-.066),p],[.025,.018,.013,.009],i%3?0x92aa50:0x83664d,10)
   function leaf(t,q){
    const w=.39*L*pow(Math.max(0,sin(PI*pow(t,.77))),.68),u=Math.abs(q)
    const pt=p.clone().addScaledVector(d,(t-.24)*L-u*w*.97*(1-t)).addScaledVector(s,w*q)
    pt.y+=L*(.18*sin(PI*t)-(.17+.034*(i%4))*t-.079+.084*u*u+.013*u*sin(23*t+i)+.07*q*sin(i*2.3+t*2.1))
    return pt
   }
   leaves.organ(1,p,birth,rank)
   leaves.grid(14,24,(u,t)=>[leaf(t,u*2-1),new T.Color(.46,.71,.56).multiplyScalar(.82+.14*sin(i)+.17*t),u,1-t])
   stems.organ(1,p,birth,rank)
   if(!far)for(const side of [-1,1])for(let j=0;j<5;j++){
    const t=.17+j*.142,points=[0,.35,.7,.94].map(u=>leaf(t+u*(.15-.014*j),side*u).addScaledVector(up,.001))
    stems.pipe(points,[.002,.0015,.00085,.0002],0xacbe67,3)
   }
  }
  return [leaves.finish(),stems.finish()]
 }
 function tree(k){
  const wood=shape(),tips=shape(),clusters=shape(),repro=shape(),pine=k===5,h=k===2?7:k===3?6:9
  const trunk=t=>V(.19*sin(4*t)*t,h*t,.16*sin(t*6+.2)*t)
  const points=[0,.045,.13,.27,.42,.57,.73,.86,.96]
  wood.pipe(points.map(trunk),[.28,.19,.162,.141,.104,.078,.048,.019,.006],0xd4bea3,13)
  for(let i=0;i<7;i++){
   const d=axis(i*2.4)
   wood.pipe([trunk(.073),d.clone().multiplyScalar(.26).addScaledVector(up,.09),d.clone().multiplyScalar(.54+rnd()*.32).addScaledVector(up,-.035)],[.09,.07,.017],0xb99c80,6)
  }
  for(let i=0;i<17;i++){
   const f=i/17,a=i*2.399+.38*rnd(),d=axis(a),s=axis(a+PI/2),o=trunk(.26+.58*f)
   const span=(pine?1.58:2.46)*(.76+.27*rnd())*pow(1-f,.36)
   const mid=o.clone().addScaledVector(d,span*.47).addScaledVector(up,h*.095)
   const end=o.clone().addScaledVector(d,span).addScaledVector(up,h*(.15+.09*rnd())*(1-.39*f))
   wood.pipe([o,mid,end],[.081*(1-f*.7),.043,.013],0xb59a82,7)
   for(let q=-1;q<=1;q++){
    const tip=end.clone().addScaledVector(s,q*.46).addScaledVector(up,rnd()*.62).addScaledVector(d,.12+rnd()*.37)
    wood.pipe([mid.clone().lerp(end,.67),tip],[.021,.005],0xbba889,5)
    const radius=(pine?.63:.88)*(.83+.45*rnd())
    const shade=.74+.39*rnd()
    // Vary the silhouette and incline outer branches independently of the trunk.
    const lean=.36*sin(i*4.7+q*1.41),sag=pine?1.26:.62
    const birth=((i*7+q+1)%17)/16,rank=((i*11+q+1)%17)/16
    clusters.organ(1,tip,birth,rank,1)
    clusters.grid(far?3:5,far?3:5,(u,v)=>{
     const x=u*2-1,z=v*2-1
     const p=tip.clone().addScaledVector(d,x*radius).addScaledVector(s,z*radius)
     p.y+=radius*(.54-.48*(x*x+z*z)+lean*z-.19*x+.125*sin(x*4.1+q*1.8)*sin(6*z+i))*(pine?1.68:1)
     return [p,new T.Color(shade*(k===2?1.16:.95),shade,shade*(pine?1.08:.88)).multiplyScalar(.95+.14*z+.06*x)]
    })
    // Secondary pendulous sprays are attached to the boughs. UVs follow their curve.
    if(q!==0||pine){
     clusters.grid(far?3:6,far?3:6,(u,v)=>{
      const x=u*2-1,t=1-v,flank=q||1
      const p=tip.clone().addScaledVector(s,x*radius*.78)
       .addScaledVector(d,radius*(.18+.58*sin(t*2.3)-.39*x*x+.21*flank*x))
      p.y+=radius*(.29-sag*t-.34*x*x+lean*x+.07*sin(8*x+i))
      const tone=shade*(.55+.41*v)
      return [p,new T.Color(tone*(k===2?1.18:.91),tone,tone*(pine?1.05:.82))]
     })
    }
    // Actual separate flower panicles and papery capsules on rain tree; native trees
    // omit visitor-season reproductive geometry. Sparse cones on casuarina.
    if(k===2&&q!==0&&i%2===0){
     const center=tip.clone().addScaledVector(up,.25)
     const head=center.clone().addScaledVector(up,.55)
     repro.organ(4,tip,birth,rank)
     repro.pipe([tip,center,head],[.008,.005,.002],0x837548,4)
     for(let b=0;b<(far?8:16);b++){
      const t=b/(far?8:16),at=center.clone().lerp(head,t),off=axis(2.4*b)
      const flower=at.clone().addScaledVector(off,.18*(1-t)+.025)
      repro.pipe([at,flower],[.002,.001],0xa5833b,3)
      repro.oval(flower,.032,.025,.032,0xffd74a,5,3)
     }
     repro.organ(5,tip,birth,rank)
     repro.pipe([tip,center,head],[.009,.006,.002],0x976e49,4)
     for(let b=0;b<(far?5:10);b++){
      const t=b/(far?5:10),p=center.clone().lerp(head,t).addScaledVector(axis(2.4*b),.18*(1-t)+.04)
      // Three-sided inflated papery capsules, not round berries.
      repro.grid(6,5,(u,v)=>{const a=u*2*PI,r=.058*sin(v*PI)*(.76+.24*cos(a*3));return [p.clone().add(V(r*cos(a),.105*(v-.5),r*sin(a))),C(0xe78c85).lerp(C(0xfbdca4),v*.4)]})
     }
    }
    if(k===5&&q===0&&i%3===0){
     repro.organ(5,tip,birth,rank)
     repro.oval(tip.clone().addScaledVector(up,.08),.065,.085,.065,0x926b49,8,5)
    }
    for(let j=0;j<(pine?22:13);j++){
     const ang=2.4*j,dir=axis(ang),cross=axis(ang+PI/2),L=(pine?1.55:.59)*(.56+rnd()*.5)
     const base=tip.clone().addScaledVector(dir,rnd()*.42)
     if(far)continue
     const leafBirth=((i*7+j*3+q+1)%31)/30,leafRank=((i*11+j*5+q+1)%37)/36
     tips.organ(1,base,leafBirth,leafRank)
     if(pine){
      tips.grid(1,5,(u,t)=>[base.clone().addScaledVector(dir,.38*t+.16*sin(t*PI)).addScaledVector(up,-L*t*t).addScaledVector(cross,.045*(u-.5)*(1-t)),C(0x214f39).lerp(C(0x809451),t*.72)])
     }else{
      const sprig=t=>base.clone().addScaledVector(dir,t*L).addScaledVector(up,.13*sin(t*PI)-.22*t)
      tips.pipe([base,sprig(.5),sprig(1)],[.006,.003,.001],0x846944,3)
      for(let b=0;b<4;b++){
       const start=sprig(.3+b*.21),side=b%2?1:-1
       tips.organ(1,start,leafBirth,leafRank)
       // Rain tree: paired ovate leaflets. Mulberry: irregular broad/lobed leaves.
       tips.grid(k===3?6:3,k===3?7:4,(u,t)=>{
        const edge=sin(t*PI)*(k===3?1-.42*pow(Math.abs(sin(t*PI*3)),5)*(b%3!==0?1:0):1)
        return [start.clone().addScaledVector(dir,(k===3?.19:.12)*t).addScaledVector(cross,side*(k===3?.19:.14)*t+(u-.5)*(k===3?.29:.125)*edge).addScaledVector(up,.036*sin(PI*t)-.074*t+.017*Math.abs(u-.5)*edge),C(k===2?0x608929:0x36682a).lerp(C(0x98b549),.24*t+.24*u)]
       })
      }

     }
    }
   }
  }
  return [wood.finish(),clusters.finish(),tips.finish(),repro.finish()]
 }
 function ladybird(){
  const shell=shape(),dark=shape(),cream=shape(),black=0x121219
  for(const sign of [-1,1]){
   shell.grid(48,40,(u,v)=>{
    const a=u*PI*.5,b=(v-.5)*PI
    return [V(sign*(.018+2.88*sin(a)*cos(b)),.06+2.42*cos(a)*cos(b),3.2*sin(b)+.28),C(0xff3614).multiplyScalar(.62+.38*cos(a)),u,v]
   })
   for(let j=0;j<3;j++){
    const t=j-1
    const p=V(sign*1.6,.06,t*1.67),knee=V(sign*(3.15+.38*(1-t*t)),.32,t*2.18-.18),foot=V(sign*3.55,-.8,t*3.33-.32)
    dark.pipe([p,knee,foot,foot.clone().add(V(sign*.4,-.04,-.34))],[.21,.15,.085,.037],black,9)
    dark.oval(knee,.17,.16,.16,black,10,6)
   }
   dark.pipe([V(sign*.62,.37,-3.4),V(sign*1.03,.86,-4.08),V(sign*1.55,.93,-4.4)],[.065,.056,.04],black)
   dark.oval(V(sign*1.55,.93,-4.4),.12,.09,.16,black,12,8)
   cream.oval(V(sign*1.16,1.05,-2.48),.52,.23,.4,0xffedc2,18,10)
   dark.oval(V(sign*.89,.64,-3.36),.29,.28,.3,black,16,10)
  }
  dark.oval(V(0,-.04,.28),2.86,.83,3.18,black,36,16)
  dark.oval(V(0,.38,-2.33),2.03,1.02,1.39,black,32,16)
  dark.oval(V(0,.35,-3.19),1.18,.73,.91,black,28,16)
  return [shell.finish(),dark.finish(),cream.finish()].map(g=>g.scale(.001,.001,.001))
 }
 return {rice:meadow(false),wild:meadow(true),taro:taro(),trees:[tree(2),tree(3),tree(5)],ladybird:far?[]:ladybird()}
}

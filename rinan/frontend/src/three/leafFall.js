import { organState } from './phenology.js';
import { CYCLE_MS } from './forestLifecycle.js';

// Create bounded samples from the actual botanical organ metadata. Each sample
// detaches on exactly the same seasonal threshold as the attached mesh.
export function detachSites(geometries,kind){
 const groups=new Map();
 for(const g of geometries){
  const {position,organOrigin,organMeta}=g.attributes;
  if(!organMeta)continue;
  for(let i=0;i<position.count;i++){
   const role=organMeta.getX(i),birth=organMeta.getY(i),rank=organMeta.getZ(i);
   if(role!==1&&role!==2&&role!==5&&role!==4)continue;
   const state=organState(kind,0,role,birth,rank);
   if(state.dropAt>=1)continue;
   const key=[role,birth,rank,organOrigin.getX(i),organOrigin.getY(i),organOrigin.getZ(i)].map(x=>x.toFixed(4)).join(':');
   let site=groups.get(key);
   if(!site){site={role,birth,rank,dropAt:state.dropAt,x:0,y:0,z:0,n:0};groups.set(key,site)}
   site.x+=position.getX(i);site.y+=position.getY(i);site.z+=position.getZ(i);site.n++;
  }
 }
 const sites=[...groups.values()].map(s=>({...s,x:s.x/s.n,y:s.y/s.n,z:s.z/s.n}));
 const out=[];
 for(const role of [1,2,4,5]){
  const list=sites.filter(s=>s.role===role).sort((a,b)=>a.dropAt-b.dropAt);
  const max=role===1?(kind===1?9:kind===2||kind===3?85:50):role===2?50:35;
  for(let i=0;i<Math.min(max,list.length);i++)out.push(list[Math.floor((i+.5)*list.length/Math.min(max,list.length))]);
 }
 return out;
}
export function detachedAge(site,season){
 return (season-site.dropAt)*CYCLE_MS/1000;
}

// Low-poly detached organs, with species-specific proportions. Real 3D ribbons,
// shield leaves, foliage leaflets, a branched twig, and lightweight seed/fruit.
function droppedGeometry(T,k,role){
 if(role===2||role===4||role===5){
  if(k===4){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.046,.11,0,.004,.035,0,0,0,0,-.04,.105,0,-.004,.035,0,0,0,0,0,.11,.037,0,.035,.006],3));g.computeVertexNormals();return g}
  if(k===2&&role===5)return new T.CylinderGeometry(.025,.055,.10,3,1);
  return new T.SphereGeometry(role===4?.025:k===0?.012:.04,5,4).scale(.65,1.4,.65);
 }
 const L=[.48,.65,.14,.24,.65,.42][k],W=[.013,.32,.05,.15,.021,.018][k];
 const verts=[],idx=[],rows=10;
 for(let j=0;j<=rows;j++){
  const t=j/rows,edge=Math.sin(Math.PI*t)**(k===1?.63:.8)*(k===3?1-.28*Math.abs(Math.sin(3*Math.PI*t))**5:1);
  for(let i=0;i<3;i++)verts.push((i-1)*W*edge,L*(t-.5),.12*L*Math.sin(Math.PI*t)+Math.abs(i-1)*W*.18);
  if(j)for(let i=0;i<2;i++){let a=(j-1)*3+i,b=a+3;idx.push(a,a+1,b,a+1,b+1,b)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();return g
}
export function createLeafFall(T,scene,library){
 const plants=[ [library.rice], [library.taro[0]], [library.trees[0][2],library.trees[0][3]], [library.trees[1][2]], [library.wild], [library.trees[2][2],library.trees[2][3]] ];
 const sites=plants.map((g,k)=>detachSites(g,k)),parts=sites.map((list,k)=>{
  const map=new Map();
  for(const role of new Set(list.map(s=>s.role))){
   const color=role===1?[0xc29142,0xcd9d32,0xc48a36,0xd4a13e,0xbc944f,0x9a7943][k]:role===4?0xe9c73b:role===5?0xb7745e:k===4?0xf8ebd4:0xd7af55;
   const m=new T.InstancedMesh(droppedGeometry(T,k,role),new T.MeshLambertMaterial({side:T.DoubleSide,color}),96);
   m.frustumCulled=false;m.count=0;scene.add(m);map.set(role,m);
  }return map;
 });
 const dummy=new T.Object3D();
 return {sites,update(candidates,elapsed,disabled){
  for(const map of parts)for(const m of map.values())m.count=0;
  if(!disabled)for(const {p,life} of candidates){
   const k=life.kind;if(k===undefined||!life.visible)continue;
   const [,x,y,z,a,baseScale]=p,s=baseScale*life.scale,season=life.season+elapsed/CYCLE_MS;
   for(const site of sites[k]){
    const t=detachedAge(site,season),seed=k===4&&site.role===2;
    const duration=seed?6:k===1?1.8:k===0||k===4?2.8:4.5;
    if(t<0||t>duration+2.5)continue;
    const m=parts[k].get(site.role);if(m.count>=m.instanceMatrix.count)continue;
    const q=Math.min(1,t/duration),r=site.rank*32+site.birth*11,drift=Math.sin(r+t*1.5)*.15;
    let sx=site.x,sy=site.y,sz=site.z;
    if(k===1){sy*=.50;sx*=1.24;sz*=1.24}
    else if(k===0||k===4){sy*=.70;sx*=1.38;sz*=1.38}
    const px=x+(sx*Math.cos(a)+sz*Math.sin(a))*s;
    const pz=-y+(sz*Math.cos(a)-sx*Math.sin(a))*s;
    const dy=seed?.19*Math.sin(q*4)+.26*q:Math.max(.025,sy*s*(1-q*q));
    const wind=seed?1.6:k===1?.16:.66;
    dummy.position.set(px+wind*q+drift*q,z+Math.max(.025,seed?sy*s+dy:dy),pz+.36*q*Math.sin(r)+.13*Math.sin(t*2)*q);
    dummy.rotation.set(r+q*5,Math.sin(r+t*3)*1.8,q*4+r);
    if(!seed&&q>=1)dummy.rotation.set(Math.PI/2,0,r);
    dummy.scale.setScalar(s*(1-.96*Math.max(0,(t-duration)/2.5)));
    dummy.updateMatrix();m.setMatrixAt(m.count++,dummy.matrix);
   }
  }
  for(const map of parts)for(const m of map.values()){m.visible=m.count>0;if(m.count)m.instanceMatrix.needsUpdate=true}
 }};
}

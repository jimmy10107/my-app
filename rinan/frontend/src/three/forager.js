// SI units. The air model is a cycle-averaged point mass, not a wing CFD solver.
import {MathUtils} from 'three'
const clamp=MathUtils.clamp, random=Math.random
const normal=()=>Math.sqrt(-2*Math.log(Math.max(1e-10,random())))*Math.cos(2*Math.PI*random())
export function ou(x,h,rate=2.4){
 const a=Math.exp(-h*rate)
 return a*x+Math.sqrt(1-a*a)*normal()
}
export function levy(){
 // Inverse CDF, truncated power law exponent 1.6
 return (.32**-.6+random()*(3.2**-.6-.32**-.6))**(-1/.6)
}
export function choose(options){
 // Sparse local grid. Agents are virtual probes, never extra visible insects.
 const grid=new Map()
 for(const o of options){
   const key=Math.floor(o.x/1.25)+':'+Math.floor(o.z/1.25)
   if(!grid.has(key))grid.set(key,[])
   grid.get(key).push(o)
 }
 const patches=[...grid.values()].sort((a,b)=>a[0].cost-b[0].cost).slice(0,12)
 const probes=[]
 let best={cost:Infinity}
 for(const group of patches){
   group.local={cost:Infinity}
   for(let i=0;i<4;i++){
     const p=group[Math.floor(random()*group.length)]
     probes.push({group,x:p.x,z:p.z,personal:{cost:Infinity},stale:0})
   }
 }
 for(let step=0;step<10;step++){
   for(const a of probes){
     const g=a.group
     let near,dist=Infinity
     for(const o of g){
       const d=(a.x-o.x)**2+(a.z-o.z)**2
       if(d<dist){dist=d;near=o}
     }
     const score=near.cost+.2*dist
     if(score<a.personal.cost){
       a.personal={cost:score,x:near.x,z:near.z,near,group:g};a.stale=0
       if(score<g.local.cost)g.local=a.personal
       if(score<best.cost)best=a.personal
     }else a.stale++
   }
   for(const a of probes){
     if(a.stale>=4){
       a.group=best.group;a.x=best.x+.16*normal();a.z=best.z+.16*normal()
       a.personal={cost:Infinity};a.stale=0;continue
     }
     const target=step%2?a.personal:a.group.local
     for(const k of ['x','z'])a[k]+=clamp(1.6*random()*(target[k]-a[k])+.035*normal(),-.45,.45)
   }
 }
 return best.near
}
export function remember(store,key,now,food){
 store.delete(key);store.set(key,{time:now,food})
 if(store.size>128)store.delete(store.keys().next().value)
}
export function sense(delta,dir,light=true){
 return Math.abs(delta)<=.001 || (light&&Math.abs(delta)<=.007&&delta*dir>=0)
}
export function air(v,desired,wind,h){
 // Estimated body mass, frontal area and drag coefficient. Lift balances gravity
 // at trim. Steering commands tilt the net wing force, with finite thrust.
 const mass=32e-6,gravity=9.81
 const rel=wind.clone().sub(v)
 const drag=rel.multiplyScalar(.5*1.2*1.05*18e-6*rel.length())
 const thrust=desired.clone().sub(v).multiplyScalar(mass*9)
 thrust.y+=mass*gravity
 thrust.clampLength(0,mass*gravity*1.55)
 v.addScaledVector(thrust.add(drag),h/mass)
 v.y-=gravity*h
 return v.clampLength(0,.72)
}
// Swept forward probe plus hard clearance on the integrated step.
export function avoid(pos,velocity,obstacles,h,goal){
 let count=0
 for(const o of obstacles){
   if(pos.y>o.top+.04)continue
   const dx=pos.x-o.x,dz=pos.z-o.z,vx=velocity.x,vz=velocity.z
   const t=clamp(-(dx*vx+dz*vz)/(vx*vx+vz*vz+1e-9),0,.95)
   const x=dx+t*vx,z=dz+t*vz,dist=Math.hypot(x,z)
   if(t>0&&dist<o.r+.055){
     const side=(goal.x-pos.x)*dz-(goal.z-pos.z)*dx>=0?1:-1
     const mag=.38*(1-t*.65)*side/Math.max(.01,Math.hypot(dx,dz))
     velocity.x+=dz*mag;velocity.z-=dx*mag;count++
   }
   const nx=dx+h*velocity.x,nz=dz+h*velocity.z,d=Math.hypot(nx,nz)
   if(d<o.r){
     const push=Math.min(.52,(o.r-d)/h)
     velocity.x+=push*(d?nx/d:1);velocity.z+=push*(d?nz/d:0);count++
   }
 }
 return count
}
export function body(){
 let energy=.85,hunger=.58,focus=0,feed=0,heading=0
 const memory=new Map()
 try{
   const saved=JSON.parse(localStorage.getItem('rinan:forage:1')||'[]')
   for(const [k,v] of saved.slice(-128))if(typeof k==='string'&&Number.isFinite(v.time)&&typeof v.food==='boolean'&&Date.now()-v.time<86400000)memory.set(k,v)
 }catch{}
 return {
  memory,get energy(){return energy},get hunger(){return hunger},get focus(){return focus},
  get heading(){return heading},get feed(){return feed},
  tick(h,flying,moving=true){
   heading=ou(heading,h,.62)
   focus=Math.max(0,focus-h);feed=Math.max(0,feed-h)
   energy=clamp(energy+h*(flying?-.009:moving?-.001:.022),0,1)
   hunger=clamp(hunger+h*(flying?.009:.005),0,1)
  },
  record(key,food){
   remember(memory,key,Date.now(),food)
   try{localStorage.setItem('rinan:forage:1',JSON.stringify([...memory]))}catch{}
  },
  eat(){feed=1.65;focus=70;energy=Math.min(1,energy+.19);hunger=Math.max(0,hunger-.31)},
  cost(key,d,range,turn){
   const m=memory.get(key),age=m?Math.max(0,(Date.now()-m.time)/1000):Infinity
   const familiarity=(m?.food?-1.1*hunger:.65)*Math.exp(-age/1800)
   return Math.abs(d-range)+.3*Math.abs(turn-.35*heading)+familiarity+2*Math.exp(-age/75)+d*(1-energy)*.55+random()*.18
  }
 }
}

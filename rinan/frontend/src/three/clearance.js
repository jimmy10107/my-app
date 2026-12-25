// World metres. Keep one horizontal index per species, shared by all instances.
import {Vector3,Triangle} from 'three'
const cell=.05, hash=(x,z)=>x*1024+z
const a=new Vector3(),b=new Vector3(),c=new Vector3(),q=new Vector3()
const tri=new Triangle(a,b,c),hit=new Vector3()
export function surfaceIndex(geometry){
 const cells=new Map(),pos=geometry.attributes.position,idx=geometry.index
 for(let i=0;i<idx.count;i+=3){
   a.fromBufferAttribute(pos,idx.getX(i));b.fromBufferAttribute(pos,idx.getX(i+1));c.fromBufferAttribute(pos,idx.getX(i+2))
   const lo=Math.floor(Math.min(a.x,b.x,c.x)/cell),hi=Math.floor(Math.max(a.x,b.x,c.x)/cell)
   const back=Math.floor(Math.min(a.z,b.z,c.z)/cell),front=Math.floor(Math.max(a.z,b.z,c.z)/cell)
   for(let x=lo;x<=hi;x++)for(let z=back;z<=front;z++){
     const key=hash(x,z)
     if(!cells.has(key))cells.set(key,[])
     cells.get(key).push(i)
   }
 }
 // An upward swept sphere excludes covered perches, even when the occluder
 // belongs to the destination plant. Ignore only the supporting blade.
 return (x,y,z,r,skip=-1,stride=1,column=true)=>{
   q.set(x,y,z)
   for(let ix=Math.floor((x-r)/cell);ix<=Math.floor((x+r)/cell);ix++)
   for(let iz=Math.floor((z-r)/cell);iz<=Math.floor((z+r)/cell);iz++){
     const list=cells.get(hash(ix,iz))
     if(!list)continue
     for(const i of list){
       const j=idx.getX(i)
       if(skip>=0&&Math.floor(j/stride)===skip)continue
       a.fromBufferAttribute(pos,j);b.fromBufferAttribute(pos,idx.getX(i+1));c.fromBufferAttribute(pos,idx.getX(i+2))
       if(Math.max(a.y,b.y,c.y)<y-r)continue
       if(column)a.y=b.y=c.y=y
       tri.closestPointToPoint(q,hit)
       if(hit.distanceToSquared(q)<r*r)return true
     }
   }
   return false
 }
}
export const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
export function plan(start,end,obstacles){
 const dx=end.x-start.x,dz=end.z-start.z,d2=dx*dx+dz*dz
 let top=Math.max(start.y,end.y)+.1,blocked=false
 for(const o of obstacles){
   const t=Math.max(0,Math.min(1,((o.x-start.x)*dx+(o.z-start.z)*dz)/Math.max(d2,1e-10)))
   const gap=Math.hypot(start.x+t*dx-o.x,start.z+t*dz-o.z)
   if(gap>o.r+.065)continue
   if(o.tree){blocked=true;continue}
   top=Math.max(top,o.top+.085)
 }
 const up=top-start.y,down=top-end.y,d=Math.sqrt(d2)
 const lift=Math.max(.85,up*3.3),cross=Math.max(1.6,d*3.5),sink=Math.max(1.2,down*3.45)
 return {top,blocked,lift,cross,sink,duration:lift+cross+sink}
}
export function sample(start,end,route,time){
 const {top,lift,cross}=route
 const x=ease((time-lift)/cross)
 const y=time<lift?start.y+(top-start.y)*ease(time/lift):
    top+(end.y-top)*ease((time-lift-cross)/route.sink)
 return new Vector3(start.x+x*(end.x-start.x),y,start.z+x*(end.z-start.z))
}

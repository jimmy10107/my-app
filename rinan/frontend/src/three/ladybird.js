import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Vector3,Quaternion,Euler} from 'three'

// Mesh origins remain in body coordinates. Rotate around anatomical pivot points.
export async function ladybird(data){
 const {scene}=await new GLTFLoader().parseAsync(data,'')
 const rigs=[]
 let triangles=0
 scene.traverse(m=>{
   if(!m.isMesh)return
   triangles+=m.geometry.index.count/3
   m.layers.enable(1)
   const sign=m.name.includes('R')?1:-1
   const leg=m.name.match(/^Leg[LR]([012])$/)
   const pivot=(x,y,z)=>new Vector3(sign*x*.001,y*.001,z*.001)
   const bind=(point,kind,phase=0)=>rigs.push({m,point,kind,sign,phase})
   if(m.name.startsWith('Cover'))bind(pivot(1.26,1.03,-1.91),'cover')
   if(m.name.startsWith('Wing')||m.name.startsWith('Veins')){
     m.material.depthWrite=false;m.material.forceSinglePass=true
     m.renderOrder=m.name.startsWith('Wing')?1:2
     bind(pivot(2.1,.83,-.42),'wing')
     const g=m.geometry
     const rest=g.attributes.position.array.slice()
     const params=new Float32Array(rest.length)
     for(let i=0;i<rest.length;i+=3){
       const u=Math.max(0,Math.min(1,(Math.abs(rest[i])*1000-2.1)/5.12))
       params[i]=u
       params[i+1]=rest[i+2]-(2.61*u+.36*Math.sin(Math.PI*u)-.42)*.001
       params[i+2]=Math.sin(Math.PI*u)
     }
     g.computeBoundingBox()
     g.boundingBox.expandByVector(new Vector3(.00008,.00118,.0005))
     g.computeBoundingSphere();g.boundingSphere.radius+=.0014
     Object.assign(rigs.at(-1),{rest,params})
     if(m.name.startsWith('Wing')){
       m.material.roughness=.27
       m.material.metalness=.11
     }
   }
   if(leg)bind(pivot(1.38,-.37,[-1.89,-.28,1.48][+leg[1]]),'leg',leg[1]==='1'?-1:1)
   if(m.name.startsWith('Antenna'))bind(pivot(.68,.48,-3.82),'antenna')
 })
 if(triangles!==50000||rigs.length!==14)throw new Error('Incomplete ladybird')
 const angle=new Euler(),q=new Quaternion(),tmp=new Vector3()
 const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
 function pose(amount,beat,step,phase=Math.asin(Math.max(-1,Math.min(1,beat/.45))),strength=1,swing=step){
   const shell=ease(amount/.59),spread=ease((amount-.54)/.46)
   const power=strength*ease((amount-.77)/.23)
   const stroke=Math.sin(phase)*power,lag=Math.cos(phase)*power
   for(const {m,point,kind,sign:s,phase:pair,rest,params} of rigs){
     if(kind==='wing'){
       m.visible=spread>.001
       if(!m.visible)continue
       // Rotate the leading spar, then let the trailing edge and tip follow it.
       const g=m.geometry,p=g.attributes.position
       for(let i=0;i<rest.length;i+=3){
         const u=params[i],v=params[i+1],bow=params[i+2]
         p.array[i+1]=rest[i+1]-.00064*lag*u*u+.00028*stroke*bow-v*(.32*lag+.17*stroke)*u
         p.array[i+2]=rest[i+2]+.00037*lag*u*u
       }
       p.needsUpdate=true
       if(m.name.startsWith('Wing'))g.computeVertexNormals()
       m.scale.set(spread,.45+.55*spread,spread)
       angle.set(.15*lag,-s*(.25*(1-spread)+.07*lag),s*(.035+.48*stroke),'YZX')
     }else if(kind==='cover')angle.set(-.81*shell,s*.92*shell,s*.28*shell,'YXZ')
     else if(kind==='leg')angle.set(.08*pair*step,s*.23*shell*pair+.23*pair*step,s*((pair<0?.085:.138)*Math.max(0,pair*s*swing)-.1*shell))
     else angle.set(.09*step,s*.17*amount+.11*step,0)
     m.quaternion.copy(q.setFromEuler(angle))
     m.position.copy(point).sub(tmp.copy(point).multiply(m.scale).applyQuaternion(q))
     if(kind==="cover")m.position.x+=s*.00037*Math.sin(Math.PI*shell)
   }
 }
 pose(0,0,0)
 return {scene,pose,triangles}
}

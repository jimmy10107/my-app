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
     bind(pivot(1.15,.62,-1.28),'wing')
   }
   if(leg)bind(pivot(1.38,-.37,[-1.89,-.28,1.48][+leg[1]]),'leg',leg[1]==='1'?-1:1)
   if(m.name.startsWith('Antenna'))bind(pivot(.68,.48,-3.82),'antenna')
 })
 if(triangles!==50000||rigs.length!==14)throw new Error('Incomplete ladybird')
 const angle=new Euler(),q=new Quaternion(),tmp=new Vector3()
 function pose(amount,beat,step){
   for(const {m,point,kind,sign:s,phase} of rigs){
     if(kind==='wing'){
       const spread=Math.min(1,Math.max(0,(amount-.32)/.68))
       m.visible=spread>.01
       if(!m.visible)continue
       m.scale.x=spread
       angle.set(0,0,s*(-.09+beat*.85))
     }else if(kind==='cover')angle.set(-.37*amount,s*.78*amount,s*.18*amount,'YXZ')
     else if(kind==='leg')angle.set(.08*phase*step,s*.25*amount*phase+.23*phase*step,s*(.19*Math.max(0,phase*s*step)+.42*amount))
     else angle.set(.09*step,s*.17*amount+.11*step,0)
     m.quaternion.copy(q.setFromEuler(angle))
     m.position.copy(point).sub(tmp.copy(point).multiply(m.scale).applyQuaternion(q))
   }
 }
 pose(0,0,0)
 return {scene,pose,triangles}
}

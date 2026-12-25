// From frontend: npm install --no-save three-mesh-bvh@0.8.3 
// node scripts/check-wings.mjs 180
import {MeshBVH} from 'three-mesh-bvh'
import {Matrix4} from 'three'
import {readFileSync} from 'node:fs'
const {ladybird}=await import('../src/three/ladybird.js')
const file=readFileSync('public/forest/ladybird-v3.glb')
const rig=await ladybird(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength))
const {scene,pose}=rig
const meshes=scene.children
const stats={},first={},last={}
const wing=m=>/^(Wing|Veins)/.test(m.name)
for(const m of meshes){
 m.g=m.geometry.clone().scale(1000,1000,1000)
 m.g.boundsTree=new MeshBVH(m.g)
}
let frames=0,bad=0
function sample(amount,phase,step=0,strength=1,swing=step){
 pose(amount,Math.sin(phase)*.45,step,phase,strength,swing)
 scene.updateMatrixWorld(true)
 let hit=false
 for(const m of meshes){
  m.world=m.matrixWorld.clone()
  for(let i=12;i<15;i++)m.world.elements[i]*=1000
  if(wing(m)&&m.visible){
   m.g.attributes.position.copy(m.geometry.attributes.position)
   m.g.scale(1000,1000,1000);m.g.boundsTree.refit()
  }
 }
 for(const m of meshes.filter(m=>m.visible&&(wing(m)||m.name.startsWith('Cover')))){
  for(const o of meshes.filter(o=>!wing(o)&&m!==o&&(wing(m)||o.name!=='Thorax'))){
   if(m.g.boundsTree.intersectsGeometry(o.g,new Matrix4().copy(m.world).invert().multiply(o.world))){
    const id=m.name+'/'+o.name
    stats[id]=(stats[id]||0)+1;first[id]??=frames;last[id]=frames;hit=true
   }
  }
 }
 frames++;bad+=+hit
}
const N=Number(process.argv[2]||180)
for(let i=0;i<N;i++)sample(i/N,i/N*12)
for(let i=0;i<N;i++)sample(1,i/N*Math.PI*2)
for(let i=0;i<=N;i++)sample(1-i/N,12+i/N*12)
// Sweep the full stroke envelope above, then exercise actual transitions and tripod gait.
// Cover hinges are mounted into the thorax, so that pair is intentionally omitted.
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
for(let i=0;i<N;i++){
 const u=i/N,phase=2*Math.PI*u
 sample(ease(u),17*u*.945,0,.18)
 sample(ease(1-u),17*u*.78,0,.18+.82*ease((1-u)*.78/.92))
 sample(0,0,Math.sin(phase),0,Math.cos(phase))
}
if(bad)process.exitCode=1
console.log({frames,bad,stats,first,last})

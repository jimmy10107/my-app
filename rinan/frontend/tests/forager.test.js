import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V} from 'three'
import {body,levy,choose,ou,air,sense,avoid,remember} from '../src/three/forager.js'
test('visual range and tactile contact',()=>{
 assert.ok(sense(.007,1)&&!sense(.0071,1)&&!sense(-.005,1)&&!sense(.002,1,false)&&sense(.0009,-1,false))
})
test('wind, drag and weight balance',()=>{
 const calm=air(new V(),new V(),new V(),1/60)
 assert.ok(calm.length()<1e-8)
 for(const sign of [-1,1])assert.ok(air(new V(),new V(),new V(sign,0,0),1/60).x*sign>0)
})
test('head-on cylinder encounter',()=>{
 const p=new V(-.6,.5,0),v=new V(),end=new V(.55,.5,0),o=[{x:0,z:0,r:.15,top:1}]
 let times=0,min=1
 for(let i=0;i<400;i++){
  air(v,end.clone().sub(p).clampLength(0,.35),new V(),1/60)
  times+=avoid(p,v,o,1/60,end);p.addScaledVector(v.clampLength(0,.65),1/60)
  min=Math.min(min,Math.hypot(p.x,p.z))
 }
 assert.ok(times>0&&min>=.15&&p.distanceTo(end)<.05,JSON.stringify({min,p,times}))
})
test('sparse patches, finite drift, truncated steps',()=>{
 const a=[{x:0,z:0,cost:1},{x:2,z:2,cost:2}]
 assert.equal(choose(a),a[0])
 let x=0
 for(let i=0;i<1000;i++){const d=levy();assert.ok(.32<=d&&d<=3.2);x=ou(x,.01);assert.ok(Number.isFinite(x))}
})
test('flight, feeding, focus expiry, bounded memory',()=>{
 const b=body();b.tick(20,true);assert.ok(b.energy<.85&&b.hunger>.58)
 b.eat();assert.ok(b.energy>.85&&b.hunger<.58);assert.equal(b.focus,70);b.tick(71,false);assert.equal(b.focus,0)
 for(let i=0;i<200;i++)remember(b.memory,String(i),i,true)
 assert.equal(b.memory.size,128);assert.ok(!b.memory.has('0'))
})

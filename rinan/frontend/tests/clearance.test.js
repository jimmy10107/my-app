import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,PlaneGeometry} from 'three'
import {surfaceIndex,plan,sample} from '../src/three/clearance.js'
test('a horizontal leaf blocks both the descent column and a swept manual step',()=>{
 const leaf=new PlaneGeometry(.6,.5).rotateX(-Math.PI/2).translate(0,1,0)
 const blocked=surfaceIndex(leaf)
 assert.ok(blocked(.02,.8,.01,.006))
 assert.ok(!blocked(.02,1.02,.01,.006))
 assert.ok(!blocked(.02,.8,.01,.006,-1,1,false))
 assert.ok(blocked(.02,.998,.01,.006,-1,1,false))
 assert.ok(!blocked(.5,.2,.01,.006))
})
test('route clears source, target and intermediate plants, including the camera margin',()=>{
 const a=new Vector3(0,.6,0),b=new Vector3(2,.54,0)
 const obstacles=[{x:0,z:0,r:.15,top:1},{x:1,z:.2,r:.3,top:2.4},{x:2,z:0,r:.1,top:1.2}]
 const p=plan(a,b,obstacles)
 assert.ok(!p.blocked)
 for(let i=0;i<=1000;i++){
  const v=sample(a,b,p,i*p.duration/1000)
  if(v.x>0&&v.x<2)assert.ok(v.y>=2.48)
 }
 assert.ok(sample(a,b,p,0).distanceTo(a)<1e-8)
 assert.ok(sample(a,b,p,p.duration).distanceTo(b)<1e-8)
})
test('reject a route through a nearby trunk even when the landing leaf is clear',()=>{
 const tree={x:1,z:.2,tree:true,r:.32}
 assert.equal(plan(new Vector3(),new Vector3(2,0,0),[tree]).blocked,true)
 assert.equal(plan(new Vector3(),new Vector3(0,0,2),[tree]).blocked,false)
})

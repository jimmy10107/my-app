import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ladybird} from '../src/three/ladybird.js'
import {Box3,Vector3} from 'three'
const file=readFileSync(new URL('../public/forest/ladybird-v3.glb',import.meta.url))
const {scene,pose,triangles}=await ladybird(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength))
test('50,000 rendered triangles with matched covers and articulated limbs',()=>{
 assert.equal(triangles,50000)
 assert.equal(scene.children.length,15)
 assert.equal(scene.children.filter(m=>m.name.startsWith('Leg')).length,6)
 for(const m of scene.children) {
   assert.ok(m.geometry.attributes.color)
   assert.ok(m.geometry.attributes.normal)
   assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
   assert.ok(m.geometry.index.array.every(i=>i<m.geometry.attributes.position.count))
 }
})
test('closed wings, open wings and gait are reversible',()=>{
 pose(0,0,0)
 const wing=scene.getObjectByName('WingL'),shell=scene.getObjectByName('CoverR'),leg=scene.getObjectByName('LegL1')
 assert.ok(!wing.visible)
 pose(1,.35,0)
 assert.ok(wing.visible&&shell.rotation.y>.2)
 const size=new Box3().setFromObject(scene).getSize(new Vector3())
 assert.ok(size.x>.011&&size.x<.018)
 pose(0,0,.8);assert.ok(Math.abs(leg.rotation.y)>.05)
 pose(0,0,0)
 assert.ok(!wing.visible&&leg.position.length()<1e-8&&shell.position.length()<1e-8)
})
test('no prey or feeding states in the flight loop',()=>{
 for(const p of ['../forest-source.js','../src/three/forager.js']){
   assert.doesNotMatch(readFileSync(new URL(p,import.meta.url),'utf8'),/aphids?|取食|蚜蟲|hunger|\.eat\(|\.food\b/i)
 }
})
test('wing roots clear the covers before deployment and tips flex reversibly',()=>{
 const wing=scene.getObjectByName('WingR')
 pose(.53,0,0,0)
 assert.equal(wing.visible,false)
 const points=()=>wing.geometry.attributes.position.array.slice()
 pose(1,0,0,0)
 const a=points()
 pose(1,0,0,Math.PI)
 const b=points()
 assert.ok(a.some((v,i)=>i%3===1&&Math.abs(v-b[i])>.001))
 pose(1,0,0,2*Math.PI)
 assert.deepEqual(points(),a)
 pose(.53,0,0,0)
 assert.equal(wing.visible,false)
})

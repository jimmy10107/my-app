import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {ladybird} from '../src/three/ladybird.js';
import {readFileSync} from 'node:fs';
import { rect, overlaps, projectModelBounds, fallbackBugBounds, findEncounterPlacement } from '../src/three/encounterLayout.js';

const beetle=new T.Group();
const bytes=readFileSync(new URL('../public/forest/ladybird-v3.glb',import.meta.url))
const rig=await ladybird(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
beetle.add(rig.scene)
function cameraFor(width,height,fov){
  rig.pose(fov===76?1:0,.45,0);
  const cam=new T.PerspectiveCamera(fov,width/height,.00045,220);
  cam.position.set(.5,1,2);cam.rotation.set(-.24,1.3,0,'YXZ');
  beetle.position.copy(cam.position);beetle.quaternion.copy(cam.quaternion);beetle.rotateX(.63);
  const portrait=cam.aspect<.8;
  beetle.scale.setScalar(portrait?.768:.770);
  cam.translateZ(.9*(portrait?.025:.017));cam.translateY(.9*(portrait?.0036:.0024));
  return cam;
}
const screens=[
  [1220,664], [1228,532], [1366,552], [1920,1080],
  [320,568], [390,844], [667,375], [844,390]
];
function controls(w,h){
  const top=h<550?66:w<760?112:78,joy=Math.max(88,Math.min(124,h*.128));
  return [
    rect(8,8,w-16,top-8), // top navigation
    rect(w*.65,top+4,w*.33,48), // selected plant actions
    rect(8,top+60,90,44), // all plants
    rect(w-(w<760?124:100)-8,top+60,w<760?124:100,Math.min(160,Math.max(44,h-top-220))), // flight controls
    w>=760?rect(8,h-joy-126,Math.min(w*.25,312),118):rect(joy+16,h-58,Math.max(0,w-joy-78),44),
    rect(8,h-joy-8,joy,joy),rect(w-52,h-102,44,94)
  ];
}
test('real mesh projection contains every visible vertex across 8 screen sizes and 2 lenses',()=>{
  const p=new T.Vector3();
  for(const [w,h] of screens)for(const fov of [74,76]){
    const cam=cameraFor(w,h,fov),b=projectModelBounds(beetle,cam,w,h);
    assert.ok(b&&b.right>b.left&&b.bottom>b.top);
    for(const m of rig.scene.children){
      if(!m.visible)continue;
      const pos=m.geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld).project(cam);
        const x=(1+p.x)*w/2,y=(1-p.y)*h/2;
        if(x>=0&&x<=w&&y>=0&&y<=h&&p.z>=-1&&p.z<=1)
          assert.ok(x>=b.left-1e-5&&x<=b.right+1e-5&&y>=b.top-1e-5&&y<=b.bottom+1e-5,'mesh vertex escaped bounds');
      }
    }
  }
});
test('8 desktop/mobile sizes at rest and in flight: a safe card or compact plant action always fits',()=>{
  for(const [w,h] of screens)for(const fov of [74,76])for(const model of [projectModelBounds(beetle,cameraFor(w,h,fov),w,h),fallbackBugBounds(w,h,fov)]){
    const blocked=controls(w,h),margin=8;
    const slot=[[400,96],[250,60],[56,44]].map(([width,cardHeight])=>findEncounterPlacement({width:w,height:h,model,blocked,cardWidth:Math.min(width,w-2*margin),cardHeight,margin})).find(Boolean);
    assert.ok(slot, 'no safe action in '+w+'×'+h+' fov '+fov);
    assert.ok(!overlaps(slot,model,12));
    for(const b of blocked)assert.ok(!overlaps(slot,b,6),'control collision');
    assert.ok(slot.left>=8&&slot.top>=8&&slot.right<=w-8&&slot.bottom<=h-8);
  }
});
test('tall desktop uses center lane below model rather than reserving whole QR or joystick row',()=>{
  const w=1220,h=664,model=projectModelBounds(beetle,cameraFor(w,h,74),w,h);
  const slot=findEncounterPlacement({width:w,height:h,model,blocked:controls(w,h),cardWidth:400,cardHeight:90});
  assert.ok(slot&&slot.top>=model.bottom+12);
  assert.ok(Math.abs((slot.left+slot.right)/2-w/2)<2);
});
test('when only small gaps remain the algorithm never forces an overlapping full card',()=>{
  const model=rect(50,50,100,100);
  assert.equal(findEncounterPlacement({width:200,height:200,model,cardWidth:190,cardHeight:180}),null);
  assert.equal(findEncounterPlacement({width:200,height:200,model:rect(0,0,200,200),cardWidth:56,cardHeight:44}),null);
});
test('hidden model yields no bounds; exact shared edges are allowed',()=>{
  beetle.visible=false;
  assert.equal(projectModelBounds(beetle,cameraFor(320,568,74),320,568),null);
  beetle.visible=true;
  assert.equal(overlaps(rect(0,0,20,20),rect(32,0,20,20),12),false);
});

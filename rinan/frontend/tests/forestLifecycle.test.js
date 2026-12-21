import test from 'node:test';
import assert from 'node:assert/strict';
import { plantVisual, freshArrivalIds, advanceArrivalTime, CYCLE_MS } from '../src/three/forestLifecycle.js';
const origin=1000000;
test('新種植在光落地前隱藏，落地後快速發芽',()=>{
  assert.equal(plantVisual(origin,origin,Infinity).visible,false);
  assert.equal(plantVisual(origin,origin+10,origin+1800).visible,false);
  const start=plantVisual(origin,origin+1800,origin+1800);
  const sprout=plantVisual(origin,origin+5400,origin+1800);
  assert.equal(start.stage,'萌芽');
  assert.ok(sprout.scale>start.scale*4);
});
test('18 分鐘植栽週期成熟、枯黃、淡出與重新萌芽',()=>{
  const mature=plantVisual(origin,origin+CYCLE_MS*.61);
  const wilt=plantVisual(origin,origin+CYCLE_MS*.79);
  const dormant=plantVisual(origin,origin+CYCLE_MS*.999);
  const reborn=plantVisual(origin,origin+CYCLE_MS+3600);
  assert.equal(mature.stage,'成熟');
  assert.equal(wilt.stage,'凋零');
  assert.equal(dormant.stage,'休眠再生');
  assert.equal(reborn.stage,'萌芽');
  assert.ok(mature.scale>wilt.scale&&wilt.scale>dormant.scale);
  assert.ok(wilt.tint[1]<mature.tint[1]&&dormant.opacity<.02);
  assert.ok(reborn.scale>dormant.scale&&reborn.opacity>.7);
});
test('不同植栽時間導致不同生命階段，時鐘誤差不繞回週期尾端',()=>{
  assert.notEqual(plantVisual(origin,origin+CYCLE_MS*.7).stage,plantVisual(origin+CYCLE_MS*.5,origin+CYCLE_MS*.7).stage);
  assert.equal(plantVisual(origin,origin-30).stage,'萌芽');
});
test('只播放新增核准紀錄、批次新增與重複同步去重',()=>{
  const seen=new Set();
  assert.deepEqual(freshArrivalIds([],new Set(['old']),seen),[]);
  assert.deepEqual(freshArrivalIds(['a','a','b','hidden'],new Set(['old','a','b']),seen),['a','b']);
  assert.deepEqual(freshArrivalIds(['a','b','c'],new Set(['a','b','c']),seen),['c']);
});

import { ArrivalOverlay, GO_MS } from '../src/three/arrivalOverlay.js';
test('舊版光種子依序畫出飛行弧線、落地爆光、植栽標籤與返回光點',()=>{
  const calls=[];
  const grad={addColorStop(){}};
  const ctx=new Proxy({
    createRadialGradient(){return grad;},
    measureText(text){return {width:String(text).length*10};}
  },{get(target,key){if(key in target)return target[key];return (...args)=>calls.push([key,...args]);}});
  const canvas={width:0,height:0,getContext(){return ctx;}};
  const old=globalThis.window;globalThis.window={devicePixelRatio:1};
  try {
    const overlay=new ArrivalOverlay(canvas);
    overlay.resize(1200,800);
    overlay.add({id:'seed',startAt:1000,origin:()=>({x:100,y:650}),target:()=>({x:600,y:490,topY:420}),name:'測試',plantName:'芋頭',message:'測試留言'});
    overlay.draw(1000+GO_MS/2);
    assert.ok(calls.some(c=>c[0]==='stroke'));
    assert.equal(calls.some(c=>c[0]==='fillText'),false);
    calls.length=0;overlay.draw(1000+GO_MS+300);
    assert.ok(calls.some(c=>c[0]==='ellipse'));
    assert.ok(calls.some(c=>c[0]==='fillText'&&c[1]==='測試'));
    calls.length=0;overlay.draw(1000+GO_MS+1600);
    assert.ok(calls.some(c=>c[0]==='stroke'));
    overlay.cancel('seed');calls.length=0;overlay.draw(15000);
    assert.ok(calls.some(c=>c[0]==='clearRect'));
  } finally { if(old===undefined)delete globalThis.window;else globalThis.window=old; }
});

test('慢速投影與切換分頁不跳過飛入或落地階段',()=>{
  assert.equal(advanceArrivalTime(0,1800,false,false),600);
  assert.equal(advanceArrivalTime(600,12000,true,false),600);
  assert.equal(advanceArrivalTime(600,12000,false,true),600);
  assert.equal(advanceArrivalTime(600,16,false,false),616);
  assert.equal(advanceArrivalTime(600,-10,false,false),600);
});

import * as THREE from 'three';
import { specimens } from '../botany.mjs';
import { organState, PROFILES } from '../src/three/phenology.js';
import { createLeafFall, detachSites, detachedAge } from '../src/three/leafFall.js';
test('六種植物各自展葉，脫落時序並非全株比例縮放',()=>{
 assert.equal(PROFILES.length,6);
 for(let k=0;k<6;k++){
  const first=organState(k,.09,1,.05,.95),later=organState(k,.09,1,.95,.95);
  assert.ok(first.grow>later.grow,`species ${k} staggered growth`);
  const mature=organState(k,.65,1,.05,.95);
  assert.equal(mature.grow,1);
 }
 assert.equal(organState(0,.20,2,.2,.7).visible,false);
 assert.equal(organState(0,.65,2,.2,.7).visible,true);
 assert.equal(organState(4,.30,2,.2,.8).visible,false);
 assert.equal(organState(4,.68,2,.2,.8).visible,true);
 assert.equal(organState(2,.52,4,.2,.2).visible,true);
 assert.equal(organState(2,.75,4,.2,.2).visible,false);
 assert.equal(organState(2,.75,5,.2,.2).visible,true);
});
test('落葉樹留幹，芋頭保留新葉，木麻黃常綠，水稻枯乾且下一輪重生',()=>{
 for(const k of [2,3,5]){
  const mature=plantVisual(origin,origin+CYCLE_MS*.7,undefined,k);
  const dormant=plantVisual(origin,origin+CYCLE_MS*.999,undefined,k);
  const next=plantVisual(origin,origin+CYCLE_MS+2000,undefined,k);
  assert.equal(mature.scale,dormant.scale);assert.equal(dormant.scale,next.scale);
  assert.equal(organState(k,.99,0,0,0).visible,true);
 }
 for(const k of [2,3])assert.equal(organState(k,.99,1,.4,.2).visible,false);
 assert.equal(organState(5,.99,1,.5,.2).visible,true);
 assert.equal(organState(5,.99,1,.5,.95).visible,false);
 assert.equal(organState(1,.99,1,.95,.1).visible,true);
 assert.equal(organState(1,.99,1,.02,.97).visible,false);
 assert.ok(organState(1,.80,1,.02,.97).dropAt<organState(1,.80,1,.3,.6).dropAt);
 assert.equal(organState(0,.99,1,.2,.5).visible,false);
});
test('所有高低細節模型均保有實際器官著生點及階段屬性，掉落時間與脫離一致',()=>{
 for(const far of [false,true]){
 const lib=specimens(THREE,far);
 const geometries=[[lib.rice],lib.taro,lib.trees[0],lib.trees[1],[lib.wild],lib.trees[2]];
 for(let k=0;k<6;k++){
  for(const g of geometries[k]){
   assert.equal(g.attributes.position.count,g.attributes.organMeta.count);
   assert.equal(g.attributes.position.count,g.attributes.organOrigin.count);
   assert.ok(g.attributes.organMeta.array.every(Number.isFinite));
  }
  const sites=detachSites(geometries[k],k);
  assert.ok(sites.some(s=>s.role===1));
  for(const site of sites){
   assert.equal(detachedAge(site,site.dropAt),0);
   assert.equal(organState(k,site.dropAt,site.role,site.birth,site.rank).visible,false);
   assert.equal(organState(k,site.dropAt-.0001,site.role,site.birth,site.rank).visible,true);
  }
 }
 if(!far){
  const scene=new THREE.Scene(),fall=createLeafFall(THREE,scene,lib);
  const matrix=new THREE.Matrix4();
  for(let k=0;k<6;k++){
   const site=fall.sites[k].find(s=>s.role===1);
   assert.ok(site);
   const life={kind:k,season:site.dropAt,scale:1,visible:true};
   const candidates=[{p:[k*3,0,0,0,0,1],life}];
   fall.update(candidates,100,false);
   const mesh=scene.children.find(m=>m.count>0);
   assert.ok(mesh,`species ${k} detached mesh`);
   mesh.getMatrixAt(0,matrix);const before=matrix.elements.slice();
   fall.update(candidates,700,false);mesh.getMatrixAt(0,matrix);
   assert.notDeepEqual(matrix.elements,before,`species ${k} actual falling movement`);
   fall.update(candidates,0,true);assert.ok(scene.children.every(m=>!m.count));
  }
 }
 }
});

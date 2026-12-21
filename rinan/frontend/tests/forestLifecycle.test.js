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

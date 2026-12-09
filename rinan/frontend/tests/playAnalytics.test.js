import test from 'node:test';
import assert from 'node:assert/strict';
import { safePlayPage, eventPayload, createPlayAnalytics, privacySignal } from '../src/lib/playAnalytics.js';
const play='https://rinancommons.com/#/play';
test('strict route and authentication URL exclusions',()=>{
  assert.ok(safePlayPage(play));
  assert.ok(safePlayPage('https://rinancommons.com/?utm_source=instagram&utm_medium=social#/play'));
  for(const url of ['https://rinancommons.com/#/wall?plant=abc','https://rinancommons.com/#/admin','https://rinancommons.com/#/kiosk','https://rinancommons.com/#access_token=secret','https://rinancommons.com/?code=private#/play','https://rinancommons.com/?liff.state=abc#/play','https://rinancommons.com/?utm_source=someone@example.com#/play']) assert.equal(safePlayPage(url),null);
  assert.equal(safePlayPage(play,'https://example.com/?token=secret'),null);
  assert.equal(safePlayPage('https://rinancommons.com/?fbclid=abc#/play').hasFbclid,true);
  assert.equal(safePlayPage('https://rinancommons.com/?fbclid=abc#/play').page_location,play);
});
test('allowlisted parameters only',()=>{
  assert.deepEqual(eventPayload('plant_success','rice'),{surface:'grounded_play',plant_type:'rice'});
  assert.deepEqual(eventPayload('plant_success',{nickname:'private',message:'private'}),{surface:'grounded_play'});
  assert.equal(eventPayload('arbitrary_event','rice'),null);
});
function mock(href=play){
  const scripts=[], memory=new Map(), listeners={};
  const location={href,hash:new URL(href).hash,reload(){location.reloaded=true;}};
  const w={location,sessionStorage:{setItem:(k,v)=>memory.set(k,v),getItem:k=>memory.get(k)},addEventListener:(n,f)=>listeners[n]=f};
  const d={referrer:'',head:{appendChild:n=>scripts.push(n.src)},createElement:()=>({})};
  return {w,d,scripts,listeners};
}
test('no IDs, privacy signal, and unsafe URLs load no SDKs',()=>{
  for(const [href,config,navigator] of [
    [play,{ga:'',meta:''},{}],
    [play,{ga:'G-TEST123',meta:'123456789'},{globalPrivacyControl:true}],
    [play,{ga:'G-TEST123',meta:'123456789'},{doNotTrack:'1'}],
    ['https://rinancommons.com/#access_token=secret',{ga:'G-TEST123',meta:'123456789'},{}]
  ]){
    const m=mock(href);m.w.navigator=navigator;
    const a=createPlayAnalytics(m.w,m.d,config);a.start();a.track('plant_success','rice');assert.equal(m.scripts.length,0);
  }
});
test('configured providers start without UI interaction and deduplicate events',()=>{
  const m=mock(), a=createPlayAnalytics(m.w,m.d,{ga:'G-TEST123',meta:'123456789'});
  a.start();a.start();
  assert.equal(m.scripts.length,2);
  assert.equal(m.w.dataLayer.filter(x=>x[0]==='event'&&x[1]==='page_view').length,1);
  assert.equal(m.w.fbq.queue.filter(x=>x[0]==='trackSingle'&&x[2]==='PageView').length,1);
  a.track('line_ready');a.track('line_ready');
  assert.equal(m.w.dataLayer.filter(x=>x[1]==='line_ready').length,1);
  assert.equal(m.w.fbq.queue.filter(x=>x[2]==='RinanLineReady').length,1);
  a.track('plant_success','rice');
  assert.ok(m.w.dataLayer.some(x=>x[1]==='plant_success'&&x[2].plant_type==='rice'));
  assert.ok(m.w.fbq.queue.some(x=>x[2]==='RinanPlantSuccess'&&x[3].plant_type==='rice'));
});
test('providers can be configured independently',()=>{
  const g=mock(), a=createPlayAnalytics(g.w,g.d,{ga:'G-TEST123',meta:''});
  a.start();assert.equal(g.scripts.length,1);assert.equal(g.w.fbq,undefined);
  const m=mock(), b=createPlayAnalytics(m.w,m.d,{ga:'',meta:'123456789'});
  b.start();assert.equal(m.scripts.length,1);assert.equal(m.w.gtag,undefined);
});
test('Meta click ID is not sent to Google when Meta is not configured',()=>{
  const m=mock('https://rinancommons.com/?fbclid=abc#/play');
  const a=createPlayAnalytics(m.w,m.d,{ga:'G-TEST123',meta:''});a.start();assert.equal(m.scripts.length,0);
});
test('route observer handles pushState navigation and does not reload twice',()=>{
  const m=mock(), a=createPlayAnalytics(m.w,m.d,{ga:'G-TEST123',meta:'123456789'});
  a.start();
  let reloads=0;m.w.location.reload=()=>reloads++;
  m.w.location.href='https://rinancommons.com/#/wall?plant=private-id';m.w.location.hash='#/wall?plant=private-id';
  a.routeChanged();m.listeners.hashchange();assert.equal(reloads,1);
  const n=m.w.dataLayer.length,p=m.w.fbq.queue.length;a.track('plant_success','rice');assert.equal(m.w.dataLayer.length,n);assert.equal(m.w.fbq.queue.length,p);
});
test('browser privacy signals also suppress subsequent events',()=>{
  const m=mock(), a=createPlayAnalytics(m.w,m.d,{ga:'G-TEST123',meta:'123456789'});
  a.start();m.w.navigator={globalPrivacyControl:true};assert.equal(privacySignal(m.w),true);
  const n=m.w.dataLayer.length,p=m.w.fbq.queue.length;a.track('plant_success','rice');assert.equal(m.w.dataLayer.length,n);assert.equal(m.w.fbq.queue.length,p);
});

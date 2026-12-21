import test from 'node:test';
import assert from 'node:assert/strict';
import {computeWallLayout} from '../src/lib/wallLayout.js';
const rect=(left,top,right,bottom)=>({left,top,right,bottom});
test('1366×552 browser: QR, joystick and encounter are in separate regions',()=>{
 const l=computeWallLayout({width:1366,height:552,topBar:rect(16,16,1350,76),join:rect(16,288,250,426),interactive:true});
 assert.ok(l.left>250);assert.ok(l.bottom>=126);assert.ok(l.top>76);assert.equal(l.blocked.length,2);
});
test('320×568 phone: encounter stacks above bottom touch controls and seed action',()=>{
 const l=computeWallLayout({width:320,height:568,topBar:rect(8,8,312,116),join:rect(104,508,260,552),interactive:true});
 assert.equal(l.left,8);assert.ok(l.bottom>=110);assert.ok(l.top>=124);
});
test('portrait projection: encounter stacks above scan action and ticker',()=>{
 const l=computeWallLayout({width:390,height:844,topBar:rect(8,8,382,116),join:rect(8,716,382,768),ticker:rect(0,776,390,844),interactive:false});
 assert.ok(l.bottom>128);assert.ok(l.top>116);
});
test('desktop selection reserves measured height; opening search disables underlying forest controls',()=>{
 const common={width:1280,height:720,topBar:rect(14,14,1266,84),details:rect(880,92,1266,148),interactive:true};
 assert.ok(computeWallLayout(common).top>148);
 assert.equal(computeWallLayout({...common,panelOpen:true}).panelOpen,true);
 assert.ok(computeWallLayout({...common,panelOpen:true}).top<148);
});
test('safe areas on landscape phones remain clear of the encounter',()=>{
 const l=computeWallLayout({width:844,height:390,topBar:rect(56,8,788,66),join:rect(156,338,728,382),interactive:true,safeLeft:47,safeRight:47,safeBottom:8});
 assert.ok(l.left>=55);assert.ok(l.right>=109);assert.ok(l.bottom>=118);
});

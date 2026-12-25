import {plan,sample,surfaceIndex} from './src/three/clearance.js'
import {body,levy,choose,sense,air,ou} from './src/three/forager.js'
import {specimens} from './botany.mjs'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import * as T from 'three'
import { ArrivalOverlay, GO_MS } from './src/three/arrivalOverlay.js'
import { plantVisual, freshArrivalIds, advanceArrivalTime, ARRIVAL_HOLD_MS, CYCLE_MS } from './src/three/forestLifecycle.js'
import { createLeafFall } from './src/three/leafFall.js'
import { organState, PHENOLOGY_GLSL } from './src/three/phenology.js'
import { projectModelBounds, fallbackBugBounds, findEncounterPlacement, overlaps } from './src/three/encounterLayout.js'
const $=id=>document.getElementById(id)
async function init(){
 window.phase('正在啟動 3D 畫面…')
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(66,1,.02,220),gl=(()=>{try{return new T.WebGLRenderer({antialias:true,powerPreference:"high-performance"})}catch{document.querySelector('small').textContent='日南稻站 · 輕量模式';return fallback()}})()
 const context=gl.getContext?.(),debug=context?.getExtension('WEBGL_debug_renderer_info')
 const software=!!debug&&/SwiftShader|llvmpipe|Software Rasterizer/i.test(context.getParameter(debug.UNMASKED_RENDERER_WEBGL))
 const data=gl.isWebGLRenderer?await (await fetch('./slots.json')).json():JSON.parse(new TextDecoder().decode(gunzipSync(new Uint8Array(await (await fetch('./scene.bin')).arrayBuffer()))))
 function fallback(){
 const c=document.createElement('canvas'),ctx=c.getContext('2d'),pictures=[]
 const bug=document.createElement('canvas');bug.width=120;bug.height=140
 const b=bug.getContext('2d')
 function oval(x,y,w,h,col){b.fillStyle=col;b.beginPath();b.ellipse(x,y,w,h,0,0,Math.PI*2);b.fill()}
 for(let i=0;i<3;i++){oval(60,50+i*24,58,4,'#182121')}
 oval(60,31,29,24,'#182121');oval(60,77,46,54,'#d63011');oval(60,77,1.8,54,'#221c17')
 for(let i=0;i<3;i++)for(let x of [40,80])oval(x,49+i*26,8,9,'#201c1a')
 return {domElement:c,shadowMap:{},setPixelRatio(){},setSize(w,h){c.width=w;c.height=h},render(scene,cam){
 let W=c.width,H=c.height,sky=ctx.createLinearGradient(0,0,0,H)
 sky.addColorStop(0,'#5fa9d1');sky.addColorStop(.62,'#f3efcd');sky.addColorStop(1,'#ebce91');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H)
 cam.updateMatrixWorld()
 const scale=H/2/Math.tan(cam.fov*Math.PI/360),horizon=H/2+Math.tan(pitch)*scale
 ctx.fillStyle='#82964d';ctx.fillRect(0,horizon,W,Math.max(0,H-horizon))
 let pt=new T.Vector3()
 function screen(x,y,z){
 pt.set(x,z,-y).applyMatrix4(cam.matrixWorldInverse)
 let f=scale/-pt.z
 return [W/2+pt.x*f,H/2-pt.y*f,-pt.z,f]
 }
 const dirt=ctx.createLinearGradient(0,horizon,0,H+1);dirt.addColorStop(0,"#d7bc80");dirt.addColorStop(1,"#ad8956");ctx.fillStyle=dirt
 for(let i=0;i<80;i++){
 const ps=[[-.72,i-30],[.72,i-30],[.72,i-29],[-.72,i-29]].map(([x,y])=>screen(x,y,0))
 if(ps.some(q=>q[2]<.02))continue
 ctx.beginPath();for(let [x,y] of ps)ctx.lineTo(x,y);ctx.fill()
 }
 for(let i=0;i<2100;i++){
 let x=Math.sin(i*579.13)*.71,y=(i*.618034%1)*16-eye.z-8,[u,v,d,f]=screen(x,y,0)
 if(d<.3||d>12||v>H)continue
 ctx.fillStyle=i%2?'#fdf1bb55':'#59412c4d';ctx.fillRect(u,v,f*.012,f*.005)
 }
 let list=[]
 for(let arr of [visitors,native]){
 if(filter===1&&arr===native||filter===2&&arr===visitors)continue
 for(let p of arr){
 let [id,x,y,z,a,s]=p,life=visualFor(p);if(!life.visible)continue;s*=life.scale
 let [u,v,d,f]=screen(x,y,z),[,, , ,w,h]=data[labels[Math.floor(id/3)]+id%3]
 if(d<.25||d>(overview?145:50)||u+w*s*f/2<0||u-w*s*f/2>W)continue
 list.push([d,id,u,v,w*s*f,h*s*f,arr===visitors?screen(x,y,[1.2,1.28,1.65,1.63,2.45,1.6][Math.floor(id/3)]*s):null,life])
 }}
 for(let [d,id,u,v,w,h,marker,life] of list.sort((a,b)=>b[0]-a[0])){
 if(!pictures[id]&&!hd[id]){
 let pic=document.createElement('canvas');pic.width=128;pic.height=192
 pic.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(cards[id].material.map.image.data),128,192),0,0);pictures[id]=pic
 }
 ctx.globalAlpha=Math.max(.18,1-d/(overview?160:65))*life.opacity;ctx.filter=life.wilt>0?`sepia(${life.wilt*.8}) saturate(${1-life.wilt*.6})`:'none';ctx.drawImage(hd[id]||pictures[id],u-w/2,v-h,w,h)
 if(false){ctx.globalAlpha=1;ctx.fillStyle='#ffbd38';ctx.beginPath();ctx.arc(marker[0],marker[1],6,0,7);ctx.fill()}
 }
 ctx.globalAlpha=1;ctx.filter='none'
 const haze=ctx.createRadialGradient(W*.28,H*.11,0,W*.28,H*.11,W*.55);haze.addColorStop(0,'#ffedb582');haze.addColorStop(1,'#ffe19000');ctx.fillStyle=haze;ctx.fillRect(0,0,W,H)
 if(fly&&!first&&!motion){
   const r=fallbackBugBounds(W,H,cam.fov,perchFov)
   ctx.drawImage(bug,r.left,r.top,r.right-r.left,r.bottom-r.top)
 }
 }}
 }
 document.body.append(gl.domElement)
 const c=gl.domElement
 const arrivalCanvas=document.createElement('canvas');arrivalCanvas.id='arrival-light';arrivalCanvas.setAttribute('aria-hidden','true');Object.assign(arrivalCanvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%',zIndex:'2',pointerEvents:'none'});document.body.append(arrivalCanvas)
 const overlay=new ArrivalOverlay(arrivalCanvas);overlay.resize(innerWidth,innerHeight)
 c.addEventListener('webglcontextlost',()=>window.failForest('3D 畫面已中斷，請重新載入。'))
 gl.setPixelRatio(software?Math.min(1,Math.sqrt(540000/(innerWidth*innerHeight))):Math.min(Math.max(devicePixelRatio,1.25),2.6,Math.sqrt(4200000/(innerWidth*innerHeight))))
 scene.background=new T.Color(0xc4e3ea);scene.fog=new T.FogExp2(0xe0eaca,.039)
 scene.add(new T.HemisphereLight(0xfffee9,0xb7b892,1.65))
 let sun=new T.DirectionalLight(0xffe2aa,2.15);sun.position.set(-12,19,-6);sun.castShadow=true;scene.add(sun)
 gl.shadowMap.enabled=!software;gl.shadowMap.type=T.PCFSoftShadowMap;gl.shadowMap.autoUpdate=false;gl.shadowMap.needsUpdate=true
 Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:.1,far:60});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00025;sun.shadow.normalBias=.009
 let beetle=new T.Group(),counts=0
 const dummy=new T.Object3D(),mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const labels=['水稻','芋頭','臺灣欒樹','構樹','甜根子草','木麻黃'],types=['rice','taro','koelreuteria','broussonetia','miscanthus','casuarina']
 const cards=[],models={},details={},ready=[],slots=[],native=[],visitors=[]
 let leafFall=null,fallCandidates=[]
 const lifeById=new Map(),landAtById=new Map(),arrivalSeen=new Set(),arrivalQueue=[]
 const neutralLife={scale:1,opacity:1,wilt:0,tint:[1,1,1],visible:true,stage:'成熟'}
 let activeArrival=null,qrOrigin=null,lastLifeUpdate=-Infinity
 function visualFor(p){const row=p.length>6?byType[Math.floor(p[0]/3)]?.[p[6]]:null;return row?lifeById.get(row.id)||neutralLife:neutralLife}
 function currentScale(p){return p[5]*visualFor(p).scale}
 function refreshLife(now){for(const row of guests??[])lifeById.set(row.id,plantVisual(row.createdAt,now,landAtById.get(row.id),row.k));lastLifeUpdate=performance.now()}
 let filter=0
 function layer(geo,material,n){
 let mesh=new T.InstancedMesh(geo,material,n);mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);return mesh
 }
 for(const [name,[vs,fs,cs,ps,w,h,img]] of Object.entries(data)){
 let pos=[],col=[]
 fs.forEach((f,i)=>{let color=new T.Color('#'+cs[i]);for(let j=2;j<f.length;j++)for(let n of [f[0],f[j-1],f[j]]){let [x,y,z]=vs[n];pos.push(x,z,-y);col.push(color.r,color.g,color.b)}})
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals()
 if(name==='瓢蟲'){beetle=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,shininess:45,side:T.DoubleSide}));scene.add(beetle);continue}
 if(!img){for(let [x,y,z,a,s] of ps){const m=new T.Mesh(g,mat);m.position.set(x+.82,z,-y);m.rotation.y=a;m.scale.setScalar(s);scene.add(m);details[name]=m}continue}
 const k=labels.indexOf(name.slice(0,-1)),id=k*3+Number(name.slice(-1))
 if(gl.isWebGLRenderer){for(let p of ps)slots.push([id,...p]);continue}
 const bytes=Uint8Array.from(atob(img),x=>x.charCodeAt(0)), pixels=new Uint8Array(128*192*4)
 for(let i=0;i<128*192;i++){let j=bytes[256+i]*4;for(let n=0;n<4;n++)pixels[i*4+n]=bytes[j+n]}
 const tex=new T.DataTexture(pixels,128,192);tex.flipY=true;tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 cards[id]=layer(new T.PlaneGeometry(w,h).translate(0,h/2,0),new T.MeshBasicMaterial({map:tex,alphaTest:.39,side:T.DoubleSide}),ps.length+512)
 for(let p of ps)slots.push([id,...p])
 }

 const breeze={value:0},force={value:0}
 const layers=[],farParts=[],nearbyParts=[],leafMaterials=[],fineParts=[]
 const trees=[2,3,5],tops=[],bark=[],heightOf=[1.16,1.32,7,6,2.85,9]
 const barkMat=new T.MeshStandardMaterial({color:0x826147,roughness:.93})
 const pin=layer(new T.SphereGeometry(.048,6,4),new T.MeshBasicMaterial({color:0xffbd38}),512)
 // Keep one stable, mixed landscape slot per approved planting.
 const pools=Array.from({length:6},()=>[])
 for(const p of slots)pools[Math.floor(p[0]/3)].push(p)
 let seed=10107
 function randomSlot(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const order=[]
 for(const pool of pools){
 for(let i=pool.length-1;i>0;i--){let j=Math.floor(randomSlot()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
 }
 const cycle=[0,1,2,3,4,5,0,1,4,5,0,3]
 while(order.length<slots.length)for(const k of cycle)if(pools[k].length)order.push(pools[k].pop())
 function pairLandscape(total){
 native.length=Math.min(total,native.length)
 while(native.length<total){
 const i=native.length,p=order[i%order.length]
 if(i<order.length)native.push(p)
 else {
 const [id,x,y,z,a,s]=p,t=i*2.39996323
 native.push([id,x+Math.cos(t)*.62,y+Math.sin(t)*.62,z,a+t,s*.89])
 }
 }
 }

 let lastCounts=''
 function apply(nums,status){
 let total=nums.reduce((a,b)=>a+b,0)
 pairLandscape(total)
 $('stats').textContent='遊客植栽 '+total+' · 原生生態 '+native.length.toLocaleString('en-US')
 $('status').textContent=status
 if(lastCounts===nums.join())return
 if(roaming)autoFlight(true)
 lastCounts=nums.join();visitors.length=0;shadowX=999
 nums.forEach((n,k)=>{
 for(let i=0;i<n;i++){
 let j=i%64,t=Math.floor(i/64),a=i*2.399+k
 let [x,y]=[[-.77-.35*Math.floor(j/32)-t*.7,-5.8+j%32*.36],[.88+Math.floor(j/16)*.88+t*3.6,-5.8+j%16*.73],[-2.1-j%6*3.2,10.7+Math.floor(j/6)*2.47],[2.2+j%6*3.2,10.6+Math.floor(j/6)*2.5],[(i%2?-1:1)*(.84+Math.floor(j/16)*.45),6.2+Math.floor(j%16/2)*.51],[(i%2?-1:1)*(10.1+Math.floor(j/16)*2.2),-6+Math.floor(j%16/2)*2.13]][k]
 if(t){x=22*Math.sin(a*3);y=9+22*Math.cos(a*5)}
 visitors.push([k*3+i%3,x,y,0,a,.8+.11*Math.cos(i*9),i])
 }
 })
 for(let k=0;k<6;k++){
 const count=nums[k]+native.filter(p=>Math.floor(p[0]/3)===k).length
 for(const mesh of farParts[k]||[])if(mesh.instanceMatrix.count<count){
 mesh.instanceMatrix=new T.InstancedBufferAttribute(new Float32Array((count+128)*16),16)
 mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array((count+128)*3).fill(1),3)
 mesh.geometry.setAttribute('lifeOpacity',new T.InstancedBufferAttribute(new Float32Array(count+128).fill(1),1))
 mesh.geometry.setAttribute('lifePhenology',new T.InstancedBufferAttribute(new Float32Array((count+128)*4),4))
 }
 }
 dirty=true
 }
 const instanceTint=new T.Color()
 function put(m,x,y,z,a,s,life){
  const i=m.count++;dummy.position.set(x,z,-y);dummy.rotation.set(0,a,0,'YXZ');dummy.scale.setScalar(s);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)
  if(life){instanceTint.setRGB(...life.tint);m.setColorAt(i,instanceTint);const opacity=m.geometry.getAttribute('lifeOpacity');if(opacity)opacity.setX(i,life.opacity);const ph=m.geometry.getAttribute('lifePhenology');if(ph)ph.setXYZW(i,life.season??0,life.kind??-1,life.kind===undefined?0:1,life.age<CYCLE_MS?1:0)}
 }
 const meshes=()=>[...layers,...cards,...tops,...bark,...Object.values(models),pin]
 const frustum=new T.Frustum(),bounds=new T.Sphere(),viewMatrix=new T.Matrix4()
 function update(){
 cam.updateMatrixWorld()
 frustum.setFromProjectionMatrix(viewMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))

 const budgets=software&&fly?[3,3,1,1,2,1]:lightAerial?[10,10,5,5,6,6]:[16,15,7,7,9,8]
 // Reserve the highest-detail instances for the closest stems, irrespective of planting date.
 const nearLimit=[3.5,3.6,7.5,7.5,4.6,8]
 const ranges=types.map(()=>[])
 if(gl.isWebGLRenderer&&eye.y<12){
 for(const arr of [visitors,native]){
 if((filter===1&&arr===native)||(filter===2&&arr===visitors))continue
 for(const p of arr){
 const [id,x,y]=p;if(!visualFor(p).visible)continue
 const k=Math.floor(id/3),dist=(x-eye.x)**2+(y+eye.z)**2+Math.max(0,eye.y-heightOf[k])**2
 if(dist<nearLimit[k]**2)ranges[k].push(dist)
 }}
 }
 const cutoff=ranges.map((r,k)=>r.sort((a,b)=>a-b)[budgets[k]-1]??nearLimit[k]**2)

 for(let m of meshes())m.count=0
 fallCandidates=[]
 for(let arr of [visitors,native]){
 if((filter===1&&arr===native)||(filter===2&&arr===visitors))continue
 for(let p of arr){
 let [id,x,y,z,a,s]=p,life=visualFor(p);if(!life.visible)continue;s*=life.scale
 let k=Math.floor(id/3),dx=x-eye.x,dy=y+eye.z,dist=dx*dx+dy*dy
 if(eye.y<7&&dist>(software&&fly?100:1650))continue
 if(!gl.isWebGLRenderer)continue
 const tree=trees.indexOf(k),h=heightOf[k]
 bounds.center.set(x,z+h*s*.5,-y);bounds.radius=h*s*.95+(tree<0?.6:1)
 if(!frustum.intersectsSphere(bounds))continue
 if(arr===visitors&&life.kind!==undefined&&life.season>.60)fallCandidates.push({p,life,dist})
 const delta=dist+Math.max(0,eye.y-h)**2
 const close=(fly&&(leg?.anchor.p===p||leg?.source?.anchor.p===p))||(delta<=cutoff[k]&&nearbyParts[k][0].count<budgets[k])
 for(const part of close?nearbyParts[k]:farParts[k])put(part,x,y,z,a,s,life)
 if(tree>=0&&close&&delta<19)put(fineParts[tree],x,y,z,a,s,life)
 }}
 fallCandidates.sort((a,b)=>a.dist-b.dist);fallCandidates.length=Math.min(32,fallCandidates.length)
 nearby();for(let m of meshes()){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;const opacity=m.geometry.getAttribute('lifeOpacity');if(opacity)opacity.needsUpdate=true;const ph=m.geometry.getAttribute('lifePhenology');if(ph)ph.needsUpdate=true}
 }
 let projection=false,revision=-1,lastFocus=null,nextSlide=0
 function focusRecord(g){
 const target=visitors.filter(v=>Math.floor(v[0]/3)===g.k)[g.index]
 if(!target)return
 const [,x,y]=target,scale=currentScale(target)
 selected=g.id;mode(false);filter=1;$('filter').textContent='只看遊客植栽'
 const side=x<0?1:-1,dist=[1.35,1.5,3,3,1.8,3][g.k]
 eye.set(x+side*dist*.6,1.56,-y+dist*.8);yaw=Math.atan2(side*.6,.8);pitch=Math.atan2([1.2,1.28,1.65,1.63,2.45,1.6][g.k]*scale-1.56,dist)

 filter=0;$('filter').textContent='全部植栽';shadowX=999;dirty=true
 $('place').textContent=labels[g.k]+' · 遊客植栽'
 }
 let guests=null,byType=[]
 let view='',overview=false,motion=null,release=false
 const dots=$('points'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let orbitAngle=0,haltUntil=0,paused=reduced.matches,orbitX=0,orbitZ=-6,orbitHeight=34,tiltOffset=0
 function placeOrbit(){
   yaw=orbitAngle;pitch=T.MathUtils.clamp((cam.aspect<.8?-1.07:-.94)+tiltOffset,-1.47,-.63)
   const radius=(orbitHeight-1.5)/Math.tan(-pitch)
   eye.set(orbitX+Math.sin(yaw)*radius,orbitHeight,orbitZ+Math.cos(yaw)*radius)
   dirty=true
 }
 function pauseForInput(){haltUntil=performance.now()+5500}
 function updateOrbitControl(){
   $('orbit').textContent=paused?'▶':'Ⅱ'
   $('orbit').setAttribute('aria-label',paused?'繼續環繞':'暫停環繞')
 }
 $('orbit').onclick=()=>{paused=!paused;haltUntil=0;updateOrbitControl()}
 updateOrbitControl()
 function snapshot(){return {pos:eye.clone(),yaw,pitch}}
 function flyFrom(from){
   if(reduced.matches||from.pos.distanceTo(eye)<.05){motion=null;return}
   const end=snapshot()
   const turn=end.yaw-from.yaw
   end.yaw=from.yaw+Math.atan2(Math.sin(turn),Math.cos(turn))
   motion={from,end,t:performance.now(),duration:3200}
   eye.copy(from.pos);yaw=from.yaw;pitch=from.pitch
   dirty=true
 }
 function aerial(active){
   overview=active
   document.body.classList.toggle('overview',active)
   shadowX=999
 }
 // Automated projection stays at walking eye height throughout each leg.
 const linger=9000,visited=new Set()
 let walk=null,stepOffset=0
 const shortest=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
 const smooth=x=>{x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x)}
 function stopAt(g,t){
   walk=null;stepOffset=0
   if(g){focusRecord(g);visited.add(g.id)}
   nextSlide=t+linger
 }
 function beginWalk(t){
   if(!guests.length)return
   if(guests.length===1&&selected===guests[0].id){nextSlide=t+linger;return}
   const grouped=types.map((_,k)=>visitors.filter(v=>Math.floor(v[0]/3)===k))
   const treesOnRoute=[...native,...visitors].filter(p=>trees.includes(Math.floor(p[0]/3)))
   if(!guests.some(g=>g.id!==selected&&!visited.has(g.id)))visited.clear()
   const previous=guests.find(g=>g.id===selected)
   let winner=null,best=Infinity
   for(const g of guests){
     if(g.id===selected||visited.has(g.id))continue
     const [,x,y]=grouped[g.k][g.index]
     const radius=[1.35,1.5,3,3,1.8,3][g.k]
     const dx=x+(x<0?1:-1)*radius*.6-eye.x,dz=-y+radius*.8-eye.z
     const length=Math.hypot(dx,dz),heading=Math.atan2(-dx,-dz)
     let cost=Math.abs(length-4.2)+Math.abs(shortest(yaw,heading))*.85+(previous?.k===g.k?1.2:0)
     if(length<1.5)cost+=5
     if(cost>=best)continue
     for(const [,tx,ty] of treesOnRoute){
       const rx=tx-eye.x,rz=-ty-eye.z
       const u=T.MathUtils.clamp((rx*dx+rz*dz)/Math.max(.001,length*length),0,1)
       if(Math.hypot(rx-u*dx,rz-u*dz)<.46)cost+=14
       if(cost>=best)break
     }
     if(cost<best){winner=g;best=cost}
   }
   if(!winner){nextSlide=t+linger;return}
   if(reduced.matches){stopAt(winner,t);return}
   const start=snapshot()
   focusRecord(winner)
   const end=snapshot(),distance=start.pos.distanceTo(end.pos)
   const heading=distance<.15?start.yaw:Math.atan2(start.pos.x-end.pos.x,start.pos.z-end.pos.z)
   const turn=shortest(start.yaw,heading),finish=shortest(heading,end.yaw)
   const lead=.65+Math.abs(turn)*.53,tail=.75+Math.abs(finish)*.55
   walk={start,end,id:winner.id,distance,turn,finish,lead,tail,elapsed:0,at:t,seconds:Math.max(1.5,distance/1.4+.65)}
   eye.copy(start.pos);yaw=start.yaw;pitch=start.pitch;selected=null;dirty=true
 }
 function advanceWalk(t){
   const w=walk
   const {start,end,turn,finish,lead,tail,seconds,distance}=w
   if(!document.hidden)w.elapsed+=Math.min(.5,Math.max(0,(t-w.at)*.001))
   w.at=t
   const a=smooth(w.elapsed/lead),b=smooth((w.elapsed-lead-seconds+.55)/tail)
   const u=T.MathUtils.clamp((w.elapsed-lead+.28)/seconds,0,1)
   // Smooth acceleration over the first and last 15%, steady pace in between.
   const ramp=.15
   const progress=(u<ramp?u*u/(2*ramp):u>1-ramp?1-ramp-(1-u)**2/(2*ramp):u-ramp/2)/(1-ramp)
   eye.lerpVectors(start.pos,end.pos,progress);eye.y=1.56
   yaw=start.yaw+turn*a+finish*b
   pitch=T.MathUtils.lerp(T.MathUtils.lerp(start.pitch,-.075,a),end.pitch,b)
   stepOffset=.012*Math.sin(progress*distance*9.4)*Math.sin(Math.PI*u)
   dirty=true
   if(b>=1)stopAt(guests.find(g=>g.id===w.id),t)
 }
 function releaseFocus(){
   selected=null;motion=null
   if(lastFocus&&!release){release=true;parent.postMessage({type:'forest-release',id:lastFocus},location.origin)}
 }
 function overviewPose(g){
   mode(false)
   const spot=g&&visitors.filter(v=>Math.floor(v[0]/3)===g.k)[g.index]
   tiltOffset=0;orbitHeight=cam.aspect<.8?34:25
   orbitX=spot?spot[1]:0;orbitZ=spot?-spot[2]:-6
   selected=g?.id||null;placeOrbit()
 }
 let hudLayout={top:100,bottom:130,left:12,right:12,blocked:[],panelOpen:false}
 function receive(event){
 if(event.source!==parent||event.origin!==location.origin)return
 if(event.data?.type==='rinan-wall-layout'){
   const layout=event.data.layout
   if(!layout||!['top','bottom','left','right'].every(key=>Number.isFinite(layout[key])))return
   const root=document.documentElement
   for(const side of ['top','bottom','left','right'])root.style.setProperty('--hud-'+side,Math.max(0,layout[side])+'px')
   hudLayout={...layout,blocked:Array.isArray(layout.blocked)?layout.blocked:[]}
   document.body.classList.toggle('ui-panel-open',Boolean(layout.panelOpen))
   dirty=true;return
 }
 if(event.data?.type!=='rinan-wall')return
 const {rows,focus,offline,arrivalIds=[],joinOrigin}=event.data
 if(joinOrigin&&Number.isFinite(joinOrigin.x)&&Number.isFinite(joinOrigin.y))qrOrigin=joinOrigin;else qrOrigin=null
 const records=[],nums=types.map(()=>0),seen=new Set()
 for(let row of rows){let k=types.indexOf(row.plant_type);if(k<0||seen.has(row.id))continue;seen.add(row.id);records.push({id:row.id,k,index:nums[k]++,name:row.display_name||"日南的一位朋友",note:row.message||"",createdAt:Date.parse(row.created_at)})}
 const prev=view,changed=prev!==event.data.view
 view=event.data.view;projection=view==='projection'
 document.body.classList.toggle('showcase',projection)

 document.body.classList.toggle('locked',!!focus)
 const newest=records.at(-1)
 

 const old=guests?.find(r=>r.id===focus),g=records.find(r=>r.id===focus)
 guests=records;byType=types.map((t,k)=>records.filter(r=>r.k===k))
 for(const id of lifeById.keys())if(!seen.has(id)){lifeById.delete(id);landAtById.delete(id);arrivalSeen.delete(id);overlay.cancel(id);for(let i=arrivalQueue.length-1;i>=0;i--)if(arrivalQueue[i]===id)arrivalQueue.splice(i,1);if(activeArrival?.id===id)activeArrival=null}
 for(const id of freshArrivalIds(arrivalIds,seen,arrivalSeen)){arrivalQueue.push(id);landAtById.set(id,Infinity)}
 refreshLife(Date.now());apply(nums,offline?'連線不穩，保留上次同步':'已同步 · 靠近看種植者')
 if(changed||lastFocus!==focus||revision!==event.data.revision||old?.index!==g?.index||old?.k!==g?.k){
 const start=snapshot(),wasHigh=overview
 aerial(view==='wall')
 walk=null;stepOffset=0
 if(changed)visited.clear()
 haltUntil=0
 motion=null;keys={};dxJoy=dyJoy=0
 if(changed){drag=null;ignoreClickUntil=0;filter=0;$('filter').textContent='全部植栽';shadowX=999}
 if(projection){
   const current=records.find(r=>r.id===selected)
   if(g||changed||!current)stopAt(g||current||newest,performance.now())
   else nextSlide=performance.now()
   if(!records.length)home(false)
 }else if(overview){if(changed||g)overviewPose(g);else selected=null}
 else if(g){
 focusRecord(g)
 if(view==='bug'){
 const target=visitors.filter(v=>Math.floor(v[0]/3)===g.k)[g.index]
 const h=[1.2,1.28,1.65,1.63,2.45,1.6][g.k]*currentScale(target)
 mode(true);eye.set(target[1]+Math.sin(yaw)*.37,h+.09,-target[2]+Math.cos(yaw)*.37);pitch=-.24
 }
 }else if(changed){
 if(['bug','forest'].includes(prev)&&!projection){mode(view==='bug');eye.y=fly?.86:1.56;pitch=fly?-.32:-.09}
 else home(view==='bug')
 }else selected=null
 if(!projection&&prev&&(wasHigh||overview)&&!(view==='wall'&&!changed&&!g))flyFrom(start)
  release=false;lastFocus=focus;revision=event.data.revision
 }
 if(projection&&!focus&&!records.length){walk=null;stepOffset=0;selected=null}
 if(projection&&!focus&&records.length&&((walk&&!seen.has(walk.id))||(!walk&&!seen.has(selected))))stopAt(newest,performance.now())
 dirty=true
 }
 function spotFor(g){return visitors.find(p=>Math.floor(p[0]/3)===g.k&&p[6]===g.index)}
 function arrivalTarget(id){
   const g=guests?.find(r=>r.id===id),spot=g&&spotFor(g);if(!spot)return null
   cam.updateMatrixWorld();const [,x,y,z]=spot,h=Math.max(.08,heightOf[g.k]*currentScale(spot))
   const base=new T.Vector3(x,z+.025,-y).project(cam),tip=new T.Vector3(x,z+h*.7,-y).project(cam)
   if(!Number.isFinite(base.x)||!Number.isFinite(base.y))return null
   // For a visitor who is explicitly controlling a different viewpoint, keep the light at the direction of the plant.
   const outside=base.z>1||base.z< -1
   const px=(outside?Math.sign(base.x||1):base.x),py=outside?0:base.y
   return {x:T.MathUtils.clamp((1+px)*innerWidth/2,28,innerWidth-28),y:T.MathUtils.clamp((1-py)*innerHeight/2,100,innerHeight-45),topY:outside?undefined:T.MathUtils.clamp((1-tip.y)*innerHeight/2,100,innerHeight-45)}
 }
 function beginArrival(t){
   if(activeArrival||!guests?.length||!arrivalQueue.length||motion||document.hidden)return
   let id,g;while(arrivalQueue.length&&!g){id=arrivalQueue.shift();g=guests.find(r=>r.id===id)}
   if(!g)return;const spot=spotFor(g);if(!spot){landAtById.delete(id);return}
   const canGuide=filter!==2&&!lastFocus&&!drag&&!dxJoy&&!dyJoy&&!Object.values(keys).some(Boolean)&&((overview&&!paused&&t>=haltUntil)||projection||(fly&&roaming))
   if(canGuide){
     const from=snapshot(),[,x,y]=spot
     if(overview){overviewPose(g)}
     else if(projection){walk=null;stepOffset=0;focusRecord(g);nextSlide=t+14000}
     else {const side=x<0?1:-1,d=trees.includes(g.k)?2.7:1.3;leg=null;rest=0;eye.set(x+side*d*.64,.85,-y+d*.77);yaw=Math.atan2(side*.64,.77);pitch=Math.atan2(Math.min(.72,heightOf[g.k]*.12)-eye.y,d);dirty=true}
     flyFrom(from)
   }
   const startAt=Date.now(),elapsed=reduced.matches?GO_MS:0
   activeArrival={id,startAt,elapsed,lastT:t,landed:reduced.matches};lastLifeUpdate=-Infinity
   landAtById.set(id,reduced.matches?startAt:Infinity)
   overlay.add({id,startAt,origin:()=>qrOrigin?{x:qrOrigin.x*innerWidth,y:qrOrigin.y*innerHeight}:{x:innerWidth*.14,y:innerHeight*.77},target:()=>arrivalTarget(id),name:g.name,plantName:labels[g.k],message:g.note})
   dirty=true
 }
 function advanceArrival(t,now){
   if(!activeArrival)return
   const a=activeArrival,dt=t-a.lastT;a.lastT=t
   // On a slow or temporarily hidden projector, don't skip straight past the whole light/landing sequence.
   a.elapsed=advanceArrivalTime(a.elapsed,dt,!!motion,document.hidden)
   if(!a.landed&&a.elapsed>=GO_MS){a.landed=true;landAtById.set(a.id,now);refreshLife(now);dirty=true;gl.shadowMap.needsUpdate=true}
   if(a.elapsed>=ARRIVAL_HOLD_MS){overlay.cancel(a.id);activeArrival=null;if(projection)nextSlide=t+linger}
 }
 function drawDots(){
 const placed=[],nodes=[]
 const existing=new Map(Array.from(dots.children,b=>[b.dataset.id,b]))
 const ordered=guests.slice().reverse().sort((a,b)=>Number(b.id===selected)-Number(a.id===selected))
 const grouped=types.map((_,k)=>visitors.filter(v=>Math.floor(v[0]/3)===k))
 for(const g of ordered){
 const spot=grouped[g.k][g.index];if(!spot||!visualFor(spot).visible)continue
 const [,x,y]=spot,s=currentScale(spot)
 point.set(x,[1.2,1.28,1.65,1.63,2.45,1.6][g.k]*s,-y).project(cam)
 const u=(1+point.x)*innerWidth/2,v=(1-point.y)*innerHeight/2
 if(point.z>1||point.z< -1||u>innerWidth-82&&Math.abs(v-innerHeight*.5)<85||u<25||u>innerWidth-25||v<Math.max(hudLayout.top+22,innerHeight*.28)||v>innerHeight-25)continue
 if(hudLayout.blocked.some(r=>u+22>r.left&&u-22<r.right&&v+22>r.top&&v-22<r.bottom))continue
 if(placed.some(([a,b])=>Math.hypot(a-u,b-v)<(innerWidth<700?64:94)))continue
 const dot=existing.get(g.id)||document.createElement('button');existing.delete(g.id)
 dot.title=g.name+' 種下的'+labels[g.k];dot.setAttribute('aria-label',dot.title);dot.dataset.id=g.id
 dot.style.left=u+'px';dot.style.top=v+'px';dot.className=g.id===selected?'chosen':''
 dot.onfocus=pauseForInput
 dot.onclick=e=>{
   // Native clicks also cover assistive technology and browsers without pointer capture.
   if(e.detail!==0&&performance.now()<ignoreClickUntil)return
   selectPoint(g.id)
 }
 
 nodes.push(dot);placed.push([u,v])
 if(nodes.length>=18)break
 }
 for(const node of existing.values())node.remove()
 for(const node of nodes)if(!node.isConnected)dots.append(node)
 }
 function track(){
 if(follow)parent.postMessage({type:lastFocus===follow?'forest-story':'forest-track',id:follow},location.origin)
 }
 $('encounter').onclick=track
 $('encounter').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();track()}}
 let tex=document.createElement('canvas');tex.width=tex.height=512
 let ctx=tex.getContext('2d');ctx.fillStyle='#66743f';ctx.fillRect(0,0,512,512)
 for(let i=0;i<16000;i++){let x=Math.random()*512,y=Math.random()*512,w=Math.random()*3;ctx.fillStyle=Math.abs(x-256)<5+Math.random()*2?'#e3bc83aa':['#2b492955','#9da453aa','#c8b67566'][i%3];ctx.fillRect(x,y,w,w*.68)}
 for(let i=0;i<5000;i++){ctx.fillStyle=i%2?'#4d39192e':'#fbefb73d';ctx.fillRect(Math.random()*512,Math.random()*512,1.4,.9)}
 // A narrow earth path makes the central walking route legible from above.
 for(let y=0;y<512;y++){
 const r=4.2+Math.sin(y*.2)*.35+Math.random()*.8
 ctx.fillStyle='rgba(215,180,117,'+(.53+Math.random()*.19)+')'
 ctx.fillRect(256-r,y,r*2,1)
 }
 let map=new T.CanvasTexture(tex);map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.MirroredRepeatWrapping;map.repeat.set(5,5)
 let ground=new T.Mesh(new T.PlaneGeometry(400,400),new T.MeshLambertMaterial({map}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground)
 if(gl.isWebGLRenderer){
 const library=specimens(T),distant=specimens(T,true)
 leafFall=createLeafFall(T,scene,library)
 function part(g,material,capacity=32){
 const m=layer(g,material,capacity);g.setAttribute('lifeOpacity',new T.InstancedBufferAttribute(new Float32Array(capacity).fill(1),1));g.setAttribute('lifePhenology',new T.InstancedBufferAttribute(new Float32Array(capacity*4),4));m.castShadow=m.receiveShadow=true;layers.push(m);return m
 }
 const living=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x191600})
 const ivory=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x191a10})
 const taroLeaf=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.57})
 nearbyParts[0]=[part(library.rice,living)]
 nearbyParts[1]=[part(library.taro[0],taroLeaf),part(library.taro[1],living)]
 nearbyParts[4]=[part(library.wild,ivory)]
 farParts[0]=[part(distant.rice,living,384)]
 farParts[1]=[part(distant.taro[0],taroLeaf,384),part(distant.taro[1],living,384)]
 farParts[4]=[part(distant.wild,ivory,384)]
 barkMat.vertexColors=true;barkMat.side=T.DoubleSide
 for(const stem of bark){stem.material=barkMat.clone();stem.material.vertexColors=false}
 trees.forEach((k,i)=>{
 const [trunk,foliage,twigs,repro]=library.trees[i]
 const leaves=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,alphaTest:.32,alphaToCoverage:true,emissive:0x111605})
 leaves.color.set(0x729e43)
 leafMaterials.push(leaves)
 farParts[k]=[part(distant.trees[i][0],barkMat,384),part(distant.trees[i][1],leaves,384)]
 nearbyParts[k]=[part(trunk,barkMat),part(foliage,leaves)]
 if(repro.attributes.position.count){nearbyParts[k].push(part(repro,living));farParts[k].push(part(distant.trees[i][3],living,384))}
 fineParts.push(part(twigs,living))
 })
 // Bend from the anchored base in world space. All pieces of a plant share phase.
 const speciesWind=[.052,.021,.012,.014,.068,.018]
 const dynamicMaterials=new Map()
 for(let k=0;k<6;k++){
  const meshes=[...nearbyParts[k],...farParts[k]]
  if(trees.includes(k))meshes.push(fineParts[trees.indexOf(k)])
  for(const mesh of meshes){
   const mat=mesh.material
   const windAttr=new Float32Array(mesh.geometry.attributes.position.count)
   const height=heightOf[k]
   for(let i=0;i<windAttr.length;i++){
    const h=Math.max(0,mesh.geometry.attributes.position.getY(i))
    windAttr[i]=speciesWind[k]*h*Math.min(1.1,h/height)
   }
   mesh.geometry.setAttribute('flex',new T.BufferAttribute(windAttr,1))
   // Give the shadow pass the very same organ deformation; fallen or unborn
   // foliage must not cast a full mature shadow.
   const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide,alphaTest:mat.alphaTest})
   mesh.customDepthMaterial=depth
   function install(material,isDepth=false){
    material.customProgramCacheKey=()=> 'rinan-organ-v3-'+isDepth
    material.onBeforeCompile=shader=>{
     shader.uniforms.windTime=breeze;shader.uniforms.windPower=force
     shader.vertexShader=`uniform float windTime; uniform float windPower;
attribute float flex; attribute float lifeOpacity; attribute vec4 lifePhenology;
attribute vec3 organOrigin;attribute vec4 organMeta;
varying float vLifeOpacity;varying vec3 vOrganColor;varying float vOrganMix;
${PHENOLOGY_GLSL}
`+shader.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 vLifeOpacity=lifeOpacity;vOrganColor=vec3(1.);vOrganMix=0.;
 float season=lifePhenology.x,kind=lifePhenology.y,role=organMeta.x;
 float grow=1.,wilt=0.,dropAt=2.;
 if(lifePhenology.z>.5){
  organState(kind,season,organMeta,grow,wilt,dropAt);
  if(lifePhenology.w>.5&&((kind==5.&&role==1.)||(kind==1.&&(role==1.||role==3.)))){
   // Existing plants retain perennial foliage, but a brand-new seed starts with buds.
   grow*=smoothstep(0.,.04,season);
  }
  if(grow<.025||season>=dropAt)vLifeOpacity=0.;
  vec3 delta=position-organOrigin;
  if(kind==1.&&role==1.){
   // Petiole rises first; the peltate blade unfurls from its attachment.
   float stem=min(1.,grow*1.22);float blade=smoothstep(.22,1.,grow);
   transformed=organOrigin*stem+vec3(delta.x*blade,delta.y*grow+.16*(1.-blade)*length(delta.xz),delta.z*blade);
  }else if(kind==1.&&role==3.){
   transformed=organOrigin+delta*min(1.,grow*1.22);
  }else{
   transformed=organOrigin+delta*grow;
  }
  if(role==1.||role==3.){
   // Individual senescing blades curl/arch downward; trunks never wilt.
   if(kind==1.){transformed.y-=wilt*.50*transformed.y;transformed.xz*=1.+wilt*.24;}
   else if(kind==0.||kind==4.){transformed.y=max(.015,transformed.y*(1.-wilt*.30));transformed.xz*=1.+wilt*.38;}
   else if(role==1.){transformed.y-=wilt*.16*grow*length(delta);}
   vOrganColor=mix(vec3(.48,.80,.20),kind==1.?vec3(.76,.56,.095):vec3(.68,.36,.09),wilt);
   vOrganMix=max(wilt*.85,(1.-smoothstep(.30,.95,grow))*.65);
  }
  if(role==2.&&kind==0.){
   float ripe=smoothstep(.56,.76,season);
   transformed.y+=length(delta.xz)*.68*(1.-ripe);
   vOrganColor=mix(vec3(.25,.55,.12),vec3(.86,.62,.18),ripe);vOrganMix=.76;
  }
  if(role==2.&&kind==4.){vOrganColor=mix(vec3(.34,.52,.19),vec3(.94,.90,.76),smoothstep(.49,.61,season));vOrganMix=.72;}
  if(role==5.&&kind==2.){vOrganColor=mix(vec3(.65,.19,.24),vec3(.45,.26,.12),wilt);vOrganMix=.76;}
  if(role==3.&&kind!=1.){vOrganColor=vec3(.54,.38,.13);vOrganMix=.8*wilt;transformed.y*=1.-wilt*.1;}
 }else if(role==5.)vLifeOpacity=0.; // native background: static, with no overlapping bloom/fruit seasons
 vec2 baseXZ=instanceMatrix[3].xz;
 float phase=dot(baseXZ,vec2(.78,.43))-windTime*1.38;
 float sway=sin(phase)*.67+.26*sin(phase*1.86+.63*windTime)+.12*sin(windTime*3.8+dot(baseXZ,vec2(2.3,1.9)));
 vec3 gust=vec3(sway,0.,.25*cos(phase*.84)+.25*sway);
 transformed+=vec3(dot(instanceMatrix[0].xyz,gust),0.,dot(instanceMatrix[2].xyz,gust))*flex*windPower*grow;
`)
     shader.fragmentShader='varying float vLifeOpacity;varying vec3 vOrganColor;varying float vOrganMix;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
if(vLifeOpacity<.01)discard;
if(vLifeOpacity<.999 && fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)>vLifeOpacity)discard;
`)
     if(!isDepth)shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
diffuseColor.rgb=mix(diffuseColor.rgb,vOrganColor*(.65+.35*max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)),vOrganMix);
`)
    }
   }
   install(depth,true)
   if(dynamicMaterials.has(mat))continue
   dynamicMaterials.set(mat,true);install(mat)

  }
 }
 scene.remove(beetle)
 beetle=new T.Group();scene.add(beetle)
 const spots=document.createElement('canvas');spots.width=512;spots.height=1024
 const ink=spots.getContext('2d')
 ink.fillStyle='#fff';ink.fillRect(0,0,512,1024);ink.fillStyle='#07090e';ink.fillRect(0,0,5,1024)
 for(const [x,y,w,h] of [[0,748,85,81],[295,676,87,60],[160,492,78,62],[321,347,88,72]]){
 ink.beginPath();ink.ellipse(x,y,w,h,.17,0,Math.PI*2);ink.fill()
 }
 const enamel=new T.CanvasTexture(spots);enamel.colorSpace=T.SRGBColorSpace
 library.ladybird.forEach((g,i)=>{
 const material=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,roughness:i?.37:.23,clearcoat:i?.2:.9,clearcoatRoughness:.16,map:i?null:enamel})
 beetle.add(new T.Mesh(g,material))
 })
 const glint=new T.DirectionalLight(0xfff3dd,1.15);glint.position.set(4,8,-6);glint.layers.set(1);scene.add(glint)
 cam.layers.enable(1);beetle.children.forEach(m=>m.layers.enable(1))
 const sky=new T.Mesh(new T.SphereGeometry(190,36,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 dir;
 void main(){vec3 n=normalize(dir);float sun=max(0.,dot(n,normalize(vec3(-.42,.35,-1.))));
 vec3 c=mix(vec3(1.,.91,.71),vec3(.18,.52,.86),smoothstep(-.07,.8,n.y));
 gl_FragColor=vec4(c+vec3(1.,.78,.47)*(.46*pow(sun,14.)+1.1*pow(sun,540.)),1.);
 #include <colorspace_fragment>
 }`}))
 scene.add(sky)
 const grass=[],tints=[]
 for(let i=0;i<17500;i++){
 const x=(Math.random()-.5)*35,z=Math.random()*42-27
 if(Math.abs(x)<.59+Math.random()*.32)continue
 const h=.03+Math.random()*.11,w=.003+Math.random()*.007
 grass.push(x-w,0,z,x+w,.002,z,x+.068,h,z+.02)
 tints.push(.023,.06,.013,.08,.13,.02,.33,.48,.068)
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(grass,3));geo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
 for(let m of Object.values(models)){m.castShadow=m.receiveShadow=true}
 for(let m of cards)m.castShadow=true
 const seed=document.createElement('canvas');seed.width=seed.height=256
 let brush=seed.getContext('2d');brush.fillStyle='#aaa28c';brush.fillRect(0,0,256,256)
 for(let i=0;i<24000;i++){brush.fillStyle=i%2?'#47382844':'#fff9cd66';brush.fillRect(Math.random()*256,Math.random()*256,Math.random()*4,1+Math.random())}
 let grain=new T.CanvasTexture(seed);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(32,32);grain.anisotropy=8
 ground.material=new T.MeshStandardMaterial({map,bumpMap:grain,bumpScale:.036,roughness:1})
 ground.material.onBeforeCompile=sh=>{sh.uniforms.grain={value:grain};sh.fragmentShader='uniform sampler2D grain;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=.56+.74*texture2D(grain,vMapUv*32.).r;')}
 map.anisotropy=8
 }
 let selected=null,first=false; $('pov').onclick=()=>{first=!first;beetle.visible=!first;$('pov').textContent=first?'跟隨瓢蟲':'第一人稱';dirty=true};let keys={},fly=false,yaw=0,pitch=0,dirty=true,drag,travel=0,vel=0
 let eye=new T.Vector3(),forward=new T.Vector3(),right=new T.Vector3()
 // Local search flights interspersed with relocations. Times and speeds are tuned for viewing.
 let roaming=false,leg=null,rest=0,previousPlant=null
 const roamButton=$('roam'),skip=$('takeoff')
 const rand=(a,b)=>a+(b-a)*Math.random()
 function flightUI(){
   roamButton.hidden=!fly
   roamButton.textContent=roaming?'手動控制':'自由飛行'
   skip.hidden=!(fly&&roaming&&rest>0&&leg)
   if(!skip.hidden){
     const label='立即起飛 '+Math.ceil(rest)+' 秒'
     if(skip.textContent!==label)skip.textContent=label
   }
 }
 function autoFlight(enabled){
   aphids.visible=false;pose(0,0,0);indicate('');retry=0;bodyYaw=yaw;bodyPitch=0;roaming=enabled;leg=null;rest=0;travel=0;dirty=true
   flightUI()
 }
 roamButton.onclick=()=>{if(!roaming)releaseFocus();autoFlight(!roaming)}
 skip.onclick=()=>{rest=0;flightUI()}
 reduced.addEventListener('change',()=>{if(reduced.matches)autoFlight(false)})
 // Use upper blade centres and taro midribs from the near-detail meshes.
 const leafTips=new Map()
 function perch(p,n=0){
   const [id,x,y,z,a]=p,s=currentScale(p),k=Math.floor(id/3)
   const attr=nearbyParts[k]?.[0].geometry.attributes
   let next,prev,index,normal,pos=new T.Vector3(x,z+heightOf[k]*s*.76,-y),flex=0
   if(attr){
     if(!leafTips.has(k)){
       const ids=[]
       for(let i=0;i<(k===1?9:k===0?63:83);i++){
         let best=-1
         for(let j=k===1?6:5;j<=(k===1?13:8);j++){
           const index=k===1?375*i+j*15+7:33*i+j*3+1
           if(best<0||attr.position.getY(index)>attr.position.getY(best))best=index
         }
         ids.push(best)
       }
       leafTips.set(k,ids.sort((a,b)=>attr.position.getY(b)-attr.position.getY(a)).slice(0,k===1?2:5))
     }
     const life=visualFor(p)
     const valid=leafTips.get(k).filter(i=>{
       if(life.kind===undefined)return true
       const state=organState(k,life.season,attr.organMeta.getX(i),attr.organMeta.getY(i),attr.organMeta.getZ(i))
       return state.visible&&state.grow>.9999&&state.wilt<.0001
     })
     if(!valid[n])return null
     const i=index=valid[n]
     pos.fromBufferAttribute(attr.position,i).multiplyScalar(s).applyAxisAngle(new T.Vector3(0,1,0),a)
     pos.add(new T.Vector3(x,z+.00155,-y))
     flex=attr.flex.getX(i)*s*s
     const node=j=>{
       const v=new T.Vector3().fromBufferAttribute(attr.position,j).multiplyScalar(s).applyAxisAngle(new T.Vector3(0,1,0),a)
       v.add(new T.Vector3(x,z+.00155,-y))
       return {pos:v,flex:attr.flex.getX(j)*s*s,p,scale:s,length:v.distanceTo(pos)}
     }
     next=node(i+(k===1?15:3));prev=node(i-(k===1?15:3))
     const across=node(i+1).pos.sub(node(i-1).pos)
     normal=next.pos.clone().sub(prev.pos).cross(across).normalize()
     if(normal.y<0)normal.negate()
   }
   return {pos,flex,p,scale:s,next,prev,index,normal}
 }
 // Match the same gust and instance scale as the vertex shader, even during long rests.
 function landing(anchor,t){
   const {pos,flex,p}=anchor,[,x,y,z]=p,ratio=currentScale(p)/Math.max(.00001,anchor.scale)
    const base=new T.Vector3(x,z,-y),resting=pos.clone().sub(base).multiplyScalar(ratio).add(base)
    if(!flex||!force.value)return resting
   const phase=x*.78-y*.43-t*1.38
   const sway=Math.sin(phase)*.67+.26*Math.sin(phase*1.86+.63*t)+.12*Math.sin(t*3.8+x*2.3-y*1.9)
   return resting.add(new T.Vector3(sway,0,.25*Math.cos(phase*.84)+.25*sway).multiplyScalar(flex*ratio*ratio*force.value))
 }
 // Preview footage only, no media shipped. Zero-based inclusive frame ranges.
 // Red shell centroids (424x240), repeated samples removed, nine equidistant
 // samples smoothed [1,2,1]/4 internally. Along-chord progress halfway through
 // the visible launch and peak perpendicular displacement / chord, both in 2D.
 // These are shape cues, not world speeds. Cruise and landing remain authored.
 const launches=[
   [.46,.132], // Adobe Stock 358491876 415-451
   [.34,.055], // Adobe Stock 502317346 148-160
   [.56,.161], // Adobe Stock 356184097 123-141
   [.39,.069], // Adobe Stock 502317971 166-172
   [.34,.059], // Adobe Stock 455191724 178-188
   [.36,.194], // Adobe Stock 520371962 49-83
   [.42,.057], // Adobe Stock 510776292 230-243
   [.30,.150], // PIXTA 124318933 176-185
   [.19,.020]  // Adobe Stock 353668297 93-103
 ]
 const indexes=new Map()
 let retry=0,bodyYaw=0,bodyPitch=0
 const contactRotation=new T.Quaternion()
 const bugState=body(), V=T.Vector3, limit=T.MathUtils.clamp
 const keyFor=p=>[p[0],p[1].toFixed(3),p[2].toFixed(3)].join('/')
 const aphids=new T.Group(),wings=[],foodMesh=new T.SphereGeometry(1,12,8)
 const green=new T.MeshStandardMaterial({color:0xb9d246,roughness:.55})
 const black=new T.MeshStandardMaterial({color:0x343119})
 scene.add(aphids)
 for(let i=0;i<3;i++){
   const bug=new T.Group()
   const part=(x,y,z,w,h,d,m)=>{
     const b=new T.Mesh(foodMesh,m);b.scale.set(w,h,d);b.position.set(x,y,z);bug.add(b)
   }
   part(0,0,0,.00059,.00053,.00105,green)
   part(0,0,-.00088,.00036,.00032,.0004,black)
   for(const sign of [-1,1])for(let j=-1;j<=1;j++)part(.00049*sign,-.00027,.0004*j,.00045,.000057,.000061,black)
   aphids.add(bug)
 }
 aphids.visible=false
 const open={value:0},gait={value:0}
 if(gl.isWebGLRenderer){
   for(const sign of [-1,1]){
     const wing=new T.Mesh(foodMesh,new T.MeshPhongMaterial({transparent:true,opacity:.34,color:0xecf5da,depthWrite:false}))
     wing.scale.set(.00375,.00007,.00165);wing.visible=false;beetle.add(wing);wings.push({sign,wing})
   }
   for(const [index,m] of beetle.children.slice(0,2).entries()){
     m.material.customProgramCacheKey=()=> 'ladybird-'+index
     m.material.onBeforeCompile=s=>{
       Object.assign(s.uniforms,{open,gait})
       s.vertexShader='uniform float open,gait;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
         ${index===0?`float f=clamp((position.z+.00292)/.0064,0.,1.)*open;
         transformed.x+=sign(position.x)*.003*f;transformed.y+=.0032*f;transformed.z-=.002*f;`:
         `if(abs(position.x)>.003){float pair=abs(position.z)<.0015?-1.:1.;
         transformed.z+=.00042*gait*pair*sign(position.x);
         transformed.y+=.00027*max(0.,gait*pair*sign(position.x));}`}`)
     }
   }
 }
 function pose(amount,beat,step){
   open.value=amount;gait.value=step
   for(const {sign,wing} of wings){
     wing.visible=amount>.04
     const a=beat*.49
     wing.rotation.z=sign*a;wing.scale.x=.00375*amount
     wing.position.set(sign*(.001+.00375*amount*Math.cos(a)),.00085+.00375*amount*Math.sin(a),.00035)
   }
 }
 let report=''
 const behavior=document.createElement('span')
 behavior.style.cssText='margin:5px auto 0;width:max-content;padding:4px 9px;color:#fff8db;background:#102e25dd;border-radius:14px;font:12px system-ui;pointer-events:none'
 $('filter').after(behavior)
 behavior.style.setProperty('display','none','important')
 function indicate(label){
   if(report!==label||behavior.hidden!==(innerHeight<=540)){report=label;document.body.dataset.behavior=label
     behavior.hidden=innerHeight<=540;behavior.textContent=label;behavior.style.setProperty('display',label&&innerHeight>540?'block':'none','important')
   }
 }
 // Track distances along two triangles' shared centre edge, in metres.
 function onLeaf(a,s,t){
   const node=s>=0?a.next:a.prev
   if(!node)return landing(a,t)
   return landing(a,t).lerp(landing(node,t),Math.min(1,Math.abs(s)/node.length))
 }
 function depart(){
   pose(0,0,0);aphids.visible=false
   const options=[],obstacles=[]
   const range=levy()*(bugState.focus>0?.58:1)
   for(const group of [visitors,native]){
     if(filter===1&&group===native||filter===2&&group===visitors)continue
     for(const p of group){
       const [id,x,y,z]=p,k=Math.floor(id/3),life=visualFor(p)
       if(!life.visible)continue
       const s=currentScale(p),tree=trees.includes(k)
       obstacles.push({x,z:-y,r:(tree?.35:k===0?.54:1.23)*s+.014,top:z+[1.22,1.29,7,6,3.22,9][k]*s,p,k,s,tree})
       if(tree||life.scale<.36||(life.kind!==undefined&&(life.season<.43||life.season>(k===1?.55:.595))))continue
       const d=Math.hypot(x-eye.x,y+eye.z,.68*(heightOf[k]*s*.76-eye.y))
       const turn=shortest(yaw,Math.atan2(eye.x-x,eye.z+y))
       options.push({x,z:-y,p,cost:bugState.cost(keyFor(p),d,range,turn)+(previousPlant===p?5:0)})
     }
   }
   if(!options.length){autoFlight(false);return}
   options.sort((a,b)=>a.cost-b.cost)
   const selectedOption=choose(options)
   const candidates=[selectedOption,...options.filter(o=>o!==selectedOption).slice(0,retry<-.01?28:14)]
   let choice
   for(const o of candidates){
     for(let n=0;n<5;n++){
       const anchor=perch(o.p,n)
       if(!anchor||!openSky(anchor,obstacles))continue
       const route=plan(eye,anchor.pos,obstacles)
       if(route.blocked)continue
       const score=o.cost+.12*route.duration
       if(!choice||score<choice.score)choice={score,anchor,route}
       break
     }
     if(choice&&choice.score<o.cost+.5)break
   }
   if(!choice){
     // Never force a landing through a blade. Hover and retry on a new wind/plant cycle.
     leg=null;retry=1.5;rest=0;flightUI();indicate('尋找空隙');return
   }
   const {anchor,route}=choice
   const delta=anchor.pos.clone().sub(eye)
   const side=new V(-delta.z,0,delta.x).normalize()
   const source=leg?.s!==undefined?{anchor:leg.anchor,s:leg.s}:null
   previousPlant=anchor.p
   leg={anchor,start:eye.clone(),side,route,source,heading:Math.atan2(-delta.x,-delta.z),
     launch:launches[Math.floor(Math.random()*launches.length)],duration:route.duration,elapsed:0,prep:0,velocity:new V(),noise:0,delay:0,drift:new V()}
   rest=0;flightUI()
 }
 // A short manual step tests the body at intervals smaller than its clearance.
 function manualStep(offset){
   if(!gl.isWebGLRenderer){eye.add(offset);return}
   const close=[]
   for(const group of [visitors,native]){
     if(filter===1&&group===native||filter===2&&group===visitors)continue
     for(const p of group){
       const [id,x,y,z,angle]=p,k=Math.floor(id/3),scale=currentScale(p)
       if(!visualFor(p).visible||scale<=0||Math.hypot(eye.x-x,eye.z+y)>1.32*scale+.08)continue
       const tree=trees.includes(k)
       if(!tree&&!indexes.has(k))indexes.set(k,surfaceIndex(nearbyParts[k][0].geometry))
       close.push({x,y,z,k,tree,scale,cos:Math.cos(angle),sin:Math.sin(angle)})
     }
   }
   const count=Math.max(1,Math.ceil(offset.length()/.0025))
   const step=offset.clone().divideScalar(count)
   const exiting=new Set()
   for(let i=0;i<count;i++){
     const v=eye.clone().add(step)
     for(const o of close){
       const x=(v.x-o.x)/o.scale,z=(v.z+o.y)/o.scale,y=(v.y-o.z)/o.scale
       if(y>heightOf[o.k]*1.22)continue
       const blocked=o.tree?Math.hypot(x,z)<.29:
         indexes.get(o.k)(o.cos*x-o.sin*z,y,o.sin*x+o.cos*z,.005/o.scale,-1,1,false)
       // Let the user ascend from an existing contact, including a leaf perch.
       if(i===0&&blocked&&step.y>0){
         const px=(eye.x-o.x)/o.scale,pz=(eye.z+o.y)/o.scale
         if(o.tree?Math.hypot(px,pz)<.29:indexes.get(o.k)(o.cos*px-o.sin*pz,(eye.y-o.z)/o.scale,o.sin*px+o.cos*pz,.005/o.scale,-1,1,false))exiting.add(o)
       }
       if(!blocked)exiting.delete(o)
       if(blocked&&!exiting.has(o))return
     }
     eye.copy(v)
   }
 }
 function openSky(anchor,obstacles){
   if(!anchor.next)return true
   for(const o of obstacles){
     const {p,s,k}=o
     if(o.tree||o.top<anchor.pos.y-.05||Math.hypot(anchor.pos.x-o.x,anchor.pos.z-o.z)>o.r+.08)continue
     if(!indexes.has(k))indexes.set(k,surfaceIndex(nearbyParts[k][0].geometry))
     const query=indexes.get(k),stride=k===1?375:33,skip=p===anchor.p?Math.floor(anchor.index/stride):-1
     const cos=Math.cos(p[4]),sin=Math.sin(p[4])
     for(const f of [-1,-.5,0,.5,1]){
       const node=f<0?anchor.prev:anchor.next
       const v=anchor.pos.clone().lerp(node.pos,Math.abs(f)*Math.min(.88,.028/node.length))
       const x=(v.x-o.x)/s,z=(v.z-o.z)/s
       if(query(cos*x-sin*z,(v.y-p[3])/s,sin*x+cos*z,.014/s,skip,stride))return false
     }
   }
   return true
 }
 function settle(l,t){
   const key=keyFor(l.anchor.p),m=bugState.memory.get(key)
   const stocked=(!m||Date.now()-m.time>90000)&&Math.random()<.72
   const span=Math.min(l.anchor.prev?.length||.01,l.anchor.next?.length||.01,.026)*.84
   bodyYaw=yaw;bodyPitch=0
   l.span=span;l.s=0;l.dir=1;l.walk=0;l.turn=1.5;l.found=false;l.food=[]
   if(stocked&&span>.007)l.food=[.006,Math.min(span,.014),-Math.min(span,.011)].filter((x,i)=>!i||span>.014)
   const recovery=(1-bugState.energy)**2*1.6,search=.25+bugState.hunger*.55
   l.pause=recovery>search?rand(12,24):bugState.hunger<.2?rand(4,9):.6
   rest=l.pause+rand(5,9)+bugState.hunger*7
   eye.copy(landing(l.anchor,t));flightUI()
 }
 function explore(l,dt,t){
   const resting=l.pause>0,feeding=bugState.feed>0
   l.pause-=dt
   bugState.tick(dt,false,!resting&&!feeding)
   const a=l.anchor
   const ahead=new V(-Math.sin(bodyYaw),0,-Math.cos(bodyYaw))
   const target=l.food.filter(s=>{
     const delta=onLeaf(a,s,t).sub(onLeaf(a,l.s,t))
     return sense(s-l.s,l.dir)&&(delta.length()<=.001||delta.normalize().dot(ahead)>.12)
   }).sort((x,y)=>Math.abs(x-l.s)-Math.abs(y-l.s))[0]
   if(resting||feeding)indicate(feeding?'正在取食蚜蟲':'葉上休息')
   else{
     const close=bugState.focus>0
     indicate(target!==undefined?'靠近蚜蟲':close?'葉脈密集搜尋':'沿葉脈探索')
     if(target!==undefined){
       l.dir=Math.sign(target-l.s)||l.dir
       if(Math.abs(l.s-target)<=.0034){
         l.food.splice(l.food.indexOf(target),1);l.found=true;bugState.eat()
         bugState.record(keyFor(a.p),true)
         rest=Math.max(rest,4)
       }
     }else if((l.turn-=dt)<0){
       l.turn=close?rand(.6,1.9):rand(2.5,5)
       if(Math.random()<(close?.84:.36))l.dir*=-1
     }
     if(Math.abs(l.s)>=l.span&&l.s*l.dir>0)l.dir*=-1
     const facing=onLeaf(a,l.s+.001*l.dir,t).sub(onLeaf(a,l.s,t)).normalize().dot(ahead)
     const speed=facing<.12?0:target!==undefined?.0048:close?.0026:.005
     l.s=limit(l.s+l.dir*speed*dt,-l.span,l.span);l.walk+=dt*speed*5200
   }
   eye.copy(onLeaf(a,l.s,t))
   const tangent=onLeaf(a,l.s+.001,t).sub(onLeaf(a,l.s-.001,t)).normalize().multiplyScalar(l.dir)
   bodyYaw+=limit(shortest(bodyYaw,Math.atan2(-tangent.x,-tangent.z)),-2.3*dt,2.3*dt)
   bodyPitch+=limit(Math.asin(limit(tangent.y,-1,1))-bodyPitch,-2*dt,2*dt)
   // Hold the viewing direction while the beetle walks and reverses.
   pose(0,0,resting||feeding?0:Math.sin(l.walk))
   aphids.visible=true
   aphids.children.forEach((b,i)=>{
     b.visible=i<l.food.length
     if(b.visible){b.position.copy(onLeaf(a,l.food[i],t));b.position.y-=.0005;b.rotation.y=bodyYaw}
   })
   rest=Math.max(0,rest-dt);flightUI()
   if(!rest){bugState.record(keyFor(a.p),l.found);depart()}
 }
 function roam(dt,t){
   if(!leg){if((retry-=dt)>0)return;depart()}
   if(!leg)return
   dirty=true
   const l=leg
   if(!visualFor(l.anchor.p).visible){depart();return}
   if(rest>0){explore(l,dt,t);return}
   if(l.s!==undefined){depart();return}
   const {route}=l
   // Use a fixed heading for each crossing. Never steer the camera from instantaneous velocity.
   const turn=shortest(yaw,l.heading)
   yaw+=limit(turn*(1-Math.exp(-1.8*dt)),-.58*dt,.58*dt)
   if(l.elapsed===0){
     if(l.source){
       eye.copy(onLeaf(l.source.anchor,l.source.s,t))
       bodyPitch*=Math.exp(-5*dt)
     }
     l.start.copy(eye)
     indicate('準備起飛')
     if(Math.abs(turn)>.32)return
     l.prep=Math.min(1,l.prep+dt/.78)
     pose(smooth(l.prep/.42),Math.sin(t*19)*.45*smooth((l.prep-.42)/.35),0)
     if(l.prep<1)return
   }
   bugState.tick(dt,true)
   const goal=landing(l.anchor,t)
   for(let remaining=dt;remaining>0;remaining-=1/60){
     const h=Math.min(1/60,remaining)
     l.elapsed=Math.min(l.duration,l.elapsed+h)
     const u=limit((l.elapsed-route.lift)/route.cross,0,1)
     const weight=Math.sin(Math.PI*u)**2
     l.noise=ou(l.noise,h)
     const phase=eye.x*.78+eye.z*.43-t*1.38
     const wind=new V(.45*Math.sin(phase)+.08*l.noise,.025*l.noise,.17*Math.cos(phase*.84))
     const desired=l.side.clone().multiplyScalar(.007*l.noise+.01*bugState.heading)
     air(l.velocity,desired,wind,h)
     l.drift.addScaledVector(l.velocity,h).multiplyScalar(Math.exp(-1.5*h)).clampLength(0,.018)
     const v=limit(l.elapsed/route.lift,0,1)
     const clock=l.elapsed+route.lift*(l.launch[0]-.5)*.4*Math.sin(Math.PI*v)**2
     eye.copy(sample(l.start,goal,route,clock)).addScaledVector(l.drift,weight)
     eye.addScaledVector(l.side,.012*l.launch[1]*Math.sin(Math.PI*v)**2)
   }
   const down=smooth((l.elapsed-route.lift-route.cross)/route.sink)
   const cruising=smooth(l.elapsed/route.lift)*(1-down)
   const tracking=pitch+(-.85+.48*cruising-pitch)*(1-Math.exp(-2*dt))
   pitch=T.MathUtils.lerp(tracking,-.85,smooth(down))
   pose(1-smooth((down-.88)/.12),Math.sin(t*19)*.45,0)
   if(l.elapsed>=l.duration){pose(0,0,0);settle(l,t);return}
   indicate(down>0?'準備降落':l.elapsed<route.lift?'升高避開葉叢':bugState.focus?'附近搜尋':'飛行探索')
 }
 // Widen the whole scene during flight. Keep the HUD and the resting scale unchanged.
 const perchFov=74,cruiseFov=76
 let lens=0
 function flightLens(dt,moving){
   if(!fly||document.hidden)return
   let target=0
   if(!reduced.matches&&!motion){
     if(roaming&&leg&&!rest){
       const {elapsed,duration}=leg
       const rise=Math.min(1.2,duration*.31),approach=Math.min(1.8,duration*.37)
       target=T.MathUtils.clamp(Math.min(elapsed/rise,(duration-elapsed)/approach),0,1)
     }else if(!roaming&&moving)target=Math.min(1,travel/1.05)
   }
   // Bound interrupted transitions too (manual takeover or releasing the joystick).
   const step=Math.min(dt,.18)*(roaming?1.65:1.45)
   lens=reduced.matches?0:lens+T.MathUtils.clamp(target-lens,-step,step)
   const fov=T.MathUtils.lerp(perchFov,cruiseFov,smooth(lens))
   if(cam.fov===fov)return
   cam.fov=fov;cam.updateProjectionMatrix();dirty=true
 }
 function mode(on){
 fly=on;autoFlight(on&&!reduced.matches&&!selected);$('pov').hidden=!on;beetle.visible=on&&!first;$('lift').hidden=!on;$('human').classList.toggle('on',!on);$('bug').classList.toggle('on',on)
 $('hint').textContent=on?'拖曳轉向 · 搖桿切換手動 · E 升 Q 降':'拖曳看四周 · 搖桿或方向鍵移動'
 cam.near=on?.00045:.025;lens=0;cam.fov=on?perchFov:64;cam.updateProjectionMatrix();dirty=true;vel=0
 }
 function home(on){selected=null;mode(on);eye.set(...(on?[0,.963,-.167]:[0,1.56,5.2]));pitch=on?(first?.09:-.62):-.07;yaw=0;$('place').textContent=on?'葉脈上的瓢蟲':'日南林間漫遊'}
 $('human').onclick=()=>{if(fly){mode(false);eye.y=1.56;pitch=0;$('place').textContent='林間步行'}else home(false)}
 $('home').onclick=()=>{releaseFocus();home(fly)}
 $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
 if(!document.fullscreenEnabled)$('full').hidden=true
 $('jump').onchange=e=>{
 let n=e.target.selectedIndex;if(!n)return;releaseFocus();autoFlight(false)
 let [x,y,h,a]=[[],[-1.27,-4,.82,.67],[1.05,-3,.67,-.82],[0,9.6,3.9,1.11],[0,10,2.65,-.98],[-.9,5,1.9,.64],[0,13,4,-.64]][n]
 eye.set(x,fly?h:1.56,-y);yaw=a;pitch=n<3?fly?-.12:-.45:n===5?.07:fly?.26:.64;dirty=true;$('place').textContent=e.target.value;e.target.selectedIndex=0;e.target.blur()
 }
 function size(){gl.setSize(innerWidth,innerHeight,false);overlay.resize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();if(overview&&!motion)placeOrbit();dirty=true}
 function aerialZoom(factor){
   if(!overview||motion)return
   orbitHeight=T.MathUtils.clamp(orbitHeight*factor,13,65);pauseForInput();placeOrbit()
 }
 $('higher').onclick=()=>aerialZoom(1.28)
 $('lower').onclick=()=>aerialZoom(1/1.28)
 c.onwheel=e=>{if(overview){e.preventDefault();aerialZoom(Math.exp(Math.sign(e.deltaY)*.09))}}
 window.onresize=size;size();home(false)
 let ignoreClickUntil=0
 function selectPoint(id){
   if(!overview||motion||!guests?.some(g=>g.id===id))return
   pauseForInput()
   parent.postMessage({type:'forest-track',id},location.origin)
 }
 function startDrag(e){
   if(drag||motion||e.button!==0||projection&&!overview)return
   pauseForInput()
   const point=e.target.closest('#points button')
   ignoreClickUntil=0
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,plant:point?.dataset.id,
     threshold:point&&e.pointerType!=='mouse'?13:6}
   // Leave marker taps on the button. Capture only once the gesture becomes a pan.
   if(!point&&e.isTrusted&&c.setPointerCapture)c.setPointerCapture(e.pointerId)
 }
 c.onpointerdown=startDrag
 dots.onpointerdown=startDrag
 function pan(dx,dy){
   // Pan in the camera's own horizontal/forward axes at every orbit heading.
   const scale=2*(orbitHeight-1.5)*Math.tan(cam.fov*Math.PI/360)/innerHeight
   const right=dx*scale/Math.sin(-pitch),forward=dy*scale/Math.sin(-pitch)**2
   orbitX=T.MathUtils.clamp(orbitX-right*Math.cos(yaw)+forward*Math.sin(yaw),-30,30)
   orbitZ=T.MathUtils.clamp(orbitZ+right*Math.sin(yaw)-forward*Math.cos(yaw),-34,24)
   // A vertical drag also pitches the drone instead of locking it to one angle.
   const base=cam.aspect<.8?-1.07:-.94
   tiltOffset=T.MathUtils.clamp(tiltOffset-dy*.95/innerHeight,-1.47-base,-.63-base)
   placeOrbit()
 }
 function moveDrag(e){
   if(!drag||drag.id!==e.pointerId||motion||projection&&!overview)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(!drag.moved&&Math.hypot(dx,dy)<drag.threshold)return
   if(!drag.moved&&drag.plant&&e.type==='pointermove'&&e.buttons&&e.isTrusted&&c.setPointerCapture)c.setPointerCapture(e.pointerId)
   if(fly&&roaming)autoFlight(false);drag.moved=true;drag.x=e.clientX;drag.y=e.clientY;pauseForInput()
   if(!projection)releaseFocus()
   if(overview)pan(dx,dy)
   else{yaw-=dx*.005;pitch=T.MathUtils.clamp(pitch-dy*.005,-1.5,1.5);dirty=true}
 }
 window.addEventListener('pointermove',moveDrag,true)
 window.addEventListener('pointerup',e=>{
   if(!drag||drag.id!==e.pointerId)return
   moveDrag(e)
   const tap=drag.plant&&!drag.moved&&overview&&!motion
   const id=drag.plant
   if(id)ignoreClickUntil=performance.now()+700
   drag=null;pauseForInput()
   if(tap)selectPoint(id)
 },true)
 window.addEventListener('pointercancel',e=>{
   if(drag?.id!==e.pointerId)return
   if(drag.moved)ignoreClickUntil=performance.now()+700
   drag=null
 },true)
  let key=e=>({ArrowUp:'w',ArrowLeft:'a',ArrowDown:'s',ArrowRight:'d'}[e.key]||e.key.toLowerCase())
 window.onkeydown=e=>{if(!$('garden').open&&e.target.tagName!=='SELECT')keys[key(e)]=1};window.onkeyup=e=>keys[key(e)]=0;window.onblur=()=>{keys={};drag=null}
 document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[b.dataset.k]=1};b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>keys[b.dataset.k]=0})
  let follow=null
 const point=new T.Vector3(),joy=$('joy'),stick=$('stick')
 let dxJoy=0,dyJoy=0
 function joystick(e){
 const box=joy.getBoundingClientRect(),x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2
 const radius=Math.max(16,(box.width-stick.offsetWidth)/2-4),len=Math.max(radius,Math.hypot(x,y));dxJoy=x/len;dyJoy=-y/len;stick.style.transform='translate('+dxJoy*radius+'px,'+(-dyJoy*radius)+'px)'
 }
 joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);joystick(e)}
 joy.onpointermove=e=>{if(joy.hasPointerCapture(e.pointerId))joystick(e)}
 joy.onlostpointercapture=()=>{dxJoy=dyJoy=0;stick.style.transform=''}
 function nearby(){
 cam.updateMatrixWorld()
 if(overview||motion||walk){follow=null;$('encounter').hidden=$('target').hidden=true;if(overview&&!motion&&guests)drawDots();return}
 let best=99,choice=null
 if(guests&&filter!==2){
 const indices=types.map(()=>0)
 for(const p of visitors){
  const [id,x,y]=p,s=currentScale(p),k=Math.floor(id/3),row=byType[k][indices[k]++]
  if(!row||!visualFor(p).visible)continue
 const h=[1.2,1.28,1.65,1.63,2.45,1.6][k]*s
 let range=Math.hypot(x-eye.x,y+eye.z,h-eye.y)
 if(range>4.8||range<.1)continue
 point.set(x,h,-y).project(cam)
 if(point.z>1||point.z< -1||Math.abs(point.x)>.92||Math.abs(point.y)>.79)continue
 let score=range+1.45*Math.abs(point.x)+.55*Math.abs(point.y)-(row.id===follow?.62:0)-(row.id===selected?8:0)
 if(score<best){best=score;choice={row,range,x,y,h,u:point.x,v:point.y}}
 }}
 follow=choice?.row.id;$('encounter').dataset.id=follow||""
 $('encounter').hidden=$('target').hidden=!choice
 if(choice){
 const {row,range,x,y,h,u,v}=choice
 $('who').textContent=row.name+' 種下的'+labels[row.k]
 $('words').textContent=row.note
 $('distance').textContent=range.toFixed(1)+' 公尺 · '+(lifeById.get(row.id)?.stage||'成熟')
 $('encounter').setAttribute('aria-label',[$('who').textContent,$('distance').textContent,row.note,$('track').textContent].filter(Boolean).join('，'))
 $('target').style.left=(50+50*u)+'%';$('target').style.top=(50-50*v)+'%'
 put(pin,x,y,h,0,Math.min(1,range*.25))
 }
 }
 // Chase-view HUD is positioned from the actual projected beetle mesh, not
 // an estimated bottom strip. Parent and iframe controls share CSS-pixel bounds.
 let encounterKey=''
 const encounter=$('encounter'),targetMarker=$('target')
 function domRect(el,ignoreVisibility=false){
   if(!el||el.hidden||!el.getClientRects().length||(!ignoreVisibility&&getComputedStyle(el).visibility==='hidden'))return null
   const {left,top,right,bottom}=el.getBoundingClientRect()
   return right>left&&bottom>top?{left,top,right,bottom}:null
 }
 function resetChaseHUD(){
   if(encounter.classList.contains('beetle-layout')){
     encounter.classList.remove('beetle-layout','beetle-compact','beetle-icon','beetle-no-space')
     for(const key of ['x','y','w'])encounter.style.removeProperty('--encounter-'+key)
     delete encounter.dataset.beetleBounds;delete encounter.dataset.placement
   }
   targetMarker.classList.remove('beetle-occluded');encounterKey=''
 }
 function placeChaseHUD(){
   if(!fly||first||motion||overview||projection||hudLayout.panelOpen||encounter.hidden){resetChaseHUD();return}
   const W=innerWidth,H=innerHeight
   const model=gl.isWebGLRenderer?projectModelBounds(beetle,cam,W,H):fallbackBugBounds(W,H,cam.fov,perchFov)
   if(!model){resetChaseHUD();return}
   const marker=domRect(targetMarker,true)
   const occluded=overlaps(marker,model,9)
   targetMarker.classList.toggle('beetle-occluded',occluded)
   const controls=[...hudLayout.blocked,...[$('filter'),document.querySelector('aside'),$('joy'),$('lift')].map(el=>domRect(el)).filter(Boolean)]
   if(marker&&!occluded)controls.push(marker)
   if(hudLayout.safeLeft>0)controls.push({left:0,top:0,right:hudLayout.safeLeft,bottom:H})
   if(hudLayout.safeRight>0)controls.push({left:W-hudLayout.safeRight,top:0,right:W,bottom:H})
   if(hudLayout.safeBottom>0)controls.push({left:0,top:H-hudLayout.safeBottom,right:W,bottom:H})
   const key=JSON.stringify([W,H,model,controls,$('who').textContent,$('words').textContent,$('distance').textContent,$('track').textContent,document.body.classList.contains('locked')],(k,v)=>typeof v==='number'?Math.round(v*2)/2:v)
   if(key===encounterKey)return
   encounterKey=key
   encounter.dataset.beetleBounds=JSON.stringify(model)
   encounter.classList.add('beetle-layout')
   encounter.classList.remove('beetle-no-space')
   const margin=Math.max(8,Math.min(16,W*.012))
   for(const [kind,desired] of [['full',400],['compact',250],['icon',56]]){
     const width=Math.min(desired,W-2*margin)
     if(width<44)continue
     encounter.classList.toggle('beetle-compact',kind==='compact')
     encounter.classList.toggle('beetle-icon',kind==='icon')
     encounter.style.setProperty('--encounter-w',width+'px')
     const height=encounter.getBoundingClientRect().height
     if(!height){encounterKey='';continue}
     const slot=findEncounterPlacement({width:W,height:H,model,blocked:controls,cardWidth:width,cardHeight:height,margin,gap:12})
     if(!slot)continue
     encounter.style.setProperty('--encounter-x',slot.left+'px')
     encounter.style.setProperty('--encounter-y',slot.top+'px')
     encounter.dataset.placement=kind
     return
   }
   // Extremely constrained viewports: keep the model unobscured rather than
   // force an overlapping card. Retry on the next layout/scene change.
   encounter.dataset.placement='unavailable'
   encounter.classList.add('beetle-no-space')
 }
 $('options').addEventListener('click',()=>{dirty=true})
 const hd=[]
 function loadDetails(){
 const texture=(file,done)=>{
 const img=new Image();img.decoding='async'
 img.onload=()=>{
 const tex=new T.Texture(img);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;tex.anisotropy=4
 tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping
 done(tex,img);shadowX=999;dirty=true}
 img.src='./'+file+'.webp'
 }
 const soils=[]
 if(!gl.isWebGLRenderer){
 for(let k=0;k<6;k++)texture('botanical'+k,(tex,img)=>{for(let j=0;j<3;j++)hd[k*3+j]=img})
 return
 }
 leafMaterials.forEach((m,k)=>texture('crown'+k,tex=>{m.color.setScalar(1.12);m.map=tex;m.needsUpdate=true;for(const item of layers)if(item.material===m&&item.customDepthMaterial){item.customDepthMaterial.map=tex;item.customDepthMaterial.needsUpdate=true}}))
 texture('earth2',tex=>{const m=nearbyParts[1][0].material;m.map=tex;m.bumpMap=tex;m.bumpScale=.012;m.needsUpdate=true})
 texture('earth3',tex=>{tex.repeat.set(1,3);barkMat.color.setScalar(.68);barkMat.map=tex;barkMat.bumpMap=tex;barkMat.bumpScale=.09;barkMat.needsUpdate=true;for(const stem of bark){stem.material.map=tex;stem.material.needsUpdate=true}})
 for(let i=0;i<2;i++)texture('earth'+i,tex=>{
 soils[i]=tex
 if(!soils[0]||!soils[1])return
 ground.material=new T.MeshStandardMaterial({map:soils[0],roughness:.94})
 ground.material.onBeforeCompile=sh=>{
 sh.uniforms.dirt={value:soils[1]}
 sh.fragmentShader='uniform sampler2D dirt;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
 vec2 world=(vMapUv-.5)*400.;
 vec2 tile=world/2.35;
 vec3 meadow=texture2D(map,tile).rgb;
 vec3 gravel=texture2D(dirt,tile*.92).rgb;
 float shrub=texture2D(map,tile*.15).g;
 float edge=abs(world.x+.05*sin(world.y*1.8))+.46*shrub+.17*meadow.g;
 float blend=smoothstep(.61,.91,edge);
 diffuseColor.rgb*=mix(gravel*vec3(.86,.87,.82),meadow*vec3(.72,.68,.60),blend)*(.72+.68*shrub);
 `)
 }
 })
 }
 let lastBreeze=0
 let slowFrames=0,lightAerial=false,last=performance.now(),shadowX=999,shadowZ=999
 function draw(t){
 // Only count continuously rendered frames, not a tab waking from sleep.
 if(!software&&!lightAerial&&guests?.length&&!paused&&!document.hidden&&t>=haltUntil){
   slowFrames=t-last>72?slowFrames+1:0
   if(slowFrames>=5){lightAerial=true;shadowX=999;gl.setPixelRatio(Math.min(1.6,devicePixelRatio,Math.sqrt(1600000/(innerWidth*innerHeight))));dirty=true}
 }
 const elapsed=Math.max(0,(t-last)/1000);let dt=Math.min(.08,elapsed);last=t
 const now=Date.now();advanceArrival(t,now)
 beginArrival(t)
 if(guests?.length&&t-lastLifeUpdate>=(activeArrival?240:900)&&!document.hidden){refreshLife(now);dirty=true;if(t-(draw.lifeShadow||0)>5000){gl.shadowMap.needsUpdate=true;draw.lifeShadow=t}}
 if(projection&&guests?.length&&!activeArrival&&!document.hidden){
   if(walk)advanceWalk(t)
   else if(t>=nextSlide){
     if(lastFocus){
       nextSlide=t+linger
       parent.postMessage({type:'forest-release',id:lastFocus},location.origin)
     }else beginWalk(t)
   }
 }
 document.body.classList.toggle('walking',!!walk)
 if(guests?.length&&overview&&!motion&&!activeArrival&&!paused&&!drag&&!document.hidden&&t>=haltUntil){
   orbitAngle=(orbitAngle+Math.min(.2,(t-(draw.orbitTime||t))/1000)*Math.PI/60)%(Math.PI*2)
   placeOrbit()
 }
 draw.orbitTime=t
  let a=(keys.w||0)-(keys.s||0),b=(keys.d||0)-(keys.a||0),up=fly?((keys.e||0)-(keys.q||0)):0
 a+=dyJoy;b+=dxJoy
 if(overview&&!motion&&(a||b)){pauseForInput();if(!projection)releaseFocus();pan(-b*dt*230,a*dt*230)}
 if(overview||projection||motion)a=b=up=0
 if(motion){
 const {from,end,duration}=motion
 const r=T.MathUtils.clamp((t-motion.t)/duration,0,1),l=r*r*r*(10+r*(-15+6*r))
 yaw=T.MathUtils.lerp(from.yaw,end.yaw,l)
 eye.lerpVectors(from.pos,end.pos,l)
 // Interpolate the look-at point, then recover camera offset around it.
 const offset=p=>p.pos.y>7?(p.pos.y-1.5)/Math.tan(-p.pitch):1.6
 const d0=offset(from),d1=offset(end),d=d0*(1-l)+d1*l
 eye.x+=Math.sin(yaw)*d-Math.sin(from.yaw)*d0*(1-l)-Math.sin(end.yaw)*d1*l
 eye.z+=Math.cos(yaw)*d-Math.cos(from.yaw)*d0*(1-l)-Math.cos(end.yaw)*d1*l
 pitch=Math.atan2((1-l)*d0*Math.tan(from.pitch)+l*d1*Math.tan(end.pitch),d)
 dirty=true
 if(r===1){motion=null;shadowX=999}
 }
 document.body.classList.toggle('flying',!!motion)
  const norm=Math.max(1,Math.hypot(a,b));a/=norm;b/=norm
 if(a||b||up){if(roaming)autoFlight(false);releaseFocus();
 travel+=dt;vel=fly?(.035+.285*smooth(travel/1.55))/Math.max(1,Math.hypot(a,b,up)):1.85
 forward.set(-Math.sin(yaw),0,-Math.cos(yaw));right.set(Math.cos(yaw),0,-Math.sin(yaw))
 const offset=forward.clone().multiplyScalar(a*dt*vel).addScaledVector(right,b*dt*vel)
 offset.y=up*vel*dt
 if(fly)manualStep(offset);else eye.add(offset)
 eye.clamp(new T.Vector3(-23,.012,-34),new T.Vector3(23,12,15));dirty=true
 }else travel=0
 const animateWind=gl.isWebGLRenderer&&!document.hidden&&!reduced.matches&&guests?.length&&(!overview||!paused)
 const windFrame=animateWind&&t-lastBreeze>=(fly?0:lightAerial?100:40)
 if(animateWind&&(windFrame||dirty)){
  breeze.value=t*.001
  force.value=fly?.018:1
  lastBreeze=t
 }else if(reduced.matches&&force.value){force.value=0;dirty=true}
 if(roaming&&fly&&!overview&&!projection&&!motion&&!activeArrival&&!document.hidden&&guests?.length){
   roam(Math.min(.085,elapsed),breeze.value)
 }
 flightLens(elapsed,!!(a||b||up))
 if(windFrame&&!dirty){leafFall?.update(fallCandidates,Math.max(0,t-lastLifeUpdate),reduced.matches);gl.render(scene,cam)}
 if(dirty){
 const altitude=T.MathUtils.clamp((eye.y-3)/21,0,1)
 scene.fog.density=.034-.024*altitude
 cam.rotation.set(pitch,yaw,0,'YXZ');cam.position.copy(eye)
 if(fly)beetle.visible=!first&&!motion
 if(fly&&!first&&!motion){beetle.position.copy(eye);if(roaming){
     if(!rest){
       bodyYaw+=limit(shortest(bodyYaw,yaw),-2*dt,2*dt)
       bodyPitch*=Math.exp(-5*dt)
     }
     const surface=rest?leg?.anchor:leg?.elapsed===0?leg.source?.anchor:null
     if(surface?.normal){
       const up=surface.normal
       const axis=new V(Math.sin(bodyYaw),0,Math.cos(bodyYaw)).projectOnPlane(up).normalize()
       const right=new V().crossVectors(up,axis).normalize()
       contactRotation.setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,axis))
       beetle.quaternion.slerp(contactRotation,1-Math.exp(-14*dt))
     }else beetle.rotation.set(bodyPitch,bodyYaw,0,'YXZ')
   }else{beetle.quaternion.copy(cam.quaternion);beetle.rotateX(.63)}
   // Move the chase camera 10% closer. Compensate for perspective so the
   // projected silhouette is ~85% across both portrait and landscape.
   const portrait=cam.aspect<.8
   beetle.scale.setScalar(portrait?.768:.770)
   cam.translateZ(.9*(portrait?.025:.017));cam.translateY(.9*(portrait?.0036:.0024))
 }
 if(walk)cam.position.y+=stepOffset
 if(!fly&&travel&&!matchMedia('(prefers-reduced-motion: reduce)').matches)cam.position.y+=.016*Math.sin(travel*9)
 const high=eye.y>7,sx=high?orbitX:eye.x,z=high?orbitZ:eye.z
 if(gl.isWebGLRenderer&&(Math.abs(sx-shadowX)+Math.abs(z-shadowZ)>3||draw.high!==high)){
 draw.high=high;shadowX=sx;shadowZ=z
 const radius=high?38:18
  Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,far:110});sun.shadow.camera.updateProjectionMatrix()
 sun.position.set(sx-22,38,z-20);sun.target.position.set(sx,0,z);sun.target.updateMatrixWorld();gl.shadowMap.needsUpdate=true
 }
 update();leafFall?.update(fallCandidates,Math.max(0,t-lastLifeUpdate),reduced.matches);gl.render(scene,cam);window.forestShown();placeChaseHUD();dirty=false
 }
 overlay.draw(activeArrival?activeArrival.startAt+activeArrival.elapsed:now)
 requestAnimationFrame(draw)
 }
 aerial(true);overviewPose(null);apply(types.map(()=>0),'等待植生牆同步…');$('stats').textContent='讀取公開植栽中…'
 $('filter').onclick=()=>{releaseFocus();if(roaming)autoFlight(true);filter=(filter+1)%3;shadowX=999;$('filter').textContent=['全部植栽','只看遊客植栽','只看原生生態'][filter];dirty=true}


 window.addEventListener('message',receive)
 draw(last);loadDetails()
 if(parent!==window)parent.postMessage({type:'forest-ready'},location.origin)
 else location.replace('/#/wall?view=forest')
}
init().catch(e=>{console.error(e);window.failForest('無法啟動 3D 畫面，請在支援 WebGL 2 的瀏覽器中開啟。')})

// All coordinates are CSS pixels in the same viewport as the rendered canvas.
export const rect = (left, top, width, height) => ({left,top,right:left+width,bottom:top+height});
const valid = r => r && [r.left,r.top,r.right,r.bottom].every(Number.isFinite) && r.right>r.left && r.bottom>r.top;
const pad = (r,g) => ({left:r.left-g,top:r.top-g,right:r.right+g,bottom:r.bottom+g});
export function overlaps(a,b,gap=0){
  return valid(a)&&valid(b)&&a.left<b.right+gap&&a.right>b.left-gap&&a.top<b.bottom+gap&&a.bottom>b.top-gap;
}
const boundCorners = new WeakMap();
// Project the complete mesh bounds, including antennae and legs, not just the
// model origin. Local bounding corners are conservative for perspective.
export function projectModelBounds(model,camera,width,height){
  if(!model?.visible||width<=0||height<=0)return null;
  model.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity,clipped=false;
  model.traverseVisible(mesh=>{
    const g=mesh.geometry;
    if(!g?.attributes?.position)return;
    if(!boundCorners.has(g)){
      if(!g.boundingBox)g.computeBoundingBox();
      const {min,max}=g.boundingBox, corners=[];
      for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z])corners.push(min.clone().set(x,y,z));
      boundCorners.set(g,corners);
    }
    for(const corner of boundCorners.get(g)){
      const p=corner.clone().applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      if(p.z>=-camera.near){clipped=true;continue;}
      p.applyMatrix4(camera.projectionMatrix);
      const x=(1+p.x)*width/2,y=(1-p.y)*height/2;
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
  });
  // Do not claim a collision-free slot if a mesh intersects the near plane.
  if(clipped)return rect(0,0,width,height);
  const box={left:Math.max(0,left),top:Math.max(0,top),right:Math.min(width,right),bottom:Math.min(height,bottom)};
  return valid(box)?box:null;
}
export function fallbackBugBounds(width,height,fov,perchFov=74){
  const ratio=Math.tan(perchFov*Math.PI/360)/Math.tan(fov*Math.PI/360);
  return rect(width*.5-30.6*ratio,height*.5+(height*.1+6.3)*ratio,61.2*ratio,71.4*ratio);
}
// Prefer a card directly under the beetle; otherwise choose an available side
// or upper lane. Boundaries of every obstacle are candidates, so this also
// finds safe slots when the QR card and mobile controls divide the screen.
export function findEncounterPlacement({width,height,model,blocked=[],cardWidth,cardHeight,margin=8,gap=12}){
  if(!valid(model)||![width,height,cardWidth,cardHeight].every(Number.isFinite)||cardWidth<=0||cardHeight<=0)return null;
  const minX=margin,maxX=width-margin-cardWidth,minY=margin,maxY=height-margin-cardHeight;
  if(maxX<minX||maxY<minY)return null;
  const obstacles=[pad(model,gap),...blocked.filter(valid).map(r=>pad(r,6))];
  const cx=(model.left+model.right)/2,cy=(model.top+model.bottom)/2,idealX=cx-cardWidth/2,idealY=model.bottom+gap;
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const xs=[minX,maxX,idealX],ys=[minY,maxY,idealY,model.top-gap-cardHeight,cy-cardHeight/2];
  for(const r of obstacles){xs.push(r.right,r.left-cardWidth);ys.push(r.bottom,r.top-cardHeight);}
  // Round candidates inward while preserving the exact safety margin.
  const axis=(values,min,max)=>[...new Set(values.flatMap(v=>[Math.floor(v),Math.ceil(v)]).map(v=>clamp(v,min,max)))];
  let best=null,score=Infinity;
  for(const x of axis(xs,minX,maxX))for(const y of axis(ys,minY,maxY)){
    const candidate=rect(x,y,cardWidth,cardHeight);
    if(obstacles.some(r=>overlaps(candidate,r)))continue;
    const below=y>=model.bottom+gap,above=y+cardHeight<=model.top-gap;
    const rank=below?0:above?1.25:1;
    const cost=rank*(width+height)+Math.abs(x-idealX)+Math.abs(y-idealY)*1.15;
    if(cost<score){best=candidate;score=cost;}
  }
  return best;
}

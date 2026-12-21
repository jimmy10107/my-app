// Parent and forest iframe share measured screen-space exclusions. Coordinates
// are CSS pixels relative to the iframe, not physical projector pixels.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function computeWallLayout({width,height,topBar,details,join,ticker,interactive,panelOpen,safeBottom=0,safeLeft=0,safeRight=0}){
  const gap=clamp(width*.0115,8,16);
  const joy=clamp(height*.128,88,124);
  const footer=interactive?Math.max(94,joy)+gap*2+safeBottom:gap;
  const top=Math.ceil(Math.max(topBar?.bottom??0,panelOpen?0:details?.bottom??0)+gap);
  let bottom=Math.ceil(Math.max(footer,ticker?height-ticker.top+gap:0));
  let left=Math.ceil(gap+safeLeft),right=Math.ceil(gap+safeRight);
  if(join){
    // Reserve a side lane on wide displays; stack on phones and narrow windows.
    if(width>=760&&join.left<width*.25&&width-join.right-right-gap>=300){
      left=Math.ceil(join.right+gap);
      right=Math.ceil(Math.max(right,interactive?62+safeRight:gap+safeRight));
    }else bottom=Math.ceil(Math.max(bottom,height-join.top+gap));
  }
  // Encounter never extends underneath the right-hand flight/height controls.
  if(interactive&&width>=760)right=Math.ceil(Math.max(right,62+safeRight));
  return {
    top:Math.min(top,Math.max(0,height-44)),
    bottom:Math.min(bottom,Math.max(0,height-44)),
    left,right,safeLeft,safeRight,safeBottom,panelOpen:Boolean(panelOpen),
    blocked:[topBar,details,join,ticker].filter(Boolean).map(r=>({
      left:Math.max(0,r.left),top:Math.max(0,r.top),
      right:Math.min(width,r.right),bottom:Math.min(height,r.bottom)
    }))
  };
}

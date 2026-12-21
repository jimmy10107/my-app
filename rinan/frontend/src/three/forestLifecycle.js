import { growthState } from './growth.js';
import { stageFor, organState } from './phenology.js';

// Preserve the original exhibition cycle, but let a newly landed seed germinate visibly in seconds.
export const CYCLE_SECONDS = 18 * 60;
export const CYCLE_MS = CYCLE_SECONDS * 1000;
export const ARRIVAL_HOLD_MS = 7200;
const PHASE_MS = CYCLE_MS / 6;
const GERMINATION_MS = 3600;
const STAGES = ['萌芽','幼苗','生長','成熟','凋零','休眠再生'];
const clamp = (n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const smooth = n=>{const t=clamp(n);return t*t*(3-2*t)};

export function plantVisual(createdAt, now, landAt, kind) {
  // A queued seed has a slot but must not appear before its light arrives.
  if (landAt === Infinity || (Number.isFinite(landAt) && now < landAt)) {
    return { visible:false, scale:.04, opacity:0, wilt:0, tint:[1,1,1], stage:'等待落地' };
  }
  const origin=Number.isFinite(landAt)?landAt:Number.isFinite(createdAt)?createdAt:now-PHASE_MS*3;
  const age=Math.max(0,now-origin);
  const phase=age%CYCLE_MS;
  const fraction=phase/CYCLE_MS;
  const state=growthState(CYCLE_SECONDS,origin,now);
  if(Number.isInteger(kind)&&kind>=0&&kind<6){
    // New arrivals grow in seconds; seasonal organ timing is local to each planting.
    const season=fraction+.052*smooth(age/GERMINATION_MS)*(1-smooth(fraction/.15));
    const woody=kind===2||kind===3||kind===5;
    const seedScale=.075+.245*smooth(age/GERMINATION_MS);
    const size=age<GERMINATION_MS?seedScale:.32+.68*smooth((age-GERMINATION_MS)/(CYCLE_MS*.34));
    const wilt=organState(kind,season,1,.1,.8).wilt;
    return {visible:true,scale:size,opacity:1,wilt,tint:[1,1,1],season,kind,age,
      stage:stageFor(kind,season),woody};
  }
  const scale=phase<GERMINATION_MS
    ? .055+.225*smooth(phase/GERMINATION_MS)
    : phase<PHASE_MS
      ? .28+.22*smooth((phase-GERMINATION_MS)/(PHASE_MS-GERMINATION_MS))
      : state.scale;
  const wilt=smooth((fraction-4/6)/(2/6));
  const seed=smooth(1-phase/PHASE_MS);
  // Multiplicative instance tint: young green, natural mature leaf colour, then ochre/brown.
  const tint=[1-.12*seed,1-.48*wilt,1-.68*wilt-.12*seed];
  return { visible:true, scale, opacity:state.opacity, wilt, tint, stage:STAGES[Math.min(5,Math.floor(phase/PHASE_MS))] };
}

// Only explicitly observed new approved rows are eligible. Repeated polls and search-only rows never replay.
export function freshArrivalIds(ids, approvedIds, seen) {
  if (!Array.isArray(ids)) return [];
  const accepted=[];
  for (const id of ids) {
    if (!approvedIds.has(id)||seen.has(id)) continue;
    seen.add(id);accepted.push(id);
  }
  return accepted;
}

// A screenshot or slow WebGL frame must never consume the entire light-flight sequence.
export function advanceArrivalTime(elapsed, deltaMs, cameraMoving, hidden) {
  return cameraMoving || hidden ? elapsed : elapsed + clamp(deltaMs, 0, 600);
}

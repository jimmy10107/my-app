// 展場物候循環（18 分鐘），非真實生育天數。每個頂點記錄其所屬器官、著生點與時序。
// 0 木質支架；1 葉/枝葉；2 穗或種子；3 花梗/葉柄；4 花；5 果實。
// 生物依據：農業部稻作生育期、芋頭栽培資料、臺灣欒樹與構樹植物資料、河川生態資料、林業保育署木麻黃。
export const ORGAN={WOOD:0,LEAF:1,HEAD:2,STEM:3,FLOWER:4,FRUIT:5};
export const PROFILES=[
 // leafStart, stagger, unfold, yellowStart, dropStart, dropSpread, retained leaf proportion, headStart, headEnd
 [.015,.29,.090,.63,.81,.14,.00,.39,.92], // rice: tiller, head, grain fill, dry straw
 [.010,.48,.105,.54,.71,.21,.38,.00,.00], // taro: overlapping leaves, older leaf/petiole senesce
 [.018,.23,.110,.78,.86,.11,.00,.00,.00], // Taiwan rain tree: flowers, capsules, deciduous
 [.015,.28,.100,.70,.83,.14,.00,.00,.00], // paper mulberry: lobed leaves, deciduous
 [.012,.30,.105,.69,.84,.13,.12,.46,.93], // sweetgrass: plume, seed hair, dry blades/rhizome
 [.010,.33,.120,.69,.82,.14,.72,.00,.00], // casuarina: evergreen, partial branchlet turnover
];
export const STAGES=[
 ['萌芽・初生葉','分蘗・長出新葉','抽穗・灌漿','金黃成熟・穗下垂','稻葉枯乾','落粒・稻稈休眠'],
 ['芽與捲葉','葉柄伸長・展葉','盾形葉片成熟','新舊葉交替','外葉黃化・葉柄倒伏','球莖保留・新葉再生'],
 ['春芽與複葉','展葉・抽梢','夏葉','金黃花序','粉紅蒴果・落葉','落葉休眠・枝幹保留'],
 ['芽與嫩葉','裂葉展開','青葉成熟','葉冠成熟','葉片黃化','落葉休眠・枝幹保留'],
 ['根莖萌芽','線形新葉增生','抽出花穗','銀白花穗成熟','飛絮散播・葉片枯黃','枯草・根莖再生'],
 ['新生枝條','細節枝伸長','常綠枝葉','常綠枝葉','少量老枝黃化','老枝脫落・常綠枝葉'],
];
export const STAGE_STARTS=[
 [0,.12,.39,.58,.79,.92],
 [0,.07,.37,.54,.71,.92],
 [0,.12,.33,.46,.59,.86],
 [0,.12,.34,.51,.70,.83],
 [0,.12,.46,.55,.73,.91],
 [0,.12,.35,.56,.69,.82],
];
export function stageFor(kind,phase){
 let index=0;
 for(let i=1;i<6;i++)if(phase>=STAGE_STARTS[kind][i])index=i;
 return STAGES[kind][index];
}
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/Math.max(.00001,b-a)));return t*t*(3-2*t)};
export function organState(k,phase,role,birth,rank){
 const [start,spread,dur,yellow,drop,ds,keep,headStart,headEnd]=PROFILES[k];
 const retained=rank<keep;
 let g=1,w=0,d=2;
 if(role===1||role===3&&k===1){
  const b=start+birth*spread;
  g=retained?(k===5? .8+.2*smooth(b,b+dur,phase):k===1&&birth>.55?.86+.14*smooth(b,b+dur,phase):smooth(b,b+dur,phase)):smooth(b,b+dur,phase);
  if(!retained){const order=k===1?1-rank:rank;w=smooth(yellow+order*.09,drop+order*ds,phase);d=drop+order*ds;}
 }else if(role===2||role===3){
  const b=headStart+(role===3?-.065:0)+birth*.08;
  g=smooth(b,b+.085,phase);w=smooth(.63,.82,phase);d=headEnd+rank*.045;
  if(role===3)d=2;
 }else if(role===4){
  const b=.46+birth*.08;g=smooth(b,b+.045,phase);d=.615+rank*.06;
 }else if(role===5){
  const b=(k===2?.59:.43)+birth*.065;g=smooth(b,b+.065,phase);w=smooth(.79,.9,phase);d=.82+rank*.13;
 }
 return {grow:g,wilt:w,dropAt:d,visible:g>.025&&phase<d,retained};
}
const glNum=n=>Number(n).toFixed(4);
const params=PROFILES.map((p,k)=>`if(abs(kind-${k}.0)<.1){start=${glNum(p[0])};span=${glNum(p[1])};duration=${glNum(p[2])};yellow=${glNum(p[3])};drop=${glNum(p[4])};ds=${glNum(p[5])};keep=${glNum(p[6])};headStart=${glNum(p[7])};headEnd=${glNum(p[8])};}`).join('\n');
// Generated from the same profile parameters as CPU detachment and perch selection.
export const PHENOLOGY_GLSL=`
void organState(float kind,float season,vec4 organ,out float grow,out float wilt,out float dropAt){
 float start=.01,span=.3,duration=.1,yellow=.7,drop=.84,ds=.13,keep=0.,headStart=.4,headEnd=.95;
 ${params}
 float role=organ.x,birth=organ.y,rank=organ.z;
 bool retained=rank<keep;
 grow=1.;wilt=0.;dropAt=2.;
 if(role==1.||(role==3.&&kind==1.)){
  float b=start+birth*span;
  grow=smoothstep(b,b+duration,season);
  if(retained&&kind==5.)grow=.8+.2*grow;
  if(retained&&kind==1.&&birth>.55)grow=.86+.14*grow;
  if(!retained){float order=kind==1.?1.-rank:rank;wilt=smoothstep(yellow+order*.09,drop+order*ds,season);dropAt=drop+order*ds;}
 }else if(role==2.||role==3.){
  float b=headStart+(role==3.?-.065:0.)+birth*.08;
  grow=smoothstep(b,b+.085,season);wilt=smoothstep(.63,.82,season);dropAt=role==3.?2.:headEnd+rank*.045;
 }else if(role==4.){
  float b=.46+birth*.08;grow=smoothstep(b,b+.045,season);dropAt=.615+rank*.06;
 }else if(role==5.){
  float b=(kind==2.?.59:.43)+birth*.065;grow=smoothstep(b,b+.065,season);wilt=smoothstep(.79,.9,season);dropAt=.82+rank*.13;
 }
}
`;

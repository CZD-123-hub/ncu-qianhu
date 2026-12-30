// ref/sat-z18.jpg (x0=215382, y0=109263), 航拍 04:46–05:02。
// 米制近似值。北侧慢行道、双排步行通道与机动车道分开。
export const wallAnchor = {x:190,z:-342};
export const court = {x:-22,z:-268};
export const beds = [-288,-268,-248].flatMap(z =>
  // 东端三座向西收 2 米，外沿 x=127.2，与横道西缘 x=128 留 0.8 米。
  [28,47,66,85,104,121].map(x => ({x,z})));
// 树心落在既有花坛内，沿两条步行带分布。
export const axisBedTrees = beds.filter(({x,z}) => x === 28 || x === 66 || x === 104 ? z !== -268 : x === 47 && z === -268);
export const northRoad = [[-239.6,-314.4],[-58,-315],[139.8,-311.2],[246.1,-308.7]];
// 航拍 00:20、04:46–05:08 与 z18 底图。只延伸有连续铺装证据的区段。
export const links=[
  {id:'plaza-south',kind:'service',w:8.6,level:.224,pts:[[146.8,-215],[161,-214],[191,-214],[220,-214],[242,-214.4]]},
  {id:'library-garden',kind:'footway',w:3.4,pts:[[-103,-237],[-103,-215],[-103,-193],[-104,-171]]},
  {id:'runxi-north',kind:'footway',w:3,pts:[[482,-1093],[495,-1097],[517,-1102],[545,-1105],[564,-1106],[588,-1105],[608,-1101],[625,-1094],[636,-1089]]},
  {id:'west-court',kind:'footway',w:3.6,pts:[[-448.1,-270],[-430,-270],[-407,-268],[-383,-268],[-352,-268]]}
];
export function roadWidth(r){
  return r.id&&links.some(l=>l.id===r.id)?r.w:
    ['primary','secondary','tertiary','unclassified','residential'].includes(r.kind)?Math.max(9.6,(r.w||9.2)*1.08):Math.max(5.2,r.w||5.2);
}
export function promenadeLoop(a,b){
  const lane=id=>walks.find(w=>w.id===id).z;
  return [[a,lane('century')],[b,lane('century')],[b,lane('century_north')],[a,lane('century_north')]];
}
// 旧数据的无名道路在西北角折回，与隆基路西段重复。只替换匹配的段。
export function alignAxisRoads(roads) {
  const starts = (p,x,z) => p?.[0]===x && p[1]===z;
  // 仅撤下已确认由另一条同宽折线完整覆盖的旧段。保留公权路西端支线。
  const segment=(r,x,z,u,v)=>r.kind==='service'&&r.w===5.5&&
    starts(r.pts?.[0],x,z)&&starts(r.pts?.at(-1),u,v);
  const law=roads.some(r=>r.name==='公权路'&&segment(r,486,-781.5,123.6,-811.9)&&
    r.pts.some(p=>starts(p,223.4,-784.3)));
  const gym=roads.some(r=>r.name==='霁光路'&&segment(r,890.5,-541.3,637.5,-543.1));
  return roads.filter(r=>!(law&&r.name==='公权路'&&segment(r,223.4,-784.3,486,-781.5))&&
    !(gym&&!r.name&&segment(r,638.2,-543.1,890.5,-541.3))).map(r=>{
    const p=r.pts;
    if (!p?.length) return r;
    if (starts(p[0],204.5,31.2) && starts(p.at(-1),175.2,-199.4))
      return {...r,gateExit:true,w:7,pts:[...p.slice(0,3),[174,-103],[174,-195],p.at(-1)]};
    if (starts(p[0],175.2,-199.4) && starts(p.at(-1),-239.6,-314.4))
      return {...r,gateExit:true,w:9.4,pts:p.slice(0,-2)};
    if (r.name==='隆基路' && starts(p[0],-239.6,-314.4) && starts(p.at(-1),139.8,-311.2))
      return {...r,w:8.8,pts:northRoad.slice(0,3)};
    if (r.name==='隆基路' && starts(p[0],139.8,-311.2)) return {...r,w:8.8};
    if (starts(p[0],248.1,-20.5) && starts(p.at(-1),246.1,-308.7))
      return {...r,gateExit:true,w:8.6,pts:[...p.slice(0,3),[208,-103],[208,-195],[209.5,-200],...p.slice(4)]};
    if (r.name==='际銮路'&&starts(p[0],246.1,-308.7))
      return {...r,pts:[p[0],[254,-314.5],[261,-323],p[1],[281,-340],[294,-347],...p.slice(2)]};
    return r;
  }).concat(links.filter(l=>!roads.some(r=>r.id===l.id)));
}
function path(id,x1,z1,x2,z2,width,level,kind='stone') {
  const dx=x2-x1,dz=z2-z1,length=Math.hypot(dx,dz);
  return {id,x1,z1,x2,z2,width,level,kind,length,x:(x1+x2)/2,z:(z1+z2)/2,
    angle:Math.atan2(dx,dz),rx:(Math.abs(dx)+width*Math.abs(dz)/length)/2,
    rz:(Math.abs(dz)+width*Math.abs(dx)/length)/2};
}
// 04:55 校训墙东端转向际銮路北侧。按卫星图和既有车道推算，止于本轮核对范围。
export const bendPoints=[[205,-317.7],[215,-318.2],[225,-319.8],[233,-320.7],[239,-321.7],
  [243,-322.9],[247,-324.8],[251,-327.45],[255,-331.1],[259,-335.8],[264,-341.5],
  [270,-347.2],[278,-353.5],[289,-358.7],[301,-363.4],[307,-365.5]];
export const walks = [
  path('causeway',191,-216,191,-102,52,0.195,'bridge'),
  path('arrival',191,-232,191,-215,19,0.20),
  path('century',8,-258,134.8,-258,9.6,0.205),
  path('century_north',8,-278,134.8,-278,9.6,0.205),
  path('library_axis',-109,-264,-22,-264,11,0.26),
  path('cross',14,-301,14,-234,7,0.20),
  path('east_cross',131,-305,131,-234,6,0.20),
  path('wall_link',150,-318.2,150,-256,5,0.18,'crossing'),
  path('library_link',-103,-321.6,-103,-296,6,0.19,'crossing'),
  path('south_walk',-106,-303,132,-298.5,4.2,0.21),
  path('red_west',-193,-322.55,-58,-323,4,0.175,'red'),
  path('red_path',-58,-323,139.8,-319.2,4,0.175,'red'),
  path('red_wall',139.8,-319.2,...bendPoints[0],4,0.175,'red'),
  ...bendPoints.slice(1).map((end,i)=>path('bend_'+i,...bendPoints[i],...end,4,.175,'bend')),
];
// 红道中心到过街口石板的衔接。接缝留在红面下，避免浅色铺装盖住跑道。
export function redEdge(x){
  const red=walks.find(w=>w.kind==='red'&&w.x1<=x&&x<=w.x2);
  return red.z1+(red.z2-red.z1)*(x-red.x1)/(red.x2-red.x1)+red.width/2;
}
// 使用铺装的折线与过街口，避免粗步长寻路从两侧跳过车道中心。
const crossings=walks.filter(w=>w.kind==='crossing');
export function roadCentre(x){
  const i=x<northRoad[1][0]?0:x<northRoad[2][0]?1:2;
  const [ax,az]=northRoad[i],[bx,bz]=northRoad[i+1];
  return az+(bz-az)*(x-ax)/(bx-ax);
}
export function legalCrossing(a,b){
  if(Math.min(a[0],b[0])>165||Math.max(a[0],b[0])< -117||
     Math.min(a[1],b[1])> -309||Math.max(a[1],b[1])< -316)return true;
  const da=a[1]-roadCentre(a[0]),db=b[1]-roadCentre(b[0]);
  if((da<0)===(db<0))return true;
  const x=a[0]+da/(da-db)*(b[0]-a[0]);
  return x< -117||x>165||crossings.some(w=>Math.abs(x-w.x)<=w.width/2-.3);
}
export function onWalk(x,z,padding=0) {
  return walks.some(w=>{
    const dx=x-w.x,dz=z-w.z;
    if(Math.abs(dx)>w.rx+padding*1.42 || Math.abs(dz)>w.rz+padding*1.42) return false;
    const s=Math.sin(w.angle),c=Math.cos(w.angle);
    return Math.abs(dx*c-dz*s)<=w.width/2+padding && Math.abs(dx*s+dz*c)<=w.length/2+padding;
  });
}
export function mapArrival(x,z,landmarks,yaw) {
  let distance=33, arrival={x,z,yaw};
  for (const lm of landmarks) {
    const d=Math.hypot(lm.x-x,lm.z-z);
    if(lm.spawn && d<distance) { arrival=lm.spawn; distance=d; }
  }
  return arrival;
}

// 04:46 湖岸有开口，04:52 墙前是铺装和草地。树距按卫星图估算。
export const northVerge = Array.from({length:32},(_,i)=>{
  const x=-96+i*7.3+Math.sin(i*1.73);
  return {x,z:roadCentre(x)-12.8+.64*Math.sin(i*1.7)};
}).filter(({x,z})=>(x< -12||x>21)&&!onWalk(x,z,1.6));

// 04:46 近水侧保留低处的视线，树丛向两端加深。避让实际水面与道路。
export function shoreGrove(terrain){
  const grove=[];
  for(let row=0;row<3;row++)for(let i=0;i<26;i++){
    const x=-91+8.7*i+3.6*Math.sin(i*1.61+row*3);
    const z=roadCentre(x)-22-9.8*row+2.8*Math.cos(i*2.2+row);
    if(x> -18&&x<24||terrain.street.height(x,z,-Infinity)>-Infinity)continue;
    const y=terrain.getHeight(x,z);
    if(y<.8||Math.abs(terrain.getHeight(x,z+2)-y)>.6)continue;
    grove.push({x,z,y,scale:.98+.26*Math.cos(i*1.31+row),rot:i*1.6+row});
  }
  return grove;
}

// 行道树在车道南侧和广场步道之间。标线、道路宽度与树距仍需地面复核。
export const plazaTrees=Array.from({length:32},(_,i)=>{
  const x=-94+i*7.1+.62*Math.sin(i*2.5);
  return {x,z:roadCentre(x)+7.4+.24*Math.sin(i*1.8)};
}).filter(({x,z})=>!onWalk(x,z,1.2));

export function libraryWaypoints(start,goal){
  // 入口位于图书馆前广场步道西端，允许玩家和课表 NPC 的落脚距离不同。
  const entry=walks.find(w=>w.id==='library_axis');
  if(Math.hypot(start[0]+116.35,start[1]+264)<18&&Math.hypot(goal[0]-197.5,goal[1]+318)<3)
    return libraryWaypoints(goal,[-116.35,-264]).reverse();
  if(Math.hypot(goal[0]-entry.x1+7.3,goal[1]-entry.z1)>1)return [];
  const [x,z]=start;
  if(x> -98&&x<219&&Math.abs(z-roadCentre(x)+8)<3.2){
    const red=walks.filter(w=>w.kind==='red').map(w=>[w.x1,w.z1])
      .filter(([u])=>u<x-1&&u> -103).reverse();
    const link=crossings.find(w=>w.id==='library_link');
    return [...red,[link.x,link.z1],[link.x,link.z2]];
  }
  if(Math.abs(x-191)<11&&z>=-198&&z<=-60)
    return [[191,-202],[150,-228],[150,-258],[131,-258],[8,-258],[court.x,-264]];
  return [];
}

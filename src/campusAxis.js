// ref/sat-z18.jpg (x0=215382, y0=109263), 航拍 04:46–05:02。
// 米制近似值。北侧慢行道、双排步行通道与机动车道分开。
export const wallAnchor = {x:190,z:-342};
export const court = {x:-22,z:-268};
export const beds = [-288,-268,-248].flatMap(z =>
  [28,47,66,85,104,123].map(x => ({x,z})));
// 树心落在既有花坛内，沿两条步行带分布。
export const axisBedTrees = beds.filter(({x,z}) => x === 28 || x === 66 || x === 104 ? z !== -268 : x === 47 && z === -268);
export const northRoad = [[-239.6,-314.4],[-58,-315],[139.8,-311.2],[246.1,-308.7]];
// 旧数据的无名道路在西北角折回，与隆基路西段重复。只替换匹配的段。
export function alignAxisRoads(roads) {
  const starts = (p,x,z) => p?.[0]===x && p[1]===z;
  return roads.map(r=>{
    const p=r.pts;
    if (!p?.length) return r;
    if (starts(p[0],204.5,31.2) && starts(p.at(-1),175.2,-199.4))
      return {...r,w:7,pts:[...p.slice(0,3),[174,-103],[174,-190],p.at(-1)]};
    if (starts(p[0],175.2,-199.4) && starts(p.at(-1),-239.6,-314.4))
      return {...r,w:9.4,pts:p.slice(0,-2)};
    if (r.name==='隆基路' && starts(p[0],-239.6,-314.4) && starts(p.at(-1),139.8,-311.2))
      return {...r,w:8.8,pts:northRoad.slice(0,3)};
    if (r.name==='隆基路' && starts(p[0],139.8,-311.2)) return {...r,w:8.8};
    if (starts(p[0],248.1,-20.5) && starts(p.at(-1),246.1,-308.7))
      return {...r,w:8.6,pts:[...p.slice(0,3),[208,-103],[208,-190],...p.slice(3)]};
    return r;
  });
}
function path(id,x1,z1,x2,z2,width,level,kind='stone') {
  const dx=x2-x1,dz=z2-z1,length=Math.hypot(dx,dz);
  return {id,x1,z1,x2,z2,width,level,kind,length,x:(x1+x2)/2,z:(z1+z2)/2,
    angle:Math.atan2(dx,dz),rx:(Math.abs(dx)+width*Math.abs(dz)/length)/2,
    rz:(Math.abs(dz)+width*Math.abs(dx)/length)/2};
}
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
  path('red_wall',139.8,-319.2,239,-316.86,4,0.175,'red'),
];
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

// 04:46–04:52 红道湖侧的连续树列。间距按画面估算，路口不栽树。
export const northVerge = Array.from({length:37},(_,i)=>{
  const x=-95+7.4*i;
  return {x,z:-327.35+.019*Math.max(0,x+58)+.42*Math.sin(i*1.7)};
}).filter(({x,z})=>!onWalk(x,z,1.8)&&Math.abs(x-150)>6);

// 分隔带仅宽约 1.6 米。树心距路缘约 0.8 米，路口留视距。
export const medianTrees=Array.from({length:25},(_,i)=>{
  const x=-92+i*10.4;
  return {x,z:roadCentre(x)-5.2};
}).filter(({x,z})=>Math.abs(x-150)>9&&Math.abs(x-139)>5&&!onWalk(x,z,.48));

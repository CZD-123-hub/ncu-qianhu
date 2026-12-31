// 路点依现有场景的铺装和碰撞实测，非现场测绘。起点范围限于两端广场。
export const avenueTrees=Array.from({length:22},(_,index)=>{
  const i=Math.floor(index/2),dir=index%2?1:-1;
  return {x:1043+dir*(5.3+.32*Math.sin(i)),z:-602-i*8.7+dir*.65,
    scale:.82+.09*Math.cos(i*dir+dir),rot:i*1.41+dir};
});
export const dormTrees=[[34,-11],[34,-2],[34,8],[-26,15],[-19,15],[26,9]];
export const gymExit = [1055, -480];
export const dormLink = [-486, -188];
const dining = [[-518,-154],[-486,-154],dormLink,[-486,-216],[-455,-221],[-455,-253.8]];
export const sports = [[1036,-480],gymExit,[1070,-480],[1084,-510],[1084,-593],[1043,-593],[1043,-700],[1044,-733]];
export function districtWaypoints([x,z],[u,v]){
  const near=(a,b)=>Math.hypot(a-u,b-v)<2;
  if(x>=-550&&x<=-520&&z>=-162&&z<=-124&&near(-459.6,-253.8))return dining;
  if(x>=-461&&x<=-431&&z>=-263&&z<=-244&&near(-535.15,-161))return dining.slice().reverse();
  if(x>=985&&x<=1015&&z>=-512&&z<=-450&&near(1044,-762))return sports;
  if(x>=1030&&x<=1055&&z>=-778&&z<=-750&&near(998,-509))return sports.slice().reverse();
  if(x>=337.8&&x<363&&Math.abs(z+1218)<1.5&&near(374.5,-1214))return [[373.8,-1218]];
  if(near(998,-509)&&x>=1030&&x<1056&&z>=-750&&z< -593)
    return sports.slice(0,6).reverse();
  if(near(1044,-762)&&x>=1029&&x<=1090&&z>=-700&&z< -509)
    return sports.slice(z> -593?4:5).filter(([,v])=>v<=z);
  return [];
}

export const connectors=[
  [[1056,-480],...sports.slice(2,6)],
  [[1043,-701],sports[7],[1044,-742]],
  [[-486,-200],[-486,-216]]
];

// sat-z18 的广场、桥轴与过街线。宽度、结构高度为估算，非现场测量。
const approach=[-605,1106],island=[-712,1162];
export const crossing=[[-481.8,723],[-492,768]];
export const districtLinks=[
  {pts:[[-486.7,714],crossing[0],crossing[1],[-477,769]],width:4.6},
  {pts:[[-565,896.8],[-574,938],[-581,972],[-581,1002],approach],width:4},
  {pts:[approach,island],width:5},
  {pts:[[607,-1308],[607,-1265]],width:3.6},
  {pts:[[-554,1009],[-508,1020],[-472,1029]],width:8},
  {pts:[[-566,1027],[-546,1060],[-526,1094]],width:3.4},
];

// 按实景入口特征接到现有路网，线位及宽度为估算。铺装和植被退让共用。
export const facultyWalks=[
  {pts:[[500,-917.5],[511,-917.5]],width:21},
  {pts:[[511,-918],[542.3,-917.1]],width:10},
  {pts:[[509,-925],[533,-925],[542.3,-917.1]],width:3.6},
  {pts:[[-295,-632],[-226,-632]],width:9},
  {pts:[[-240,-662],[-240,-602],[-231,-592],[-227,-572]],width:11},
  {pts:[[-305,-595],[-235,-595]],width:10},
  {pts:[[-335.5,-606],[-335.5,-584],[-278,-584]],width:4},
  {pts:[[-455,-618.8],[-403,-618.8],[-403,-646.8]],width:4},
  {pts:[[-398,-646.8],[-398,-621]],width:6},
  {pts:[[-414,-639],[-392,-639]],width:10},
  {pts:[[-395,-632],[-378,-632]],width:5},
];
// 主教原点 (300,-990)，两端接入现状道路中心线，院内通行段为推定。
export const huiyuanLinks=[
  [[254,-978],[207,-978],[196,-974],[186.5,-955.6]],
  [[346,-978],[349,-978],[352,-981],[352,-993],[360,-1006],[362,-1014],[384,-1015],[389,-1021],[389,-1048],[384,-1054],[348,-1063],[339.5,-1070],[339.5,-1086.5]]
];
export function onConnector(x,z,clearance=3.25){
  if(x>170&&x<405&&z< -940&&z> -1100&&huiyuanLinks.some(pts=>nearLine(pts,x,z,5+clearance)))return true;
  if(((x>480&&x<545&&z>-946&&z< -890)||(x> -475&&x< -219&&z> -675&&z< -550))
      &&facultyWalks.some(({pts,width})=>nearLine(pts,x,z,width/2+clearance)))return true;
  if((x< -445&&x> -750&&z>675&&z<1200)||(Math.abs(x-607)<32&&Math.abs(z+1282)<36)){
    if(Math.abs(x+501)<29&&Math.abs(z-697)<10)return true;
    if(Math.hypot(x+605,z-1106)<17)return true;
    if(districtLinks.some(({pts})=>nearLine(pts,x,z,clearance+1)))return true;
  }
  if(x<1039&&x> -480 || z> -192 || z< -741)return false;
  return connectors.some(line=>nearLine(line,x,z,clearance));
}
function nearLine(line,x,z,clearance){
  return line.slice(1).some(([u,v],i)=>{
    const [a,b]=line[i],dx=u-a,dz=v-b;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    return (x-a-t*dx)**2+(z-b-t*dz)**2<clearance**2;
  });
}

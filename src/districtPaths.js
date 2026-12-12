// 路点依现有场景的铺装和碰撞实测，非现场测绘。起点范围限于两端广场。
export const gymExit = [1055, -480];
export const dormLink = [-486, -188];
const dining = [[-518,-154],[-486,-154],dormLink,[-486,-211],[-455,-221],[-455,-253.8]];
const sports = [[1036,-480],gymExit,[1070,-480],[1084,-510],[1084,-593],[1044,-733]];
export function districtWaypoints([x,z],[u,v]){
  const near=(a,b)=>Math.hypot(a-u,b-v)<2;
  if(x>=-550&&x<=-520&&z>=-162&&z<=-124&&near(-459.6,-253.8))return dining;
  if(x>=-461&&x<=-431&&z>=-263&&z<=-244&&near(-535.15,-161))return dining.slice().reverse();
  if(x>=985&&x<=1015&&z>=-510&&z<=-450&&near(1044,-762))return sports;
  if(x>=1030&&x<=1055&&z>=-778&&z<=-750&&near(998,-509))return sports.slice().reverse();
  if(x>=337.8&&x<363&&Math.abs(z+1218)<1.5&&near(374.5,-1214))return [[373.8,-1218]];
  return [];
}

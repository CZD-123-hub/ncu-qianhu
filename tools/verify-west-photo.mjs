import assert from 'node:assert/strict';
import {westWindows,buildTowerReturn} from '../src/libraryFacade.js';

// 04:42 原始 960×544 帧。把西墙当作同一平面，只拟合四角，不用窗户调整投影。
// 正规化坐标 (0,0) 为观者左上，(1,1) 为右下。不能据此推算高度和镜头内参。
const corners=[[396,132],[546,100],[557,318],[391,320]];
function homography([[a,b],[c,d],[e,f],[g,h]]){
  const det=(c-e)*(h-f)-(g-e)*(d-f);
  const x=a-c+e-g,y=b-d+f-h;
  const r=(x*(h-f)-y*(g-e))/det,s=((c-e)*y-(d-f)*x)/det;
  return (u,v)=>[(a+(c*(1+r)-a)*u+(g*(1+s)-a)*v)/(1+r*u+s*v),
    (b+(d*(1+r)-b)*u+(h*(1+s)-b)*v)/(1+r*u+s*v)];
}
const project=homography(corners);
for(const [i,[u,v]] of [[0,0],[1,0],[1,1],[0,1]].entries()){
  const [x,y]=project(u,v);
  assert(Math.hypot(x-corners[i][0],y-corners[i][1])<1e-6);
}
const blocks=[];
buildTowerReturn((...args)=>blocks.push(args),'stone','metal','glass');
const [,cx,cy,,width,height]=blocks.find(b=>b[0]==='stone'&&b[4]>40);
const map=(x,y)=>project(.5+(cx-x)/width,.5+(cy-y)/height);
// 上下边缘窗心用于定标。另取中间各排上未参加定标的点复查。
const checks=[[0,418.5,145.5],[1,454.5,138.5],[4,506,129],[21,453,182],[27,512,174.5],[83,414,296],[87,509.5,294]];
const holdout=[[10,418,166.5],[24,484,178],[36,418,212],[39,474.5,203.5],[47,474.5,215.5],[70,469.5,258],[76,489.5,269]];
const windows=westWindows();
const baseline=[];
for(let row=0;row<14;row++){
  const y=65.8-row*3.35,n=row>=4&&row<10?7:4;
  baseline.push([14.15,y]);
  for(let i=0;i<n;i++)baseline.push([6.65-(i+.5)*16.8/n,y]);
}
function rmse(w,points,projection=map){
  const sum=points.reduce((s,[i,x,y])=>{
    const [u,v]=projection(...w[i]);
    return s+(x-u)**2+(y-v)**2;
  },0);
  return Math.sqrt(sum/points.length);
}
for(const points of [checks,holdout]){
  const before=rmse(baseline,points),after=rmse(windows,points);
  console.log(points===checks?'校准窗心':'复核窗心',{before,after});
  assert(after<before&&after<3);
}
// 04:43 转角帧，独立标记西立面四角及窗心，不回调几何或沿用上一帧相机。
const oblique=homography([[422,46],[548,131],[557,315],[410,317]]);
const angledPoints=[[0,452,86],[1,491,111],[4,530,135],[10,451,115],
  [20,450,145],[36,449,176],[68,447,239],[83,449,285],[87,537,292]];
const obliqueError=rmse(windows,angledPoints,(x,y)=>oblique(.5+(cx-x)/width,.5+(cy-y)/height));
console.log('04:43 转角复核',obliqueError);
assert(obliqueError<10);

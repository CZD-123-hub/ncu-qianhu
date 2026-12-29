// Relative proportions estimated at the red/white junction, not survey heights.
// xgc.ncu.edu.cn/images/2020-09/1192fba8f2eb4898aa40563874e81191.jpg
export const whiteTop = 15.85 + 0.44;
export const redTop = whiteTop * 0.86;
export const whiteBaysLeft = 2;
// 航拍 00:16、05:14 和 sat-z18：白翼短，红廊双排。尺寸为比例估计。
export const gateRadius = 82;
// z18 门洞与桥面共轴。局部 -Z 向校内，门外广场中心为原点。
export const gateAnchor = {x:191,z:-20};
export const gateWorld = (x,z) => [gateAnchor.x+x,gateAnchor.z+z];
// 00:08、05:17–19 的相对分布。沿用旧半环半径，局部坐标单位为米，非测量值。
export const forecourt={z:5,inner:11,outer:23,steps:32};
export const islandShrubs=[
  [-81,14,.78],[-72,20,.91],[-57,15.1,1.14],[-42,18.8,.88],[-29,14.3,1.02],
  [26,18.6,.95],[38,14.7,1.16],[54,20,.83],[64,15.3,1.02],[80,18.8,.86],
].map(([deg,r,size])=>{
  const angle=deg*Math.PI/180;
  const {x,z}=gatePoint(angle,r);
  return {x,z:z+forecourt.z,angle,size};
});
export const guardZ = -176;
export const redDepth = 5.8;
export const wingBays = side => side < 0 ? 17 : 3;
export function gatePoint(angle, radius = gateRadius) {
  return {x: radius * Math.sin(angle), z: -radius * Math.cos(angle)};
}
export function gateAngle(side, index) {
  const start = Math.asin(17 / gateRadius);
  return side * (start + index * (Math.PI * 0.48 - start) / 12);
}
export const palmBeds = Array.from({length: 10}, (_, i) => {
  const angle = gateAngle(-1, 3 + i * 1.42);
  return { ...gatePoint(angle, 72), angle, w: 8.6, d: 4.4 };
});
export const isRedBay = (side, index) => side < 0 && index >= whiteBaysLeft;

// Straight inscription panel, with only the two unlettered ends tapering.
// Compare ref/wiki_2.jpg and img1.qunarzz.com/travel/d1/1804/9d/7621189469db61b5.jpg
export const panelHalf = 13.6;
export const panelTop = 3.98;
export const wallProfile = [[-28,0.36],[-panelHalf,panelTop],[panelHalf,panelTop],[26.6,0.34]];
export function wallCrestAt(x) {
  for(let i=1;i<wallProfile.length;i++){
    const [a,h]=wallProfile[i-1], [b,k]=wallProfile[i];
    if(x<=b) return h+(k-h)*Math.max(0,(x-a)/(b-a));
  }
  return wallProfile.at(-1)[1];
}
export const letters = [-11.95,-9.15,-6.35,-3.55,3.55,6.35,9.15,11.95].map((x,i)=>({
  x, y:2.62, sz:1.65, col:i%4, row:Math.floor(i/4)
}));

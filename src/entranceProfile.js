// Relative proportions estimated at the red/white junction, not survey heights.
// xgc.ncu.edu.cn/images/2020-09/1192fba8f2eb4898aa40563874e81191.jpg
export const whiteTop = 15.85 + 0.44;
export const redTop = whiteTop * 0.86;
export const whiteBaysLeft = 2;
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

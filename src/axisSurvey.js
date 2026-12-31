import {court,wallAnchor,onWalk,bendPoints} from './campusAxis.js';

// 视频秒数对应对照镜头。286、292、296 沿用旧机位，新增点以可见地物估算，不作航测坐标。
export const axisViews=[
  [286,[-94,37,-318,75,0,-302]],
  [289,[14,30,-313,93,0,-275]],
  [292,[91,32,-307,192,0,-287]],
  [296,[153,16,-315,195,1,-333]],
  [298,[212,12,-322,187,2,-342]],
  [300,[233,20,-309,88,0,-302]],
  [302,[218,16,-291,183,9,-270]],
];

// 04:46 北半环内侧绿篱，南面及东西向直行口保持开放。角度沿切线。
export const courtArc=Array.from({length:19},(_,i)=>{
  // 北通道在 z=-278 处转向馆门。弧心取该通道延长线，开口向南。
  const a=(i-9)*.14,r=10.4;
  return {x:court.x+r*Math.sin(a),z:court.z-10-r*Math.cos(a),
    w:2*r*Math.tan(.07)+.04,d:2.48,angle:-a};
});

// 04:55–04:58 校训墙上方连续林冠。避让积水、道路、过街口及陡坡。
export function wallGrove(terrain){
  const trees=[];
  for(let i=0;i<34;i++){
    const x=wallAnchor.x-41+i*2.49+.55*Math.cos(i*2.7);
    const z=wallAnchor.z-6.7-5.4*(i%2)+Math.sin(i*2.4);
    const y=terrain.getHeight(x,z);
    if(y<.8||onWalk(x,z,1)||terrain.street.height(x,z,-Infinity)>-Infinity||
       Math.abs(terrain.getHeight(x,z+1)-y)>.6)continue;
    trees.push({x,y,z,scale:(i%2?1.61:1.03)+.23*Math.sin(i*2.2)+.14*Math.cos(i*.63),rot:i*1.73,noPit:true});
  }
  return trees;
}

export function bendGrove(terrain){
  const trees=[];
  // 04:56 红道外侧林带过渡，树干避开转弯处，和地标共用碰撞点。
  for(let i=3;i<bendPoints.length-1;i++){
    const [x,z]=bendPoints[i], [u,v]=bendPoints[i+1];
    const d=Math.hypot(u-x,v-z);
    for(let row=0;row<2;row++){
      const offset=6.7+row*5.8+1.4*Math.sin(i*4.12);
      const a=x+(v-z)/d*offset+row*2.6,b=z-(u-x)/d*offset;
      const y=terrain.getHeight(a,b);
      if(y<.8||onWalk(a,b,1.4)||Number.isFinite(terrain.street.height(a,b,-Infinity))||
        Math.abs(terrain.getHeight(a,b+1)-y)>.48||
        trees.some(t=>Math.hypot(t.x-a,t.z-b)<4.6))continue;
      trees.push({x:a,y,z:b,scale:.85+row*.36+.15*Math.sin(i*5),rot:i*2.31+row,noPit:true});
    }
  }
  return trees;
}

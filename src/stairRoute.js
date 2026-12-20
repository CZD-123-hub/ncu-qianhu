// 四跑楼梯各宽 2.5 米，分隔墙在 |z|=3.2 结束，平台外沿在 5.55。
// 两个方向各自靠右，走到平台后才横移。每段等距细分，便于途中折返和离屏恢复。
export function stairRoute(from,down,split=false){
  const lane=down?-.5:.5;
  // 队列跨越整段楼梯时，进出两股人流沿各自扶手一侧直行至平台。
  const points=[[-3.75+(split?lane:0),4.65]];
  for(let i=0;i<4;i++){
    const dir=i%2?1:-1,x=-3.75+i*2.5-dir*lane;
    points.push([x,i===0?3.78:-dir*(4.46-dir*lane)],
                [x,i===3?3.78:dir*(4.46+dir*lane)]);
  }
  points.push([3.75-(split?lane:0),4.65]);
  if(down)points.reverse();
  const path=[];
  let best=Infinity,start=0;
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[a,b]=points[i];
    const count=Math.ceil(Math.hypot(a-x,b-z)/.22);
    for(let j=0;j<count;j++){
      const u=x+(a-x)*j/count,v=z+(b-z)*j/count;
      const d=(from.x-u)**2+(from.z-v)**2;
      if(d<best){best=d;start=path.length;}
      path.push([u,v]);
    }
  }
  path.push(points.at(-1));
  return path.slice(start);
}

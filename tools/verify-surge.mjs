import assert from 'node:assert/strict';
import * as THREE from 'three';
import {CharacterSystem} from '../src/characters.js';
function walker(x,z,dx,dz){
  const root=new THREE.Group();
  return {inst:{root,model:root,bones:{},mixer:{time:0},express(){},setState(){},advance(){}},
    pts:[[x,z],[x+dx*90,z+dz*90]],lens:[90,90],total:180,
    dist:0,speed:1.35,zone:'plaza',priority:0,behavior:'walk',
    wx:x,wz:z,avoidX:0,avoidZ:0,groundY:()=>0};
}


for(const count of [100,150,200,300,500])for(const reverse of [false,true])for(const rain of [false,true]){
  const dt=.05;
  const c=Object.create(CharacterSystem.prototype),list=c.pedestrians=[];
  // 四列同时到达，按每人 1.55 米沿四条来路排队。
  let min=Infinity,maxWait=0,done=0,time=0;
  const arrivals=[];
  for(let t=0;t<(count>=300?count*1.1+30:220);t+=dt){
    // 300 或 500 人沿 74 米接近段持续补入，确保所有人都在模拟半径内。
    while(arrivals.length<count&&(count<300||t>=Math.floor(arrivals.length/4)*2.5)){
      const [u,v]=[[1,0],[-1,0],[0,1],[0,-1]][arrivals.length%4];
      // 路段须能容纳未放行的所有人，队尾不能与入口的新人重叠。
      const start=count>=300?74:4+1.55*Math.floor(arrivals.length/4);
      const p=walker(-u*start,-v*start,u,v);
      p.start=start;
      p.stopped=0;if(reverse&&count>=300)list.unshift(p);else list.push(p);arrivals.push(p);
    }
    if(!t&&reverse&&count!==300)list.reverse();
    c.update(dt,{x:8,z:8},false,8,rain?'rain':'clear');
    // 远端离开测试段，避免折返重新加入队列。
    for(let j=list.length-1;j>=0;j--)if(list[j].dist>list[j].start+10)list.splice(j,1);
    done=arrivals.length-list.length;
    for(const [i,p] of list.entries()){
      if(p.dist>p.start+3){done++;continue}
      p.stopped=p.pace<.1?p.stopped+dt:0;
      maxWait=Math.max(maxWait,p.stopped);
      for(let j=0;j<i;j++)min=Math.min(min,Math.hypot(p.wx-list[j].wx,p.wz-list[j].wz));
    }
    time=t;
    if(done===count)break;
  }

  assert.equal(done,count);
  assert(min>(rain?.86:.70)&&maxWait<9);
  console.log(count,reverse,rain,done,min.toFixed(2),maxWait.toFixed(2),time.toFixed(2));
}

import {search} from './walkGuide.js';

// 同一对建筑只做一次路网搜索。按折线弧长推进，离屏也不会跨湖走直线。
// 中途改目的地保留当前行程至下一门口，避免从未到达的楼瞬移出发。
export function travelLedger(physics,stops,students){
  const paths=new Map(),pending=[];
  function request(from,to){
    const key=from+'>'+to;
    if(!paths.has(key)){
      const [x,z]=stops.get(from);
      const trip={from,to,task:search(physics,stops.get(to),{x,z},3.5)};
      paths.set(key,trip);pending.push(trip);
    }
    return paths.get(key);
  }
  function pump(){
    if(!pending.length)return;
    const trip=pending.shift(),next=trip.task.next();
    if(!next.done){pending.push(trip);return;}
    if(!next.value?.length){
      if(!trip.retry){
        const [x,z]=stops.get(trip.from);
        trip.retry=true;trip.task=search(physics,stops.get(trip.to),{x,z},1.5);
        pending.push(trip);
      }else{trip.failed=true;trip.delay=12;trip.task=null;}
      return;
    }
    const points=trip.points=next.value;
    trip.task=null;
    let length=0;
    trip.ends=points.map(([x,z],i)=>i?length+=Math.hypot(x-points[i-1][0],z-points[i-1][1]):0);
    trip.length=length;
  }
  function update(dt){
    for(const route of paths.values())if(route.failed&&(route.delay-=dt)<=0){
      const [x,z]=stops.get(route.from);
      route.failed=false;route.retry=false;route.task=search(physics,stops.get(route.to),{x,z},3.5);pending.push(route);
    }
    pump();
    for(const p of students){
      if(p.embodied||!stops.has(p.destination))continue;
      p.lastStop??='dorm';
      const start=stops.get(p.lastStop);
      p.location??={x:start[0],z:start[1]};
      p.remaining??=0;
      if(!p.trip&&p.destination!==p.lastStop){
        p.trip=request(p.lastStop,p.destination);p.distance=0;p.segment=1;
      }
      const route=p.trip;
      if(!route){p.activeStop=p.lastStop;continue;}
      if(!route.points){
        p.activeStop=p.lastStop;
        if(route.failed&&p.destination!==route.to)p.trip=null;
        continue;
      }
      p.activeStop=null;
      p.distance=Math.min(route.length,p.distance+dt*1.42*p.pace);
      p.remaining=route.length-p.distance;
      if(p.remaining===0){
        p.activeStop=p.lastStop=route.to;
        [p.location.x,p.location.z]=stops.get(route.to);
        p.trip=null;continue;
      }
      while(route.ends[p.segment]<=p.distance)p.segment++;
      const j=p.segment,[x,z]=route.points[j-1],[u,v]=route.points[j];
      const t=(p.distance-route.ends[j-1])/(route.ends[j]-route.ends[j-1]);
      p.location.x=x+(u-x)*t;p.location.z=z+(v-z)*t;
    }
  }
  return {update,paths};
}

import {MathUtils} from 'three';

// 模拟课表，单位为分钟。到教学楼与正式上课分开，课间不指挥整批人换楼。
const lessons=[480,535,600,655,840,895,960,1015,1140,1195];
export function inLesson(hour){
  const minute=Math.floor(hour*60+1e-7);
  return lessons.some(start=>minute>=start&&minute<start+45);
}
export function mealRush(hour){
  return hour>=6.5&&hour<7.6||hour>=11.6&&hour<12.65||hour>=17.5&&hour<18.6;
}

// 同侧两张椅子共享一条横向过道。先找同桌，整桌被占时再选邻桌。
export function dinerSeat(seats,preferred,free){
  const candidates=seats.filter(s=>s.x> -3.5&&s.x< -2&&s.yaw===0);
  candidates.sort((a,b)=>Math.abs(a.z-preferred.z)-Math.abs(b.z-preferred.z)||
    Math.abs(a.x-preferred.x)-Math.abs(b.x-preferred.x));
  return candidates.find(free);
}

// 领路人沿验证过的折线行走。同行者在开阔处并排，拥挤时收进身后。
export function followFriend(p,player,others,paths,dt,rain){
  const lead=p.leader;
  const yaw=lead.inst.root.rotation.y;
  const ux=-Math.sin(yaw),uz=-Math.cos(yaw);
  const span=rain?1.52:1.04;
  const x=lead.wx-uz*span,z=lead.wz+ux*span;
  const near=(u,v,r)=>Math.hypot(x-u,z-v)<r;
  const narrow=(paths&&(!paths.safe(x,z)||!paths.safe(x+ux*1.6,z+uz*1.6)))||near(player.x,player.z,1.42)||
    others.some(q=>q!==lead&&q!==p&&near(q.wx,q.wz,1.14));
  p.singleFile=narrow ? .92:Math.max(0,(p.singleFile||0)-dt);
  p.angle=MathUtils.damp(p.angle??0,p.singleFile?Math.PI/2:0,5,dt);
  const side=span*Math.cos(p.angle),back=.12+span*Math.sin(p.angle);
  let u=lead.wx-uz*side-ux*back,v=lead.wz+ux*side-uz*back;
  if(!p.headingReady)return [u,v];
  const dx=u-p.wx,dz=v-p.wz;
  const step=Math.min(1,dt*1.97/Math.max(.001,Math.hypot(dx,dz)));
  u=p.wx+dx*step;v=p.wz+dz*step;
  // 迎面遇人时只阻止继续接近，保留后退空间。
  const blocked=(x,z)=>Math.hypot(x-u,z-v)<.77&&Math.hypot(x-u,z-v)<Math.hypot(x-p.wx,z-p.wz);
  const obstructed=()=>blocked(player.x,player.z)||others.some(q=>q!==p&&q!==lead&&blocked(q.wx,q.wz))||
    (paths&&!paths.safe(u,v));
  if(obstructed()){
    p.singleFile=.92;
    lead.nextPace=0;
    p.stuck=(p.stuck||0)+dt;
    // 斜向让出同伴身后的通道。候选必须安全、未被占用且缩短到队尾的距离。
    if(p.stuck>.46){
      const tx=lead.wx-ux*span,tz=lead.wz-uz*span;
      for(const side of [1,-1]){
        const dist=Math.hypot(tx-p.wx,tz-p.wz);
        if(dist<.01)break;
        const f=Math.min(1,dt*1.24/dist),a=tx-p.wx,b=tz-p.wz;
        u=p.wx+f*(a*.58-b*side*.8);
        v=p.wz+f*(b*.58+a*side*.8);
        if(!obstructed()&&Math.hypot(u-lead.wx,v-lead.wz)>.79&&Math.hypot(tx-u,tz-v)<dist)return [u,v];
      }
    }
    return [p.wx,p.wz];
  }
  p.stuck=0;
  const gap=Math.hypot(u-lead.wx,v-lead.wz);
  if(gap>span+.38)lead.nextPace=Math.min(lead.nextPace,.38);
  if(gap<.76&&gap>.001){
    u=lead.wx+(u-lead.wx)*.76/gap;
    v=lead.wz+(v-lead.wz)*.76/gap;
    if(obstructed()||Math.hypot(u-p.wx,v-p.wz)>dt*2.6){
      lead.nextPace=0;
      return [p.wx,p.wz];
    }
  }
  return [u,v];
}

// 在骑行方向上估算行人到达车道的时间。车停下后只等身前的人，避免反复起停。
export function crossingAhead(c,ux,uz,walkers){
  const speed=Math.max(.1,c.visualSpeed??c.speed);
  for(const p of walkers){
    const dx=p.wx-c.wx,dz=p.wz-c.wz;
    const ahead=dx*ux+dz*uz;
    if(ahead<.08||ahead>Math.max(c.wait>0?4.4:0,2.3+speed*.86))continue;
    const lateral=dx*uz-dz*ux;
    const vx=p.vx||0,vz=p.vz||0;
    const closing=speed-vx*ux-vz*uz;
    if(closing<=0&&ahead>1.9)continue;
    const forecast=Math.min(1.1,ahead/Math.max(.1,closing));
    const next=lateral+(vx*uz-vz*ux)*forecast;
    if(Math.abs(lateral)<.88||Math.abs(next)<.93||next*lateral<0)return true;
  }
  return false;
}

// 每节课前十二分钟开始到达，下课后八分钟内逐渐散去。
export function classFlow(hour){
  const minute=hour*60;
  let flow=0;
  for(const start of lessons){
    const delta=minute-start;
    const before=MathUtils.smoothstep(delta,-12,-3)*(1-MathUtils.smoothstep(delta,0,5));
    const after=MathUtils.smoothstep(delta,43,46)*(1-MathUtils.smoothstep(delta,46,53));
    flow=Math.max(flow,before,after);
  }
  return flow;
}

// 固定群组与个人时间偏移。只计算分区人数，场景中的代表角色沿各自路线活动。
export class CampusRoster {
  constructor(){
    this.people=Array.from({length:512},(_,i)=>({
      id:'student-'+i,group:i>>3,shift:((i>>3)*17%37)-18+i%8,
      sport:i%3,study:(i*37)%10<6,zone:'residence'
    }));
  }
  census(hour,rain){
    const key=Math.floor(hour*60)*2+Number(rain);
    if(this.key===key)return this.count;
    this.key=key;
    const count=this.count={class:0,residence:0,library:0,track:0,lake:0,plaza:0};
    for(const p of this.people){
      const h=(hour+24+p.shift/60)%24;
      const free=rain||p.study?'library':p.sport===1?'track':p.sport===2?'lake':'plaza';
      const goal=h<6.4||h>22||mealRush(h)||h>12.65&&h<13.6?'residence'
        : (h>=7.6&&h<11.6||h>=13.6&&h<17.5)&&p.group%4!==Math.floor(h/2)%4?
          (inLesson(h)?'class':'plaza'):free;
      p.zone=goal;
      count[goal]++;
    }
    return count;
  }
}

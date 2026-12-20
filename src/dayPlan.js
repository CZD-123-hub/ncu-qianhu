// 课表为模拟参数。离屏按分钟推进，身份、同行组和偏好跨日保留。
export class DayPlan{
  constructor(low){
    this.students=Array.from({length:low?24:60},(_,id)=>({
      id,friend:id^1,dorm:id%4,group:id>>1,shift:((id>>1)*13%41)-20,
      study:id%5!==1,pace:.94+.025*(id%6),zone:'residence',day:0,changes:0
    }));
  }
  update(hour,rain){
    const time=Math.floor(hour*60);
    if(this.time===time&&this.rain===rain)return;
    if(this.time>1320&&time<120)for(const s of this.students)s.day++;
    this.time=time;this.rain=rain;
    for(const s of this.students){
      const m=(time+1440+s.shift)%1440;
      const sport=(s.group+s.day)%2?'lake':'track';
      const free=rain?'library':sport;
      const weekend=s.day%7>=5;
      const afternoon=weekend||(s.group+s.day)%3===0?'library':'class';
      const zone=m<380||m>=1335?'residence':m<413?free:m<461?'residence':
        m<480?'plaza':m<686?(weekend?(s.study?'library':free):'class'):m<708?'plaza':m<818?'residence':
        m<840?'plaza':m<1005?afternoon:m<1055?free:m<1125?'residence':
        m<1280?(s.study?'library':free):'plaza';
      if(zone!==s.zone){s.from=s.zone;s.zone=zone;s.since=time;s.changes++;}
      s.sheltering=rain&&zone==='library'&&!s.study;
      s.activity=zone==='residence'?(m>=413&&m<461||m>=708&&m<756||m>=1055&&m<1125?'meal':'rest'):
        zone==='library'?(s.sheltering?'shelter':'read'):zone==='class'?'lesson':zone==='plaza'?'walk':'exercise';
      // 广场是沿途点，提前向下一站动身。休闲时按室内可达性选择运动馆或阅览室。
      const target=s.activity==='meal'?'canteen':zone==='residence'?'dorm':
        zone==='plaza'?(m<480?(weekend?(s.study||rain?'library':'gym'):'classroom'):m<708?'canteen':m<840?
          (afternoon==='class'?'classroom':'library'):'dorm'):
        zone==='class'?'classroom':zone==='library'?'library':'gym';
      if(s.destination!==target){
        s.departure=s.destination||'dorm';s.destination=target;
        s.departedAt=time;s.leg=(s.leg||0)+1;
      }
    }
  }
}

// 跟随者被挡住时，领队在安全距离内等候，留出转角及迎面交会空间。
export function waitForPartner(p){
  const mate=p.partner;
  if(!mate?.headingReady||!mate.inst.root.visible||p.crossTicket)return 1;
  const gap=Math.hypot(p.wx-mate.wx,p.wz-mate.wz);
  if(!Number.isFinite(gap)||gap>5)return 1;
  return Math.max(0,Math.min(1,(2.48-gap)/.88));
}

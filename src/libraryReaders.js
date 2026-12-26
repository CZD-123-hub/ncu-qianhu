import {MathUtils} from 'three';
import {holdBook} from './motion.js';
import {closedBook,studyDesk} from './study.js';

// 复用当前房间的寻路网格。只保存本层的真实座椅引用，离层后由房间缓存暂停。
export function libraryReaders(room) {
  const lobby=room.activeId==='library';
  const chairs=room.seats.filter(s=>s.study);
  const staticChair={position:{z:0}};
  const obstacles=chairs.map(s=>({x:s.x,z:s.z,chair:s.chair||staticChair}));
  const shelfSlots=lobby ? [[-11.4,-3.7],[-11.4,.1]] : [[-3,-6],[-7,2]];
  const grid=room.map;
  for(const [i,[x,z]] of shelfSlots.entries()){
    // 避开五楼通勤学生使用的可拉出末排，以及大厅中央访客路线。
    const candidates=chairs.filter(s=>!s.carrel&&s.yaw===0&&(lobby?
      Math.abs(s.x+4.18)<.01:
      s.x<5&&s.z<6&&(i?s.z>0:s.z<0)));
    if(!candidates.length)continue;
    const shelf=[x,z+(lobby?.83:.90)];
    const level=Number(room.activeId.slice(7))||1;
    const browse=1.1+((level+3*i)%5)*.32;
    const inst=room._spawnInteriorNpc({x:x+(lobby?2.3:1.1),z:shelf[1]+.36,
      variant:i?'female':'male',topTint:i?'#9e7062':'#728681',bottomTint:'#354454'});
    if(!inst)continue;
    inst.visitor=true;
    const pos=inst.root.position, rot=inst.root.rotation;
    // 书架上的另外两本保留在原位，交还后只切换目标，避免物件随读者瞬移。
    const volumes=(lobby?[0]:[0,.78,-.78]).map(offset=>{
      const volume=closedBook();
      volume.position.set(x+offset,1.31,shelf[1]-.48);
      room.root.add(volume);
      return volume;
    });
    let book=volumes[0];
    const job=inst.borrowing={state:'寻书',returned:0,book,seat:null};
    let path=[],age=0,retry=0,stalled=0,speed=0,last=null;
    const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
    const edge=s=>[s.x-.86,s.z];
    const others=()=>[room.playerPos,...room.interiorNpcs.filter(n=>n.inst!==inst&&n.inst.root.visible).map(n=>n.inst.root.position)].filter(Boolean);
    function transition(next){
      job.state=next;age=retry=stalled=0;path=[];speed=0;
      if(next!=='阅读'&&next!=='起身')inst.setState('Idle',.2);
    }
    function free(){
      if(job.seat?.borrower===inst)delete job.seat.borrower;
      job.seat=null;
    }
    function steer(angle,dt){
      const d=Math.atan2(Math.sin(angle-rot.y),Math.cos(angle-rot.y));
      rot.y+=MathUtils.clamp(d,-4*dt,4*dt);
      return Math.abs(d)<.12;
    }
    function route(goal,people){
      const points=grid.detour(pos,goal,people,obstacles,.77);
      if(!points.length)return [];
      // 保留直角转弯，不从桌角斜穿。
      const bends=points.filter(([x,z],k)=>k===0||k===points.length-1||
        (points[k-1][0]!==points[k+1][0]&&points[k-1][1]!==points[k+1][1]));
      bends.push(goal);
      return bends;
    }
    function findSeat(){
      const people=others();
      const options=candidates.filter(s=>!s.borrower&&!s.reserved&&!people.some(p=>distance(s,p)<.91));
      options.sort((a,b)=>Number(a===last)-Number(b===last)||distance(a,pos)-distance(b,pos));
      for(const s of options){
        const next=route(edge(s),people);
        if(!next.length)continue;
        job.seat=s;s.borrower=inst;transition('去座位');path=next;
        return;
      }
      retry=.73;
    }
    function travel(goal,dt){
      if(!path.length&&retry<=0){path=route(goal,others());retry=.65;}
      while(path.length&&Math.hypot(path[0][0]-pos.x,path[0][1]-pos.z)<.012){
        [pos.x,pos.z]=path.shift();
        if(!path.length)return true;
      }
      const dx=(path[0]?.[0]??pos.x)-pos.x,dz=(path[0]?.[1]??pos.z)-pos.z;
      const blocked=q=>q&&distance(q,pos)<.74&&(q.x-pos.x)*dx+(q.z-pos.z)*dz>0;
      if(!path.length||blocked(room.playerPos)||room.interiorNpcs.some(n=>n.inst!==inst&&n.inst.root.visible&&blocked(n.inst.root.position))){
        stalled+=dt;
        if(stalled>.65){path=[];retry=Math.min(retry,.24);}
        speed=0;inst.setState('Idle',.2);
        return false;
      }
      stalled=0;
      if(!steer(Math.atan2(-dx,-dz),dt)){speed=0;inst.setState('Idle',.2);return false;}
      speed=MathUtils.damp(speed,1.17,8,dt);
      const u=Math.min(1,speed*dt/Math.hypot(dx,dz));
      pos.x+=u*dx;pos.z+=u*dz;
      inst.setState('Walk',.18,speed/1.55);
      return false;
    }
    const smooth=MathUtils.smoothstep;
    function pose(){
      const state=job.state,s=job.seat;
      const down=state==='落座'?age:state==='起身'?2-age:state==='阅读'?2:0;
      if(s&&down>0){
        const sit=smooth(down,.48,1.36);
        pos.x=s.x-.86*(1-smooth(down,0,.96));
        inst.setState(sit>.45?'Sit':'Idle',.28);
        if(inst.footShadow)inst.footShadow.visible=sit<.45;
      }
      if(down>=1.94){
        if(!inst.studyKit?.visible||inst.deskSeat!==s)studyDesk(inst,s,'book');
        book.visible=false;
        return;
      }
      book.visible=true;
      if(inst.studyKit){inst.studyKit.visible=false;inst.propMode=null;}
      let pull=1,weight=1;
      if(state==='寻书'||state==='对架'||state==='查找'||state==='离架'){pull=weight=0;}
      if(state==='取书'||state==='归还'){
        const t=state==='取书'?age:2.3-age;
        weight=smooth(t,.12,.82);pull=smooth(t,.83,1.93);
      }
      const put=smooth(down,1.06,1.94),sit=smooth(down,.48,1.36);
      const d=.31+.009*speed*Math.sin(age*8)+put*(Math.max(.52,(s?.deskEdge??.34)+.14)-.31);
      const y=MathUtils.lerp(1.13-.20*sit+.008*speed*Math.sin(age*10),s?s.top+.019:1.13,put);
      const a=rot.y;
      book.position.set(MathUtils.lerp(shelf[0],pos.x-d*Math.sin(a)+.083*put*Math.cos(a),pull),
        MathUtils.lerp(1.31,y,pull),MathUtils.lerp(shelf[1]-.48,pos.z-d*Math.cos(a)-.083*put*Math.sin(a),pull));
      book.rotation.set(-Math.PI/2*put,pull?a:0,0,'YXZ');
      holdBook(inst,book,weight);
    }
    pose();
    room.interiorAnimators.push(dt=>{
      if(dt<=0)return;
      age+=dt;retry-=dt;
      const s=job.seat;
      switch(job.state){
        case '寻书':case '归途':
          if(travel(shelf,dt))transition(job.state==='寻书'?'对架':'对齐还书');
          break;
        case '对架':case '对齐还书':
          if(steer(0,dt))transition(job.state==='对架'?'查找':'归还');
          break;
        case '查找':
          // 沿书脊扫视，回正之后再伸手。
          steer(.29*Math.sin(2*Math.PI*age/browse),dt);
          if(age>=browse&&steer(0,dt))transition('取书');
          break;
        case '取书':if(age>2.3)transition('选座');break;
        case '选座':if(age>.55&&retry<=0)findSeat();break;
        case '去座位':case '转身':
          if(s.reserved||stalled>3||others().some(p=>distance(p,s)<.78)){
            free();transition('选座');break;
          }
          if(job.state==='去座位'){if(travel(edge(s),dt))transition('转身');}
          else if(steer(0,dt))transition('落座');
          break;
        case '落座':if(age>=2)transition('阅读');break;
        case '阅读':
          if(age>12+((job.returned*7+level+i*3)%9)&&!others().some(p=>Math.hypot(p.x-s.x+.86,p.z-s.z)<.84))transition('起身');
          break;
        case '起身':
          if(age>=2){pos.x=s.x-.86;last=s;free();transition('归途');}
          break;
        case '归还':if(age>=2.3){job.returned++;transition('离架');}break;
        case '离架':
          if(travel([x+(lobby?2.3:1.1),shelf[1]+.36],dt)){
            book=job.book=volumes[job.returned%volumes.length];
            shelf[0]=book.position.x;
            transition('寻书');
          }
          break;
      }
      pose();
    });
  }
}

import {MathUtils} from 'three';
import {readingBays} from './publicRooms.js';
import {closedBook,studyDesk} from './study.js';
import {holdBook} from './motion.js';

// 两位读者共用单轿厢。队列保存请求顺序，空梯调至呼叫层后才可进门。
export function libraryFleet(room){
  const car={destinations:new Set(),level:5,queue:[],aboard:[],delay:0,served:0,peak:0,shared:0,pickups:0};
  const riders=[0,1].map(i=>crossFloorReader(room,i,car)).filter(Boolean);
  let leg=null;
  // 外呼只属于正在候梯的玩家。已越过或方向相反的请求留到空梯再接。
  car.request=(from,to)=>{
    if(car.guest||from===to)return;
    car.call={from,to,ready:false,hold:0};
  };
  const enRoute=(a,b,c)=>c&&(c.to-c.from)*(b-a)>0&&(c.from-a)*(b-c.from)>0;
  // 返程读者可以在不同楼层合乘，只考虑尚未越过的同向站点。
  function nextStop(from,to,call){
    if(enRoute(from,to,call))to=call.from;
    if(car.aboard.length<2)for(const t of car.queue){
      if((t.stop-t.level)*(to-from)>0&&(t.level-from)*(to-t.level)>0)to=t.level;
    }
    return to;
  }
  car.join=(from,to)=>{
    if(car.call){
      if(!car.call.ready||car.call.from!==from||car.call.to!==to)return false;
      car.call=null;car.guest={from,to,arrival:0};return true;
    }
    if(leg||car.guest||car.level!==from||!car.aboard.length||!car.aboard.every(t=>
      t.level===from&&(t.stop-from)*(to-from)>0&&['候梯','对门','进梯','乘梯'].includes(t.state)))return false;
    car.guest={from,to,arrival:0};
    return true;
  };
  return {riders,car,
    detach(){for(const t of riders)t.detach();},
    sync(){for(const t of riders)t.sync();},
    update(dt){
      const lift=room.link;
      const seats=car.aboard;
      if(!seats.length&&!car.guest&&!car.call&&car.queue.length&&!lift.elapsed){
        const first=car.queue.shift();
        seats.push(first);
        // 在五楼合并同向请求。左右站位固定，回程单独响应不同楼层的呼叫。
        if(first.level===5&&car.queue[0]?.level===5){
          seats.push(car.queue.shift());
          car.shared++;
        }
        car.delay=.35+Math.abs(first.level-car.level)*.24;
      }
      // 空梯从上次停靠层连续接近候梯层，剩余 0.35 秒用于停稳。
      if(!lift.elapsed&&car.delay>0){
        const target=seats[0]?.level;
        if(target!=null&&car.delay>.35)
          car.level=MathUtils.lerp(car.level,target,Math.min(1,dt/(car.delay-.35)));
        car.delay=Math.max(0,car.delay-dt);
        if(target!=null&&car.delay<=.35)car.level=target;
      }
      for(const t of riders)t.update(dt);
      for(let i=seats.length-1;i>=0;i--){
        const t=seats[i],p=t.inst.root.position;
        if((t.state==='返架'&&p.z<6.7)||(['分流','靠边候位','绕行候位','找座','横穿过道'].includes(t.state)&&p.x>-10.27)){
          seats.splice(i,1);car.served++;
        }
      }
      // 等全员进门、或当前站乘客完全离开，才启动下一段行程。
      const guest=car.guest,call=car.call;
      if(call&&!leg&&!guest){
        if(!seats.length){
          const gap=call.from-car.level;
          car.level+=MathUtils.clamp(gap,-dt*4,dt*4);
          if(Math.abs(gap)<.01)call.ready=true;
        }else if(seats.every(t=>t.state==='乘梯'&&t.level===call.from&&
          (t.stop-call.from)*(call.to-call.from)>0)){
          car.level=call.from;call.ready=true;
        }
        if(call.ready){
          call.hold+=dt;lift.rider=true;car.inMotion=false;
          if(call.hold>8)car.call=null;
          return;
        }
      }
      // 待下客全部离开后，才给本站读者分配轿厢位置。保留原队列的候梯顺序。
      if(!leg&&!guest?.arrival&&seats.length<2&&(seats.length||guest)&&
         seats.every(t=>t.state==='乘梯')&&car.queue.length){
        const at=seats[0]?.level??guest.from;
        const direction=(seats[0]?.stop??guest.to)-at;
        const i=car.queue.findIndex(t=>t.level===at&&(t.stop-at)*direction>0);
        if(i>=0){
          seats.push(car.queue.splice(i,1)[0]);
          car.pickups++;car.delay=.35;car.level=at;
        }
      }
      if((seats.length||guest)&&!guest?.arrival&&seats.every(t=>t.state==='乘梯')&&!lift.elapsed){
        if(!leg){
          // 同层玩家正在进门时短暂留门，不能因站在厅外一直占用电梯。
          const pos=room.playerPos;
          if(!guest&&seats[0]?.level===lift.level&&pos&&Math.abs(pos.x+11)<1.4&&pos.z>6.4&&pos.z<9.09&&(car.hold||0)<1.6){
            car.hold=(car.hold||0)+dt;lift.rider=true;return;
          }
          car.hold=0;
          const from=seats[0]?.level??guest.from;
          const stops=seats.map(t=>t.stop);
          if(guest)stops.push(guest.to);
          const next=stops[0]>from?Math.min(...stops):Math.max(...stops);
          const to=nextStop(from,next,call);
          leg={from,to,elapsed:0,duration:2.4+Math.abs(to-from)*.24};
        }
        const via=nextStop(car.level,leg.to,call);
        if(via!==leg.to){
          leg={from:car.level,to:via,elapsed:0,duration:.9+Math.abs(via-car.level)*.24};
        }
        leg.elapsed+=dt;
        car.level=MathUtils.lerp(leg.from,leg.to,MathUtils.smoothstep(leg.elapsed,.55,leg.duration-.32));
        if(leg.elapsed>=leg.duration){
          if(guest)guest.arrival=leg.to;
          for(const t of seats)t.arrive(leg.to);
          leg=null;
        }
      }
      car.inMotion=!!leg||car.delay>.35||!!(call&&!call.ready&&!seats.length);
      lift.rider=seats.some(t=>t.level===lift.level&&['对门','进梯','出梯'].includes(t.state));
    }};
}

function crossFloorReader(room,index,car){
  const shelfX=index?-10.21:-11.79;
  const lane=index?-10.53:-11.47;
  const route=index?[13,17,9]:[9,13,17];
  const inst=room.characters?.createInstance({variant:index?'female':'male',appearance:37+index,scale:index?.94:.97,
    castShadow:false,topTint:index?'#46737b':'#945039',bottomTint:'#334151'});
  if(!inst)return null;
  const book=closedBook(),node={inst},p=inst.root.position,r=inst.root.rotation;
  const trip={inst,book,level:5,target:route[0],state:'找书',returned:0,seat:null,update,sync,detach,
    get stop(){return returning?5:trip.target;},
    arrive(floor){
      trip.level=floor;
      if(floor===trip.stop){
        if(returning)car.destinations.delete(trip.target);
        next('出梯');
      }
      sync();
    }};
  let age=0,mounted=false,choice=0,returning=false;
  const smooth=MathUtils.smoothstep;
  p.set(shelfX,0,4.82);
  inst.setState('Idle',0);
  function detach(){

    const index=room.interiorNpcs.indexOf(node);
    if(index>=0)room.interiorNpcs.splice(index,1);
    inst.root.removeFromParent();book.removeFromParent();mounted=false;
  }
  function sync(){
    const here=room.link?.level===trip.level;
    if(here&&!mounted){
      room.interiorNpcs.push(node);room.root.add(inst.root,book);mounted=true;
      if(trip.seat)reserve(room.seats.filter(s=>s.carrel)[choice]);
      pose();
    }else if(!here&&mounted)detach();
  }
  function reserve(seat){
    if(trip.seat?.borrower===inst)delete trip.seat.borrower;
    trip.seat=seat;
    if(seat)seat.borrower=inst;
  }
  function next(state){
    trip.state=state;age=0;
    if(state==='候梯'){
      car.queue.push(trip);
      car.peak=Math.max(car.peak,car.queue.length);
    }
  }
  function occupied(x,z,d=.76){
    if(!mounted)return false;
    const near=q=>q&&Math.hypot(q.x-x,q.z-z)<d;
    return near(room.playerPos)||room.interiorNpcs.some(n=>n!==node&&n.inst.root.visible&&near(n.inst.root.position));
  }
  function orient(a,dt){
    const diff=Math.atan2(Math.sin(a-r.y),Math.cos(a-r.y));
    r.y+=MathUtils.clamp(diff,-4*dt,4*dt);
    return Math.abs(diff)<.08;
  }
  function pose(){
    const {state,seat}=trip;
    const down=state==='坐下'?age:state==='起立'?2-age:state==='阅览'?2:0;
    const sitting=down>1;
    if(inst.footShadow)inst.footShadow.visible=!sitting;
    if(down>0){
      p.x=seat.x-.79*(1-smooth(down,0,.95));
      inst.setState(sitting?'Sit':'Idle',.24);
    }
    if(down>=1.96){
      if(!inst.studyKit?.visible||inst.deskSeat!==seat)studyDesk(inst,seat,'book');
      book.visible=false;return;
    }
    if(inst.studyKit){inst.studyKit.visible=false;inst.propMode=null;}
    const t=state==='找书'||state==='停留'?0:state==='取书'?age:state==='归还'?2.4-age:2.4;
    const pull=smooth(t,.7,2.12),put=smooth(down,1.05,1.96),reach=.31+.29*put;
    book.visible=true;
    book.position.set(MathUtils.lerp(shelfX,p.x-reach*Math.sin(r.y)+.08*put,pull),
      MathUtils.lerp(1.31,1.13-.2*smooth(down,.46,1.33)-.12*put,pull),
      MathUtils.lerp(2.42,p.z-reach*Math.cos(r.y),pull));
    book.rotation.set(-put*Math.PI/2,r.y*pull,0,'YXZ');
    holdBook(inst,book,smooth(t,.1,.78));
  }
  function update(dt){
    if(dt<=0)return;
    sync();
    age+=dt;
    const {state,seat}=trip;
    let walking=false;
    function walk(x,z,to){
      const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
      if(d<.008){p.set(x,0,z);next(to);return;}
      if(!orient(Math.atan2(-dx,-dz),dt))return;
      const probe=Math.min(.36,d)/d;
      if(occupied(p.x+dx*probe,p.z+dz*probe,.59))return;
      const u=Math.min(1,dt*1.16/d);
      p.x+=u*dx;p.z+=u*dz;walking=true;
    }
    const lift=mounted?room.link:null;

    switch(state){
      case '找书':walk(shelfX,2.91,'取书');break;
      case '取书':
        if(age>=2.4&&!car.destinations.has(trip.target)){
          car.destinations.add(trip.target);
          next('去电梯');
        }
        break;
      case '去电梯':
        walk(returning?-9.84:shelfX,returning?7.35:5.92,'候梯');break;
      case '候梯':
        if(!car.aboard.includes(trip))orient(Math.atan2(p.x+11,p.z-8.3),dt);
        if(car.aboard.includes(trip)&&car.delay===0&&!room.link.elapsed&&!occupied(lane,9.4,.78))next('对门');
        break;
      case '对门':
        if(!lift||!lift.elapsed)walk(lane,7.35,'进梯');
        break;
      case '进梯':
        if(!lift||lift.open>.8)walk(car.guest?(index?-10.61:-11.39):lane,car.guest?9.05:9.8,'乘梯');
        break;
      case '乘梯':
        orient(0,dt);
        break;
      case '出梯':
        if(!lift||lift.open>.8)walk(lane,7.35,returning?'返架':'离开梯口');
        break;
      // 先清空梯口再分配座位。东侧出口拥堵时走标线内侧，避开轿厢侧墙。
      case '离开梯口':
        if(p.x< -10.26)walk(-10.255,7.35,'分流');
        else next('分流');
        break;
      case '分流':
        if(occupied(-9.2,7.35,.89)&&!occupied(-10.25,6.43,.64)&&!occupied(-9.15,6.43,.64))
          next('避开人群');
        else if(!occupied(-9.2,7.35,.89))next('靠边候位');
        break;
      case '避开人群':walk(-10.255,6.43,'绕行候位');break;
      case '绕行候位':walk(-9.15,6.43,'等待通行');break;
      case '等待通行':
        if(!occupied(-9.15,7.35,.7))next('靠边候位');
        break;
      case '靠边候位':walk(-9.15,7.35,'找座');break;
      case '找座':{
        const bays=room.rooms.get('library'+trip.level)?.seats.filter(s=>s.carrel)??readingBays(trip.level);
        const free=bays.findIndex(s=>!s.reserved&&!s.borrower&&!occupied(s.x,s.z,.88));
        if(free>=0){choice=free;reserve(bays[free]);next('横穿过道');}
        break;
      }
      case '横穿过道':case '靠座':case '转身':
        if(occupied(seat.x,seat.z,.74)){
          reserve(null);next('退回过道');break;
        }
        if(state==='横穿过道')walk(seat.x-.79,7.35,'靠座');
        else if(state==='靠座')walk(p.x,seat.z,'转身');
        else if(orient(0,dt))next('坐下');
        break;
      case '退回过道':walk(p.x,7.35,'找座');break;
      case '坐下':if(age>=2)next('阅览');break;
      case '阅览':
        if(age>14+trip.target*.4&&!occupied(seat.x-.79,seat.z))next('起立');
        break;
      case '起立':
        if(age>=2){p.x=seat.x-.79;reserve(null);returning=true;next('回过道');}
        break;
      case '回过道':walk(p.x,7.35,'去电梯');break;
      case '返架':walk(shelfX,2.91,'归还');break;
      case '归还':
        if(age>=2.4){trip.returned++;returning=false;trip.target=route[trip.returned%3];next('停留');}
        break;
      case '停留':if(age>7+index*.6)next('取书');break;
    }
    if(mounted){
      if(!['坐下','阅览','起立'].includes(trip.state))inst.setState(walking?'Walk':'Idle',.17,walking?.78:1);
      pose();
    }
  }
  return trip;
}

import {MathUtils} from 'three';
import {readingBays} from './publicRooms.js';
import {closedBook,studyDesk} from './study.js';
import {holdBook} from './motion.js';

// 五楼西排书架和高层独立座之间共用一名读者。只挂载当前楼层的骨架，
// 离屏时只推进路点、座位和借阅状态，不为尚未到过的楼层建场景。
export function crossFloorReader(room){
  const inst=room.characters?.createInstance({variant:'male',appearance:37,scale:.97,
    castShadow:false,topTint:'#945039',bottomTint:'#334151'});
  if(!inst)return null;
  const book=closedBook(),node={inst},p=inst.root.position,r=inst.root.rotation;
  const trip={inst,book,level:5,target:9,state:'找书',returned:0,seat:null,update,sync,detach};
  let age=0,mounted=false,choice=0,returning=false;
  const smooth=MathUtils.smoothstep;
  p.set(-11,0,4.82);
  inst.setState('Idle',0);
  function detach(){
    if(room.link)room.link.rider=false;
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
  function next(state){trip.state=state;age=0;}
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
    book.position.set(MathUtils.lerp(-11,p.x-reach*Math.sin(r.y)+.08*put,pull),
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
    if(lift)lift.rider=['候梯','进梯','出梯'].includes(state);
    switch(state){
      case '找书':walk(-11,2.91,'取书');break;
      case '取书':if(age>=2.4)next('去电梯');break;
      case '去电梯':walk(-11,7.35,'候梯');break;
      case '候梯':
        if(age>.75&&(!lift||lift.open>.84&&!lift.elapsed)&&!occupied(-11,9.4,1.12))next('进梯');
        break;
      case '进梯':
        if(!lift||lift.open>.8)walk(-11,9.8,'乘梯');
        break;
      case '乘梯':
        orient(0,dt);
        if(age>2.4+(trip.target-5)*.24){
          trip.level=returning?5:trip.target;
          next('出梯');sync();
        }
        break;
      case '出梯':
        if(!lift||lift.open>.8)walk(-11,7.35,returning?'返架':'找座');
        break;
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
      case '返架':walk(-11,2.91,'归还');break;
      case '归还':
        if(age>=2.4){trip.returned++;returning=false;trip.target=[9,13,17][trip.returned%3];next('停留');}
        break;
      case '停留':if(age>7)next('取书');break;
    }
    if(mounted){
      if(!['坐下','阅览','起立'].includes(trip.state))inst.setState(walking?'Walk':'Idle',.17,walking?.78:1);
      pose();
    }
  }
  return trip;
}

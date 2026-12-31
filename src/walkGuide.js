import {promenade} from './lakeGrove.js';
import {districtWaypoints} from './districtPaths.js';
import {libraryWaypoints,onWalk,legalCrossing,roadCentre} from './campusAxis.js';

// 只为选中的目的地搜索，分帧进行，取消后立即丢弃旧搜索。
export function* search(physics,goal,player,step,avoid=null){
  const start=[player.x,player.z];
  const library=libraryWaypoints(start,goal);
  const via=library.length?library:districtWaypoints(start,goal);
  if(via.length){
    const path=[start];
    for(const stop of [...via,goal]){
      yield;
      const leg=yield* findPath(physics,stop,path.at(-1),step,avoid,true);
      if(!leg)return yield* findPath(physics,goal,start,step,avoid);
      path.push(...leg.slice(1));
    }
    return path;
  }
  return yield* findPath(physics,goal,start,step,avoid);
}

function* findPath(physics,goal,start,step,avoid,waypointLeg=false){
  const height=(x,z)=>physics.terrain.getWalkHeight(x,z);
  // 只约束通勤，保留到场内打球或从场内离开的自由。
  const court=(x,z)=>x>1065.7&&x<1105.8&&z> -674.6&&z< -607.4 ||
    x>983.4&&x<1028.6&&z> -684.6&&z< -615.4;
  const bypass=!court(...start)&&!court(...goal);
  function clear(a,b){
    if(!legalCrossing(a,b))return false;
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.42);
    let last=height(...a);
    for(let j=1;j<=n;j++){
      const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;
      if(bypass&&court(x,z))return false;
      if(avoid){
        const d=Math.hypot(x-avoid.x,z-avoid.z);
        if(d<.95&&d<Math.hypot(a[0]-avoid.x,a[1]-avoid.z))return false;
      }
      const h=height(x,z);
      if(h<.12||Math.abs(h-last)>.30)return false;
      const [u,v]=physics._resolveHardBoxes(x,h+.86,z);
      if(Math.hypot(x-u,z-v)>.001)return false;
      last=h;
    }
    return true;
  }
  // 直线净空也要逐段验碰撞。仍保留密集路点供偏航判断与导航箭头使用。
  if(!avoid&&waypointLeg&&clear(start,goal)){
    const n=Math.max(1,Math.ceil(Math.hypot(goal[0]-start[0],goal[1]-start[1])/step));
    return Array.from({length:n+1},(_,i)=>start.map((v,k)=>v+(goal[k]-v)*i/n));
  }
  const heap=[],best=new Map();
  function push(node){
    let i=heap.length;
    while(i>0){
      const p=(i-1)>>1;
      if(heap[p].score<=node.score)break;
      heap[i]=heap[p];i=p;
    }
    heap[i]=node;
  }
  function pop(){
    const first=heap[0],tail=heap.pop();
    if(heap.length){
      let i=0;
      while(2*i+1<heap.length){
        let c=2*i+1;
        if(c+1<heap.length&&heap[c+1].score<heap[c].score)c++;
        if(heap[c].score>=tail.score)break;
        heap[i]=heap[c];i=c;
      }
      heap[i]=tail;
    }
    return first;
  }
  push({i:0,j:0,key:0,pos:start,cost:0,score:0});
  best.set(0,0);
  while(heap.length&&best.size<20000){
    const node=pop();
    if(node.cost!==best.get(node.key))continue;
    if(Math.hypot(node.pos[0]-goal[0],node.pos[1]-goal[1])<step*2&&clear(node.pos,goal)){
      const path=[goal];
      for(let p=node;p;p=p.parent)path.push(p.pos);
      return path.reverse();
    }
    for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){
      const i=node.i+di,j=node.j+dj,key=i*10000+j;
      const cost=node.cost+step*Math.hypot(di,dj);
      if((best.get(key)??Infinity)<=cost)continue;
      const x=start[0]+i*step,z=start[1]+j*step;
      if(Math.abs(x)>1350||Math.abs(z)>1550)continue;
      const next=[x,z];
      const axis=x>=-117&&x<=165&&Math.abs(z-roadCentre(x))<13;
      const penalty=onWalk(x,z)?0:axis?1.8:physics.terrain.street.height(x,z,-Infinity)>-Infinity?0:.58;
      const g=cost+step*penalty;
      if((best.get(key)??Infinity)<=g||!clear(node.pos,next))continue;
      best.set(key,g);
      push({i,j,key,pos:next,cost:g,score:g+1.66*Math.hypot(x-goal[0],z-goal[1]),parent:node});
    }
    yield;
  }
  return null;
}

// 沿实际线路寻找前方第一个明显转弯，过滤网格绕障产生的小折线。
export function nextInstruction(line,pos=line[0]){
  let distance=0;
  for(let i=1;i<line.length-1&&distance<35;i++){
    const [x,z]=line[i],a=line[i-1],b=line[i+1];
    const dx=x-a[0],dz=z-a[1],u=b[0]-x,v=b[1]-z;
    distance+=i===1?Math.hypot(x-pos[0],z-pos[1]):Math.hypot(dx,dz);
    if(distance>35)break;
    if(Math.abs(x+486)<2.3&&Math.abs(z+206.55)<6&&Math.abs(v)>Math.abs(u)&&(z+206.55)*v<=0)
      return distance<5?'沿斑马线穿过方荫路':Math.round(distance)+' m 后过方荫路';
    const crossing=Math.abs(z-roadCentre(x))<9&&
      (Math.abs(x+103)<3||Math.abs(x-150)<2.5)&&Math.abs(v)>Math.abs(u);
    if(crossing&&(z-roadCentre(x))*v<0){
      if(Math.abs(z-roadCentre(x))<4.5&&distance<5)return '沿过街线直行';
      return Math.round(distance)+' m 后过街';
    }
    if(i+2>=line.length)continue;
    const [nx,nz]=line[i+2];
    const angle=Math.atan2(dx*(nz-z)-dz*(nx-x),dx*(nx-x)+dz*(nz-z));
    if(Math.abs(angle)>1.13&&Math.abs(angle)<2.65)
      return Math.round(distance)+' m 后'+(angle>0?'右转':'左转');
  }
  return '';
}

export function walkGuide(ui){
  const toggle=document.getElementById('map-walk'),hint=document.getElementById('walk-hint');
  const panel=document.getElementById('panel-map');
  let choosing=false,task=null,goal=null,name='',step=3,hideAt=0;
  const player=ui.player;
  let tour=null;
  const guide={points:[],select,update,cancel,startAxis(){
    const gate=ui.entrances?.find(p=>p.id==='library');
    if(!gate||ui.isInterior)return;
    cancel();
    tour={phase:'axis',gate,stops:[
      [193,-109,'穿过正门'],[197.7,-151,'棕榈步道'],[191,-198,'经过岗亭'],
      [150,-258,'中心广场'],[150,-318.2,'沿斑马线过街'],[188,-318,'校训墙'],
      [150,-318.2,'沿红道返回路口'],[150,-278,'沿斑马线回广场'],
      [131,-278,'广场北步道'],[14,-278,'穿过三排花坛'],[-22,-264,'图书馆圆庭']
    ]};
    nextAxisStop();
  },startLake(){
    const gate=ui.entrances?.find(p=>p.id==='library');
    if(!gate||ui.isInterior)return;
    cancel();
    tour={phase:'shore',gate};
    guide.points=promenade.slice();
    goal=promenade.at(-1);
    name='沿湖步道';
    step=6;
  }};
  function nextAxisStop(){
    const stop=tour.stops.shift();
    if(stop){goal=stop.slice(0,2);name=stop[2];}
    else{tour.phase='approach';goal=[tour.gate.x+3,tour.gate.z];name='前湖图书馆';}
    begin();
  }
  function choose(mode){
    choosing=mode;
    document.querySelector('.big-map-tip').textContent=mode?'点选地标或道路开始导航':'点选地点传送 · 拖动浏览';
    toggle.setAttribute('aria-pressed',String(mode));
    toggle.textContent=mode?'选择步行终点 · 取消':'步行导航';
  }
  toggle.onclick=()=>choose(!choosing);
  function say(msg){
    hint.textContent=msg;
    hint.classList.remove('hidden');
  }
  function cancel(){
    tour=task=goal=null;
    guide.points=[];
    hideAt=0;
    choose(false);
    hint.classList.add('hidden');
    ui._mmLastX=Infinity;
  }
  hint.onclick=cancel;
  function begin(){
    guide.points=[];
    step=Math.hypot(player.pos.x-goal[0],player.pos.z-goal[1])<110?1.25:3.5;
    task=search(player.physics,goal,player.pos,step);
    say('正在查找步行路线 · 取消');
  }
  function select(x,z,lm){
    if(!choosing){cancel();return false;}
    cancel();
    panel.classList.add('hidden');
    if(ui.isInterior){say('请先沿室内绿线出楼');hideAt=performance.now()+2800;return true;}
    const d=ui.entrances?.find(p=>p.id===lm?.interiorId);
    goal=d?[d.x+1.45*Math.sin(d.yaw),d.z+1.45*Math.cos(d.yaw)]:[x,z];
    name=lm?.name.split('（')[0]||'标记点';
    begin();return true;
  }
  function update(){
    if(hideAt&&performance.now()>hideAt)cancel();
    if(tour){
      if(player.autoTour){cancel();return}
      if(ui.isInterior){
        if(tour.phase!=='hall'){
          tour.phase='hall';guide.points=[];task=goal=null;
          say('已进入图书馆 · 原门出馆后继续回湖岸 ×');
        }
        return;
      }
      if(tour.phase==='hall'){
        if(Math.hypot(player.pos.x-tour.gate.x,player.pos.z-tour.gate.z)<3.4){
          say('直行离开门廊 · 返回湖岸 ×');return;
        }
        tour.phase='return';goal=promenade[4];name='返回湖岸';begin();
      }
      if(tour.phase==='enter')return;
    }
    if(!goal)return;
    if(ui.isInterior||player.autoTour){cancel();return;}
    const dist=p=>Math.hypot(p[0]-player.pos.x,p[1]-player.pos.z);
    if(dist(goal)<2.1){
      if(tour?.phase==='axis'){nextAxisStop();return;}
      if(tour?.phase==='shore'){
        tour.phase='approach';
        goal=[tour.gate.x+3,tour.gate.z];name='前湖图书馆';begin();return;
      }
      if(tour?.phase==='approach'){
        tour.phase='enter';task=goal=null;guide.points=[];
        say('向西走进图书馆自动门 ×');return;
      }
      cancel();say(name==='返回湖岸'?'已回到湖岸 · 抬头向西北看图书馆':'已到达 '+name);
      hideAt=performance.now()+4300;return;
    }
    if(task){
      const end=performance.now()+4;
      do{
        const result=task.next();
        if(!result.done)continue;
        if(!result.value){
          if(step>2){step=1.5;task=search(player.physics,goal,player.pos,step);return;}
          cancel();say('未找到通路，请改选附近道路');hideAt=performance.now()+3600;return;
        }
        guide.points=result.value;task=null;ui._mmLastX=Infinity;break;
      }while(performance.now()<end);
      if(task)return;
    }
    const line=guide.points;
    while(line.length>1&&dist(line[1])<dist(line[0]))line.shift();
    if(dist(line[0])>Math.max(3.2,step*1.7)){begin();return;}
    const next=line[1]||line[0];
    let metres=dist(next);
    for(let i=2;i<line.length;i++)metres+=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);
    const angle=Math.atan2(player.pos.x-next[0],player.pos.z-next[1])-player.yaw;
    const arrow='↑↖←↙↓↘→↗'[(Math.round(angle*4/Math.PI)%8+8)%8];
    const instruction=nextInstruction(line,[player.pos.x,player.pos.z]);
    const msg=arrow+' '+(instruction||name)+' · '+Math.round(metres)+' m  ×';
    if(hint.textContent!==msg)say(msg);
  }
  return guide;
}

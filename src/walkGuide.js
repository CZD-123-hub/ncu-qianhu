import {onWalk,legalCrossing,roadCentre} from './campusAxis.js';

// 只为选中的目的地搜索，分帧进行，取消后立即丢弃旧搜索。
export function* search(physics,goal,player,step,avoid=null){
  const start=[player.x,player.z];
  const height=(x,z)=>physics.terrain.getWalkHeight(x,z);
  function clear(a,b){
    if(!legalCrossing(a,b))return false;
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.42);
    let last=height(...a);
    for(let j=1;j<=n;j++){
      const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;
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

export function walkGuide(ui){
  const toggle=document.getElementById('map-walk'),hint=document.getElementById('walk-hint');
  const panel=document.getElementById('panel-map');
  let choosing=false,task=null,goal=null,name='',step=3,hideAt=0;
  const player=ui.player;
  const guide={points:[],select,update,cancel};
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
    task=goal=null;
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
    if(!goal)return;
    if(ui.isInterior||player.autoTour){cancel();return;}
    const dist=p=>Math.hypot(p[0]-player.pos.x,p[1]-player.pos.z);
    if(dist(goal)<2.1){cancel();say('已到达 '+name);hideAt=performance.now()+2600;return;}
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
    const msg=arrow+' '+name+' · '+Math.round(metres)+' m  ×';
    if(hint.textContent!==msg)say(msg);
  }
  return guide;
}

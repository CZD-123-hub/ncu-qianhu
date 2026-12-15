// 依据室内实际碰撞框生成地面导览和出口路径。每个房间只需建图一次。
export function roomMap({width,depth},boxes,door) {
  const step=.25, cols=1+Math.round(width/step), rows=1+Math.round(depth/step);
  const size=cols*rows, blocked=new Uint8Array(size);
  const point=i=>[i%cols*step-width/2,Math.floor(i/cols)*step-depth/2];
  const index=(x,z)=>Math.round((x+width/2)/step)+cols*Math.round((z+depth/2)/step);
  const solids=boxes.filter(b=>b.minY<1.8 && b.maxY>.3);
  for(let i=0;i<size;i++){
    const [x,z]=point(i);
    blocked[i]=solids.some(b=>{
      const dx=x-b.cx,dz=z-b.cz;
      const u=Math.max(0,Math.abs(dx*b.cos+dz*b.sin)-b.hx);
      const v=Math.max(0,Math.abs(dz*b.cos-dx*b.sin)-b.hz);
      return u*u+v*v<.38*.38;
    });
  }
  function nearest(x,z,mask=blocked){
    let best=-1,dist=1.6;
    const j=index(x,z);
    for(let r=-5;r<=5;r++) for(let c=-5;c<=5;c++){
      const i=j+r*cols+c;
      if(i<0||i>=size||mask[i])continue;
      const [a,b]=point(i),d=Math.hypot(x-a,z-b);
      if(d<dist){best=i;dist=d;}
    }
    return best;
  }
  function field(x,z,mask=blocked){
    const target=nearest(x,z,mask);
    const next=new Int32Array(size).fill(-1);
    if(target<0)return next;
    const queue=[target];
    next[target]=target;
    for(let q=0;q<queue.length;q++){
      const i=queue[q];
      for(const j of [i-1,i+1,i-cols,i+cols]){
        if(j<0||j>=size||mask[j]||next[j]!==-1)continue;
        if(Math.abs(i-j)===1&&Math.floor(i/cols)!==Math.floor(j/cols))continue;
        next[j]=i;queue.push(j);
      }
    }
    return next;
  }
  const exit=field(door.x,door.z);
  const upstairs=door.upper?field(...door.upper):null;
  function path(x,z,next=exit,mask=blocked){
    let i=nearest(x,z,mask);
    const route=[];
    while(i>=0&&next[i]>=0){
      route.push(point(i));
      if(next[i]===i)break;
      i=next[i];
    }
    return route;
  }
  function draw(ctx,player,people,seats){
    const {width:w,height:h}=ctx.canvas;
    const scale=Math.min((w-14)/width,(h-14)/depth);
    ctx.save();
    ctx.fillStyle='#102e30';ctx.fillRect(0,0,w,h);
    ctx.translate(w/2,h/2);ctx.scale(scale,scale);
    ctx.fillStyle='#e0e9df';ctx.fillRect(-width/2,-depth/2,width,depth);
    ctx.fillStyle='#78988f';
    for(const b of solids)ctx.fillRect(b.minX,b.minZ,b.maxX-b.minX,b.maxZ-b.minZ);
    function dot(x,z,r,color){
      ctx.beginPath();ctx.arc(x,z,r/scale,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
    }
    for(const seat of seats)dot(seat.x,seat.z,1.5,'#638387');
    for(const {inst} of people)dot(inst.root.position.x,inst.root.position.z,2,'#a95730');
    const {x,z}=player.pos;
    ctx.beginPath();ctx.moveTo(x,z);
    for(const p of path(x,z,upstairs&&player.pos.y<7?upstairs:exit))ctx.lineTo(...p);
    ctx.lineWidth=2.6/scale;ctx.strokeStyle='#00765c';ctx.stroke();
    dot(door.x,door.z,5,'#00765c');
    if(upstairs)dot(...door.upper,5,'#ae481e');
    ctx.translate(x,z);ctx.rotate(-player.yaw);ctx.scale(1/scale,1/scale);
    ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(-6,6);ctx.lineTo(0,4);ctx.lineTo(6,6);ctx.closePath();
    ctx.fillStyle='#165cce';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.6;ctx.stroke();
    ctx.restore();
  }
  // 临时覆盖行人与椅背附近的网格，复用静态碰撞栅格，避免会车时重建整间房。
  function occupied(from,people,seats,clearance){
    const mask=blocked.slice();
    function block(x,z,w,d,r){
      const cell=index(x,z);
      const reach=Math.ceil((Math.max(w,d)+r)/step)+1;
      for(let j=-reach;j<=reach;j++)for(let k=-reach;k<=reach;k++){
        const i=cell+j*cols+k;
        if(i<0||i>=size)continue;
        const [a,b]=point(i);
        const dx=Math.max(0,Math.abs(a-x)-w),dz=Math.max(0,Math.abs(b-z)-d);
        if(dx*dx+dz*dz<r*r)mask[i]=1;
      }
    }
    for(const p of people)if(p&&Math.abs((p.y??0)-(from.y??0))<1)block(p.x,p.z,0,0,clearance);
    for(const seat of seats)if(seat.chair)block(seat.x,seat.z+seat.chair.position.z,.245,.25,.38);
    return mask;
  }
  // 单行窄道里无法绕过对方时，沿可走格退到最近的侧面空位。禁止穿墙抄近路。
  function pullAside(from,dx,dz,people,seats=[]){
    const norm=Math.hypot(dx,dz);
    if(norm<.001)return [];
    const ux=dx/norm,uz=dz/norm;
    const mask=occupied(from,people,seats,.69);
    const start=nearest(from.x,from.z,mask);
    if(start<0)return [];
    const [sx,sz]=point(start);
    if(Math.hypot(sx-from.x,sz-from.z)>.35)return [];
    const prev=new Map([[start,start]]),queue=[start];
    for(let k=0;k<queue.length;k++){
      const i=queue[k],[x,z]=point(i);
      if(Math.abs((x-from.x)*uz-(z-from.z)*ux)>=1.02){
        const route=[];
        for(let j=i;j!==start;j=prev.get(j))route.push(point(j));
        return route.reverse();
      }
      for(const j of [i-1,i+1,i-cols,i+cols]){
        if(j<0||j>=size||mask[j]||prev.has(j))continue;
        const [a,b]=point(j);
        if(Math.hypot(a-x,b-z)>step+.001||Math.hypot(a-from.x,b-from.z)>4)continue;
        if((a-from.x)*ux+(b-from.z)*uz>.26)continue;
        prev.set(j,i);queue.push(j);
      }
    }
    return [];
  }
  function detour(from,goal,people=[],seats=[],clearance=.82){
    const mask=occupied(from,people,seats,clearance);
    const route=path(from.x,from.z,field(...goal,mask),mask);
    if(!route.length)return [];
    const [x,z]=route[0],[u,v]=route.at(-1);
    if(Math.hypot(x-from.x,z-from.z)>.45||Math.hypot(u-goal[0],v-goal[1])>.24)return [];
    return route;
  }
  return {draw,path,field,detour,pullAside};
}

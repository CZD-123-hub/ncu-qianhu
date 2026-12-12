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
  function nearest(x,z){
    let best=-1,dist=1.6;
    const j=index(x,z);
    for(let r=-5;r<=5;r++) for(let c=-5;c<=5;c++){
      const i=j+r*cols+c;
      if(i<0||i>=size||blocked[i])continue;
      const [a,b]=point(i),d=Math.hypot(x-a,z-b);
      if(d<dist){best=i;dist=d;}
    }
    return best;
  }
  function field(x,z){
    const target=nearest(x,z);
    const next=new Int32Array(size).fill(-1);
    if(target<0)return next;
    const queue=[target];
    next[target]=target;
    for(let q=0;q<queue.length;q++){
      const i=queue[q];
      for(const j of [i-1,i+1,i-cols,i+cols]){
        if(!blocked[j]&&next[j]===-1){next[j]=i;queue.push(j);}
      }
    }
    return next;
  }
  const exit=field(door.x,door.z);
  const upstairs=door.upper?field(...door.upper):null;
  function path(x,z,next=exit){
    let i=nearest(x,z);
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
  return {draw,path,field};
}

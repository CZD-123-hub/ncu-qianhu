import fs from 'node:fs';
import {promenade} from '../src/lakeGrove.js';

// 起点仅设一次。随后全部沿游戏自身的行走、碰撞、自动门及导航执行。
export async function libraryRoute(page,dir){
  await page.exposeFunction('recordStop',(name,data,info)=>{
    fs.writeFileSync(dir+'/'+name+'.jpg',Buffer.from(data.split(',')[1],'base64'));
    console.log(name,info);
  });
  const route=await page.evaluate(async points=>{
    const {player:p,passages,interiors:r,ui,characters,env}=__gta;
    __setPaused(true);
    __setTime(15);
    __setCam({x:points[0][0],z:points[0][1],yaw:.92,pitch:.18});
    await __prepareDetail();
    await passages.preload();
    ui.guide.startLake();
    ui.guide.update();
    if(ui.guide.points.length<2)throw Error('湖岸指引未建立');
    const stops=[];
    let steps=0,metres=0,peak=0,rise=0,transitions=0;
    const snap=async name=>{
      const info={name,at:p.pos.toArray(),zone:r.activeId||'outside',metres:+metres.toFixed(1)};
      stops.push(info);
      await window.recordStop(name,__captureJpeg(.92),info);
    };
    const tick=()=>{
      const prev=p.pos.clone(),room=r.activeId;
      passages.update(.04);p.update(.04);steps++;
      if(room!==r.activeId){transitions++;return}
      const d=Math.hypot(p.pos.x-prev.x,p.pos.z-prev.z);
      peak=Math.max(peak,d);rise=Math.max(rise,Math.abs(p.pos.y-prev.y));metres+=d;
      if(d<.016||steps%5===0)characters.update(.04,p.pos,!!r.activeId,env.timeHours,env.weather);
    };
    function aim(yaw,pitch){
      const delta=yaw-p.yaw;
      p.targetYaw=p.yaw+Math.atan2(Math.sin(delta),Math.cos(delta));
      p.targetPitch=pitch;
    }
    function face(a,b,pitch=0){
      p.keys.clear();
      aim(Math.atan2(p.pos.x-a,p.pos.z-b),pitch);
      for(let i=0;i<18;i++)tick();
    }
    function walk(a,b){
      const before=r.activeId;
      p.keys.add('KeyW');
      for(let i=0;i<1800;i++){
        const dx=a-p.pos.x,dz=b-p.pos.z;
        if(before!==r.activeId||Math.hypot(dx,dz)<.31){p.keys.clear();return}
        aim(Math.atan2(-dx,-dz),p.targetPitch);
        tick();
      }
      throw Error('阻塞 '+[a,b,p.pos.x,p.pos.z,steps]);
    }
    function guide(x,z){
      const g=ui.guide;
      g.update();
      for(let i=0;i<2500&&!g.points.length;i++)g.update();
      const line=g.points.slice(1);
      if(!line.length)throw Error('无路线 '+[p.pos.x,p.pos.z,x,z]);
      return line;
    }
    await snap('01-lake');
    for(const [i,[x,z]] of points.entries()){
      if(!i)continue;
      face(x,z,-.09);walk(x,z);ui.guide.update();
      if(i===2||i===4||i===6){
        face(x-4,z+6,-.16);await snap('0'+i+'-bank');
      }
    }
    const gate=passages.portals.find(d=>d.id==='library');
    const line=guide(gate.x+3,gate.z);
    for(const [i,[x,z]] of line.entries()){
      face(x,z,.08);walk(x,z);
      if(i===Math.floor(line.length*.5)){face(-133,-264,.31);await snap('07-approach')}
    }
    ui.guide.update();face(gate.x,gate.z,.14);await snap('08-entry');
    walk(gate.x,gate.z);
    if(r.activeId!=='library')throw Error('未进入');
    for(let i=0;i<25;i++){p.keys.add('KeyW');tick()}
    p.keys.clear();ui.guide.update();await snap('09-hall');
    const exit=r.exitDoor;
    face(exit.x,exit.z);walk(exit.x,exit.z);
    if(r.activeId)throw Error('未出楼');
    for(let i=0;i<50;i++){p.keys.add('KeyW');tick()}
    p.keys.clear();await snap('10-exit');
    const back=guide(...points[4]);
    for(const [x,z] of back){face(x,z);walk(x,z)}
    ui.guide.update();
    if(!document.getElementById('walk-hint').textContent.includes('回到湖岸'))throw Error('导航未结束');
    face(-133,-264,.32);await snap('11-return');
    if(peak>.26||transitions!==2||!Number.isFinite(metres))throw Error('路线异常');
    return {line,back,steps,metres,peak,rise,transitions,stops};
  },promenade);
  fs.writeFileSync(dir+'/route.json',JSON.stringify(route,null,2));
}

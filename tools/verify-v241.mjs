import {preview} from 'vite';
import {chromium} from 'playwright';
import fs from 'node:fs';
const phone=process.env.QA_MOBILE==='1', port=phone?4779:4778;
const server=await preview({preview:{host:'127.0.0.1',port,strictPort:true}});
const folder='.ci-shots/v243/'+(process.env.QA_QUICK?'final-':'')+(phone?'phone':'desktop');
fs.mkdirSync(folder,{recursive:true});
let browser;
try {
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const page=await browser.newPage({isMobile:phone,hasTouch:phone,viewport:phone?{width:390,height:844}:{width:1024,height:576}});
 const quick=process.env.QA_QUICK==='1';
 const weather=process.env.QA_RAIN==='1'?'&time=20&weather=rain':'';
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,290))});
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await page.goto((process.env.QA_LIVE_URL||'http://127.0.0.1:'+port+'/')+'?cam=library_door&quality='+(phone?'low':'medium')+weather,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),undefined,{timeout:280000});
 await page.evaluate(async()=>{__setPaused(true);await __gta.passages.preload();});
 console.log('ready',folder);
 await page.exposeFunction('saveView',(key,data)=>fs.writeFileSync(folder+'/'+key+'.jpg',Buffer.from(data.split(',').at(-1),'base64')));
 await page.evaluate(async quick=>{
  const {passages:a,player:p,journeys:j,interiors:r,env}=__gta;

  const d=a.portals.find(x=>x.id==='library');
  const s=Math.sin(d.yaw),c=Math.cos(d.yaw);
  const at=(u,v,y)=>[d.x+v*s+u*c,d.y+y,d.z+v*c-u*s];
  const loc=at(0,1.8,0);
  p.teleport(loc[0],loc[2],d.yaw);
  if(p.mode!=='first')p.toggleMode();
  for(let i=0;i<36;i++){p.update(.04);a.update(.04)}
  for(const a of j.actors)a.inst.root.visible=false;
  const people=[];
  for(const [i,u] of [[1,.48],[0,-.48]]){
    const t=j.actors[i].inst;
    t.root.position.set(...at(u,.65,0));t.root.rotation.y=d.yaw+Math.PI;t.root.visible=true;
    t.setState('Walk',.12,.93);t.advance(i?.23:.58);
    people.push(t);
  }
  if(env.weather==='rain'){
    for(const t of people){
      if(!t.umbrella)throw Error('缺少雨伞');
      t.umbrella.visible=true;
      t.armGuard=.87;
    }
    for(const t of people){
      t.poseWalk();
      const b=t.bones;
      const wrist=b.lHand.getWorldPosition(b.lHand.position.clone());
      t.model.worldToLocal(wrist);
      if(Math.abs(wrist.x)>.34)throw Error('侧向摆幅过大 '+wrist.x);
      const hand=t.bones.rFinger;
      const middle=hand.getWorldPosition(hand.position.clone());
      t.umbrella.worldToLocal(middle);
      if(Math.hypot(middle.x,middle.z)>.043||Math.abs(middle.y-.048)>.05)
        throw Error('持伞手偏离 '+JSON.stringify(middle));
    }
  }
  await saveView('front',__captureJpeg(.94,[...at(0,3.25,1.65),...at(0,0,1.38)],52));
  for(const t of people)if(t.umbrella)t.umbrella.visible=false;
  await saveView('face',__captureJpeg(.97,[...at(.48,1.33,1.55),...at(.48,.65,1.55)],40));

  for(const t of people)t.root.visible=false;
  await saveView('door',__captureJpeg(.94,[...at(0,3.4,1.58),...at(0,0,1.52)],54));
  for(const door of quick?[d]:a.portals){
    const x=Math.sin(door.yaw),z=Math.cos(door.yaw);
    if(door!==d){
      p.teleport(door.x+1.7*x,door.z+1.7*z,door.yaw);
      for(let i=0;i<32;i++){p.update(.04);a.update(.04)}
      await saveView(door.id,__captureJpeg(.9,[door.x+3*x,door.y+1.6,door.z+3*z,door.x,door.y+1.45,door.z],58));
    }
    const room=r.rooms.get(door.id);
    if(!room)throw Error('没有预览 '+door.id);
    if(!room.door.frame.visible)throw Error('室内门框没有恢复');
    if(['library','classroom','dorm'].includes(door.id)&&(!room.panes.length||
      !room.panes.every(p=>p.mesh.material.map.isRenderTargetTexture)))throw Error('窗景未更新 '+door.id);
    if(door===d){
      const image=room.panes[0].mesh.material.map.image;
      if(__perfStats().quality==='low'&&image.width*image.height>512*208)throw Error('低画质预览超预算');
    }
    const panes=room.panes.slice().sort((a,b)=>a.u-b.u);
    for(let i=1;i<panes.length;i++){
      if(panes[i].mesh.geometry.attributes.uv.getX(0)<panes[i-1].mesh.geometry.attributes.uv.getX(1)-.001)
        throw Error('重复窗景 '+door.id);
    }
  }

  // 复核入口预览没有破坏真正进出房间时的门框或碰撞。
  for(const portal of a.portals){
    for(let i=0;i<2;i++){
      const door=i?r.exitDoor:portal;
      p.teleport(door.x+Math.sin(door.yaw)*2.15,door.z+Math.cos(door.yaw)*2.15,door.yaw);
      for(let j=0;j<40;j++){a.update(.025);p.update(.025)}
      p.keys.add('KeyW');
      for(let j=0;j<120;j++){
        a.update(.025);p.update(.025);
        if(i?!r.activeId:r.activeId===portal.id)break;
      }
      p.keys.clear();
      if(!i&&portal.id==='library'&&r.activeId==='library'){
        await saveView('inside',__captureJpeg(.94,[0,1.58,10.3,0,1.52,0],54));
        const crowd=r.interiorNpcs.filter(n=>n.inst.root.visible).map(n=>n.inst.root.position);
        if(crowd.some(q=>q.distanceTo(p.pos)<.61))throw Error('读者重叠 '+JSON.stringify(p.pos));
        if(!r.panes.every(q=>q.mesh.material.map.isRenderTargetTexture))throw Error('过门后窗景丢失');
      }
      if(i?r.activeId:r.activeId!==portal.id||!r.exitDoor.frame.visible)throw Error('过门失败 '+JSON.stringify([portal.id,i,p.pos,r.activeId,r.interiorNpcs.filter(n=>n.inst.root.position.distanceTo(p.pos)<1.5).map(n=>[n.inst.root.visible,n.inst.root.position])]));
    }
  }
 },quick);
 if(errors.length)throw Error(JSON.stringify(errors));
 console.log('PASS',folder);
}finally{await browser?.close();await server.close()}

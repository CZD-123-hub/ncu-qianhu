import {preview} from 'vite';
import {chromium} from 'playwright';
const server=await preview({preview:{port:4296,host:'127.0.0.1',strictPort:true}});
let browser;
try {
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 for(const mobile of [false,true]){
 const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:1024,height:576}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await page.goto('http://127.0.0.1:4296/?quality=low&cam=gate_front');
 await page.waitForFunction(()=>window.__gta,undefined,{timeout:150000});
 await page.evaluate(async()=>{__setPaused(true);await __gta.passages.preload()});
 await page.waitForTimeout(2200);
 const results=await page.evaluate(()=>{
  const {passages,interiors,player}=__gta;
  const log=[];
  for(let round=0;round<10;round++){
   if(round===5) player.toggleMode();
   for(const d of passages.portals){
    const mode=player.mode;
    const walk=(p,dist)=>{
      player.teleport(p.x+Math.sin(p.yaw)*dist,p.z+Math.cos(p.yaw)*dist,p.yaw);
      player.keys.add('KeyW');
      const start=interiors.activeId;
      for(let i=0;i<90 && interiors.activeId===start;i++){
        player.update(.033);passages.update(.033);
      }
      player.keys.clear();
      return interiors.activeId!==start;
    };
    if(round===0){
      player.teleport(d.x+Math.sin(d.yaw)*1.05,d.z+Math.cos(d.yaw)*1.05,d.yaw);
      for(let i=0;i<12;i++)passages.update(.04);
      if(interiors.activeId)throw Error('门口停留误触发 '+d.id);
      player.keys.add('KeyS');
      for(let i=0;i<10;i++){player.update(.04);passages.update(.04);}
      player.keys.clear();
      if(interiors.activeId)throw Error('门口折返误触发 '+d.id);
      window.__captureJpeg();
      if(interiors.activeId||player.physics.isInterior)throw Error('门口预览后物理状态错误');
    }
    d.door.open=0;
    const entered=walk(d,2.6);
    if(player.mode!==mode || interiors.activeId!==d.id) throw Error(d.id+' enter');
    if(!interiors.map.path(player.pos.x,player.pos.z).length)throw Error('出口不可达 '+d.id);
    if(round===0){
      const walker=interiors.interiorNpcs.at(-1).inst.root.position;
      const start=walker.clone();
      for(let i=0;i<40;i++)interiors.update(.04,i*.04);
      if(start.distanceTo(walker)<.05)throw Error('室内访客未移动 '+d.id);
      for(const n of interiors.interiorNpcs){
        const seat=interiors.nearestSeat(n.inst.root.position);
        if(seat&&Math.hypot(seat.x-n.inst.root.position.x,seat.z-n.inst.root.position.z)<.54) throw Error('座位被占');
      }
      if(interiors.seats.length) {
        const free=interiors.seats.map(s=>interiors.nearestSeat(s)).filter(Boolean);
        if(!free.length)throw Error('无空座');
        for(let i=0;i<100;i++){
          const seat=free[i%free.length];
          if(!player.sitOnBench(seat)||player.avatarYaw!==seat.yaw||!player.standUp())throw Error('起坐异常');
        }
      }
    }
    if(round===0){
      const mode=player.mode;
      const btn=document.getElementById('btn-view');
      btn.click();
      if(mode===player.mode)throw Error('视角按钮失效');
      btn.click();
    }
    const back=entered&&walk(interiors.exitDoor,2);
    log.push([d.id,d.x,d.z,d.y,d.yaw,entered,back,player.pos.toArray()]);
    if(!back||player.mode!==mode) throw Error(d.id+' exit');
   }
  }
  return log;
 });
 console.log(mobile,results.length*2,JSON.stringify(results.slice(0,5)));
 await page.evaluate(async()=>{await __enterInterior('library');__gta.player.toggleMode();__setPaused(false)});
 await page.waitForTimeout(2500);
 await page.screenshot({path:'.ci-shots/v51-'+mobile+'.jpg'});
 await page.evaluate(()=>__setPaused(true));
 for(const [id,x,z,yaw,steps] of [['library5',-11,9.5,0,48],['library',-11,9.5,0,48],['sampleDorm',8,-4.1,0,1],['dorm',0,4.13,Math.PI,1]]){
   if(id==='sampleDorm')await page.evaluate(()=>__enterInterior('dorm'));
   await page.evaluate(([id,x,z,yaw,steps])=>{
     const {player,passages,interiors}=__gta;
     if(id==='library'){
       player.teleport(-11,7,0);
       passages.update(.05);
     }
     player.teleport(x,z,yaw);
     if(id==='sampleDorm'||id==='dorm')player.velZ=id==='dorm'?1:-1;
     for(let i=0;i<steps;i++)passages.update(.04);
     if(interiors.activeId!==id)throw Error('分区切换失败 '+id+' '+interiors.activeId);
     if(!interiors.map.path(player.pos.x,player.pos.z).length)throw Error('无出口路线 '+id);
     if(id==='library5'||id==='sampleDorm')player.teleport(0,id==='library5'?8:3.45,0);
     __setPaused(false);
   },[id,x,z,yaw,steps]);
   await page.waitForTimeout(1400);
   await page.screenshot({path:'.ci-shots/'+id+'-'+mobile+'.jpg'});
   await page.evaluate(()=>__setPaused(true));
 }
 await page.evaluate(async()=>{
   const {activities:a,player:p,interiors:r}=__gta;
   const tick=n=>{for(let i=0;i<n;i++){p.update(.04);a.update(.04)}};
   const check=s=>{if(a.stage!==s)throw Error('活动异常 '+s+' '+a.stage)};
   await __enterInterior('canteen');
   p.teleport(0,-6.1,0);tick(2);a.act();check('full');
   const seat=r.seats.find(b=>b.x>2&&b.z>5);
   p.teleport(seat.x,seat.z+.75,0);
   p.sitOnBench(r.nearestSeat(p.pos));tick(16);a.act();check('eat');tick(139);check('empty');
   p.standUp();p.teleport(10,7,0);tick(1);a.act();check('');
   await __enterInterior('gym');
   p.teleport(-10.2,7.6,0);tick(2);a.act();check('ball');
   p.teleport(9,1,0);tick(5);a.act();tick(15);check('air');tick(175);check('floor');
 });
 await page.close();
 if(errors.length||results.length!==50||results.some(r=>!r[6])) process.exitCode=1;
 }
} finally {await browser?.close();await server.httpServer.close()}

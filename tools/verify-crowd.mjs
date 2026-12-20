import {chromium} from 'playwright';
import {preview} from 'vite';
const server=await preview({preview:{host:'127.0.0.1',port:4297,strictPort:true}});
let browser;
try {
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:960,height:540}});
 page.on('pageerror',e=>console.error(e.message));
 await page.goto((process.env.QA_LIVE_URL||'http://127.0.0.1:4297/')+'?quality=medium&cam=gate_front');
 await page.waitForFunction(()=>window.__gta,undefined,{timeout:180000});
 console.log(await page.evaluate(()=>{
   __setPaused(true);
   const {characters:c}=__gta;
   const {journeys}=__gta;
   const player={x:191,z:-74};
   const first=journeys.actors[0];
   // 以实际到店事件为准，离屏取餐也在推进，固定等待可能已经离店。
   for(let i=0;i<4200&&!first.meal;i++)journeys.update(.05,11.9,player,false);
   if(!first.meal)throw Error('未触发到店事件');
   for(let i=0;i<100;i++)journeys.update(.05,11.9,player,false);
   if(first.meal.index!==1)throw Error('门外观察五秒未走入取餐通道 '+first.meal.index);
   if(first.origin!=='canteen')throw Error('宿舍到食堂行程未完成 '+first.failed);
   const targets=[[190,-74],[-74,-264],[306,-963],[365,-1218],[-440,-245],[1038,-770],[-581,1002]];
   const seen=new Set(),errors=new Set(),results=[];
   for(const [x,z] of targets){
     const before=seen.size;
     for(let t=0;t<6000;t++){
       c.update(.05,{x,z},false,t<3000?8:t<4800?18:22.7,t<4000?'clear':'rain');
       for(const p of c.pedestrians){
         if(!p.inst.root.visible) continue;
         seen.add(p);
         const q=p.inst.root.position;
         if(!Number.isFinite(q.x+q.y+q.z+p.inst.root.rotation.y)||!c.paths.safe(q.x,q.z))errors.add(p.pts[0].join(','));
       }
     }
     results.push([x,z,seen.size-before]);
   }
   if(errors.size||seen.size===0)throw Error("行人通行异常 "+[...errors]);
   return {total:c.pedestrians.length,seen:seen.size,errors:[...errors],results};
 }));
 const rooms=await page.evaluate(async()=>{
   const result=[];
   const {interiors:r,player:p}=__gta;
   for(const id of ['library','classroom','canteen','dorm','gym']){
     await __enterInterior(id);
     if(id==='canteen'&&!r.interiorNpcs.some(n=>n.inst===__gta.journeys.actors[0].inst))throw Error('到店人物未接续');
     const person=r.interiorNpcs.find(n=>n.inst.visitor)?.inst;
     if(!person)throw Error('缺少访客 '+id);
     p.pos.set(100,0,100);
     let seated=false,freed=false,walked=0;
     const queued=r.interiorNpcs.filter(n=>n.inst.queued);
     if(id==='canteen'&&queued.length!==3)throw Error('食堂队列异常');
     const preferred=id==='canteen'&&r.seats.find(s=>Math.abs(s.x+3.42)<.02&&Math.abs(s.z-5.58)<.02);
     if(preferred)preferred.reserved=true;
     const moved=new Set();
     let offset=0,gap=Infinity,passed=false;
     const occupied=new Set(),released=new Set();
     const last=person.root.position.clone();
     for(let t=0;t<2200;t++){
       if(preferred&&t===900){
         if(!queued[0].inst.meals||!preferred.reserved)throw Error('备用座位未生效 '+JSON.stringify({preferred:preferred.reserved,meals:queued[0].inst.meals,positions:queued.map(n=>n.inst.root.position.toArray())}));
         preferred.reserved=false;
       }
       if(id==='classroom')r.hour=t<1650?8.3:8.8;
       if(id==='classroom'&&t===1649&&!r.seats.some(s=>s.reserved))throw Error('上课中提前离座');
       if(id==='canteen'){
         const diner=__gta.journeys.actors[0],q=diner.inst.root.position;
         if(diner.meal.index===4&&!passed){
           p.pos.set(5.04,0,0);
           gap=Math.min(gap,Math.hypot(q.x-5.04,q.z));
           if(Math.abs(q.z)<.4)offset=Math.max(offset,Math.abs(q.x-5.04));
           if(q.z>1.2)passed=true;
         }else p.pos.set(100,0,100);
       }
       r.update(.05,t*.05);
       for(const n of queued)if(n.inst.root.position.z>4)moved.add(n);
       for(const s of r.seats){
         if(s===preferred&&t<=900)continue;
         if(s.reserved)occupied.add(s);
         else if(occupied.has(s))released.add(s);
       }
       if(r.seats.some(s=>s.reserved))seated=true;
       else if(seated)freed=true;
       walked+=last.distanceTo(person.root.position);
       last.copy(person.root.position);
     }
     if(id==='canteen'){
       const meal=__gta.journeys.actors[0].meal;
       const used=r.seats.find(s=>Math.abs(s.x-meal.seatX)<.01&&Math.abs(s.z-5.58)<.01);
       if(!released.has(used)||released.size<3)throw Error('未释放用餐位 '+JSON.stringify({released:released.size,seat:meal.seatX,index:meal.index,pos:__gta.journeys.actors[0].inst.root.position,blocked:meal.blocked}));
       freed=released.has(used);

       if(!passed||gap<.82||offset<.9)throw Error('端盘绕行异常 '+JSON.stringify({gap,offset,passed,index:meal.index,pos:__gta.journeys.actors[0].inst.root.position}));
       if(!meal.returned||!meal.done)throw Error('就餐回收未完成 '+meal.index+' '+JSON.stringify(r.interiorNpcs.map(n=>n.inst.root.position.toArray())));
     }
     if(queued.length!==moved.size||queued.some(n=>!n.inst.meals))throw Error('取餐队列停滞');
     result.push({id,seated,freed,walked:Math.round(walked),...(preferred?{gap,offset,released:released.size}:{})});
   }
   r.exit();
   const commuter=__gta.journeys.actors[0];
   for(let i=0;i<4800&&commuter.origin!=='dorm';i++)__gta.journeys.update(.05,11.9,{x:191,z:-74},false);
   if(commuter.origin!=='dorm'||commuter.meal)throw Error('餐后未返回修贤园');
   return result;
 });
 console.log(rooms);
 if(rooms.some(r=>r.walked<5||(['library','classroom','canteen'].includes(r.id)&&!r.freed)))throw Error('活动未闭环');
}finally{await browser?.close();server.httpServer.close()}

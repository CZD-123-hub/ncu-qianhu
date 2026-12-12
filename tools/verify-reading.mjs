import {preview} from 'vite';
import {chromium} from 'playwright';
const server=await preview({preview:{port:4291,host:'127.0.0.1',strictPort:true}});
let browser;
try {
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 for(const mobile of [false,true]){
 const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:1024,height:576}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await page.goto('http://127.0.0.1:4291/?quality=low&cam=library_door');
 await page.waitForFunction(()=>window.__gta,undefined,{timeout:150000});
 await page.evaluate(async()=>{__setPaused(true);await __gta.passages.preload()});
 await page.waitForTimeout(2200);
 const result=await page.evaluate(()=>{
   const {player:p,passages:a,interiors:r}=__gta;
   p.keys.add('KeyW');
   let previous, jump=0, min=10;
   for(let i=0;i<82;i++){
     a.update(.033);p.update(.033);
     min=Math.min(min,p.camDistSmooth);
     if(previous)jump=Math.max(jump,Math.abs(previous-p.camDistSmooth));
     previous=p.camDistSmooth;
   }
   p.keys.clear();
   if(min<2 || jump>.14 || r.activeId!=='library')throw Error(JSON.stringify({jump,min,id:r.activeId}));
   return {jump,min};
 });
 console.log(mobile,result);
 for(const id of ['library','library5']){
   if(id==='library5')await page.evaluate(()=>{
     const {player:p,passages:a}=__gta;
     p.teleport(-11,9.5,0);
     for(let i=0;i<45;i++)a.update(.04);
   });
   const image=await page.evaluate(id=>{
     const {interiors:r,player:p}=__gta;
     const lamps=r.link.floors.map(m=>m.material.emissiveIntensity);
     if(lamps.filter(n=>n>0).length!==1||!lamps[id==='library'?0:4])throw Error('楼层指示灯异常');
     const people=r.interiorNpcs.map(n=>n.inst).filter(n=>n.studyKind&&!n.visitor);
     if(new Set(people.map(n=>n.studyKind)).size!==3)throw Error('缺少三种活动 '+id);
     for(let i=0;i<45;i++){
       r.update(.05,i*.05);
       for(const n of people){
         n.root.updateMatrixWorld(true);
         const base=n.prop;
         const edge=id==='library'?.34:.44;
         const margin=-n.studyKit.position.z-base.scale.z/2-edge;
         if(margin<.0249)throw Error('道具靠近桌沿 '+margin);
         const bottom=base.matrixWorld.elements[13]-base.scale.y/2;
         if(Math.abs(bottom-(id==='library'?.78:.79))>.0001)throw Error('桌面接触异常 '+bottom);
       }
     }
     const actor=people.find(n=>n.studyKind==='laptop');
     p.toggleMode();
     const {x,z}=actor.root.position;
     p.teleport(x+1.23,z-.75,1.9,0,-.51);
     p.update(.016);
     const img=__captureJpeg();
     p.toggleMode();
     return img;
   },id);
   if(typeof image==='string')await import('node:fs').then(fs=>fs.writeFileSync('.ci-shots/'+id+'-study-'+mobile+'.jpg',Buffer.from(image.split(',').at(-1),'base64')));
 }
 await page.evaluate(()=>{
   const {physics,passages,player:p,interiors:r,activities:a}=__gta;
   const tick=()=>{passages.update(.033);p.update(.033);a.update(.033)};
   const seat=r.seats.map(s=>r.nearestSeat(s)).find(Boolean);
   p.sitOnBench(seat);
   for(let i=0;i<22;i++)tick();
   for(const kind of ['book','phone','laptop']){
     a.act();tick();
     if(p.avatar.studyKind!==kind)throw Error('切换失败 '+kind);
   }
   p.standUp();
   for(const start of ['library5','library']){
     p.teleport(11,10.07,Math.PI);p.velZ=1;
     passages.update(.033);
     if(r.activeId!=='stairs')throw Error('无法进楼梯间');
     const path=[[-3.75,4.38],[-3.75,-4.4],[-1.25,-4.4],[-1.25,4.4],[1.25,4.4],[1.25,-4.4],[3.75,-4.4],[3.75,4.38]];
     if(start==='library5')path.reverse();
     path.push([path.at(-1)[0],5.03]);
     for(const [x,z] of path){
       const dx=x-p.pos.x,dz=z-p.pos.z,n=Math.ceil(Math.hypot(dx,dz)/.07);
       for(let i=0;i<n;i++){
         const q=physics.movePlayer(dx/n,-.01,dz/n);
         if(Math.abs(q.y-p.pos.y)>.18||!q.grounded)throw Error('楼梯高度跳变 '+JSON.stringify(q));
         p.pos.set(q.x,q.y,q.z);
       }
       if(Math.hypot(x-p.pos.x,z-p.pos.z)>.02)throw Error('楼梯受阻');
     }
     p.velZ=1;passages.update(.033);
     if(r.activeId!==(start==='library5'?'library':'library5'))throw Error('出口错误');
   }
 });
 for(const [building,id,x,z] of [['classroom','lab',2.1,7.23],['dorm','laundry',5.95,4.24]]){
   await page.evaluate(async ([building,id,x,z])=>{
     await __enterInterior(building);
     const {player:p,interiors:r,passages:a}=__gta;
     p.teleport(x,z,Math.PI);p.velZ=1;a.update(.03);
     if(r.activeId!==id||!r.map.path(0,4.5).length)throw Error('附属空间不可达 '+id);
     p.teleport(0,5.17,Math.PI);p.velZ=1;a.update(.03);
     if(r.activeId!==building)throw Error('返回失败 '+id);
   },[building,id,x,z]);
 }
 if(errors.length)throw Error(errors.join(' '));
 await page.close();
 }
} finally {await browser?.close();await server.httpServer.close()}

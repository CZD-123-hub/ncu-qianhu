import {preview} from 'vite';
import {chromium} from 'playwright';
const server=await preview({preview:{port:4290,host:'127.0.0.1',strictPort:true}});
let browser;
try {
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 for(const mobile of [false,true]){
 const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:1024,height:576}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await page.goto('http://127.0.0.1:4290/?quality=low&cam=library_door');
 await page.waitForFunction(()=>window.__gta,undefined,{timeout:150000});
 await page.evaluate(async()=>{__setPaused(true);await __gta.passages.preload()});
 await page.waitForTimeout(2200);
 const values=await page.evaluate(()=>{
   const {passages:a,interiors:r,player:p}=__gta;
   const walk=(d,angle,run)=>{
     const start=r.activeId,s=Math.sin(d.yaw),c=Math.cos(d.yaw);
     p.teleport(d.x+s*2.15-c*angle*1.6,d.z+c*2.15+s*angle*1.6,d.yaw-angle);
     p.keys.clear();
     const tick=()=>{a.update(.025);p.update(.025)};
     for(let i=0;i<40;i++)tick();
     p.keys.add('KeyW');
     if(run)p.keys.add('ShiftLeft');
     let previous=p.camDistSmooth,min=previous,jump=0,post=0;
     for(let i=0;i<120;i++){
       tick();
       min=Math.min(p.camDistSmooth,min);
       jump=Math.max(Math.abs(p.camDistSmooth-previous),jump);
       previous=p.camDistSmooth;
       if(start!==r.activeId&&++post>=14)break;
     }
     p.keys.clear();
     if(!post)throw Error('未通过 '+JSON.stringify([start,d.id,angle,run,p.pos.toArray()]));
     return [+min.toFixed(2),+jump.toFixed(2)];
   };
   const log=[];
   for(const d of a.portals){
     for(const [angle,run] of [[0,false],[.12,false],[-.12,true]]){
       const enter=walk(d,angle,run);
       const leave=walk(r.exitDoor,angle,run);
       log.push([d.id,angle,...enter,...leave]);
     }
   }
   return log;
 });
 console.log(mobile,values);
 if(values.some(([,angle,min,jump,outMin,outJump])=>Math.min(min,outMin)<2||Math.max(jump,outJump)>.16))throw Error('过门镜头过近或突跳');
 if(errors.length)throw Error(errors.join(' '));
 await page.close();
 }
} finally {await browser?.close();await server.httpServer.close()}

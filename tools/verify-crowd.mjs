import {chromium} from 'playwright';
import {preview} from 'vite';
const server=await preview({preview:{host:'127.0.0.1',port:4297,strictPort:true}});
let browser;
try {
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:960,height:540}});
 page.on('pageerror',e=>console.error(e.message));
 await page.goto('http://127.0.0.1:4297/?quality=medium&cam=gate_front');
 await page.waitForFunction(()=>window.__gta,undefined,{timeout:180000});
 console.log(await page.evaluate(()=>{
   __setPaused(true);
   const {characters:c}=__gta;
   const targets=[[190,-74],[-74,-264],[306,-963],[365,-1218],[-440,-245],[1038,-770]];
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
}finally{await browser?.close();server.httpServer.close()}

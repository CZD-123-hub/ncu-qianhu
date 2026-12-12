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
     const people=r.interiorNpcs.map(n=>n.inst).filter(n=>n.studyKind&&!n.visitor);
     if(new Set(people.map(n=>n.studyKind)).size!==3)throw Error('缺少三种活动 '+id);
     for(let i=0;i<45;i++){
       r.update(.05,i*.05);
       for(const n of people){
         n.root.updateMatrixWorld(true);
         const base=n.prop;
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
 if(errors.length)throw Error(errors.join(' '));
 await page.close();
 }
} finally {await browser?.close();await server.httpServer.close()}

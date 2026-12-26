import {preview} from 'vite';
import {chromium} from 'playwright';
import fs from 'node:fs';
const phone=process.env.QA_MOBILE==='1', port=phone?4419:4418;
const server=await preview({preview:{host:'127.0.0.1',port,strictPort:true}});
const folder='.ci-shots/v231/'+(phone?'phone':'desktop');
fs.mkdirSync(folder,{recursive:true});
let browser;
try {
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const page=await browser.newPage({isMobile:phone,hasTouch:phone,viewport:phone?{width:390,height:844}:{width:1024,height:576}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,290))});
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await page.goto((process.env.QA_LIVE_URL||'http://127.0.0.1:'+port+'/')+'?cam=library_door&quality='+(phone?'low':'medium'),{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),undefined,{timeout:280000});
 await page.evaluate(async()=>{__setPaused(true);await __gta.passages.preload();await __enterInterior('library')});
 console.log('ready',folder);
 let visited=0;
 for(const id of ['library','library5','library9','library13','library17','library']){
  if((await page.evaluate(()=>__gta.interiors.activeId))!==id){
   const x=await page.evaluate(id=>{
    const {player:p,passages:a}=__gta;
    p.teleport(-11,7,Math.PI,0,-.08);a.update(.04);
    const panel=document.getElementById('library-lift');
    const btn=panel.querySelector('[data-level="'+id+'"]');
    if(panel.hidden||btn.disabled||panel.getBoundingClientRect().left<0||panel.getBoundingClientRect().right>innerWidth)throw Error('panel '+id);
    btn.click();a.update(.04);
    return btn.getAttribute('aria-pressed');
   },id);
   if(x!=='true')throw Error('楼层选择未生效');
   if(id==='library9'){
     await page.evaluate(()=>__captureJpeg());
     await page.screenshot({path:folder+'/panel.jpg',timeout:120000});
   }
   await page.evaluate(id=>{
    const {interiors:r,player:p,passages:a}=__gta;
    p.teleport(-11,9.5,0);
    for(let j=0;j<45;j++)a.update(.04);
    if(r.activeId!==id||r.link.armed||r.link.floors.filter(m=>m.material.emissiveIntensity>0).length!==1)throw Error('lift '+r.activeId);
   },id);
  }
  const data=await page.evaluate(id=>{
   const {interiors:r,player:p}=__gta;
   p.teleport(0,8,0);
   const list=r.interiorNpcs.map(n=>n.inst).filter(n=>n.borrowing);
   if(list.length!==2)throw Error('读者数量 '+list.length);
   const path=[new Set(),new Set()],before=list.map(n=>n.borrowing.returned);
   if(id==='library'&&before[0])return {restored:before};
   const prev=list.map(n=>n.root.position.clone());
   let jump=0,clashes=0;
   for(let j=0;j<1350;j++){
    r.update(.05,.05*j);
    for(const [i,n] of list.entries()){
     const {seat,book,state}=n.borrowing,pos=n.root.position;
     jump=Math.max(jump,pos.distanceTo(prev[i]));prev[i].copy(pos);
     if(!Number.isFinite(book.position.x+pos.x+pos.z))throw Error('非有限值');
     if(seat&&seat.borrower!==n)throw Error('座位占用异常');
     if(state==='阅读'&&(!seat||Math.hypot(pos.x-seat.x,pos.z-seat.z)>.005||!n.studyKit?.visible||book.visible||n.deskSeat!==seat||n.studyKind!=='book'))throw Error('座位不匹配');
     path[i].add(state);
    }
    if(list[0].root.position.distanceTo(list[1].root.position)<.6)clashes++;
   }
   // 玩家走进已选座位，必须释放旧座并在另一座位完成阅读。
   const first=list[0].borrowing;
   for(let i=0;i<1400&&first.state!=='去座位';i++)r.update(.05);
   const taken=first.seat;
   if(!taken)throw Error(id+' 无选座');
   const prevPlayer=r.playerPos;
   r.playerPos=list[0].root.position.clone().set(taken.x,0,taken.z);
   try{
    for(let i=0;i<1000&&first.state!=='阅读';i++)r.update(.05);
    if(first.state!=='阅读'||taken===first.seat||taken.borrower)throw Error('改选失败 '+id+' '+first.state+' '+taken.x+','+taken.z);
   }finally{r.playerPos=prevPlayer;}
   return {steps:path.map(set=>[...set]),jump,clashes,readers:list.map(n=>[n.borrowing.returned,...n.root.position.toArray(),n.borrowing.state])};
  },id);
  console.log(id,JSON.stringify(data));
  if(data.restored){visited++;break;}
  visited++;
  if(data.readers.some(row=>row[0]<1)||data.jump>.13||data.clashes)errors.push('流程 '+id);
  if(id==='library9'&&data.readers[0][0]){
   for(const state of ['取书','阅读']){
    const pic=await page.evaluate(async state=>{
     const {interiors:r,player:p}=__gta;
     const n=r.interiorNpcs.find(n=>n.inst.borrowing).inst;
     for(let i=0;i<1250&&n.borrowing.state!==state;i++)r.update(.05);
     for(let i=0;i<24;i++)r.update(.05);
     if(p.mode!=='first')p.toggleMode();
     const {x,z}=n.root.position;
     p.teleport(x+1.92,z+(state==='取书'?1.1:.06),state==='取书'?.953:1.365,0,state==='取书'?-.20:-.32);
     p.update(.02);
     const src=__captureJpeg();
     const image=new Image();
     image.src=src;
     await image.decode();
     const canvas=document.createElement('canvas');
     const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,128,72);
     const px=ctx.getImageData(0,0,128,72).data;
     let black=0;
     for(let i=0;i<px.length;i+=4)if(Math.max(px[i],px[i+1],px[i+2])<8)black++;
     if(black>128*72*.32)throw Error(state+' 画面大面积纯黑 '+black);
     return src;
    },state);
    fs.writeFileSync(folder+(state==='取书'?'/shelf.jpg':'/reading.jpg'),Buffer.from(pic.split(',').at(-1),'base64'));
   }
  }
 }
 if(visited!==6)throw Error('未恢复首层');
 if(errors.length)throw Error(JSON.stringify(errors));
 console.log('PASS v231');
}finally{await browser?.close();await server.close()}

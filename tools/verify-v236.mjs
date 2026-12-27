import {preview} from 'vite';
import {chromium} from 'playwright';
import fs from 'node:fs';
const phone=process.env.QA_MOBILE==='1', port=phone?4539:4538;
const server=await preview({preview:{host:'127.0.0.1',port,strictPort:true}});
const folder='.ci-shots/v236/'+(phone?'phone':'desktop');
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
 const result=await page.evaluate(async()=>{
  const {interiors:r,player:p,passages:a}=__gta;
  r.enter('library5');p.teleport(-9,6.6,0);
  const {car,riders}=r.borrowFleet,ids=riders.map(t=>t.book);
  const panel=document.getElementById('library-lift');
  const stops=[],photos=[],counts=[];
  let prev=r.activeId,frames=0,closest=100,clicked=false;
  for(let i=0;i<1150;i++){
    if(!clicked&&riders.every(t=>t.state==='进梯')){
      panel.querySelector('[data-level="library17"]').click();
      if(r.link.id!=='library17')throw Error('选层失败');
      p.teleport(-11,9.22,0,0,-.06);clicked=true;
    }
    a.update(.05);p.update(.05);r.update(.05);
    if(riders.some((t,j)=>t.book!==ids[j]))throw Error('书本身份丢失');
    if(car.guest&&riders.every(t=>t.state==='乘梯')){
      frames++;
      if(frames===20){
        if(p.mode!=='first')p.toggleMode();
        p.update(.02);
        const shot=__captureJpeg();
        const img=new Image();img.src=shot;await img.decode();
        const ctx=document.createElement('canvas').getContext('2d');
        ctx.drawImage(img,0,0,96,64);
        const pixels=ctx.getImageData(0,0,96,64).data;
        const values=[];
        for(let k=1;k<pixels.length;k+=4)values.push(pixels[k]);
        if(Math.max(...values)-Math.min(...values)<65)throw Error('轿厢画面缺少可见细节');
        photos.push(shot);
      }
    }
    for(const t of riders)if(t.inst.root.parent){
      const q=t.inst.root.position;
      closest=Math.min(closest,Math.hypot(q.x-p.pos.x,q.z-p.pos.z));
    }
    if(r.activeId!==prev){
      prev=r.activeId;stops.push(r.link.level);
      counts.push(riders.filter(t=>t.inst.root.parent).length);
      if(r.link.level===17)break;
    }
  }
  if(stops.join()!=='9,13,17'||counts.join()!=='2,1,0'||frames<20||closest<.6||car.guest||r.link.armed)
    throw Error(JSON.stringify({stops,counts,frames,closest,at:p.pos,riders:riders.map(t=>[t.level,t.state,t.inst.root.position])}));
  p.teleport(-9,5.2,0);a.update(.05);
  panel.querySelector('[data-level="library"]').click();
  p.teleport(-11,9.55,0);
  for(let j=0;j<45;j++){a.update(.05);r.update(.05);}
  if(r.activeId!=='library')throw Error('返回门厅失败');
  return {stops,counts,frames,closest,photos};
 });
 const {photos,...stats}=result;
 fs.writeFileSync(folder+'/ride.jpg',Buffer.from(photos[0].split(',').at(-1),'base64'));
 console.log(stats);
 if(errors.length)throw Error(JSON.stringify(errors));
 console.log('PASS v236');
}finally{await browser?.close();await server.close()}

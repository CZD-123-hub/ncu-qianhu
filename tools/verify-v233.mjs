import {preview} from 'vite';
import {chromium} from 'playwright';
import fs from 'node:fs';
const phone=process.env.QA_MOBILE==='1', port=phone?4439:4438;
const server=await preview({preview:{host:'127.0.0.1',port,strictPort:true}});
const folder='.ci-shots/v235/'+(phone?'phone':'desktop');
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
 const result=await page.evaluate(()=>{
  const {interiors:r,player:p,passages:a}=__gta;
  const enter=level=>{r.enter('library'+level);p.teleport(0,8,0);};
  enter(5);
  const t=r.borrowTrip,original=t.book,seen=[],counts=[],states=[],shots=[];
  const {riders,car}=r.borrowFleet;
  if(riders.length!==2||riders[0].book===riders[1].book)throw Error('多人身份');
  let minGap=Infinity,sharedFrames=0;
  const second=new Set();
  const step=()=>{
    a.update(.05);r.update(.05);
    const b=riders[1];
    if(b.state==='乘梯'&&t.state==='乘梯'&&b.level===t.level)sharedFrames++;
    if(b.state==='阅览')second.add(b.level);
    if(b.level===t.level)minGap=Math.min(minGap,t.inst.root.position.distanceTo(b.inst.root.position));
    if(t.seat&&t.seat===b.seat)throw Error('重复占座');
    for(const rider of riders){
      if(['进梯','乘梯','出梯'].includes(rider.state)&&!car.aboard.includes(rider))throw Error('未获通行权');
    }
  };
  for(let frame=0;frame<7400&&t.returned<3;frame++){
    const from=t.level,prev=t.inst.root.position.clone();
    step();
    if(t.book!==original||prev.distanceTo(t.inst.root.position)>.14)throw Error('书本或位置中断 '+t.state);
    if(from!==t.level){
      if(t.inst.root.parent||t.book.parent)throw Error('旧层残留');
      enter(t.level);
      if(t.level!==5){
        const seats=r.seats.filter(s=>s.carrel);
        if(seats.length!==2)throw Error('布局');
        if(t.level===9)p.teleport(seats[0].x,seats[0].z,0);
        counts.push(r.root.children.filter(n=>n.userData.roomBatch).reduce((v,n)=>v+n.count,0));
      }
    }
    if(r.interiorNpcs.filter(n=>n.inst===t.inst).length!==1)throw Error('重复或丢失');
    if(states.at(-1)!==t.state)states.push(t.state);
    if(t.state==='阅览'&&seen.at(-1)!==t.level){
      seen.push(t.level);
      if(p.mode!=='first')p.toggleMode();
      p.teleport(t.seat.x+1.95,t.seat.z+1.57,.94,0,-.28);
      p.update(.02);
      shots.push(__captureJpeg());
      if(t.seat.borrower!==t.inst||t.book.visible||!t.inst.studyKit.visible||
        t.level===9&&t.seat===r.seats.find(s=>s.carrel))throw Error('占座');
      enter(5);step();enter(t.level);step();
      if(t.seat.borrower!==t.inst||!t.inst.studyKit.visible)throw Error('恢复');
    }
  }
  if(seen.join(',')!=='9,13,17'||t.returned!==3||t.level!==5||t.seat||!t.book.visible)
    throw Error(JSON.stringify({seen,states,at:t.inst.root.position,level:t.level}));
  // 留在五楼等待第四次借还，验证不跟随读者时也能完成往返。
  for(let frame=0;frame<2600&&t.returned<4;frame++)step();
  if(t.returned!==4||t.book.parent!==r.root||t.level!==5)throw Error('离屏借还');
  const fleet={sharedFrames,shared:car.shared,second:[...second],minGap,served:car.served,peak:car.peak,returns:riders.map(v=>v.returned)};
  if(sharedFrames<20||!car.shared||minGap<.62||second.size!==3||car.peak<2||riders[1].returned<3)throw Error('调度 '+JSON.stringify(fleet));
  return {fleet,seen,counts,shots,returned:t.returned,resident:r.residentRooms.size};
 });
 const {shots,...stats}=result;
 shots.forEach((data,i)=>fs.writeFileSync(folder+'/level'+stats.seen[i]+'.jpg',Buffer.from(data.split(',').at(-1),'base64')));
 console.log(stats);
 if(errors.length)throw Error(JSON.stringify(errors));
 console.log('PASS v235');
}finally{await browser?.close();await server.close()}

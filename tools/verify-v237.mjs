import {preview} from 'vite';
import {chromium} from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {libraryFleet} from '../src/crossFloorReader.js';
// 构造不停九楼的直达行程，单独验证途中加站及反向延后。
for(const dest of [17,5]){
 const fleet=libraryFleet({link:{level:9,elapsed:0}});
 const {car}=fleet;
 const stops=[];
 car.aboard.push({level:5,stop:13,state:'乘梯',inst:{root:{position:{}}},arrive(n){
   stops.push(n);this.level=n;if(n===13)car.aboard.length=0;
 }});
 for(let i=0;i<25;i++)fleet.update(.05);
 assert.ok(car.level>5&&car.level<9);
 car.request(9,dest);
 for(let i=0;i<200&&!car.call.ready;i++)fleet.update(.05);
 assert.deepEqual(stops,dest===17?[9]:[13]);
 assert.ok(car.call.ready&&car.level===9&&car.join(9,dest));
}
console.log('PASS dispatch');
const phone=process.env.QA_MOBILE==='1', port=phone?4639:4638;
const server=await preview({preview:{host:'127.0.0.1',port,strictPort:true}});
const folder='.ci-shots/v240/'+(phone?'phone':'desktop');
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
  r.enter('library9');p.teleport(-9,6.6,0);
  const {car,riders}=r.borrowFleet,books=riders.map(t=>t.book);
  const panel=document.getElementById('library-lift'),button=document.getElementById('lift-call');
  const stops=[];
  const tick=()=>{a.update(.05);p.update(.05);r.update(.05)};
  const until=fn=>{
    for(let i=0;i<900;i++){
      if(fn())return;
      tick();
    }
    throw Error(JSON.stringify([car.level,car.call,car.guest,r.activeId,p.pos,riders.map(t=>[t.level,t.state])]));
  };
  until(()=>car.inMotion&&car.level>5.1);
  if(panel.hidden||button.hidden||button.getBoundingClientRect().right>innerWidth)throw Error('外呼按钮不可用');
  panel.querySelector('[data-level="library17"]').click();
  button.click();tick();
  if(car.call?.to!==17)throw Error('外呼未登记');
  button.click();tick();
  if(car.call)throw Error('未取消');
  p.teleport(-11,7.5,0);
  button.click();tick();
  if(p.pos.z>6.54)throw Error('未让出下梯通道 '+p.pos.z);
  const bays=r.seats.filter(s=>s.carrel);
  bays.forEach(s=>s.reserved=true);
  const crowd=[-9.15,-8.32,-7.49].map(x=>r._spawnInteriorNpc({x,z:7.35}));
  until(()=>car.call?.ready);
  until(()=>riders[0].state==='等待通行');
  if(riders[0].seat||riders[0].inst.root.position.z>6.5)throw Error('未绕行');
  for(const person of crowd)person.root.visible=false;
  until(()=>riders[0].state==='找座');
  for(let i=0;i<5;i++)tick();
  if(riders[0].seat||!car.call?.ready)throw Error('满座占用电梯');
  bays[1].reserved=false;
  until(()=>riders[0].seat===bays[1]);
  bays[0].reserved=false;
  if(car.level!==9||car.aboard.length!==1||r.link.level!==9)throw Error('未先下后上');
  for(let j=0;j<10;j++)tick();
  p.teleport(-11,9.4,0);tick();
  if(car.guest?.to!==17)throw Error('未同乘');
  let last=9;
  until(()=>{
    if(last!==r.link.level)stops.push(last=r.link.level);
    return last===17;
  });
  if(stops.join()!=='13,17'||car.guest||riders.some((t,i)=>t.book!==books[i]))throw Error('停靠或书本身份异常');
  p.teleport(-9,6.6,0);tick();tick();
  panel.querySelector('[data-level="library5"]').click();
  button.click();tick();
  if(!car.call?.ready)throw Error('同层外呼失败');
  until(()=>!car.call);
  button.click();p.teleport(-7,5,0);tick();
  if(car.call)throw Error('未释放外呼');
  if(p.mode!=='first')p.toggleMode();
  p.teleport(0,-7.7,0,0,-.21);p.update(.05);
  const batches=r.root.children.filter(m=>m.userData.roomBatch);
  const frames=batches.filter(m=>m.material.userData.windowFrame);
  if(frames.length!==1||frames[0].count!==30||r.panes.length!==5)throw Error('窗框合批或窗景异常');
  const east=r.seats.filter(s=>s.study&&s.x>6);
  if(east.length!==12)throw Error('东侧三排座位异常');
  const windowShot=__captureJpeg();
  p.teleport(8.55,4.24,0,0,-.09);p.update(.05);
  const eastView=__captureJpeg();
  p.teleport(2.8,8.14,Math.PI,0,.06);p.update(.05);
  const directory=__captureJpeg();
  p.teleport(-8.6,-3.87,0,0,-.14);p.update(.05);
  const shelves=__captureJpeg();
  const signs=r.root.children.filter(n=>n.userData.signCount);
  if(signs.length!==1||signs[0].userData.signCount!==10)throw Error('标牌批次 '+signs[0]?.userData.signCount);
  p.teleport(10.24,3.95,-Math.PI/2,0,-.12);p.update(.05);
  const archive=__captureJpeg();
  const boxes=batches.reduce((n,m)=>n+m.count,0);
  return {archive,signs:signs[0].userData.signCount,directory,shelves,eastView,frames:frames[0].count,boxes,stops,batches:batches.length,colored:batches.filter(m=>m.instanceColor).reduce((n,m)=>n+m.count,0),shot:windowShot};
 });
 const {shot,archive,directory,shelves,eastView,...stats}=result;
 for(const [name,data] of Object.entries({directory,shelves,eastView,archive}))
   fs.writeFileSync(folder+'/'+name+'.jpg',Buffer.from(data.split(',').at(-1),'base64'));
 fs.writeFileSync(folder+'/window.jpg',Buffer.from(shot.split(',').at(-1),'base64'));
 console.log(stats);
 if(phone&&!stats.colored)throw Error('手机家具未合批');
 if(errors.length)throw Error(JSON.stringify(errors));
 console.log('PASS v237–v240');
}finally{await browser?.close();await server.close()}

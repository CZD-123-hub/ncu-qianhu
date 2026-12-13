import {chromium} from 'playwright';
import {preview} from 'vite';
import assert from 'node:assert/strict';
import {inLesson,mealRush} from '../src/campusRhythm.js';

assert.ok(inLesson(8)&&!inLesson(8.75)&&inLesson(8+55/60)&&!inLesson(12));
assert.ok(mealRush(7)&&mealRush(11.6)&&mealRush(18)&&!mealRush(12.65));
const server=await preview({preview:{host:'127.0.0.1',port:4295,strictPort:true}});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  for(const mobile of [false,true]){
    const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,
      viewport:mobile?{width:390,height:844}:{width:1280,height:720}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const base=process.env.QA_LIVE_URL||'http://127.0.0.1:4295/';
    await page.goto(base+'?cam=gate_front&quality='+(mobile?'low':'medium'));
    await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),undefined,{timeout:210000});
    console.log(mobile,await page.evaluate(async()=>{
      __setPaused(true);
      const {characters:c,player,interiors:r}=__gta;
      const b=c.pedestrians.find(p=>p.leader),a=b?.leader;
      if(!a)throw Error('缺少正门同伴');
      let min=Infinity,max=0,side=0,yielded=0,travel=0,jump=0;
      const observer={x:190,z:-64};
      for(let i=0;i<1800;i++){
        const x=a.wx,z=a.wz,u=b.wx,v=b.wz;
        if(i===46){observer.x=b.wx;observer.z=b.wz-1.65}
        if(i===130){observer.x=190;observer.z=-64}
        c.update(.05,observer,false,8.1,'clear');
        if(!a.inst.root.visible||!b.inst.root.visible||!c.paths.safe(b.wx,b.wz))throw Error('同行者离开安全路线');
        const gap=Math.hypot(a.wx-b.wx,a.wz-b.wz);
        if(i>0){
          min=Math.min(min,gap);max=Math.max(max,gap);
          travel+=Math.hypot(x-a.wx,z-a.wz);
          jump=Math.max(jump,Math.hypot(u-b.wx,v-b.wz));
        }
        if(b.angle>1.1)yielded++;
        if(b.angle<.2&&gap>.85&&gap<1.28)side++;
      }
      const stats={min,max,side,yielded,travel,jump};
      if(min<.62||max>2.75||side<850||!yielded||travel<70||jump>.21)throw Error('同行异常 '+JSON.stringify(stats));
      await __enterInterior('canteen');
      player.pos.set(100,0,100);
      r.hour=11.9;
      const seats=r.seats.filter(s=>s.x> -3.5&&s.x< -2&&s.yaw===0);
      const line=r.interiorNpcs.filter(n=>n.inst.queued).map(n=>n.inst);
      if(seats.length!==6||line.length!==3)throw Error('餐厅座位或队列变化');
      for(const s of seats)s.reserved=true;
      for(let i=0;i<240;i++)r.update(.05,i*.05);
      if(!line[0].waitingForSeat||line.some(p=>p.meals)||seats.some(s=>!s.reserved))throw Error('满座时抢占座位');
      const available=seats.find(s=>s.z<0);
      available.reserved=false;
      for(let i=0;i<620;i++)r.update(.05,12+i*.05);
      if(!line[0].meals||seats.some(s=>s!==available&&!s.reserved))throw Error('未切换邻桌或释放他人座位');
      for(const s of seats)if(s!==available)s.reserved=false;
      for(let i=0;i<1700;i++)r.update(.05,43+i*.05);
      if(line.some(p=>!p.meals))throw Error('恢复供餐后队列停滞 '+line.map(p=>p.meals));
      r.exit();
      await __enterInterior('classroom');
      player.pos.set(100,0,100);
      r.hour=8.3;
      for(let i=0;i<1650;i++)r.update(.05,i*.05);
      if(!r.seats.some(s=>s.reserved))throw Error('上课提前离开');
      r.hour=8.8;
      for(let i=0;i<64;i++)r.update(.05,83+i*.05);
      if(r.seats.some(s=>s.reserved))throw Error('下课未释放座位');
      return {...stats,meals:line.map(p=>p.meals)};
    }));
    if(errors.length)throw Error(errors.join(' / '));
    await page.close();
  }
}finally{await browser?.close();server.httpServer.close()}

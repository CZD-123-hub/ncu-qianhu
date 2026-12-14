// 先构建，再用 CHROMIUM_BIN 指向本地浏览器。可用 DIST 指向旧构建做同机位对照。
import { chromium } from 'playwright';
import { preview } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import {classFlow} from '../src/campusRhythm.js';
assert(classFlow(7.95)>.95&&classFlow(8.35)===0&&classFlow(8.78)>.9&&classFlow(22)===0);
const out=process.env.OUT||'.ci-shots/locker';
mkdirSync(out,{recursive:true});
const server=await preview({build:{outDir:process.env.DIST||'dist'},preview:{host:'127.0.0.1',port:4317,strictPort:true}});
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  for(const quality of (process.env.TIERS||'low,medium').split(',')){
    const mobile=quality==='low';
    const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1.25,
      viewport:mobile?{width:390,height:844}:{width:832,height:468}});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    console.log('加载画质',quality);
    await page.goto('http://127.0.0.1:4317/?cam=dorm_zone&quality='+quality);
    await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),null,{timeout:300000});
    await page.evaluate(()=>{__setPaused(true);__setTime(11.9)});
    const {stats,shots}=await page.evaluate(mobile=>{
      const {characters:c,player,journeys}=__gta;
      if(!__setCam('locker_stop'))throw Error('快递柜机位缺失');
      const bike=c.cyclists.find(r=>r.locker),s=bike.locker;
      const tick=(observer=player.pos)=>c.update(.05,observer,false,11.9,'clear');
      if(player.mode!=='first')player.toggleMode();
      const shots={},stats={unsafe:0,blocked:false,resumed:false,maxStep:0};
      const actor=journeys.actors[0];
      actor.inst.root.visible=true;
      actor.inst.root.position.set(bike.ax+(bike.bx-bike.ax)*bike.t+2,0,bike.az+.7);
      bike.dir=1;bike.started=false;
      tick();
      if(!bike.wait)throw Error('未礼让跨楼行人');
      actor.inst.root.visible=false;
      let spin,last,previous;
      stats.maxParcelStep=0;
      stats.carried=false;
      for(let i=0;i<1600;i++){
        tick();
        if(s.elapsed==null){
          if(s.served&&!s.locked&&bike.visualSpeed>1){stats.resumed=true;break;}
          continue;
        }
        const t=s.elapsed;
        spin??=bike.vehicle.frontWheel.rotation.x;
        if(t>2.3&&t<16.95&&!s.locked)throw Error('离车未锁');
        if(spin!==bike.vehicle.frontWheel.rotation.x)throw Error('停车时车轮转动');
        if(s.parcel.visible){
          const point=s.parcel.getWorldPosition(player.pos.clone());
          if(previous)stats.maxParcelStep=Math.max(stats.maxParcelStep,point.distanceTo(previous));
          previous=point;
          if(t>11.5&&t<14.5){
            stats.carried=true;
            if(Math.abs(Math.hypot(s.wx-point.x,s.wz-point.z)-.36)>.04)throw Error('包裹离手');
          }
        }
        if(!c.paths.safe(s.wx,s.wz))stats.unsafe++;
        if(last)stats.maxStep=Math.max(stats.maxStep,Math.hypot(s.wx-last.x,s.wz-last.z));
        last={x:s.wx,z:s.wz};
        if(t>2.65&&!shots.view)shots.view=__captureJpeg(.9);
        if(t>3&&!stats.blocked){
          for(let k=0;k<15;k++)tick({x:s.wx+.52,z:s.wz});
          if(t!==s.elapsed)throw Error('挡路未等待');
          stats.blocked=true;
        }
        for(const [key,time] of [['park',.39],['walk',3.95],['locker',7.25],['open',8.24],['pickup',9.18],['return',12.9],['load',15.86],['ride',19.05]]){
          if(t>=time&&!shots[key]){
            const detail=['open','pickup','return','load','ride'].includes(key);
            const x=mobile||detail?s.wx:-503.4;
            shots[key]=__captureJpeg(.9,detail?[x+1.45,1.74+bike.root.position.y,s.wz+2.65,x+(key==="return"?-.29:key==="load"?-.2:.22),1+bike.root.position.y,s.wz-.12]:[x+.75,2.02+bike.root.position.y,-134.8,x,1+bike.root.position.y,-140.4]);
          }
        }
      }
      if(!s.loaded||s.parcel.parent!==bike.vehicle.fork||s.slot.visible)throw Error('车篮或柜门状态异常');
      const count=h=>{
        c.update(.05,player.pos,false,h,'clear');
        c.update(.05,{x:304,z:-958},false,h,'clear');
        return c.pedestrians.filter(p=>p.zone==='class'&&p.inst.root.visible).length;
      };
      stats.quiet=count(8.35);stats.rush=count(8.78);
      return {shots,stats};
    },mobile);
    console.log(quality,stats,Object.keys(shots));
    for(const [key,data] of Object.entries(shots))
      writeFileSync(out+'/'+quality+'-'+key+'.jpg',Buffer.from(data.split(',')[1],'base64'));
    assert(stats.resumed&&stats.blocked&&stats.maxStep<.15&&stats.unsafe===0&&Object.keys(shots).length===9&&stats.carried&&stats.maxParcelStep<.23&&stats.rush>stats.quiet);
    assert.deepEqual(errors,[]);
    await page.close();
  }
}finally{await browser?.close();server.httpServer.close()}

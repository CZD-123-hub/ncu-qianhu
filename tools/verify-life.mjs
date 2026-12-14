// 先构建，再用 CHROMIUM_BIN 指向本地浏览器。可用 DIST 指向旧构建做同机位对照。
import { chromium } from 'playwright';
import { preview } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

import {crossingAhead} from '../src/campusRhythm.js';

const crossing=(wx,wz,vx,vz)=>crossingAhead({wx:0,wz:0,speed:4},0,-1,[{wx,wz,vx,vz}]);
assert(crossing(1.7,-4,-1.4,0));
assert(!crossing(1.7,-4,1.4,0));
assert(!crossing(0,2,0,0));
assert(!crossing(0,-8,0,0));
assert(crossing(.4,-2,0,0));

const out=process.env.OUT||'.ci-shots/life';
mkdirSync(out,{recursive:true});
const server=await preview({build:{outDir:process.env.DIST||'dist'},preview:{host:'127.0.0.1',port:4315,strictPort:true}});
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
    await page.goto('http://127.0.0.1:4315/?cam=dorm_zone&quality='+quality);
    await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),null,{timeout:300000});
    await page.evaluate(()=>{__setPaused(true);__setTime(11.9)});
    for(const place of ['dorm','dining']){
      const {stats,shots}=await page.evaluate(place=>{
        const {characters:c,player}=__gta;
        __setCam(place==='dorm'?'dorm_zone':'canteen_front');
        const a=c.pedestrians.find(p=>p.pair===place),b=c.pedestrians.find(p=>p.leader===a);
        if(!a||!b)throw Error('生活区同伴缺失');
        const bike=c.cyclists.find(p=>p.ax===(place==='dorm'?-548:-442));
        const shots={};
        const capture=(name,x,y,z)=>{
          shots[name]=__captureJpeg(.92,[x+3.3,y+1.55,z+3.5,x,y+.97,z]);
        };
        let travel=0,side=0,unsafe=0,maxGap=0;
        for(let i=0;i<1500;i++){
          const x=a.wx,z=a.wz;
          c.update(.05,player.pos,false,11.9,'clear');
          const gap=Math.hypot(a.wx-b.wx,a.wz-b.wz);
          if(i)travel+=Math.hypot(a.wx-x,a.wz-z);
          if(!c.paths.safe(b.wx,b.wz)||!b.inst.root.visible)unsafe++;
          maxGap=Math.max(maxGap,gap);
          if(gap>.8&&gap<1.4&&b.angle<.2){
            side++;
            if(i>50&&!shots.pair)capture('pair',(a.wx+b.wx)/2,a.inst.root.position.y,(a.wz+b.wz)/2);
          }
        }
        for(let i=0;i<45;i++){
          const yaw=bike.root.rotation.y;
          c.update(.05,{x:bike.wx-Math.sin(yaw)*2,z:bike.wz-Math.cos(yaw)*2},false,11.9,'clear');
        }
        const support=bike.footSupport;
        const footError=bike.inst.bones.lFoot.getWorldPosition(player.pos.clone()).distanceTo(support.point);
        if(bike.visualSpeed!==0||support.weight<.95)throw Error('停车未站稳');
        capture('stop',bike.wx,bike.root.position.y,bike.wz);
        for(let i=0;i<100;i++)c.update(.05,{x:bike.wx+12,z:bike.wz+12},false,11.9,'clear');
        return {stats:{place,x:a.wx,z:a.wz,bx:b.wx,bz:b.wz,travel,side,unsafe,maxGap,footError,speed:bike.visualSpeed},shots};
      },place);
      console.log(quality,stats);
      for(const [name,data] of Object.entries(shots))
        writeFileSync(out+'/'+quality+'-'+place+'-'+name+'.jpg',Buffer.from(data.split(',')[1],'base64'));
      assert(stats.travel>80&&stats.side>700&&stats.unsafe===0&&stats.maxGap<2.75,'同行路线异常');
      assert(stats.footError<.045&&stats.speed>1,'撑脚或起步异常');
      assert.deepEqual(errors,[]);
    }
    await page.close();
  }
}finally{await browser?.close();server.httpServer.close()}

// 先构建，再用 CHROMIUM_BIN 指向本地浏览器。可用 DIST 指向旧构建做同机位对照。
import { chromium } from 'playwright';
import { preview } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import assert from 'node:assert/strict';

const out=process.env.OUT||'.ci-shots/gate-light';
mkdirSync(out,{recursive:true});
const server=await preview({build:{outDir:process.env.DIST||'dist'},preview:{host:'127.0.0.1',port:4304,strictPort:true}});
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  for(const quality of (process.env.TIERS||'low,high').split(',')){
    const campus=process.env.SURFACES==='campus';
    const surfaces=campus||process.env.SURFACES==='1';
    const mobile=quality==='low';
    const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1.25,
      viewport:mobile?{width:390,height:844}:{width:832,height:468}});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    console.log('加载画质',quality);
    await page.goto('http://127.0.0.1:4304/?cam=gate_detail&quality='+quality);
    await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),null,{timeout:300000});
    await page.evaluate(()=>__setPaused(true));
    console.log('场景就绪',quality);
    let dryRoad;
    const views=process.env.SURFACES==='fronts' ? [
      ['dorm','dorm_zone',15,'clear'],['dormNight','dorm_zone',21,'clear'],
      ['dining','canteen_front',19.8,'clear'],
      ['side','dorm_side',17,'after_rain'],['close',{x:-522,z:-148,yaw:0,pitch:.25},13,'clear'],
      ['eye','wisdom_eye',14,'clear'],['eyeNight','wisdom_eye',20,'clear'],
      ['humanities','humanities',14,'clear'],['tech','zhihua',16,'clear']
    ] : process.env.SURFACES==='lake' ? [
      ['lake','library_lakeside',15,'clear'],['lights','library_lakeside',21,'clear'],
      ['dusk','library_lakeside',18,'after_rain'],['slope','library_slope',14,'clear'],
      ['flowers',{x:-54,z:-170,yaw:-2.55,pitch:-.45},14,'clear'],
      ['entry','library_door',10,'clear'],['bank','runxi_bridge',11,'clear'],
      ['winter','library_slope',14,'clear']
    ] : process.env.SURFACES==='world' ? [
      ['gate','gate_front',14,'clear'],['lake','library_lakeside',15,'clear'],
      ['dusk','library_lakeside',18,'after_rain'],['night','library_front',21,'clear'],
      ['bank','runxi_bridge',11,'clear'],['block','dorm_link',15,'clear'],
      ['rain','gate_guard',10,'rain'],['lights','library_lakeside',21,'clear']
    ] : campus ? [
      ['dorm',{x:-522,z:-158.5,yaw:.25,pitch:-.12},14,'clear'],
      ['stand',{x:957,z:-827,yaw:-1.5,pitch:-.22},15,'clear'],
      ['track',{x:1080,z:-831,yaw:1.1,pitch:-.52},14,'clear'],
      ['deck',{x:378,z:-1217,yaw:-.83,pitch:-.62},15,'clear'],
      ['deckWet',{x:378,z:-1217,yaw:-.83,pitch:-.62},15,'after_rain'],
      ['rail',{x:379,z:-1221.6,yaw:.56,pitch:-.32},14,'clear'],
      ['trees','red_path',14,'clear'],
      ['green','dorm_link',16,'after_rain'],
    ] : surfaces ? [
      ['base',{x:204,z:-97.8,yaw:0,pitch:-.29},10.2,'clear'],
      ['plaza',{x:189,z:-81,yaw:-.28,pitch:-.52},14,'clear'],
      ['dry',{x:208,z:-159,yaw:0,pitch:-.28},15,'clear'],
      ['rain',{x:208,z:-159,yaw:0,pitch:-.28},15,'after_rain'],
      ['glass',{x:198,z:-169,yaw:-.18,pitch:.04},15,'after_rain'],
      ['library','library_door',17,'clear'],
    ] : [
      ['base',{x:204,z:-97.8,yaw:0,pitch:-.22},10.2,'clear'],
      ['day','gate_detail',10.2,'clear'],['pier','gate_wings',15,'clear'],
      ['wet','gate_front',16,'after_rain'],['night','gate_entry',20,'clear'],
      ...(quality==='high'?[['noAO','gate_detail',10.2,'clear']]:[])
    ];
    if(process.env.VIEW)assert.ok(views.some(([key])=>key===process.env.VIEW));
    for(const [name,cam,h,weather] of views){
      if(process.env.VIEW&&name!==process.env.VIEW)continue;
      await page.evaluate(async({name,cam,h,weather})=>{
        if(name==='winter')__setSeason('winter');
        if(name==='noAO'){
          // 直出高画质可能默认关闭 AO，先确认按钮能开启，再验证关闭。
          const button=document.getElementById('btn-toggle-ao');
          if(!__perfStats().ao)button.click();
          if(!__perfStats().ao)throw new Error('AO 未开启');
          button.click();
        }
        if(!__setCam(cam))throw new Error('无效机位 '+name);
        __setTime(h);__setWeather(weather);
        const {env}=__gta;
        await env._ensureHdri(env.activeHdriKey);
        await window.__prepareDetail();
      },{name,cam,h,weather});
      const {data,stats,alignment}=await page.evaluate(({name,surfaces})=>{
        const toggle=(name==='base'||surfaces)&&__gta.player.mode!=='first';
        if(toggle)__gta.player.toggleMode();
        const data=__captureJpeg(.92);
        if(toggle)__gta.player.toggleMode();
        const {sun,sunDir}=__gta.env;
        return {data,stats:__perfStats(),alignment:sun.position.clone().sub(sun.target.position).normalize().dot(sunDir)};
      },{name,surfaces});
      const buf=Buffer.from(data.split(',')[1],'base64');
      writeFileSync(out+'/'+quality+'-'+name+'.jpg',buf);
      const {channels}=await sharp(buf).stats();
      const mean=Math.round(channels[1].mean);
      console.log(quality,name,mean,stats.calls,stats.triangles,stats.ao,errors);
      if(name==='dry')dryRoad=mean;
      if(name==='rain'&&dryRoad!==undefined)assert.ok(mean<dryRoad-2,'雨后车道没有明显变暗');
      assert.ok(alignment>.999&&mean>4&&mean<250&&channels[1].stdev>5);
      assert.deepEqual(errors,[]);
      if(name==='noAO')assert.equal(stats.ao,false);
    }
    await page.close();
  }
} finally { await browser?.close();server.httpServer.close(); }

import fs from 'node:fs';
import {preview} from 'vite';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const dir='.ci-shots/'+process.argv[2];
fs.mkdirSync(dir,{recursive:true});
const mobile=!!process.env.MOBILE;
const srv=await preview({preview:{host:'127.0.0.1',port:0}});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:true});
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:810},isMobile:mobile,hasTouch:mobile});
  const errors=[];
  if(process.env.TRACE){
    page.on('pageerror',e=>console.log(e.message));
    page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))});
  }
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  const url=(process.env.SITE||srv.resolvedUrls.local[0])+'?clean=1&cam=gate_front&weather=clear&time=15&quality='+(process.env.TIER||'low');
  await page.goto(url+(process.env.EXTRA||''));
  if(process.env.TRACE)setInterval(async()=>{if(!page.isClosed())console.log(await page.evaluate(()=>document.body.innerText.slice(-145)).catch(()=>''))},15000).unref();
  await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),null,{timeout:210000});
  console.log(await page.evaluate(()=>[document.querySelector('script[type=module]').src,__perfStats()]));
  if(process.env.FIRST)await page.evaluate(()=>{if(__gta.player.mode!=='first')__gta.player.toggleMode()});
  const visits={angle:{x:-197,z:-855,yaw:.8,pitch:.17},corner:{x:-339,z:-414,yaw:1.03,pitch:.25},garden:{x:-229,z:-862,yaw:-.75,pitch:.07}};
  if(process.env.INTERIOR){
    await page.evaluate(async()=>{
      __setPaused(true);
      await __enterInterior('library');
      if(!__gta.interiors.activeId)throw Error('图书馆未载入');
    });
    fs.writeFileSync(dir+'/inside.jpg',Buffer.from((await page.evaluate(()=>__captureJpeg(.95))).split(',')[1],'base64'));
    assert.deepEqual(errors,[]);
  }
  const rows=[];
  const stops=(process.env.STOPS||'teaching_1,angle,corner,garden,teaching_2,gate_front,gate_verge,library_front,library_lakeside,motto_wall').split(',');
  if(process.env.CHECK_POST)stops.push('library_lakeside_post');
  for(const id of stops){
    if(id.endsWith('_post')){
      await page.evaluate(()=>{if(!__perfStats().ao)document.getElementById('btn-toggle-ao').click()});
      await page.waitForFunction(()=>__perfStats().ao);
      await page.waitForTimeout(2000);
    }
    await page.evaluate(async ([cam,time])=>{
      __setPaused(true);__setTime(time);assertCam();
      function assertCam(){if(!__setCam(cam))throw Error(JSON.stringify(cam))}
      await __prepareDetail();
      __captureJpeg(.4);
    },[visits[id]||id.replace(/_post$/,''),Number(process.env.HOUR||15)]);
    if(process.env.PROBE)console.log(await page.evaluate(()=>{
      const {env,renderer,player}=__gta,l=env.sun,s=l.shadow;
      return {shadow:renderer.shadowMap.enabled,sun:l.castShadow,map:s.map?.width,quality:env.quality.id,
        target:l.target.position.toArray(),eye:player.pos.toArray(),dir:env.sunDir.toArray(),intensity:l.intensity,
        trees:player.scene.getObjectByName('realistic-trees').children.filter(x=>x.visible&&x.castShadow).length,
        coord:player.pos.clone().applyMatrix4(s.matrix).toArray()};
    }));
    const data=await page.evaluate(()=>__captureJpeg(.95));
    fs.writeFileSync(dir+'/'+id+'.jpg',Buffer.from(data.split(',')[1],'base64'));
    await page.evaluate(()=>__setPaused(false));
    await page.waitForTimeout(700);
    if(process.env.PROBE)continue;
    await page.keyboard.down('w');
    const row=await page.evaluate(async()=>{
      const f=[],p=__gta.player.pos,origin=p.clone();
      const start=performance.now();let last=start;
      while(last-start<2300){
        await new Promise(r=>requestAnimationFrame(r));
        const now=performance.now();f.push(now-last);last=now;
      }
      const {calls,triangles,dpr}=__perfStats();
      return {calls,triangles,dpr,meters:+origin.distanceTo(p).toFixed(2),fps:+(1000*f.length/(last-start)).toFixed(1),p95:+f.sort((a,b)=>a-b)[Math.ceil(.95*f.length)-1].toFixed(1)};
    });
    await page.keyboard.up('w');
    if(id.endsWith('_post'))fs.writeFileSync(dir+'/post.json',JSON.stringify(row));
    else rows.push({id,...row});
    console.log(id,JSON.stringify(row));
    fs.writeFileSync(dir+'/stats.json',JSON.stringify(rows,null,2));
    assert.deepEqual(errors,[]);
  }
}finally{await browser?.close();srv.httpServer.close()}

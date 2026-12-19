import {chromium} from 'playwright';
import {preview} from 'vite';
import assert from 'node:assert/strict';
const server=process.env.QA_LIVE_URL?null:await preview({preview:{host:'127.0.0.1',port:4396,strictPort:true}});
const base=process.env.QA_LIVE_URL||'http://127.0.0.1:4396/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'?cam=library_corner&view=first&quality=low',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),undefined,{timeout:210000});
  await page.waitForFunction(()=>Math.abs(__gta.player.camera.position.x+103)<.2,undefined,{timeout:60000});
  const stats=await page.evaluate(()=>{
    const {player:p,characters:c}=__gta;
    const camera=p.camera;
    camera.updateMatrixWorld();
    const top=p.pos.clone().set(-133,75.45,-264).project(camera);
    const foot=p.pos.clone().set(-133,16.5,-264).project(camera);
    const corners=[];
    for(const x of [-152,-117])for(const z of [-286,-245])
      corners.push(p.pos.clone().set(x,75.45,z).project(camera).toArray());
    p.targetYaw+=.4;
    return {corners,safe:c.paths.safe(p.pos.x,p.pos.z),eye:camera.position.toArray(),top:top.toArray(),foot:foot.toArray()};
  });
  console.log(stats);
  assert.ok(stats.safe&&stats.top[1]>stats.foot[1]);
  for(const point of [stats.top,stats.foot,...stats.corners])assert.ok(point.every(v=>Math.abs(v)<1));
  await page.waitForFunction(()=>__gta.player.camera.zoom===1,undefined,{timeout:120000});
  assert.deepEqual(errors,[]);
}finally{await browser?.close();await server?.close();}

import {chromium} from 'playwright';
import {preview} from 'vite';
import assert from 'node:assert/strict';
const server=process.env.QA_LIVE_URL?null:await preview({preview:{host:'127.0.0.1',port:4393,strictPort:true}});
const base=process.env.QA_LIVE_URL||'http://127.0.0.1:4393/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await browser.newPage({viewport:{width:1017,height:529}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'?cam=library_shore_photo&view=first&quality=low',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),undefined,{timeout:210000});
  await page.waitForFunction(()=>Math.abs(__gta.player.camera.position.x-92)<.2,undefined,{timeout:60000});
  const stats=await page.evaluate(()=>{
    const {player:p,characters:c}=__gta;
    const camera=p.camera;
    camera.updateMatrixWorld();
    const top=p.pos.clone().set(-117.2,75.45,-246).project(camera);
    const values={safe:c.paths.safe(p.pos.x,p.pos.z),fov:camera.getEffectiveFOV(),eye:camera.position.toArray(),
      pixel:[(top.x+1)*508.5,(1-top.y)*264.5]};
    // 和鼠标转向一致，驱动目标角，避免平滑器把单帧偏转抵消。
    p.targetYaw+=.4;
    return values;
  });
  console.log(stats);
  assert.ok(stats.safe&&Math.abs(stats.fov-38.53)<.05);
  assert.ok(Math.hypot(stats.pixel[0]-536,stats.pixel[1]-92)<10);
  await page.waitForFunction(()=>__gta.player.camera.zoom===1,undefined,{timeout:120000});
  assert.deepEqual(errors,[]);
}finally{await browser?.close();await server?.close();}

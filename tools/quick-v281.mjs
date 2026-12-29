import {preview} from 'vite';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const server=await preview({preview:{host:'127.0.0.1',port:4581}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--ignore-gpu-blocklist']});
fs.mkdirSync('.ci-shots/281',{recursive:true});
try{
  await Promise.all([true,false].map(async mobile=>{
    const id=mobile?'phone':'desktop';
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:900,height:506},isMobile:mobile,hasTouch:mobile});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    page.on('requestfailed',r=>errors.push(r.url()));
    await page.goto(server.resolvedUrls.local[0]+'?clean=1&cam=gate_front&quality='+(mobile?'low&view=first':'medium'));
    await page.waitForFunction(()=>window.__captureJpeg&&!document.getElementById('loading-screen'),null,{timeout:210000});
    await page.evaluate(()=>__setPaused(true));
    for(const cam of ['gate_front','gate_verge','gate_exit','gate_island']){
      const result=await page.evaluate(async name=>{
        if(!__setCam(name))throw Error(name);
        await __prepareDetail();
        const {meadow,player,physics}=__gta;
        for(let i=0;i<40;i++)meadow.update(2,player.pos,.016);
        const t=physics.terrain;
        const heights=[];
        for(const x of [174,208])for(let j=0;j<8;j++){
          const z=-195.5-j*.5;
          heights.push(t.street.height(x,z,-Infinity)-t.getHeight(x,z));
        }
        const visible=['arcade','gate-verge'].map(key=>player.scene.getObjectByName('detail-'+key)?.visible);
        return {pic:__captureJpeg(.87),visible,heights,instances:meadow.group.children.map(c=>c.count)};
      },cam);
      fs.writeFileSync('.ci-shots/281/'+id+'-'+cam+'.jpg',Buffer.from(result.pic.split(',')[1],'base64'));
      console.log(id,cam,result.visible,result.instances,Math.min(...result.heights));
      if(cam==='gate_front')assert(result.visible[0]);
      if(cam==='gate_verge')assert(result.visible[1]);
      assert(result.heights.every(h=>h>.195&&h<.26));
      assert.deepEqual(errors,[]);
    }
    await page.close();
  }));
}finally{await browser.close();server.httpServer.close()}

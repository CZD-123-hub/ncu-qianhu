import {preview} from 'vite';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const server=await preview({preview:{host:'127.0.0.1',port:4593}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--ignore-gpu-blocklist']});
fs.mkdirSync('.ci-shots/290',{recursive:true});
try{
  await Promise.all((process.env.DESKTOP_ONLY?[false]:[true,false]).map(async mobile=>{
    const id=mobile?'phone':'desktop';
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:900,height:506},isMobile:mobile,hasTouch:mobile});
    // 固定网络档位以复核桌面高清包，弱网降级单独在 verify-v290 验证。
    if(!mobile)await page.addInitScript(()=>{
      if(navigator.connection)Object.defineProperty(navigator.connection,'effectiveType',{value:'4g'});
    });
    const errors=[],assets=[],booths=[];
    page.on('request',r=>{if(r.url().includes('/models/guard-kit'))booths.push(r.url())});
    page.on('request',r=>{if(r.url().includes('/models/gate-island'))assets.push(r.url())});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    page.on('requestfailed',r=>errors.push(r.url()));
    await page.goto(server.resolvedUrls.local[0]+'?clean=1&cam=gate_front&quality='+(mobile?'low&view=first':'medium'));
    await page.waitForFunction(()=>window.__captureJpeg&&!document.getElementById('loading-screen'),null,{timeout:210000});
    await page.evaluate(()=>__setPaused(true));
    for(const cam of ['gate_front','gate_verge','gate_booth','gate_lane','gate_court','gate_garden']){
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
        const visible=['arcade','gate-verge','gate-island','guard-kit'].map(key=>player.scene.getObjectByName('detail-'+key)?.visible);
        const aerial=name==='gate_verge'?__captureJpeg(.9,[191,t.getHeight(191,-122)+15,-122,191,t.getHeight(191,-176)+1,-176],49):null;
        return {aerial,blinds:player.scene.getObjectByName('gate-blinds')?.count,desks:player.scene.getObjectByName('gate-workstations')?.count,shrubs:player.scene.getObjectByName('gate-bed-shrubs')?.count,tufts:player.scene.getObjectByName('gate-bed-grass')?.count,pic:__captureJpeg(.87),visible,heights,instances:meadow.group.children.map(c=>c.count)};
      },cam);
      fs.writeFileSync('.ci-shots/290/'+id+'-'+cam+'.jpg',Buffer.from(result.pic.split(',')[1],'base64'));
      if(result.aerial)fs.writeFileSync('.ci-shots/290/'+id+'-gate_axis.jpg',Buffer.from(result.aerial.split(',')[1],'base64'));
      console.log(id,cam,result.visible,result.instances,Math.min(...result.heights));
      if(cam==='gate_front'){
        assert(result.visible[0]);
        assert.equal(booths.length,0);
        if(mobile)assert.equal(assets.length,0);
      }
      if(cam==='gate_court'||cam==='gate_garden'){
        assert(result.visible[2]);
        assert.equal(assets.length,1);
        assert(assets[0].endsWith(mobile?'gate-island.lod.glb?v=284':'gate-island.glb?v=284'));
      }
      if(cam==='gate_booth'||cam==='gate_lane'){
        assert(result.visible[3]);
        assert.equal(result.blinds,8);
        assert.equal(result.desks,8);
        assert.equal(result.shrubs,mobile?20:48);
        assert.equal(result.tufts,mobile?24:60);
        assert.equal(booths.length,1);
        assert(booths[0].endsWith(mobile?'guard-kit.lod.glb?v=290':'guard-kit.glb?v=290'));
      }
      if(cam==='gate_verge')assert(result.visible[1]);
      assert(result.heights.every(h=>h>.195&&h<.26));
      assert.deepEqual(errors,[]);
    }
    await page.close();
  }));
}finally{await browser.close();server.httpServer.close()}

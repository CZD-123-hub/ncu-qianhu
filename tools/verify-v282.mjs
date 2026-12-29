// npm run build 后用已安装的 Playwright 运行，可指定 CHROMIUM_BIN。
import {preview} from 'vite';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
mkdirSync('.ci-shots',{recursive:true});
const server=await preview({preview:{port:4582,host:'127.0.0.1'}});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:[]});
  async function check(mode,failures){
    const mobile=mode!=='desktop';
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:860,height:480},isMobile:mobile,hasTouch:mobile});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.addInitScript(n=>{
      const real=HTMLCanvasElement.prototype.getContext;
      window.tries=[];
      HTMLCanvasElement.prototype.getContext=function(type,opts){
        if(this.id==='game-canvas'&&type==='webgl2'){
          tries.push([opts.powerPreference,opts.antialias]);
          if(tries.length===4&&n>=4)this.dispatchEvent(new WebGLContextEvent('webglcontextcreationerror',{statusMessage:'模拟驱动拒绝'}));
          if(tries.length===2&&n>=2)throw Error('simulated denial');
          if(tries.length<=n)return null;
        }
        return real.apply(this,arguments);
      };
    },failures);
    await page.goto(server.resolvedUrls.local[0]+'?cam=gate_front&quality='+(mobile?'high':'medium')+'&ao=1',{waitUntil:'domcontentloaded'});
    if(mode==='error'){
      const failed=page.locator('#loading-screen.is-error');
      await failed.waitFor();
      assert.equal(await page.locator('#loading-pct').isVisible(),false);
      assert.equal(await page.evaluate(()=>tries.length),4);
      assert.match(await page.locator('#startup-details p').textContent(),/模拟驱动拒绝/);
      await page.screenshot({path:'.ci-shots/v291-error.jpg'});
      await page.setViewportSize({width:740,height:340});
      await page.locator('#startup-retry').click();
      await page.waitForURL(/quality=low/);
      await failed.waitFor();
      assert.match(page.url(),/ao=0/);
      assert.match(page.url(),/compat=1/);
      assert.match(page.url(),/cam=gate_front/);
      assert.deepEqual(await page.evaluate(()=>tries[0]),['default',false]);
      assert.ok((await page.request.get(new URL(await page.locator('.startup-options a[target="_blank"]').getAttribute('href'),page.url()).href)).ok());
      await page.screenshot({path:'.ci-shots/v291-landscape.jpg'});
      await page.locator('a[href="./campus-view/"]').click();
      for(let i=0;i<6;i++){
        await page.locator('img').evaluate(image=>image.decode());
        await page.locator('#next').click();
      }
      assert.match(await page.locator('figcaption').textContent(),/01 \/ 06/);
    }else{
      await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),null,{timeout:210000});
      const info=await page.evaluate(()=>{
        __setPaused(true);
        const {renderer,ui}=__gta;
        return {tries,active:renderer.domElement===document.getElementById('game-canvas')&&!renderer.getContext().isContextLost(),ao:ui.getAoEnabled(),shadow:renderer.shadowMap.enabled};
      });
      console.log(mode,JSON.stringify(info));
      assert.ok(info.active);
      assert.equal(info.tries.length,failures+1);
      if(failures)assert.ok(!info.ao&&!info.shadow);
      await page.screenshot({path:'.ci-shots/v291-'+mode+'.jpg'});
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log(mode,'OK');
  }
  await check('error',4);
  await Promise.all([check('desktop',0),check('mobile',3)]);
}finally{
  await browser?.close();
  server.httpServer.close();
}

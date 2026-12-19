import {preview} from 'vite';
import {chromium} from 'playwright';
const server=await preview({preview:{host:'127.0.0.1',port:Number(process.env.SOAK_PORT||4397),strictPort:true}});
let browser;
try{
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const desktop=process.env.SOAK_DESKTOP==='1';
  const width=Number(process.env.SOAK_WIDTH||1280);
  const page=await browser.newPage({isMobile:!desktop,hasTouch:!desktop,viewport:desktop?{width,height:Math.round(width*9/16)}:{width:360,height:640}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto(server.resolvedUrls.local[0]+'?quality='+(process.env.SOAK_QUALITY||(desktop?'medium':'low'))+'&cam=gate_front',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),undefined,{timeout:360000});
  await page.evaluate(()=>{
    window.soak={frames:0,lost:false};
    document.querySelectorAll('canvas').forEach(c=>c.addEventListener('webglcontextlost',()=>soak.lost=true));
    requestAnimationFrame(function tick(){soak.frames++;requestAnimationFrame(tick)});
  });
  const started=Date.now(),duration=Number(process.env.SOAK_MINUTES||60)*60000;
  if(!(duration>0))throw Error('运行时长必须为正');
  let last=0;
  for(let i=0;Date.now()-started<duration;i++){
    await page.evaluate(async i=>{
      __setCam(['gate_front','motto_front','peace_plaza','library_front','library_door','lake_west'][i%6]);
      __setTime([8,11,15,19,21][i%5]);
      __setWeather(['clear','rain','after_rain'][i%3]);
      if(i%6===4)await __enterInterior('library');
    },i);
    await page.waitForTimeout(60000);
    const stats=await page.evaluate(()=>({...soak,gpu:__gta.renderer?.info?.memory,heap:performance.memory?.usedJSHeapSize,room:__gta.interiors.activeId}));
    console.log(i,Date.now()-started,stats);
    if(errors.length||stats.lost||stats.frames===last)throw Error('稳定性异常 '+JSON.stringify({errors,stats,last}));
    last=stats.frames;
  }
}finally{await browser?.close();await server.close()}

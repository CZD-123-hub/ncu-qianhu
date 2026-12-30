import {preview} from 'vite';
import {chromium} from 'playwright';
import fs from 'node:fs';
const dir='.ci-shots/'+(process.env.RUN||'perf300');
fs.mkdirSync(dir,{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4597}});
let b;
try{
  b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:process.env.HEADLESS==='1',args:['--window-size=1200,860']});
  const mobile=!!process.env.MOBILE;
  const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:Number(process.env.WIDTH||1139),height:Number(process.env.HEIGHT||784)},isMobile:mobile,hasTouch:mobile});
  p.on('pageerror',e=>{console.error(e.message);process.exitCode=1});
  const loaded=new Set();
  p.on('console',m=>{
    if(m.text().includes('[NCU Models] Mounted'))loaded.add(m.text().split(' ').pop());
    if(m.type()==='error'){console.error(m.text().slice(0,250));process.exitCode=1}
  });
  async function control(label){
    console.log(label,await p.evaluate(async()=>{
      const start=performance.now();
      let n=0;
      while(performance.now()-start<2200){
        await new Promise(resolve=>requestAnimationFrame(resolve));
        n++;
      }
      return {fps:1000*n/(performance.now()-start),visible:document.visibilityState};
    }));
  }
  if(process.env.CONTROL)await control('加载前');
  await p.goto(server.resolvedUrls.local[0]+'?ao=0&cam=gate_front&'+(process.env.QUERY??'quality=low'));
  await p.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),null,{timeout:240000});
  console.log(await p.evaluate(()=>[__gta.perfMonitor.gpuName,document.visibilityState]));
  for(const cam of (process.env.STOPS||'gate_front,motto_wall,library_front,zhengqi,wisdom_eye,runxi_bridge').split(',')){
    await p.evaluate(async c=>{if(!__setCam(c))throw Error(c);await __prepareDetail()},cam);
    await p.waitForTimeout(1800);
    const file={teaching_1:'teaching_1.lod.glb',teaching_2:'teaching.lod.glb',motto_wall:'motto_wall.glb'}[cam];
    if(file&&!loaded.has(file))throw Error('未挂载 '+file);
    if(process.env.WALK){
      await p.bringToFront();
      await p.mouse.move(185,190);
      await p.keyboard.down('w');
    }
    const report=await p.evaluate(async seconds=>{
      const cost={},restore=[],frames=[],g=__gta;
      for(const name of ['renderer','characters','campusLife','player','env','ui','meadow','passages','activities']){
        const obj=g[name],key=name==='renderer'?'render':'update',fn=obj?.[key];
        if(!fn)continue;
        obj[key]=function(...args){const t=performance.now();try{return fn.apply(this,args)}finally{cost[name]=(cost[name]||0)+performance.now()-t}};
        restore.push(()=>obj[key]=fn);
      }
      const tick=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now())));
      let last=await tick(),start=last;
      while(last-start<seconds*1000||frames.length<10){const now=await tick();frames.push(now-last);last=now}
      restore.forEach(f=>f());
      frames.sort((a,b)=>a-b);
      const n=frames.length,r=g.renderer;
      return {visible:document.visibilityState,focus:document.hasFocus(),quality:__perfStats().quality,n,fps:+(1000*n/(last-start)).toFixed(1),p50:frames[Math.floor(n*.5)],p95:frames[Math.ceil(n*.95)-1],dpr:r.getPixelRatio(),...r.info.render,geo:r.info.memory.geometries,tex:r.info.memory.textures,cost:Object.fromEntries(Object.entries(cost).map(([k,v])=>[k,+(v/n).toFixed(2)]))};
    },Number(process.env.SECONDS_PER_STOP||5));
    if(process.env.WALK)await p.keyboard.up('w');
    console.log(cam,JSON.stringify(report));
    if(process.env.CONTROL&&report.fps<5){
      await p.evaluate(()=>__setPaused(true));
      await control('暂停场景');
      await p.evaluate(()=>__setPaused(false));
    }
    fs.writeFileSync(dir+'/'+cam+'.jpg',Buffer.from((await p.evaluate(()=>__captureJpeg(.88))).split(',').pop(),'base64'));
  }
}finally{await b?.close();server.httpServer.close()}

import {chromium} from 'playwright';
import {preview} from 'vite';
const server=await preview({preview:{host:'127.0.0.1',port:4289,strictPort:true}});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  for(const mobile of [false,true]){
    const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:1280,height:720}});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});

    await page.goto('http://127.0.0.1:4289/?cam=main_gate&quality='+(mobile?'low':'medium'));
    await page.waitForFunction(()=>!!window.__gta&&!document.getElementById('loading-screen'),undefined,{timeout:240000});
    await page.evaluate(()=>__setPaused(true));
    // 真实地形与建筑碰撞，压缩日程时钟。行走仍按 0.1 秒步长推进。
    for(let day=0;day<7;day++){
      const result=await page.evaluate(({day,mobile})=>{
        const {journeys:j}=__gta;
        const far={x:1e5,z:1e5},ids=new Set(j.actors.map(a=>a.profile.id));
        if(ids.size!==(mobile?24:60))throw Error('身份数不符 '+ids.size);
        const arrivals=new Set(),failures=new Set(),previous=new Map(j.actors.map(a=>[a,a.lastPassage]));
        for(let frame=0;frame<43200;frame++){
          const hour=frame/1800;
          j.update(.1,hour,far,day===2||day===5);
          // 迟到时下一步可能已经离楼。每个仿真步都检查，避免把短暂停留误报为未入场。
          for(const a of j.actors){
            const id=a.profile.id,p=a.inst.root.position;
            if(!Number.isFinite(p.x+p.y+p.z))throw Error('位置异常 '+id);
            if(a.inside&&a.lastPassage?.enter&&a.lastPassage!==previous.get(a))arrivals.add(id);
            if(a.failed)failures.add(id);
          }
        }
        return {day,arrivals:arrivals.size,total:ids.size,retried:failures.size,
          stuck:j.actors.filter(a=>!arrivals.has(a.profile.id)).map(a=>a.profile.id)};
      },{day,mobile});
      console.log({mobile,...result});
      if(result.stuck.length)errors.push('未完成跨楼入场 '+result.stuck.join(','));
    }
    if(errors.length)throw Error(errors.join(' / '));
    await page.close();
  }
}finally{await browser?.close();server.httpServer.close()}

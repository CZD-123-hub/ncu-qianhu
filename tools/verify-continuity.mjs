import {chromium} from 'playwright';
import {preview} from 'vite';
import {mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
// 可选延时录像。只在起点定位，按行进距离抽帧，门槛附近加密。
const record=!!process.env.QA_FFMPEG;
const libraryOnly=process.env.QA_LIBRARY==='1';
if(record)mkdirSync('.ci-shots/journeys',{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4288,strictPort:true}});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  for(const mobile of [false,true]){
    const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:record?
      (mobile?{width:360,height:640}:{width:640,height:360}):mobile?{width:390,height:844}:{width:1280,height:720}});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    await page.goto((process.env.QA_LIVE_URL||'http://127.0.0.1:4288/')+'?quality=low&cam=main_gate');
    await page.waitForFunction(()=>!!window.__gta&&!document.getElementById('loading-screen'),undefined,{timeout:180000});

    await page.evaluate(async()=>{__setPaused(true);await __gta.passages.preload()});
    // 每条路线只在起点定位一次，之后逐帧使用前进输入和转向，不改写物理位置。
    const routes=libraryOnly ? [[-31,-264,'library']] : [[191,-64,'library'],[185,-318,'library'],[-524,-128,'canteen'],
      [-435,-254,'dorm'],[1007,-460,'stadium'],[339,-1218,'runxi_lake'],[-31,-264,'library'],[-110.8,-264,'library'],[-454,-253.8,'canteen'],[-535.15,-155.45,'dorm'],[191,-165,'library'],[141,-264,'library'],[55,-264,'library'],[-460,-225,'canteen'],[-520,-155,'dorm'],
      ...[[-15,-264],[-45,-264],[-70,-264],[-94,-264],[25,-264],[80,-264],[122,-264],[191,-104],[191,-122],[191,-199],[191,-214],[190,-308],[160,-318],[236,-321],[215,-318]]
        .map(([x,z])=>[x,z,'library'])];
    if(!libraryOnly){
      // 追加 5 座建筑正门及两侧近程走入，另复查五条主路的夜雨返程。
      const approaches=await page.evaluate(()=>__gta.passages.portals.flatMap(p=>{
        const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
        return [-.65,0,.65].map(side=>[p.x+4*s+side*c,p.z+4*c-side*s,p.id]);
      }));
      routes.push(...approaches,...routes.slice(0,4).map(([x,z,id])=>[x,z,id,'rain']),[-31,-264,'library','after_rain']);
    }
    if(!libraryOnly){
      // 原 50 条保留，第二轮改变照明、降雨。
      routes.push(...routes.map(([x,z,id,w],i)=>[x,z,id,w==='rain'?'after_rain':i%2?'rain':'clear']));
    }
    // 快验每端 12 次，含两条过街、雨后、五座建筑门口和长路线。
    const selected=process.env.QA_QUICK==='1'&&!libraryOnly?
      [0,1,2,3,7,17,31,34,37,40,43,49].map(i=>routes[i]):routes;
    for(const route of selected){
      const {images,...report}=await page.evaluate(({route:[x,z,id,night],record,libraryOnly})=>{
        const images=[];
        __setWeather(night||(x===-31?'rain':x===-454?'after_rain':'clear'));__setTime(night||x===-535.15?21:11);
        let nextFrame=0;
        const {player:p,passages,ui,interiors:r}=__gta;
        __setCam('gate_front');
        p.teleport(x,z,0);
        const lm=ui.landmarks.findIndex(l=>l.interiorId===id||l.id===id);
        document.getElementById('map-walk').click();
        document.querySelectorAll('#landmark-list button')[lm].click();
        for(let i=0;i<3000&&!ui.guide.points.length;i++)ui.guide.update();
        const line=ui.guide.points.slice();
        ui.guide.cancel();
        if(line.length<2)throw Error('未生成路线 '+id);
        const gate=passages.portals.find(d=>d.id===id);
        if(gate)line.push([gate.x,gate.z]);
        let metres=0,frames=0,peak=0;
        p.keys.add('KeyW');
        for(let i=1;i<line.length&&!r.activeId;i++){
          const [a,b]=line[i];
          for(let n=0;n<1500&&!r.activeId;n++){
            const u=p.pos.x,v=p.pos.z,dx=a-u,dz=b-v;
            if(Math.hypot(dx,dz)<.36)break;
            if(n===1499)throw Error('步行卡住 '+[id,i,u,v,a,b]);
            const delta=Math.atan2(-dx,-dz)-p.yaw;
            p.targetYaw=p.yaw+Math.atan2(Math.sin(delta),Math.cos(delta));
            passages.update(.04);p.update(.04);frames++;
            if(record&&(metres>=nextFrame||r.activeId)){
              images.push(__captureJpeg(.84).split(',')[1]);
              const nearDoor=gate&&Math.hypot(gate.x-p.pos.x,gate.z-p.pos.z)<7;
              nextFrame=metres+(nearDoor ? .65 : (libraryOnly||id==='runxi_lake' ? 3 : 14));
            }
            if(r.activeId)break;
            const step=Math.hypot(p.pos.x-u,p.pos.z-v);
            // 快速回放默认暂停非玩家角色。被行人挡住时恢复相同时间步的真实避让，
            // 保留推挤、静态碰撞和卡住超时，不能把同一个行人冻结成永久路障。
            if(step<.016&&n>4){
              const {characters,env}=__gta;
              characters.update(.04,p.pos,false,env.timeHours,env.weather);
            }
            peak=Math.max(peak,step);metres+=step;
          }
        }
        p.keys.clear();
        if(peak>.25||!Number.isFinite(metres)||gate&&r.activeId!==id)
          throw Error('行程异常 '+[id,peak,metres,r.activeId,p.pos.x,p.pos.z]);
        if(record)images.push(__captureJpeg(.84).split(',')[1]);
        return {id,frames,metres:metres.toFixed(1),entered:r.activeId,images};
      },{route,record,libraryOnly});
      console.log(mobile,report,images.length);
      if(record){
        const file='.ci-shots/journeys/'+(mobile?'phone':'desktop')+'-'+route[0]+'-'+route[2]+'.webm';
        const result=spawnSync(process.env.QA_FFMPEG,['-loglevel','error','-y','-f','image2pipe','-r','4',
          '-vcodec','mjpeg','-i','pipe:0','-c:v','libvpx','-b:v','1200k','-pix_fmt','yuv420p',file],
          {input:Buffer.concat(images.map(frame=>Buffer.from(frame,'base64')))});
        if(result.status!==0)throw result.error||Error(String(result.stderr));
      }
    }
    if(errors.length)throw Error(errors.join(' / '));
    await page.close();
  }
}finally{await browser?.close();server.httpServer.close()}

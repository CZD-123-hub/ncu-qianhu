// npm run build 后运行。设置 QA_FFMPEG 可保存等距离抽帧的延时录像。
import {chromium} from 'playwright';
import {preview} from 'vite';
import {mkdirSync, writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';

const dir='.ci-shots/v103';
mkdirSync(dir,{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4323,strictPort:true}});
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  for(const mobile of [false,true]){
    const name=mobile?'phone':'desktop';
    const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,
      viewport:mobile?{width:360,height:640}:{width:768,height:432}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))});
    await page.goto('http://127.0.0.1:4323/?cam=gate_front&view=first&quality='+(mobile?'low':'medium'));
    await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),null,{timeout:240000});
    console.log(name,'开始步行');
    const {images,close,metres,peak}=await page.evaluate(record=>{
      __setPaused(true);
      const {player:p,physics,characters,env}=__gta;
      if(p.mode!=='first')p.toggleMode();
      const images=[],close={};
      p.teleport(191,-64,0);
      let metres=0,peak=0,next=0;
      p.keys.add('KeyW');
      for(const [x,z] of [[197,-82],[197,-104],[198,-161],[191,-168],[191,-188]]){
        for(let j=0;j<1400;j++){
          const {x:u,y:h,z:v}=p.pos;
          if(Math.hypot(x-u,z-v)<.38)break;
          if(j===1399)throw Error('卡住 '+[u,v,x,z]);
          const delta=Math.atan2(u-x,v-z)-p.yaw;
          p.targetYaw=p.yaw+Math.atan2(Math.sin(delta),Math.cos(delta));
          p.update(.04);
          characters.update(.04,p.pos,false,env.timeHours,env.weather);
          const step=Math.hypot(p.pos.x-u,p.pos.z-v);
          peak=Math.max(peak,step);
          metres+=step;
          if(Math.abs(p.pos.y-h)>.32)throw Error('高度跳变 '+v);
          if(record&&metres>=next){
            images.push(__captureJpeg(.88).split(',')[1]);
            next=metres+3;
          }
          const eye=physics.terrain.getWalkHeight(u,v)+1.58;
          if(!close.pier&&v<-98)close.pier=__captureJpeg(.94,[202,eye,-98.3,204,eye-.58,-101]).split(',')[1];
          if(!close.bed&&v<-128)close.bed=__captureJpeg(.94,[198.3,eye,-128,201.8,eye-.9,-130]).split(',')[1];
          if(!close.booth&&v<-171)close.booth=__captureJpeg(.94,[197.4,eye,-171,199,eye,-174]).split(',')[1];
        }
      }
      p.keys.clear();
      return {images,close,metres,peak};
    },!!process.env.QA_FFMPEG);
    console.log(name,{metres,peak,frames:images.length,errors});
    assert.ok(metres>122&&metres<135&&peak<.26);
    assert.deepEqual(errors,[]);
    assert.equal(Object.keys(close).length,3);
    for(const [id,data] of Object.entries(close))writeFileSync(dir+'/'+name+'-'+id+'.jpg',Buffer.from(data,'base64'));
    if(process.env.QA_FFMPEG){
      const r=spawnSync(process.env.QA_FFMPEG,['-loglevel','error','-y','-f','image2pipe','-r','5',
        '-vcodec','mjpeg','-i','pipe:0','-c:v','libvpx','-b:v','1800k','-pix_fmt','yuv420p',dir+'/'+name+'.webm'],
        {input:Buffer.concat(images.map(frame=>Buffer.from(frame,'base64')))});
      if(r.status!==0)throw r.error||Error(String(r.stderr));
    }
    await page.close();
  }
}finally{await browser?.close();server.httpServer.close()}

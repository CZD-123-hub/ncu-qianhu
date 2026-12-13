// 录制六条连续步行片段，复用页面的键盘输入、碰撞、门槛和截帧接口。
// QA_FFMPEG 指向本机 ffmpeg，QA_MOBILE=1 使用触屏视口。
import {chromium} from 'playwright';
import {preview} from 'vite';
import {spawn} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {once} from 'node:events';

const mobile=process.env.QA_MOBILE==='1';
const name=mobile?'phone':'desktop';
const out='.ci-shots/walks';
mkdirSync(out,{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4292,strictPort:true}});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:360,height:640}:{width:640,height:360}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4292/?quality=low&cam=gate_front&clean=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),undefined,{timeout:180000});
  await page.evaluate(async()=>{__setPaused(true);await __gta.passages.preload()});
  for(const [id,x,z,yaw,h,room] of [
    ['axis',-103,-322,Math.PI,10],
    ['library',-110.8,-264,Math.PI/2,11,'library'],
    ['canteen',-454,-253.8,Math.PI/2,12,'canteen'],
    ['courts',1043,-625,0,16],
    ['lake',350,-1218,-Math.PI/2,18],
    ['dorm',-535.15,-155.45,0,21,'dorm']
  ]){
    const encoder=spawn(process.env.QA_FFMPEG||'ffmpeg',['-loglevel','error','-y','-f','image2pipe','-r','5','-vcodec','mjpeg','-i','pipe:0','-c:v','libvpx','-b:v','1200k','-pix_fmt','yuv420p',out+'/'+name+'-'+id+'.webm'],{stdio:['pipe','ignore','inherit']});
    const done=once(encoder,'close');
    try{
      for(const mode of ['third','first']){
        await page.evaluate(({x,z,yaw,mode,h})=>{
          __setCam('gate_front');__setTime(h);
          const p=__gta.player;
          if(p.mode!==mode)p.toggleMode();
          p.teleport(x,z,yaw,undefined,-.07);
          for(let i=0;i<18;i++)p.update(.04);
          p.keys.add('KeyW');
        },{x,z,yaw,mode,h});
        for(let frame=0;frame<12;frame++){
          const jpeg=await page.evaluate(()=>{
            const {player,passages,interiors}=__gta;
            for(let t=0;t<8;t++){
              passages.update(.04);player.update(.04);
              if(interiors.activeId)interiors.update(.04,performance.now()/1000);
            }
            return __captureJpeg(.88);
          });
          encoder.stdin.write(Buffer.from(jpeg.split(',')[1],'base64'));
        }
        const result=await page.evaluate(()=>{
          const {player,interiors}=__gta;
          player.keys.clear();
          return {room:interiors.activeId,x:player.pos.x,z:player.pos.z,mode:player.mode};
        });
        console.log(name,id,mode,result);
        if(result.mode!==mode||(room?result.room!==room:Math.hypot(x-result.x,z-result.z)<5))
          errors.push(id+' '+mode+' 行程异常');
      }
    }finally{
      encoder.stdin.end();
      if((await done)[0])throw Error('录像编码失败');
    }
  }
  if(errors.length)throw Error(errors.join(' / '));
}finally{
  await browser?.close();await server.close();
}

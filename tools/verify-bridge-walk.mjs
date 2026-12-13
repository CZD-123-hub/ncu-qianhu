import {chromium} from 'playwright';
import {preview} from 'vite';

const server=await preview({preview:{host:'127.0.0.1',port:4296,strictPort:true}});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  for(const mobile of [false,true]){
    const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,
      viewport:mobile?{width:390,height:844}:{width:1280,height:720}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:4296/?quality=low&cam=runxi_bridge');
    await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),undefined,{timeout:180000});
    console.log(mobile,await page.evaluate(()=>{
      __setPaused(true);
      const p=__gta.player;
      p.mode='third';
      p.teleport(341,-1218,-Math.PI/2);
      const {shoes,root}=p.avatar, v=p.pos.clone();
      let lowest=Infinity,highest=-Infinity,air=0,frames=0;
      for(let i=0;i<550;i++){
        if(i===18)p.keys.add('KeyW');
        if(i===167)p.keys.add('ShiftLeft');
        if(i===237)p.jumpQueued=true;
        if(p.pos.x>=374)p.keys.clear();
        p.update(.02);
        if(!p.grounded){air++;continue}
        if(!p.avatar.feet)throw Error('缺少玩家脚底采样');
        if(i%3!==0||p.landTimer>0||p.jumpTakeoffTimer>0)continue;
        root.updateMatrixWorld(true);
        let gap=Infinity;
        for(let j=0;j<shoes.geometry.attributes.position.count;j++){
          shoes.getVertexPosition(j,v).applyMatrix4(shoes.matrixWorld);
          gap=Math.min(gap,v.y-p.sampleGround(v.x,v.z));
        }
        frames++;
        lowest=Math.min(lowest,gap);
        highest=Math.max(highest,gap);
      }
      const stats={x:p.pos.x,air,frames,lowest,highest};
      if(!(p.grounded&&p.pos.x>=374&&air>5&&frames>100&&lowest>-.015&&highest<.045))throw Error(JSON.stringify(stats));
      return stats;
    }));
    if(errors.length)throw Error(errors.join(' / '));
    await page.close();
  }
}finally{await browser?.close();server.httpServer.close()}

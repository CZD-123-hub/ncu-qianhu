import {preview} from 'vite';
import {chromium} from 'playwright';
const server=await preview({preview:{host:'127.0.0.1',port:4294,strictPort:true}});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  for(const mobile of [false,true]){
    const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,
      viewport:mobile?{width:390,height:844}:{width:1280,height:720}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto((process.env.QA_LIVE_URL||'http://127.0.0.1:4294/')+'?quality=low&cam=library_door',
      {waitUntil:'domcontentloaded',timeout:180000});
    await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),undefined,{timeout:210000});
    console.log(mobile,await page.evaluate(async()=>{
      __setPaused(true);
      await __enterInterior('library');
      const {interiors:r,player:p,physics,env}=__gta;
      const result=[];
      for(const id of ['library','library5','library']){
        if(r.activeId!==id){r.enter(id);physics.syncWorld()}
        const seat=r.seats.find(s=>s.study&&r.nearestSeat(s));
        if(!p.sitOnBench(seat))throw Error('无法选择阅览座位');
        for(let j=0;j<30;j++)p.update(.04);
        const kit=p.avatar.studyKit;
        const margin=-kit.position.z-p.avatar.prop.scale.z/2-(seat.deskEdge??.34);
        if(margin<.0249||Math.abs(kit.position.y-seat.top)>.0001)throw Error('换座后越界 '+id);
        p.standUp();
        const people=r.interiorNpcs.map(n=>n.inst).filter(n=>n.studyKind&&!n.visitor);
        if(id==='library'&&!people.some(n=>n.pen))throw Error('缺少书写读者');
        const ranges=people.map(n=>[n.studyKind,Infinity,-Infinity]);
        for(let j=0;j<700;j++){
          r.update(.04,j*.04);
          people.forEach((n,i)=>{
            if(n.studyKind==='phone'){
              const h=n.studyKit.position.y-n.deskSeat.top;
              if(h<0||h>.148||h<.079*Math.abs(Math.sin(n.studyKit.rotation.x))-1e-5)
                throw Error('手机穿过桌面');
            }
            if(n.pen){
              const {x,y,z}=n.pen.position;
              const ink=n.pen.ink.drawRange.count;
              if(ink%2||ink<0||ink>960)throw Error('笔迹越界');
              if(!(x>.005&&x<.162&&y>=.0275&&y<.042&&Math.abs(z)<.11&&
                 !n.page.visible&&Math.abs(n.pen.quaternion.length()-1)<.001))
                throw Error('笔尖脱离纸面或与翻页冲突');
            }
            n.root.updateMatrixWorld(true);
            const finger=n.bones.rFinger;
            const index=n.bones.RightHandIndex2?.parent;
            const pinky=n.bones.RightHandPinky2?.parent;
            if(index&&pinky){
              const inward=joint=>n.model.worldToLocal(joint.getWorldPosition(n.root.position.clone())).x;
              if(inward(index)<=inward(pinky))throw Error('右手掌翻转 '+n.studyKind);
            }
            const point=n.studyKit.worldToLocal(finger.getWorldPosition(n.root.position.clone()));
            ranges[i][1]=Math.min(ranges[i][1],point.y);
            ranges[i][2]=Math.max(ranges[i][2],point.y);
          });
        }
        for(const [kind,min,max] of ranges){
          const surface={laptop:.017,book:.0275,phone:.0105}[kind];
          if(!(min>=surface&&min<surface+.032&&max<(kind==='book' ? .21:.066)))throw Error('指根高度异常 '+[kind,min,max]);
        }
        result.push(id,JSON.stringify(ranges.map(([kind,a,b])=>[kind,Math.round(a*1000),Math.round(b*1000)])));
      }
      for(const [time,weather] of [[16,'clear'],[16,'rain'],[21,'clear']]){
        __setTime(time);__setWeather(weather);
        p.teleport(0,-8.4,0);
        const prev=env.sun.intensity;
        __captureJpeg(.65);
        const patches=r.root.children.filter(n=>n.userData.daylight==='patch'&&n.visible);
        if(prev!==env.sun.intensity||!r.root.visible||!r.panes.some(n=>n.mesh.material.map?.isRenderTargetTexture))throw Error('窗景或光源状态异常');
        if((weather==='clear'&&time===16)!==!!patches.length)throw Error('夜雨直射光');
        result.push([time,weather,patches.length]);
      }
      return result;
    }));
    if(errors.length)throw Error(errors.join(' / '));
    await page.close();
  }
}finally{await browser?.close();server.httpServer.close()}

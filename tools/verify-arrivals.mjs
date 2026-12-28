import {chromium} from 'playwright';
import {preview} from 'vite';
const server=await preview({preview:{host:'127.0.0.1',port:4284,strictPort:true}});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  for(const mobile of [false,true]){
    const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:1280,height:720}});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    await page.goto('http://127.0.0.1:4284/?quality=low&cam=main_gate');
    await page.waitForFunction(()=>!!window.__gta&&!document.getElementById('loading-screen'),undefined,{timeout:180000});

    await page.evaluate(async()=>{__setPaused(true);await __gta.passages.preload()});

    const report=await page.evaluate(async()=>{
      const {journeys,interiors,ui,player,env,passages,physics}=__gta;
      const flow=document.getElementById('clock-flow');
      __setTime(11.9);
      const hour=env.timeHours;
      for(let i=0;i<200;i++)ui.advanceClock(.05);
      if(env.timeHours!==hour)throw Error('固定时间变动');
      flow.click();
      for(let i=0;i<200;i++)ui.advanceClock(.05);
      if(Math.abs(env.timeHours-hour-10/360)>.0001)throw Error('自动时间异常');
      flow.click();
      const actor=journeys.actors[0];
      const door=passages.portals.find(p=>p.id==='canteen');
      const observer={x:door.x+6,z:door.z+5};
      for(let i=0;i<900;i++)journeys.update(.05,11.9,observer,false);
      await __enterInterior('canteen');
      player.teleport(-3,7.5,0);
      let gap,seen=0;const phases=new Set();
      for(let i=0;i<5400;i++){
        if(!actor.meal){
          const p=actor.inst.root.position;
          if(actor.inst.root.visible)gap=Math.hypot(p.x-door.x,p.z-door.z);
        }
        journeys.update(.05,11.9,{x:Infinity,z:Infinity},false);
        passages.update(.05);
        interiors.update(.05,i*.05);
        if(!physics.isInterior)throw Error('室外寻路污染室内碰撞');
        if(actor.meal?.mounted&&actor.inst.root.visible){seen++;phases.add(actor.meal.index);}
        if(actor.meal?.done)break;
      }
      if(![0,2,6,9].every(i=>phases.has(i))||!(gap<.12)||!seen||!actor.meal?.returned||!actor.meal.done)
        throw Error('提前到店未接续 '+JSON.stringify({gap,seen,phases:[...phases],meal:actor.meal}));
      const output={gap,seen};
      // 玩家先回宿舍，验证同一个人的第二次入楼、室内行走、时间切换后离楼。
      await __enterInterior('dorm');
      player.teleport(3,3,0);
      const tick=h=>{
        journeys.update(.05,h,{x:Infinity,z:Infinity},false);
        passages.update(.05);
        interiors.update(.05,0);
      };
      for(let i=0;i<5000&&!actor.visit?.mounted;i++)tick(11.9);
      if(actor.visit?.id!=='dorm'||!actor.visit.mounted)throw Error('返程未进入宿舍');
      const start=actor.inst.root.position.clone();
      for(let i=0;i<240;i++)tick(11.9);
      output.hall=start.distanceTo(actor.inst.root.position);
      if(output.hall<2)throw Error('宿舍门口滞留 '+output.hall);
      for(let i=0;i<350&&actor.inside;i++)tick(8.5);
      if(actor.inside||interiors.interiorNpcs.some(n=>n.inst===actor.inst))throw Error('上课时未离开宿舍');
      for(const room of ['library','library5']){
        if(room==='library5')interiors.enter(room);
        else await window.__enterInterior(room);
        const readers=interiors.interiorNpcs.map(n=>n.inst).filter(n=>n.studyKind&&!n.visitor);
        if(new Set(readers.map(n=>n.studyKind)).size!==3)throw Error('缺少阅览活动 '+room);
        const metrics=readers.map(n=>({kind:n.studyKind,elbows:[],height:[],dx:[],dz:[]}));
        for(let i=0;i<220;i++){
          interiors.update(.04,i*.04);
          if(i<20)continue;
          readers.forEach((n,index)=>{
            n.root.updateMatrixWorld(true);
            const v=n.root.position.clone(),pt=bone=>bone.getWorldPosition(v.clone());
            const m=metrics[index],b=n.bones,S=pt(b.rArm),E=pt(b.rForeArm),W=pt(b.rHand);
            m.elbows.push(180/Math.PI*S.sub(E).angleTo(W.sub(E)));
            if(b.RightHandIndex3){
               const P=n.studyKit.worldToLocal(pt(b.RightHandIndex3));
               m.height.push(100*(P.y-({phone:.0105,book:.0275,laptop:.017}[n.studyKind])));m.dx.push(P.x*100);m.dz.push(P.z*100);
            }
          });
        }
        for(const m of metrics){
          if(m.elbows.some(v=>!Number.isFinite(v)||v>158)||m.height.length!==200||
             m.height.some(v=>!Number.isFinite(v))||Math.min(...m.height)<.2||Math.min(...m.height)>2.4||
             m.kind==='phone'&&m.dx.some(x=>Math.abs(x)>3.55))
            throw Error('手部接触异常 '+[room,m.kind,Math.min(...m.height),Math.max(...m.elbows)]);
        }
        output[room]=metrics.map(m=>Object.fromEntries(Object.entries(m).map(([k,nums])=>[k,Array.isArray(nums)&&nums.length>1?[+Math.min(...nums).toFixed(1),+Math.max(...nums).toFixed(1)]:nums])));
      }

      return output;
    });
    console.log(mobile,JSON.stringify(report));
    if(errors.length)throw Error(errors.join(' / '));
    await page.close();
  }
}finally{await browser?.close();server.httpServer.close()}

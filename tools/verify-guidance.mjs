import {roadCentre} from '../src/campusAxis.js';
import {chromium} from 'playwright';
import {preview} from 'vite';
const server=await preview({preview:{host:'127.0.0.1',port:4299,strictPort:true}});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  for(const mobile of [false,true]){
    const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:1280,height:720}});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    await page.goto('http://127.0.0.1:4299/?quality=low&cam=main_gate');
    await page.waitForFunction(()=>!!window.__gta&&!document.getElementById('loading-screen'),undefined,{timeout:180000});
    const {results,libraryPath}=await page.evaluate(()=>{
      let libraryPath=[];
      __setPaused(true);
      const {player,ui,passages,physics}=__gta;
      const results=[];
      for(const [x,z,id,via] of [[191,-64,'library'],[185,-318,'library'],[-535,-150,'dorm'],[-435,-254,'canteen'],[300,-950,'classroom'],[998,-460,'gym'],
        [-524,-128,'canteen',[-486,-188]],[-435,-254,'dorm',[-486,-188]],
        [1007,-460,'stadium',[1055,-480]],[1044,-762,'gym',[1055,-480]],
        [-116.35,-264,'motto_wall',[-103,-296]],[998,-509,'stadium',[1043,-700]],
        [1041,-644,'gym',[1043,-593]],[1046,-649,'stadium',[1043,-700]],
        [339,-1218,'runxi_lake',[373.8,-1218]]]){
        player.teleport(x,z,0);
        const lm=ui.landmarks.findIndex(l=>l.interiorId===id||l.id===id);
        const start=player.pos.clone();
        document.getElementById('map-walk').click();
        document.querySelectorAll('#landmark-list button')[lm].click();
        const t=performance.now();
        for(let i=0;i<3000;i++){
          ui.guide.update();
          if(ui.guide.points.length||!document.getElementById('walk-hint').textContent.includes('查找'))break;
        }
        const line=ui.guide.points;
        if(start.distanceTo(player.pos)>.001)throw Error('步行被传送');
        const door=passages.portals.find(d=>d.id===id);
        if(via&&!line.some(([a,b])=>Math.hypot(a-via[0],b-via[1])<.05))
          throw Error('缺少片区路点 '+[id,...via]);
        if(id==='gym'||id==='stadium'){
          for(let i=1;i<line.length;i++){
            const [a,b]=line[i-1], [u,v]=line[i];
            const n=Math.ceil(Math.hypot(a-u,b-v)/.1);
            for(let j=0;j<=n;j++){
              const px=a+(u-a)*j/n,pz=b+(v-b)*j/n;
              if(px>1066.25&&px<1105.25&&pz> -674&&pz< -608||px>984&&px<1028&&pz> -684&&pz< -616)
                throw Error('穿越篮球场 '+[px,pz]);
            }
          }
        }
        if(id==='library'){
          const ordered=x===185?[[-103,-321.6],[-103,-296]]:[[150,-258],[131,-258],[8,-258]];
          let last=-1;
          for(const [u,v] of ordered){
            last=line.findIndex(([a,b],i)=>i>last&&Math.hypot(a-u,b-v)<.1);
            if(last<0)throw Error('缺少步道节点 '+[u,v]);
          }
          if(x===185)libraryPath=line.slice();
        }
        // 校园通勤路全程检查实体铺装，不能只看终点能否到达。
        if(via&&['dorm','canteen','gym','stadium'].includes(id)){
          const t=physics.terrain;
          for(let i=1;i<line.length;i++){
            const [a,b]=line[i-1],[u,v]=line[i],n=Math.ceil(Math.hypot(u-a,v-b)/.05);
            for(let j=0;j<=n;j++){
              const px=a+(u-a)*j/n,pz=b+(v-b)*j/n;
              if(!Number.isFinite(t.street.height(px,pz,-Infinity))&&t.getWalkHeight(px,pz)<=t.getHeight(px,pz)+.001)
                throw Error('导航离开铺装 '+[id,px,pz]);
            }
          }
        }
        let miss=0;
        if(line.length){
          physics.teleport(x,null,z);
          for(let i=1;i<line.length;i++){
            const dx=line[i][0]-line[i-1][0],dz=line[i][1]-line[i-1][1];
            const n=Math.ceil(Math.hypot(dx,dz)/.14);
            let pos;
            for(let j=0;j<n;j++)pos=physics.movePlayer(dx/n,-.04,dz/n);
            if(pos)miss=Math.max(miss,Math.hypot(pos.x-line[i][0],pos.z-line[i][1]));
          }
        }
        results.push([id,line.length,Math.round(performance.now()-t),miss,line.length?Math.hypot((door||ui.landmarks[lm].spawn).x-line.at(-1)[0],(door||ui.landmarks[lm].spawn).z-line.at(-1)[1]):null]);
        ui.guide.cancel();
      }
      player.teleport(191,-64,0);
      document.getElementById('map-walk').click();
      document.querySelectorAll('#landmark-list button')[ui.landmarks.findIndex(l=>l.interiorId==='library')].click();
      for(let i=0;i<1000&&!ui.guide.points.length;i++)ui.guide.update();
      document.getElementById('btn-teleport').click();
      return {results,libraryPath};
    });
    for(let i=1;i<libraryPath.length;i++){
      const [x,z]=libraryPath[i-1],[u,v]=libraryPath[i];
      for(let j=0;j<=16;j++){
        const a=x+(u-x)*j/16,b=z+(v-z)*j/16;
        if(Math.abs(b-roadCentre(a))<4.4&&Math.abs(a+103)>2.7)
          throw Error('过街偏离标线 '+[a,b]);
      }
    }
    console.log(mobile,results);
    await page.waitForTimeout(500);
    await page.screenshot({path:'.ci-shots/guidance-'+mobile+'.jpg'});
    if(errors.length||results.some(r=>!r[1]||r[3]>.1||r[4]>1.6))process.exitCode=1;
    await page.evaluate(()=>{__setCam('court_south');__gta.player.teleport(1043,-643,-Math.PI/2,undefined,-.09)});
    const shot=await page.evaluate(()=>__captureJpeg(.9));
    const {writeFileSync}=await import('node:fs');
    writeFileSync('.ci-shots/basketball-'+mobile+'.jpg',Buffer.from(shot.split(',')[1],'base64'));
    await page.close();
  }
} finally {await browser?.close();server.httpServer.close()}

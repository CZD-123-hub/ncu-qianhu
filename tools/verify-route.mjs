import {chromium} from 'playwright';
import {palmBeds} from '../src/entranceProfile.js';
import {preview} from 'vite';
const server=await preview({preview:{host:'127.0.0.1',port:4287,strictPort:true}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN || undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try {
const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:4287/?cam=causeway&view=first&quality=low');
await page.waitForFunction(()=>!!window.__gta,undefined,{timeout:180000});
const result=await page.evaluate(async bedAngle=>{
  window.__setPaused(true);
  const {physics,player,ui}=window.__gta;
  const walks=[];
  for(const [x,z,dx,dz,n] of [[191,-113,0,-.125,940],[191,-230,0,.125,940],[154,-254,-.125,0,1344],[-14,-254,.125,0,1344]]){
    physics.teleport(x,null,z);
    let covered=0, pos, jumps=0, prev=physics.terrain.getWalkHeight(x,z);
    for(let i=0;i<n;i++){
      pos=physics.movePlayer(dx,-0.04,dz);
      if(Math.abs(prev-pos.y)>0.3)jumps++;
      prev=pos.y;
      if (physics.terrain.getHeight(pos.x,pos.z) >= 2.54) covered++;
    }
    walks.push({x,z,end:pos,covered,miss:Math.hypot(pos.x-x-dx*n,pos.z-z-dz*n),jumps});
  }
  // 校门局部坐标，验证真实场景中门洞、红廊和障碍物。
  const gateChecks=[];
  const c=Math.cos(0.55), s=Math.sin(0.55);
  function traverse(name,x,z,dx,dz,count,blocked=false){
    const wx=172+c*x+s*z, wz=-16-s*x+c*z;
    const vx=c*dx+s*dz, vz=-s*dx+c*dz;
    physics.teleport(wx,null,wz);
    let p,prev=physics.terrain.getWalkHeight(wx,wz),step=0;
    for(let k=0;k<count;k++){
      p=physics.movePlayer(vx,-0.04,vz);
      step=Math.max(step,Math.abs(prev-p.y));
      prev=p.y;
    }
    const miss=Math.hypot(p.x-wx-count*vx,p.z-wz-count*vz);
    gateChecks.push({name,miss,step,pass:(blocked?miss>1:miss<0.1)&&step<0.3});
  }
  traverse('石球',0,-64,0,-0.125,48,true);
  traverse('主门洞',2,-64,0,-0.125,192);
  traverse('门柱',12.9,-76,0,-0.125,64,true);
  traverse('女神像基座',0,-24,0,0.125,96,true);
  traverse('绿岛侧步道',5,-23,0,0.125,112);
  const a=bedAngle;
  traverse('红廊中线',87.4*Math.sin(a),-87.4*Math.cos(a),0.125*Math.cos(a),0.125*Math.sin(a),48);
  traverse('树池',65*Math.sin(a),-65*Math.cos(a),0.125*Math.sin(a),-0.125*Math.cos(a),56,true);
  let link;
  Object.defineProperty(navigator,'share',{value:async data=>{link=data.url}});
  document.getElementById('btn-teleport').click();
  await document.getElementById('share-campus').onclick();
  const data=performance.getEntriesByType('resource').reduce((s,r)=>s+r.transferSize,0);
  window.__startTour();
  const stops=player.autoTour.stops.length;
  window.__stopTour();
  return {walks,gateChecks,link,stops,data};
},palmBeds[2].angle);
console.log(result);
if (errors.length || result.gateChecks.some(t=>!t.pass) || result.walks.some(w=>w.jumps || w.covered || !(w.miss<0.1)) ||
    !result.link || new URL(result.link).searchParams.get('view')!=='first' ||
    result.stops < 10) throw Error('Walk or share regression '+errors.join(','));
} finally {await browser.close();server.httpServer.close();}

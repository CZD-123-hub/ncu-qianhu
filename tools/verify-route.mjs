import {chromium} from 'playwright';
import {preview} from 'vite';
const server=await preview({preview:{host:'127.0.0.1',port:4287,strictPort:true}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN || undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try {
const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:4287/?cam=causeway&view=first&quality=low');
await page.waitForFunction(()=>!!window.__gta,undefined,{timeout:180000});
const result=await page.evaluate(async ()=>{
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
  let link;
  Object.defineProperty(navigator,'share',{value:async data=>{link=data.url}});
  document.getElementById('btn-teleport').click();
  await document.getElementById('share-campus').onclick();
  const data=performance.getEntriesByType('resource').reduce((s,r)=>s+r.transferSize,0);
  window.__startTour();
  const stops=player.autoTour.stops.length;
  window.__stopTour();
  return {walks,link,stops,data};
});
console.log(result);
if (errors.length || result.walks.some(w=>w.jumps || w.covered || !(w.miss<0.1)) ||
    !result.link || new URL(result.link).searchParams.get('view')!=='first' ||
    result.stops < 10) throw Error('Walk or share regression '+errors.join(','));
} finally {await browser.close();server.httpServer.close();}

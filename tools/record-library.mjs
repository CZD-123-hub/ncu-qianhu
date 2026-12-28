import {chromium} from 'playwright';
import {preview} from 'vite';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const [label='test',phoneFlag='0']=process.argv.slice(2),phone=phoneFlag==='1',port=phone?4773:4772;
const folder='.ci-shots/v258/'+label;
fs.mkdirSync(folder,{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port,strictPort:true}});
let browser;
try{
 browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const page=await browser.newPage({isMobile:phone,hasTouch:phone,viewport:phone?{width:320,height:560}:{width:512,height:288}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+port+'/?cam=library_door&quality=low&time=12'+(process.env.QA_RAIN==='1'?'&weather=rain':''),{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),undefined,{timeout:280000});
 await page.exposeFunction('saveFrame',(i,data,row)=>{
  fs.writeFileSync(folder+'/'+String(i).padStart(3,'0')+'.jpg',Buffer.from(data.split(',')[1],'base64'));
  fs.appendFileSync(folder+'/trace.jsonl',JSON.stringify(row)+'\n');
  if(i%8===0||row.cross)console.log(i,row);
 });
 fs.writeFileSync(folder+'/trace.jsonl','');
 await page.evaluate(async first=>{
  __setPaused(true);
  const {player:p,passages:a,interiors:r}=__gta;
  await a.preload();
  await r.propLib.libraryShell(true);
  if(!r.propLib.shells.has('library-hall'))throw Error('未预载大厅');
  const d=a.portals.find(t=>t.id==='library');
  if(p.mode!==(first?'first':'third'))p.toggleMode();
  p.teleport(d.x+Math.sin(d.yaw)*3.8,d.z+Math.cos(d.yaw)*3.8,d.yaw,undefined,-.14);
  const {journeys,renderer}=__gta;
  function advance(dt){
   __gta.updateJourneys(dt);
   a.update(dt);
  }
  function step(dt){advance(dt);p.update(dt)}
  for(let i=0;i<50;i++)step(.025);
  let count=0,prev=false,lastDistance=p.camDistSmooth,maxJump=0;
  for(let i=0;i<64;i++){
   if(i===0||i===37)p.keys.add('KeyW');
   if(i===25)p.keys.clear();
   if(i>=27&&i<36)p.targetYaw+=Math.PI/9;
   for(let j=0;j<3;j++)step(.021);
   advance(.016);
   const img=__captureJpeg(.91);
   const inside=!!r.activeId,door=inside?r.exitDoor:d;
   const depth=(p.pos.x-door.x)*Math.sin(door.yaw)+(p.pos.z-door.z)*Math.cos(door.yaw);
   const cross=prev!==inside;
   if(cross)count++;
   if(inside&&!r.root.getObjectByName('library-hall'))throw Error('未挂载大厅');
   maxJump=Math.max(maxJump,Math.abs(lastDistance-p.camDistSmooth));
   lastDistance=p.camDistSmooth;
   if(!first&&!p.avatar.root.visible)throw Error('玩家消失 '+i);
   const crowd=[];
   const sn=Math.sin(d.yaw),cs=Math.cos(d.yaw);
   for(const actor of journeys.actors){
    const q=actor.inst.root.position;
    if(actor.inside||!actor.inst.root.visible||q.distanceTo(d)>8)continue;
    const x=q.x-d.x,z=q.z-d.z;
    crowd.push([actor.profile?.id,+(x*cs-z*sn).toFixed(2),+(x*sn+z*cs).toFixed(2)]);
   }
   // 用实际骨骼姿态采样，按伞沿水平包围圆、手腕及肘部到背包局部包围盒估算。
   const group=journeys.actors.filter(t=>!t.inside&&t.inst.root.visible&&t.inst.root.position.distanceTo(d)<8).map(t=>t.inst);
   if(!inside)group.push(p.avatar);
   const point=p.pos.clone();
   const canopies=[];
   let packGap=Infinity,armGap=Infinity,rimGap=Infinity;
   for(const inst of group){
    const u=inst.umbrella;
    if(u?.visible){
     const h=.865-.245*u.children[0].scale.y;
     const center=u.localToWorld(point.set(0,h,0)).clone();
     const radius=center.distanceTo(u.localToWorld(point.set(.56,h,0)));
     for(const other of canopies)rimGap=Math.min(rimGap,Math.hypot(other.center.x-center.x,other.center.z-center.z)-radius-other.radius);
     canopies.push({center,radius});
    }
    for(const other of group){
     if(inst===other||!inst.bones||inst.root.position.distanceTo(other.root.position)>2)continue;
     const pack=other.backpack;
     const joints=['lHand','rHand','lForeArm','rForeArm'];
     for(const key of joints){
      if(!inst.bones[key])continue;
      inst.bones[key].getWorldPosition(point);
      for(const k of joints)if(other.bones?.[k])armGap=Math.min(armGap,point.distanceTo(other.bones[k].getWorldPosition(point.clone())));
      if(pack?.visible){
       if(!pack.geometry.boundingBox)pack.geometry.computeBoundingBox();
       packGap=Math.min(packGap,pack.geometry.boundingBox.distanceToPoint(pack.worldToLocal(point)));
      }
     }
    }
   }
   await saveFrame(i,img,{rain:__gta.env.weather==='rain',opened:canopies.length,rimGap,packGap,armGap,inside,cross,depth:+depth.toFixed(3),dist:+p.camDistSmooth.toFixed(3),near:+p.camera.near.toFixed(3),shown:p.avatar.root.visible,direct:p.singleDoorPass,pixels:p.portalPixels,buffer:renderer.domElement.width*renderer.domElement.height,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,nearby:crowd.map(t=>t[0]),crowd});
   prev=inside;
  }
  if(!first&&maxJump>.22)throw Error('镜头距离突变 '+maxJump);
  if(count!==2||prev)throw Error('过门次数异常 '+count);
 },process.env.QA_FIRST==='1');
 if(errors.length)throw Error(errors.join('/'));
 if(process.env.QA_FFMPEG){
  const images=Array.from({length:64},(_,i)=>fs.readFileSync(folder+'/'+String(i).padStart(3,'0')+'.jpg'));
  const result=spawnSync(process.env.QA_FFMPEG,['-loglevel','error','-y','-f','image2pipe','-r','12.658','-vcodec','mjpeg','-i','pipe:0','-c:v','libvpx','-b:v','1200k','-pix_fmt','yuv420p',folder+'/walk.webm'],{input:Buffer.concat(images)});
  if(result.status!==0)throw result.error||Error(String(result.stderr));
 }
}finally{await browser?.close();await server.close()}

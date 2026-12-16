import {chromium} from 'playwright';
import {preview} from 'vite';
const server=await preview({preview:{host:'127.0.0.1',port:4392,strictPort:true}});
let browser;
try{
 browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:640,height:360}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto((process.env.QA_LIVE_URL||'http://127.0.0.1:4392/')+'?cam=library_door&quality=low&clean=1',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),undefined,{timeout:360000});
 console.log(await page.evaluate(async()=>{
   __setPaused(true);
   const {journeys,interiors:r,player:p,passages}=__gta;
   await passages.preload();
   const report=[];
   for(const [x,z,yaw,id] of [[-110.8,-264,Math.PI/2,'library'],[-454,-253.8,Math.PI/2,'canteen'],[-535.15,-155.45,0,'dorm']]){
     for(const mode of ['third','first']){
       __setCam('gate_front');
       if(p.mode!==mode)p.toggleMode();
       p.teleport(x,z,yaw,undefined,-.07);
       for(let i=0;i<18;i++)p.update(.04);
       p.keys.add('KeyW');
       for(let i=0;i<96;i++){passages.update(.04);p.update(.04);if(r.activeId)r.update(.04);}
       p.keys.clear();
       if(r.activeId!==id||p.mode!==mode||!Number.isFinite(p.camera.position.y))throw Error('门口异常 '+id+' '+mode);
       report.push([id,mode]);
     }
   }
   __setCam('gate_front');
   await __enterInterior('library');
   const a=journeys.actors[0],v=a.visit={id:'library',reader:true};
   a.inside='library';
   const root=a.inst.root;
   let chairTravel=0,reaches=0,diversions=0;
   const hallway=r.map.detour;
   r.map.detour=(...args)=>{
     const path=hallway(...args);
     if(args[2]?.includes(r.playerPos)&&r.playerPos&&path.length)diversions++;
     return path;
   };
   for(const id of ['library','stairs','library5','stairs','library']){
     if(v.id!==id)throw Error('分区不一致 '+v.id);
     if(r.activeId!==id)r.enter(id);
     r.playerPos=null;
     let frames=0,read=false,held=0,clearance=Infinity;
     const stairs=id==='stairs',lane=v.returning?4.25:-3.25;
     for(;frames<2100;frames++){
       // 首次走入大厅后，模拟玩家在其正前方停留，检查真实路径重算。
       if(id==='library'&&!v.returning&&frames===12){
         const points=r.map.path(root.position.x,root.position.z,r.map.field(11,9.45));
         const [x,z]=points[5];
         r.playerPos=root.position.clone().set(x,0,z);
       }
       if(frames===110)r.playerPos=null;
       // 两个方向分别模拟同侧挡路、移到另一侧后迎面通过。
       if(stairs&&frames>=30&&frames<134){
         const x=frames<96?lane:lane-1;
         const z=frames<96?1.25:1.25+(frames-96)*.072;
         r.playerPos=root.position.clone().set(x,r.physics.getInteriorFloorY(x,z),z);
       }else if(stairs)r.playerPos=null;
       const previous=stairs?root.position.clone():null;
       r.update(.05,frames*.05);
       if(stairs&&r.playerPos){
         if(frames>=74&&frames<96&&root.position.distanceTo(previous)<.001)held++;
         clearance=Math.min(clearance,Math.hypot(root.position.x-r.playerPos.x,root.position.z-r.playerPos.z));
       }
       if(v.finished||v.id!==id)break;
       if(root!==a.inst.root||!root.visible||!Number.isFinite(root.position.y))throw Error('角色异常');
       if(id==='library5'&&v.sit>0&&v.sit<1.2){
         const s=r.seats.find(s=>s.chair&&s.reserved);
         if(!s||!__gta.physics.mobileSeats.includes(s))throw Error('椅子没有注册动态碰撞');
         chairTravel=Math.max(chairTravel,s.chair.position.z);
         const [x,z]=__gta.physics._resolveHardBoxes(s.x,.86,s.z+s.chair.position.z+.42,true);
         if(Math.abs(x-s.x)>.001||z<s.z+s.chair.position.z+.629)throw Error('椅背穿入');
         if(a.inst.reaching?.grip>.9){
           for(const hand of [a.inst.bones.lHand,a.inst.bones.rHand]){
             const handPos=hand.getWorldPosition(root.position.clone());
             if(!Number.isFinite(handPos.length())||handPos.distanceTo(root.getWorldPosition(root.position.clone()))>2.2)
               throw Error('伸手姿势越界');
           }
           reaches++;
         }
       }
       if(v.sit===2){read=true;v.leaving=true;}
     }
     if(frames===2100||id==='library5'&&!read)throw Error('路线中断 '+id+' '+root.position.toArray()+' '+v.sit);
     if(stairs){
       if(held<8||clearance<.64)throw Error('楼梯让行异常 '+[held,clearance]);
       report.push(['楼梯等候帧数与最近水平间距',held,clearance]);
     }
     report.push([id,frames]);
   }
   if(!diversions)throw Error('大厅遇阻未绕行');
   report.push(['大厅绕行',diversions]);
   if(chairTravel<.189||reaches<5||a.inst.reaching||__gta.physics.mobileSeats.length)throw Error('拉椅或收手异常 '+[chairTravel,reaches]);
   report.push(['椅子行程与伸手帧数',chairTravel,reaches]);
   if(!v.finished||a.inst.studyKit.visible||r.rooms.get('library5').seats.some(s=>s.reserved))throw Error('离席状态残留');
   // 未观察的路径按模拟秒推进。再次进入时检查身份、背包、桌面和杯子归位。
   r.exit();
   a.visit={id:'library',reader:true};a.inside='library';
   for(let j=0;j<1600;j++)journeys.update(.05,10.4,{x:0,z:0},false);
   if(a.visit?.id!=='library5'||a.visit.sit!==2)throw Error('未观察期间活动未推进');
   r.enter('library5');r.playerPos=null;
   let height=0,rest=false,held=0,worst=0;
   for(let j=0;j<720;j++){
     r.update(.05,j*.05);
     const cup=a.inst.cup;
     if(cup?.position.y>.12){
       const radii=['Index','Middle','Ring','Pinky'].map(name=>{
         const joint=a.inst.bones['LeftHand'+name+'3'];
         const point=cup.worldToLocal(joint.getWorldPosition(root.position.clone()));
         return Math.hypot(point.x,point.z);
       });
       if(!radii.every(Number.isFinite))throw Error('握杯手指坐标异常');
       held++;worst=Math.max(worst,...radii.map(d=>Math.abs(d-.046)));
     }
     if(cup){height=Math.max(height,cup.position.y);if(height>.16&&cup.position.y<.001)rest=true;}
   }
   report.push(['握杯帧数、指节半径最大偏差',held,worst]);
   if(held<20||worst>.012)throw Error('握杯偏差 '+[held,worst]);
   if(!rest||!a.inst.studyKit.visible||a.inst.backpack?.parent!==root)throw Error('饮水或背包异常 '+height);
   r.exit();
   if(a.inst.backpack.parent!==a.inst.bones.spine2)throw Error('背包未恢复');
   report.push(['离屏上楼、饮水和背包回收',height]);
   return report;
 }));
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser?.close();await server.close();}

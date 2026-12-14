import {chromium} from 'playwright';
import {bendPoints} from '../src/campusAxis.js';
import {palmBeds} from '../src/entranceProfile.js';
import {preview} from 'vite';
const port = Number(process.env.QA_PORT || 4287);
const server=await preview({preview:{host:'127.0.0.1',port,strictPort:true}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN || undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try {
const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.goto(`http://127.0.0.1:${port}/?cam=causeway&view=first&quality=low`);
await page.waitForFunction(()=>window.__gta || document.querySelector('#loading-screen.is-error'),undefined,{timeout:180000});
const startupError = await page.evaluate(()=>document.querySelector('#loading-screen.is-error #loading-text')?.textContent);
if (startupError) throw new Error(startupError);
const result=await page.evaluate(async ({bedAngle,bendPoints})=>{
  window.__setPaused(true);
  const {physics,player,ui}=window.__gta;
  const walks=[];
  // 仅检查能走过去会漏掉被原地形或车道覆盖的红道，另采样弯道中心的实绘路面。
  let minClearance=Infinity;
  let scene=player.avatar.root;
  while(scene.parent)scene=scene.parent;
  const tiles=scene.getObjectByName('campus-terrain').children;
  // 将局部地形三角面取出，按与绘制相同的重心坐标计算实际可见地面高度。
  const ground=new physics.terrain.street.constructor();
  for(const tile of tiles){
    const {index,attributes:{position}}=tile.geometry;
    const faces=[];
    for(let j=0;j<index.count;j+=3){
      const a=index.array[j],x=position.getX(a),z=position.getZ(a);
      if(x>180&&x<336&&z> -395&&z< -290)faces.push(a,index.array[j+1],index.array[j+2]);
    }
    ground.add(position.array,faces);
  }
  for(let i=1;i<bendPoints.length;i++){
    const [x,z]=bendPoints[i-1],[u,v]=bendPoints[i];
    for(let k=0;k<=10;k++){
      const a=x+(u-x)*k/10,b=z+(v-z)*k/10;
      const surface=physics.terrain.street.height(a,b,-Infinity);
      const rendered=ground.height(a,b,-Infinity);
      if(!Number.isFinite(rendered))throw Error('缺少地面三角形');
      minClearance=Math.min(minClearance,surface-Math.max(rendered,physics.terrain.getHeight(a,b)));
    }
  }
  console.log('红道离地最小高度',minClearance);
  if(!(minClearance>.005))throw Error('弯道埋入地形 '+minClearance);
  for(const [x,z,dx,dz,n] of [[191,-165,0,-.125,520],[191,-230,0,.125,520],[154,-254,-.125,0,1344],[-14,-254,.125,0,1344]]){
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
  // 先沿红色慢行道，再从路口进入广场，经两条通道抵达图书馆。
  const paths=[
    ...[-1,1].map(s=>[[191,-64],[191+6*s,-82],[191+6*s,-104],[191+7*s,-161],
      [191,-168],[191,-183],[191,-232]]),
    [[190,-318],[139.8,-319.2],[-58,-323],[-103,-322.85],[-103,-298],[-103,-264],[-109,-264]],
    [[195,-317.94],...bendPoints],
    [[128.6,-295],[128.6,-238]],
    ...[-258,-278].map(z=>[[150,-319],[150,z],[14,z],[-22,z],[-22,-264],[-109,-264]])
  ];
  for(const path of paths) for(const points of [path,[...path].reverse()]){
    const [x,z]=points[0];
    physics.teleport(x,null,z);
    let pos,miss=0,jumps=0,covered=0,prev=physics.terrain.getWalkHeight(x,z);
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1], [u,v]=points[i];
      const n=Math.ceil(Math.hypot(u-a,v-b)/0.125);
      for(let k=0;k<n;k++){
        pos=physics.movePlayer((u-a)/n,-0.04,(v-b)/n);
        const deviation=Math.hypot(pos.x-a-(u-a)*(k+1)/n,pos.z-b-(v-b)*(k+1)/n);
        if(deviation>0.1 && miss<=0.1) console.log('Blocked at',pos.x,pos.z);
        miss=Math.max(miss,deviation);
        if(Math.abs(pos.y-prev)>0.30) jumps++;
        if(physics.terrain.getHeight(pos.x,pos.z)>pos.y+0.01) covered++;
        prev=pos.y;
      }
    }
    walks.push({x,z,miss,jumps,covered});
  }
  // 南院新铺步道接到庭院，坡度和可行走面由路面三角形一致提供。
  const southX = -581, southZ = 970;
  physics.teleport(southX,null,southZ);
  let south, southStep=0, priorY=physics.terrain.getWalkHeight(southX,southZ);
  for(let step=0;step<224;step++) {
    south=physics.movePlayer(0,-.04,.125);
    southStep=Math.max(southStep,Math.abs(south.y-priorY));
    priorY=south.y;
  }
  if (Math.abs(south.x-southX)>.1 || Math.abs(south.z-(southZ+28))>.12 || southStep>.24)
    throw Error('医学部步道通行异常 '+JSON.stringify({south,southStep}));
  // 校门局部坐标，验证真实场景中门洞、红廊和障碍物。
  const gateChecks=[];
  const c=1, s=0;
  function traverse(name,x,z,dx,dz,count,blocked=false){
    const wx=191+c*x+s*z, wz=-20-s*x+c*z;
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
  for(const x of [-23,-8,8,23]) traverse('岗亭'+x,x,-150,0,-0.125,56,true);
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
  return {walks,gateChecks,link,stops,data,minClearance};
},{bedAngle:palmBeds[2].angle,bendPoints});
console.log(result);
// 在生产包的真实骨骼上检测椅背方向、动作混合与移动地图。
const checks=await page.evaluate(()=>{
  const {characters,player,campusLife}=window.__gta;
  const seats=campusLife.scenicBenches;
  const readers=characters.staticNpcs.filter(n=>n.mode==='Sit');
  function check(ok,label){if(!ok)throw Error(label)}
  function pose(inst,seat){
    const at=b=>b.getWorldPosition(player.pos.clone());
    const hip=at(inst.bones.hips);
    const knee=at(inst.bones.lLeg).sub(hip);
    check(-Math.sin(seat.yaw)*knee.x-Math.cos(seat.yaw)*knee.z>.33,'膝盖未朝椅前 '+seat.name);
    check(hip.y-seat.y>.51&&hip.y-seat.y<.59,'座面高度异常 '+seat.name);
  }
  check(readers.length===5&&seats.length===19,'长椅清单变化');
  for(const n of readers){
    const seat=seats.find(b=>Math.hypot(b.x-n.x,b.z-n.z)<1.15);
    check(seat&&Math.hypot(seat.x-n.x,seat.z-n.z)>.9,'与玩家座位重叠');
    characters.update(.04,n);
    pose(n.inst,seat);
  }
  const old=player.mode;
  player.mode='third';
  for(const seat of seats){
    check(player.sitOnBench(seat),'无法坐下');
    for(let i=0;i<15;i++)player.update(.04);
    pose(player.avatar,seat);
    check(player.standUp()&&Math.hypot(player.pos.x-seat.x,player.pos.z-seat.z)>.65,'无法起身 '+seat.name);
  }
  for(const name of ['Idle','Walk','Run','Walk','JumpStart','JumpAir','Fall','Land','Idle']){
    player.avatar.setState(name,.16);
    for(let i=0;i<3;i++){
      player.avatar.advance(.04);
      const sum=Object.values(player.avatar.actions).reduce((s,a)=>s+(a.isScheduled()?a.getEffectiveWeight():0),0);
      check(Math.abs(sum-1)<.001,'动作混合权重 '+name+' '+sum);
    }
  }
  let maxHandGap = 0;
  let maxFootGap = 0;
  function checkContacts(inst, contacts, label) {
    for (const [index, side] of ['l', 'r'].entries()) {
      const hand = inst.bones[side + 'Hand'].getWorldPosition(player.pos.clone());
      const foot = inst.bones[side + 'Foot'].getWorldPosition(player.pos.clone());
      const handGap = hand.distanceTo(contacts.grips[index].getWorldPosition(player.pos.clone()));
      const footGap = foot.distanceTo(contacts.feet[index].getWorldPosition(player.pos.clone()));
      check(handGap < .07 && footGap < .025, label + ' 手脚偏差 ' + handGap + '/' + footGap);
      maxHandGap = Math.max(maxHandGap, handGap);
      maxFootGap = Math.max(maxFootGap, footGap);
    }
  }
  for (const rider of characters.cyclists) {
    for (let i = 0; i < 24; i++) {
      const yaw = rider.root.rotation.y;
      characters.update(.035, {x: rider.wx + Math.cos(yaw)*3, z: rider.wz - Math.sin(yaw)*3}, false, 10.1, 'clear');
      checkContacts(rider.inst, rider.vehicle, rider.scooter ? '电动车' : '单车');
    }
    const knee=rider.inst.bones.rLeg.getWorldPosition(player.pos.clone());
    const hip=rider.inst.bones.hips.getWorldPosition(player.pos.clone());
    const forward=rider.root.worldToLocal(knee).z-rider.root.worldToLocal(hip).z;
    check(forward<-.08,'骑行屈膝方向 '+forward);
  }
  const bike = characters.cyclists.find(rider => !rider.scooter);
  bike.t = .5;
  bike.turnDistance = 0;
  bike.dir = 1;
  bike.started = false;
  bike.wx = (bike.ax+bike.bx)*.5;
  bike.wz = (bike.az+bike.bz)*.5;
  characters.update(.035,{x:bike.wx+3,z:bike.wz+3},false,10.1,'clear');
  function bikeFrame(distance, sideways = 0) {
    const yaw = bike.root.rotation.y;
    characters.update(.035, {x:bike.wx-Math.sin(yaw)*distance+Math.cos(yaw)*sideways,
      z:bike.wz-Math.cos(yaw)*distance-Math.sin(yaw)*sideways},false,10.1,'clear');
  }
  for (let i=0;i<35;i++) bikeFrame(2.6);
  const planted = bike.footSupport.point.clone();
  const stopWheel = bike.vehicle.frontWheel.rotation.x;
  for (let i=0;i<12;i++) bikeFrame(2.6);
  const foot = bike.inst.bones.lFoot.getWorldPosition(player.pos.clone());
  check(bike.visualSpeed === 0 && bike.footSupport.weight > .95
    && planted.distanceTo(bike.footSupport.point) < .001 && foot.distanceTo(planted) < .045
    && Math.abs(stopWheel-bike.vehicle.frontWheel.rotation.x) < .001, '自行车停车撑脚');
  for (let i=0;i<32;i++) bikeFrame(2.6,3);
  check(bike.visualSpeed > 1 && bike.footSupport.weight < .015 && bike.pedalRate > .7,'自行车重新起步 ' + [bike.visualSpeed,bike.footSupport.weight,bike.pedalRate]);

  const shuttle = campusLife.shuttles[0];
  check(player.boardShuttle(shuttle), '无法乘坐观光车');
  for (let frame = 0; frame < 24; frame++) {
    campusLife.update(.045, frame * .045, player.pos);
    player.update(.045);
    const seat = shuttle.riderSeat.origin.getWorldPosition(player.pos.clone());
    check(player.pos.distanceTo(seat) < .001, '车辆行进时座位与玩家脱离');
    checkContacts(player.avatar, shuttle.riderSeat, '玩家乘车');
    for (const {inst, seat, mode} of shuttle.passengers) {
      checkContacts(inst, seat, mode);
      const knee = shuttle.group.worldToLocal(inst.bones.rLeg.getWorldPosition(player.pos.clone()));
      const hip = shuttle.group.worldToLocal(inst.bones.hips.getWorldPosition(player.pos.clone()));
      check(knee.z - hip.z > .10, '观光车乘客朝向 '+mode);
    }
  }
  check(player.exitShuttle() && player.shuttleTransfer,'观光车无法请求停靠');
  function shuttleFrame(frame) {
    campusLife.update(.045,frame*.045,player.pos);
    player.update(.045);
  }
  let steppingOff = false;
  for(let i=0;i<140 && player.shuttleTransfer;i++) {
    shuttleFrame(i);
    steppingOff ||= Boolean(player.shuttleTransfer?.stepped);
  }
  check(steppingOff && !player.ridingShuttle && !player.shuttleTransfer && !shuttle.accessHold,'观光车无法完成下车');
  check(player.boardShuttle(shuttle,{walkUp:true}),'无法从车旁请求上车');
  let steppingOn = false;
  for(let i=0;i<190 && player.shuttleTransfer;i++) {
    shuttleFrame(i);
    steppingOn ||= Boolean(player.shuttleTransfer?.stepped);
  }
  check(steppingOn && player.ridingShuttle===shuttle && !shuttle.accessHold,'观光车无法完成上车');
  shuttleFrame(1);
  checkContacts(player.avatar,shuttle.riderSeat,'上车后坐姿');
  const female = readers.find(n => n.inst.model.getObjectByName('Wolf3D_Head')?.morphTargetDictionary?.eyeBlinkLeft !== undefined)?.inst;
  check(female, '女角色眨眼形态缺失');
  const head = female.model.getObjectByName('Wolf3D_Head');
  let maxBlink = 0;
  for (let time = 0; time <= 6; time += .045) {
    female.express(time, 'passenger');
    maxBlink = Math.max(maxBlink, head.morphTargetInfluences[head.morphTargetDictionary.eyeBlinkLeft]);
  }
  check(maxBlink > .7, '眨眼权重没有随时间变化');
  player.mode=old;
  player.teleport(191,-64,0);
  return {readers:readers.length,seats:seats.length,riders:characters.cyclists.length,maxHandGap,maxFootGap,maxBlink};
});
console.log(checks);
await page.evaluate(()=>document.getElementById('btn-teleport').click());
const map=page.locator('#bigmap-canvas');
const box=await map.boundingBox();
await page.locator('#zoom-in').click();
await page.mouse.move(box.x+90,box.y+95);
await page.mouse.down();
await page.mouse.move(box.x+130,box.y+120,{steps:4});
await page.mouse.up();
if(!await map.isVisible())throw Error('拖动触发了误传送');
await page.locator('#zoom-home').click();
const s=Math.min(box.width/600,box.height/680);
await map.click({position:{x:box.width/2+191/4.5*s,y:box.height/2-20/3100*680*s}});
if(await map.isVisible()||!await page.evaluate(()=>Math.abs(__gta.player.pos.z+64)<1))throw Error('地图点选未到正门');

if (errors.length || result.gateChecks.some(t=>!t.pass) || result.walks.some(w=>w.jumps || w.covered || !(w.miss<0.1)) ||
    !result.link || new URL(result.link).searchParams.get('view')!=='first' ||
    result.stops < 10) throw Error('Walk or share regression '+errors.join(','));
} finally {await browser.close();server.httpServer.close();}

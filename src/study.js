import * as THREE from 'three';

// 桌面坐标以座位正前方为 -Z，整套物品独立于骨骼。
const block=new THREE.BoxGeometry();
const finishes=new Map();
function part(group,w,h,d,x,y,z,color){
  if(!finishes.has(color))finishes.set(color,new THREE.MeshStandardMaterial({color,roughness:.6}));
  const mesh=new THREE.Mesh(block,finishes.get(color));
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);group.add(mesh);
  return mesh;
}
const prints=new Map();
// 书架、两手和桌面共用以书心为原点的直立坐标。合上时封面朝 +Z，书脊在左侧。
export function closedBook(){
  const volume=new THREE.Group();
  volume.userData.noBatch=true;
  part(volume,.157,.221,.030,.001,0,0,0xe5dac3);
  part(volume,.008,.23,.038,-.0785,0,0,0x174442);
  part(volume,.165,.23,.004,0,0,-.017,0x20534e);
  part(volume,.165,.23,.004,0,0,.017,0x20534e);
  surface(volume,'cover',.149,.217,.004,0,.0192);
  return volume;
}

// 分段按弧长积分，书脊保持固定，页边稍晚于书脊落下。仅在翻页时改写顶点。
const folds=16;
export function turnPage(sheet,progress){
  sheet.visible=progress>0&&progress<1;
  if(!sheet.visible)return;
  const {position:pos,normal}=sheet.geometry.attributes;
  const angle=progress*Math.PI,bend=.65*Math.sin(angle);
  let x=0,y=0;
  for(let i=0;i<=folds;i++){
    if(i){
      const theta=angle+bend*Math.cos(Math.PI*(i-.5)/folds);
      x+=.162/folds*Math.cos(theta);
      y+=.162/folds*Math.sin(theta);
    }
    pos.setXYZ(i,x,y,-.1085);
    pos.setXYZ(i+folds+1,x,y,.1085);
    const tangent=angle+bend*Math.cos(Math.PI*i/folds);
    const nx=-Math.sin(tangent),ny=Math.cos(tangent);
    normal.setXYZ(i,nx,ny,0);
    normal.setXYZ(i+folds+1,nx,ny,0);
  }
  pos.needsUpdate=normal.needsUpdate=true;
}
const inkMaterial=new THREE.LineBasicMaterial({color:0x364e6a});
// 每个书写者只保存一页线段，换行和落笔均通过绘制范围控制。
function notebook(kit){
  const points=[];
  for(let row=0;row<6;row++){
    for(let i=0;i<80;i++){
      for(const k of [i,i+1]){
        points.push(.047+.062*k/80,.0279,.016+.011*row+.002*Math.sin(k*1.51+row));
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setDrawRange(0,0);
  kit.add(new THREE.LineSegments(geo,inkMaterial));
  return geo;
}
function surface(kit,type,width,depth,x,y,z){
  if(!prints.has(type)){
    const canvas=document.createElement('canvas');
    const keys=type==='keys',mobile=type==='mobile',screen=type==='screen';
    canvas.width=keys?512:256;canvas.height=keys?192:384;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle=keys?'#697584':mobile?'#e6eef6':'#fff9e8';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    if(type==='cover'){
      ctx.fillStyle='#20534e';ctx.fillRect(0,0,256,384);
      ctx.strokeStyle=ctx.fillStyle='#e6ce90';ctx.lineWidth=2;
      ctx.strokeRect(9,9,238,366);ctx.font='bold 24px serif';
      ctx.fillText('前 湖 建 筑',56,81);
      ctx.font='13px serif';ctx.fillText('QIANHU    /    CAMPUS',52,108);
      for(let i=0;i<12;i++)ctx.strokeRect(46+i*14,157+i*4,9,131-i*4);
      ctx.fillRect(46,300,163,3);
    }else if(screen){
      canvas.width=512;canvas.height=308;
      ctx.fillStyle='#cddde1';ctx.fillRect(0,0,512,308);
      ctx.fillStyle='#23465a';ctx.fillRect(0,0,512,29);
      ctx.fillStyle='#ffffff';ctx.font='15px sans-serif';ctx.fillText('课程笔记     /     数据分析',19,20);
      ctx.fillRect(103,40,308,268);
      ctx.fillStyle='#284256';ctx.font='bold 17px sans-serif';ctx.fillText('样本分布与变化趋势',130,76);
      for(let i=0;i<11;i++){
        ctx.fillStyle=i%3===0?'#347b78':'#91b8bc';
        ctx.fillRect(135+22*i,205,15,-36-i*5-22*Math.sin(i*1.5));
      }
      ctx.fillStyle='#788995';
      for(let i=0;i<5;i++)ctx.fillRect(130,225+i*14,i===4?160:250,4);
    }else if(type==='notes'){
      ctx.fillStyle='#b8c9d3';
      for(let j=0;j<18;j++)ctx.fillRect(12,24+j*20,232,1);
      ctx.strokeStyle='#445970';ctx.lineWidth=2;
      for(let row=0;row<10;row++){
        ctx.beginPath();ctx.moveTo(15,21+20*row);
        for(let i=1;i<70-row%4*6;i++)
          ctx.lineTo(15+i*3,19+20*row-3*Math.sin(i*.82+row)-2*Math.cos(i*3));
        ctx.stroke();
      }
    }else if(keys){
      ctx.fillStyle='#233243';
      for(let j=0;j<6;j++)for(let i=0;i<14;i++)
        ctx.fillRect(6+36*i,3+j*31,32,27);
    }else{
      ctx.fillStyle='#345165';
      ctx.font='bold 21px sans-serif';
      ctx.fillText(mobile?'学习笔记':type==='verso'?'前湖之畔':'第三章   窗与光',18,39);
      for(let i=0;i<15;i++){
        ctx.fillStyle=mobile&&i%3===0?'#76b298':'#998e7d';
        ctx.fillRect(18,64+i*20,i%5===4?135:216,mobile?9:4);
      }
    }
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    if(type==='leaf'||type==='cover'){
      prints.set(type,new THREE.MeshStandardMaterial({map,roughness:type==='leaf'?.88:.53,side:THREE.DoubleSide}));
    }else prints.set(type,new THREE.MeshBasicMaterial({map}));
  }
  const face=new THREE.Mesh(new THREE.PlaneGeometry(width,depth,type==='leaf'?folds:1),prints.get(type));
  face.rotation.x=type==='screen'||type==='cover'?0:-Math.PI/2;face.position.set(x,y,z);kit.add(face);
  return face;
}
export function studyDesk(inst,seat,kind){
  if(!inst||!seat?.study)return;
  // 道具的近边至少留出 25mm，换层复用模型时也重新定位。
  const depth=kind==='book'?.23:kind==='phone'?.158:.219;
  const reach=Math.max(kind==='phone'?.576:.52,(seat.deskEdge??.34)+depth/2+.025);
  inst.deskSeat=seat;
  inst.propMode='sit_study';
  inst.kits??={};
  inst.studyKit?.removeFromParent();
  const key=kind==='book'&&seat.notes?'notes':kind;
  if(inst.kits[key]){
    Object.assign(inst,inst.kits[key]);
    inst.root.add(inst.studyKit);
    inst.studyKit.position.set(0,seat.top,-reach);
    inst.studyKit.rotation.x=0;
    inst.studyKit.visible=true;
    return;
  }
  inst.page=inst.lid=inst.cup=inst.pen=null;
  const kit=inst.studyKit=new THREE.Group();
  inst.root.add(kit);
  kit.position.set(0,seat.top,-reach);
  inst.studyKind=kind;
  const box=(...a)=>part(kit,...a);
  const width=kind==='phone'?.081:kind==='book'?.342:.32;
  const shade=new THREE.Mesh(new THREE.PlaneGeometry(width+.012,depth+.012),
    new THREE.MeshBasicMaterial({color:0x372315,transparent:true,opacity:.24,depthWrite:false}));
  shade.rotation.x=-Math.PI/2;
  shade.position.set(.002,.0007,.002);
  kit.add(shade);
  // 靠桌边放置有盖随行杯，避开翻页、手腕及台灯。
  if(kind!=='phone'){
    const cupX=kind==='book'?.275:-.25;
    const cup=inst.cup=new THREE.Group();
    cup.position.set(cupX,0,-.032);kit.add(cup);
    cup.userData.rest=cup.position.clone();
    for(const [r,h,y,color] of [[.036,.144,.072,0x48736f],[.038,.018,.153,0xe8dbbc]]){
      const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r*.93,h,12),new THREE.MeshStandardMaterial({color}));
      mesh.position.y=y;cup.add(mesh);
    }
  }
  if(kind==='book'){
    inst.prop=box(.342,.012,.23,0,.006,0,0x20534e);
    for(const sign of [-1,1]){
      box(.163,.015,.22,.083*sign,.0195,0,0xfff4d9);
      surface(kit,sign<0?'verso':key==='notes'?'notes':'page',.153,.21,.083*sign,.0275,0);
    }
    if(key==='notes'){
      // P144-02、06 参考握笔与压纸。笔尖以纸面为原点，笔杆指向手指。
      const pen=inst.pen=new THREE.Group();
      kit.add(pen);
      pen.ink=notebook(kit);
      pen.position.set(.075,.028,.033);
      part(pen,.007,.125,.007,0,.073,0,0x1b3950);
      part(pen,.003,.011,.003,0,.0055,0,0x495667);
    }
    const sheet=inst.page=surface(kit,'leaf',.162,.217,0,.029,0);
    sheet.rotation.x=0;sheet.visible=false;
    sheet.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    sheet.geometry.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    sheet.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),.2);
  }else if(kind==='phone'){
    kit.userData.contactShade=shade;
    inst.prop=box(.081,.009,.158,0,.0045,0,0x192330);
    box(.073,.001,.144,0,.0096,0,0xc5e2f3);
    surface(kit,'mobile',.071,.142,0,.0105,0);
  }else{
    inst.prop=box(.32,.016,.219,0,.008,0,0x89939e);
    surface(kit,'keys',.29,.105,0,.017,-.037);
    box(.102,.001,.064,0,.0166,.063,0xb6bbc0);
    const lid=inst.lid=new THREE.Group();lid.position.set(0,.016,-.106);
    kit.add(lid);lid.rotation.x=-.24;
    part(lid,.32,.204,.011,0,.102,0,0x243342);
    part(lid,.302,.182,.002,0,.102,.006,0xa4cce6);
    surface(lid,'screen',.302,.182,0,.102,.0075);
  }
  inst.kits[key]={pen:inst.pen,studyKit:kit,prop:inst.prop,studyKind:kind,page:inst.page,lid:inst.lid,cup:inst.cup};
}

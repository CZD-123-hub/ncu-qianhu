import {deskFinish} from './deskFinish.js';
import {studyDesk} from './study.js';
import * as THREE from 'three';
import {makeSignTexture} from './textures.js';

// 楼层用途据校方开放通知。门的位置和家具布局是场景示意。
export const annexes={
  lab:{label:'教学楼 · 机房示意'},
  laundry:{label:'宿舍 · 洗衣房示意'},
  stairs:{label:'图书馆 · 1–5F 步行楼梯（示意）'},
  ...Object.fromEntries([5,9,13,17].map(n=>['library'+n,{label:n+'F 学科文献阅览室 · 示意'}])),
  sampleDorm:{label:'宿舍样板间 · 示意'}
};
function label(room,text,x,y,z,rot=0,w=2.6){
  if(room.signs){room.signs.push({text,x,y,z,rot,w});return;}
  const map=makeSignTexture(text,{bg:'#123e3b',fg:'#ffedc3',border:'#c5ac75',w:640,h:104,fontSize:42,shadow:false});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,.43),new THREE.MeshBasicMaterial({map}));
  mesh.position.set(x,y,z);mesh.rotation.y=rot;room.root.add(mesh);
}
// 阅览层固定标牌共用一张图集。保持活动门板、楼层灯和玻璃独立。
function finishSigns(room,mobile){
  const signs=room.signs;
  delete room.signs;
  const canvas=document.createElement('canvas');
  const w=mobile?480:640,h=mobile?78:104;
  canvas.width=w;canvas.height=h*signs.length;
  const c=canvas.getContext('2d'),pos=[],uv=[],indices=[];
  c.fillStyle='#123e3b';c.fillRect(0,0,w,canvas.height);
  c.fillStyle='#ffedc3';c.strokeStyle='#c5ac75';c.lineWidth=3;
  c.font='bold '+Math.round(.405*h)+'px serif';c.textAlign='center';c.textBaseline='middle';
  for(const [i,s] of signs.entries()){
    c.strokeRect(5,i*h+5,w-10,h-10);
    c.fillText(s.text,w/2,(i+.52)*h,w-26);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const dx=(u-.5)*s.w;
      pos.push(s.x+dx*Math.cos(s.rot),s.y+(v-.5)*.43,s.z-dx*Math.sin(s.rot));
      uv.push(u,1-(i+.98-.96*v)/signs.length);
    }
    const j=i*4;indices.push(j,j+1,j+2,j,j+2,j+3);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map}));
  mesh.userData.signCount=signs.length;
  room.root.add(mesh);
}
// 从实际建模坐标绘制导览，面对背墙时，屏幕右方对应室内的负 X。
function floorPlan(room,level,width,desks,alcoves,counters,racks,shelves,archives,mobile,tint){
  const canvas=document.createElement('canvas');
  canvas.width=mobile?768:1536;canvas.height=mobile?240:480;
  const c=canvas.getContext('2d');
  c.scale(canvas.width/1536,canvas.height/480);
  c.fillStyle='#f5efdf';c.fillRect(0,0,1536,480);
  c.fillStyle=tint;c.fillRect(0,0,820,480);
  const line=(msg,x,y,size,color)=>{
    c.fillStyle=color;c.font='bold '+size+'px sans-serif';c.fillText(msg,x,y);
  };
  line(level+'F',54,158,132,'#fff7da');
  line('学科文献阅览室',54,241,63,'white');
  line('阅览桌    ·    窗边站读    ·    独立座位',54,319,37,'#faf4db');
  line('电梯  →       期刊架  →',54,423,45,'#fff7da');
  const draw=(x,z,w,d,color)=>{
    c.fillStyle=color;c.fillRect(1178-19*(x+w/2),235-18*(z+d/2),w*19,d*18);
  };
  draw(0,0,28,22,'#e2dccd');draw(0,0,27.5,21.5,'#fffdf6');
  for(const [x,z] of shelves)draw(x,z,3,1,'#9c6940');
  for(const [x,z] of desks)draw(x,z,4,1.3,tint);
  for(const x of counters)draw(x,-10.32,2.86,.78,tint);
  for(const b of alcoves)draw(b.x,b.z-.65,1.8,1.45,tint);
  for(const z of archives)draw(13.62,z,.7,2.54,'#9c6940');
  for(const z of racks)draw(-13.45,z,.68,1.88,'#9c6940');
  draw(-11,9.55,3.5,2.5,'#213d42');
  line('梯',1353,75,30,'white');
  c.fillStyle='#d24431';c.beginPath();c.arc(1125,62,11,0,Math.PI*2);c.fill();
  line('当前位置',983,76,30,'#b73725');
  line('窗  侧     /     布局示意',1025,467,28,'#304948');
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const plan=new THREE.Mesh(new THREE.PlaneGeometry(width-.22,1.17),new THREE.MeshBasicMaterial({map}));
  plan.userData.floorPlan=true;
  plan.position.set(2.8,1.86,10.818);plan.rotation.y=Math.PI;room.root.add(plan);
}
function material(color,metalness=0){
  const mat=new THREE.MeshStandardMaterial({color,roughness:.57,metalness});
  mat.userData.plainFurniture=!metalness;
  return mat;
}
// 四层共用同一张程序绘制的期刊图集。每层所有封面只提交一次。
let issueMaterial;
function issueDisplay(room,racks,level){
  if(!issueMaterial){
    const canvas=document.createElement('canvas');
    canvas.width=768;canvas.height=512;
    const c=canvas.getContext('2d');
    for(const [i,title] of ['建筑','山水','天文','艺术','自然','城市'].entries()){
      c.save();c.translate(i%3*256,Math.floor(i/3)*256);
      c.fillStyle=['#20585b','#415078','#273743','#97412b','#567056','#987345'][i];
      c.fillRect(0,0,256,256);c.fillStyle='#fff4d6';c.font='bold 45px serif';
      c.fillText(title,16,54);c.font='14px serif';c.fillText('VOL. 0'+(i+1),178,25);
      c.beginPath();c.arc(155,140,53,0,Math.PI*2);c.fill();
      for(let j=0;j<7;j++){
        c.fillStyle=j%2?'#1d3746':'#bc9163';c.globalAlpha=.75;
        c.beginPath();c.moveTo(0,238);c.lineTo(40+j*26,85+((j+i)*41)%110);c.lineTo(256,213+j*5);c.fill();
      }
      c.restore();
    }
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
    issueMaterial=new THREE.MeshStandardMaterial({map,roughness:.57});
  }
  const positions=[],uv=[],indices=[];
  for(const [k,z] of racks.entries())for(let row=0;row<3;row++)for(let j=-2;j<=2;j++){
    const id=(level+row*3+j+k)%6,start=positions.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const y=(v-.5)*.36;
      positions.push(-13.413-y*Math.sin(.33),.669+row*.45+y*Math.cos(.33),z+j*.338+(.5-u)*.28);
      uv.push((id%3+.012+u*.976)/3,1-(Math.floor(id/3)+.988-v*.976)/2);
    }
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  room.root.add(new THREE.Mesh(g,issueMaterial));
}
export const libraryLevels=['library','library5','library9','library13','library17'];
// 离屏读者与实际家具共用同一组位置，不预加载其他楼层。
export function readingBays(level){
  const xs={9:[-7,-3.6],13:[-7.4,-2.9],17:[-6.65,-3.35]}[level]||[];
  return xs.map((x,i)=>({x,z:5.02+(level===13?i*.72:level===17?(1-i)*.54:0)+.91,
    y:0,yaw:0,top:.79,deskEdge:.44,indoor:true,carrel:true,study:true,name:'独立阅览位'}));
}
// 两扇门共用图集。导览随门扇平移，正面朝向轿厢内部。
let cabinFinish;
function cabinDoor(leaf,index){
  if(!cabinFinish){
    const canvas=document.createElement('canvas');
    canvas.width=768;canvas.height=1024;
    const c=canvas.getContext('2d');
    for(let i=0;i<2;i++){
      const x=i*384;
      const g=c.createLinearGradient(x,0,x+384,0);
      for(const [at,color] of [[0,'#656f74'],[.06,'#adb3af'],[.34,'#d6d6cb'],[.72,'#a0a9ac'],[1,'#606d76']])g.addColorStop(at,color);
      c.fillStyle=g;c.fillRect(x,0,384,1024);
      c.fillStyle='rgba(255,255,255,.1)';
      for(let j=0;j<384;j+=3)c.fillRect(x+j,0,1,1024);
      c.fillStyle='#263540';c.fillRect(x,0,3,1024);
      c.fillStyle='#163e43';c.fillRect(x+21,288,342,248);
      c.strokeStyle='#cbaa6e';c.lineWidth=2;c.strokeRect(x+29,296,326,232);
      c.fillStyle='#ebd4a1';c.textAlign='center';
      c.font='bold 30px sans-serif';c.fillText(i?'楼层导览':'前湖图书馆',x+192,346);
      c.fillRect(x+76,368,232,2);
      if(i){
        c.fillStyle='#f0eee6';c.font='21px sans-serif';
        c.fillText('5 · 9 · 13 · 17 F',x+192,404);
        c.fillText('学科文献阅览室',x+192,437);
        c.fillText('1 F    门厅',x+192,493);
      }else{
        c.strokeRect(x+160,391,64,89);
        for(let j=0;j<7;j++)c.strokeRect(x+168,399+10*j,48,3);
        for(let side=0;side<2;side++)c.strokeRect(x+95+side*129,443,65,37);
        c.font='15px Georgia';c.fillText('NANCHANG UNIVERSITY',x+192,511);
      }
    }
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
    cabinFinish=new THREE.MeshStandardMaterial({map,metalness:.22,roughness:.42,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.23});
  }
  const panel=new THREE.PlaneGeometry(.905,2.54);
  const uv=panel.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,(index+uv.getX(i))*.5);
  const mesh=new THREE.Mesh(panel,cabinFinish);
  mesh.position.z=.041;leaf.add(mesh);
}
export function addLift(room,upper){
  const level=upper?Number(room.activeId.slice(7)):1;
  const box=room._box.bind(room);
  const steel=material('#aeb9bf',.52),trim=material('#394954',.32);
  for(const side of [-1,1]){
    box(.15,3.3,2.72,-11+side*1.52,1.65,9.6,steel,true);
    box(.62,2.58,.24,-11+side*1.2,1.29,8.34,trim,true);
    box(.08,.08,2.3,-11+side*1.4,1.05,9.65,trim);
  }
  box(3.2,.72,.26,-11,2.94,8.34,trim);
  box(3.2,.14,2.8,-11,3.3,9.6,steel);
  box(3,3.2,.12,-11,1.6,10.92,steel,true);
  box(2.2,.08,.08,-11,1.06,10.81,trim);
  label(room,'电梯   1 / 5 / 9 / 13 / 17 F',-11,2.93,8.19,Math.PI);
  label(room,upper?level+'F · 阅览区':'门厅 · 进梯上楼',-11,1.86,10.82,Math.PI,1.85);
  const leaves=[-1,1].map(side=>box(.91,2.56,.076,-11+side*.455,1.28,8.34,steel));
  if(level<=5){
    // 与电梯分开，入口在另一侧。落地窗旁留出回转空间。
    label(room,upper?'步行楼梯 ↓ 1F':'步行楼梯 ↑ 5F',11,2.8,10.81,Math.PI,3.1);
    box(2.5,2.5,.07,11,1.25,10.93,trim);
    for(const side of [-1,1]){
      box(1.17,2.4,.05,11+side*.602,1.2,10.87,steel);
      box(.54,.85,.05,11+side*.62,1.67,10.83,trim);
      box(.07,.56,.13,11+side*.18,1.03,10.76,trim);
    }
    label(room,'向前走 · 进入楼梯间',11,1.7,10.78,Math.PI,1.94);
  }else label(room,'返回门厅请乘电梯 →',11,1.68,10.82,Math.PI,2.7);
  leaves.forEach((leaf,i)=>{leaf.userData.roomBox=false;cabinDoor(leaf,i);});
  // 同一灯带的暗格参与静态合批，仅绘制当前楼层的发光面。
  const diffuser=new THREE.MeshStandardMaterial({color:'#fff6de',emissive:'#fff1c9',emissiveIntensity:.78});
  for(const side of [-1,1]){
    box(.08,.045,2.28,-11+side*1.13,3.208,9.6,diffuser);
    box(2.5,.045,.08,-11,3.208,9.6+side*1.1,diffuser);
    box(.032,2.82,.08,-11+side*1.24,1.52,10.81,trim);
  }
  box(1.95,.016,.16,-11,.01,8.33,trim);
  // 让出门前横向通道，候梯标线与外呼限制位置一致。
  if(upper){
    const brass=material('#cea562',.25);
    for(const side of [-1,1]){
      box(.72,.008,.05,-11+side*.99,.007,6.64,brass);
      box(.05,.008,.38,-11+side*1.33,.007,6.47,brass);
    }
  }
  box(1.39,.17,.035,-11,2.26,10.84,trim);
  const floors=[];
  for(let i=0;i<8;i++){
    const lamp=box(.092,.054,.024,-11.56+i*.16,2.26,10.83,new THREE.MeshStandardMaterial({color:'#374045',emissive:'#ffbf58',emissiveIntensity:0}));
    lamp.userData.roomBox=false;
    floors.push(lamp);
  }
  room.link={floors,level,id:upper?'library':'library5',leaves,open:0,elapsed:0,armed:true,
    showFloor(index=upper?4+(level-5)/4:0){
      if(this.lit===index)return;
      this.lit=index;
      floors.forEach((lamp,i)=>{
        lamp.visible=i===index;
        lamp.material.emissiveIntensity=lamp.visible?2.4:0;
      });
    }
  };
  if(upper)room.exitDoor={x:-11,z:8.35,yaw:Math.PI,open:0};
}

export function buildAnnex(room,id){
  const box=room._box.bind(room);
  const wood=material('#a1724e'), metal=material('#374d54',.24), fabric=material('#658e92');
  const wall=material('#efeadf'), oak=deskFinish('#d9b589');
  wood.map=room.textures.woodDeck.map;
  const paper=material('#faf0d7'),forest=material('#375e46'),rust=material('#b86341');
  const light=new THREE.MeshStandardMaterial({color:'#fff4d7',emissive:'#ffdda1',emissiveIntensity:.52});
  const floor=new THREE.MeshStandardMaterial({map:room.textures.woodDeck.map.clone(),roughness:.65});
  floor.map.repeat.set(6,8);
  if(id==='lab'||id==='laundry'){
    room._addRoomShell(10,3.7,12,floor,wall,wall.clone());
    room._addExitDoor(0,5.8,Math.PI);
    if(id==='lab'){
      label(room,'计算机实验室',0,2.8,-5.88,0,3);
      box(6.1,1.55,.09,0,1.7,-5.9,forest);
      for(const side of [-1,1])for(const z of [-3.1,-.8,1.5]){
        box(3.3,.07,.75,side*2.6,.735,z,oak,true);
        for(const dx of [-1.5,1.5])box(.08,.7,.71,side*2.6+dx,.35,z,metal,true);
        for(const dx of [-.78,.78]){
          const x=side*2.6+dx;
          box(.075,.25,.07,x,.89,z-.18,metal);
          box(.63,.382,.05,x,1.13,z-.18,metal);
          box(.6,.35,.01,x,1.13,z-.149,fabric);
          box(.45,.025,.16,x,.784,z+.18,metal);
          box(.46,.08,.43,x,.417,z+.69,fabric);
          box(.46,.48,.07,x,.68,z+.9,fabric);
          for(const sign of [-1,1])box(.04,.39,.39,x+.18*sign,.195,z+.69,metal);
          room.seats.push({x,y:0,z:z+.69,yaw:0,indoor:true,name:'机房座位'});
        }
      }
    }else{
      label(room,'公共洗衣房',0,2.4,-5.9,0,3);
      const drum=new THREE.CylinderGeometry(.29,.29,.08,24);
      for(const side of [-1,1])for(let i=0;i<5;i++){
        const x=side*4.38,z=-4+i*1.54;
        box(1.14,1.19,1.15,x,.595,z,paper,true);
        box(.05,.18,1.02,x-side*.574,1,z,metal);
        const glass=new THREE.Mesh(drum,fabric);
        glass.rotation.z=Math.PI/2;
        glass.position.set(x-side*.57,.51,z);
        room.root.add(glass);
        const line=box(.035,.07,.43,x-side*.62,.51,z,wall);
        line.userData.roomBox=false;
        if(i%2)room.interiorAnimators.push(dt=>line.rotation.x+=dt*2.5);
      }
      box(1.62,.91,3.4,0,.455,-1,wood,true);
      for(let i=0;i<5;i++)box(.68,.072,.46,.31,.95+i*.074,-1.6,[forest,wall,fabric][i%3]);
    }
    return;
  }
  if(id==='stairs'){
    room._addRoomShell(10,18,11.2,floor,wall,wall.clone());
    room.exitDoor={upper:[3.75,5.3],x:-3.75,z:5.3,yaw:Math.PI,open:0};
    const granite=material('#b3afa8');
    const edge=material('#f9cc70');
    // 四段并排折返，图形与台面使用相同标高。中间平台只供通行。
    for(let i=0;i<4;i++){
      const x=-3.75+2.5*i, dir=i%2?1:-1;
      for(let j=0;j<20;j++){
        const y=i*3.5+(j+1)*.175,z=dir*(-3.2+.32*(j+.5));
        box(2.5,.18,.32,x,y-.09,z,granite);
        box(2.45,.005,.042,x,y+.002,z-dir*.137,edge);
        room.physics.addInteriorDeck(x,z,1.251,.1601,y);
      }
      if(i<3)box(.14,18,8.8,x+1.25,9,-dir*1.2,wall,true);
      for(const side of [-1,1]){
        const rail=box(.065,.08,7.29,x+side*1.11,i*3.5+2.78,0,wood);
        rail.rotation.x=-dir*Math.atan2(3.5,6.4);
        for(let k=0;k<5;k++){
          const t=(k+.5)/5;
          box(.045,.92,.045,x+side*1.11,i*3.5+t*3.5+.54,dir*(t-.5)*6.4,metal);
        }
      }
    }
    for(let i=0;i<=4;i++){
      const x=i===0?-3.75:i===4?3.75:-5+i*2.5;
      const z=i%2?-4.4:4.4, y=i*3.5,w=i===0||i===4?2.5:5;
      if(i){
        box(w,.20,2.4,x,y-.1,z,granite);
        room.physics.addInteriorDeck(x,z,w/2+.001,1.201,y);
      }
      const facing=Math.sign(z);
      box(w-.06,.86,.055,x,y+.45,facing*5.55,fabric);
      box(w-.06,.055,.08,x,y+.91,facing*5.54,wood);
      box(w-.06,.11,.08,x,y+.065,facing*5.54,metal);
      if(i>0&&i<4){
        for(const side of [-1,1]){
          const centre=x+side*1.69;
          box(.98,1.74,.055,centre,y+1.87,facing*5.53,metal);
          for(const offset of [-.217,.217])
            box(.4,1.61,.028,centre+offset,y+1.87,facing*5.48,light);
          box(1.1,.065,.22,centre,y+.99,facing*5.45,oak);
        }
      }
      label(room,['1F 大厅','2F 转角 →','3F 转角 ←','4F 转角 →','5F 阅览室'][i],x,y+1.6,Math.sign(z)*5.53,z>0?Math.PI:0,2.1);
      box(w-.32,.09,.15,x,y+2.35,Math.sign(z)*5.49,light);
    }
    return;
  }
  if(libraryLevels.includes(id)){
    const level=Number(id.slice(7));
    const tint={5:'#658e92',9:'#546f86',13:'#9c624a',17:'#5b7964'}[level];
    fabric.color.set(tint);
    const mobile=room.characters?.dayPlan?.students.length===24;
    // 参考实验十三分层书柜与座席间距。保留通勤者的五楼坐标与电梯前净空。
    // 第十三轮 upperService 的东侧三排长桌。保持五楼通勤位及中列借阅锚点不动。
    const [eastX,offset]={5:[9,0],9:[10.35,-.56],13:[8.35,.7],17:[10.56,.95]}[level];
    const eastRows=level>=13?[-6,0,6]:[-6,-2,2,6];
    const desks=[...[-6,-2,2,6].map(z=>[3,z]),...eastRows.map(z=>[eastX,z+offset])];
    const alcoves=readingBays(level);
    room._addRoomShell(28,4.5,22,floor,wall,wall.clone());
    room.signs=[];
    addLift(room,true);
    const frame=new THREE.MeshStandardMaterial({color:'#475569',metalness:.5,roughness:.4});
    frame.userData.windowFrame=true;
    for(let x=-10;x<=10;x+=5)room._addWindowWithView(4.2,2.6,x,2.13,-10.88,0,frame);
    // 窗洞内侧的木饰面、卷帘与墙面吸音板。沿墙贴装，不侵入座位和过道。
    for(let x=-10;x<=10;x+=5){
      box(4.42,.071,.26,x,.78,-10.86,oak);
      box(4.44,.12,.19,x,3.57,-10.88,metal);
      const drop=.23+.085*((level+2*x+21)%4);
      box(4.2,drop,.028,x,3.5-drop/2,-10.765,fabric);
      box(4.23,.032,.045,x,3.5-drop,-10.76,metal);
      for(const side of [-1,1])box(.087,2.7,.18,x+side*2.16,2.16,-10.89,wood);
    }
    for(const side of [-1,1]){
      box(.042,1.13,21.96,side*13.97,.73,0,wood);
      box(.082,.044,21.96,side*13.945,1.31,0,oak);
      for(let z=-10;z<=10;z+=mobile?4:2)box(.055,1.12,.021,side*13.956,.73,z,metal);
    }
    for(let k=0;k<12;k++){
      const x=-7.86+k*1.88;
      box(1.845,2.38,.042,x,1.84,10.96,k%4===3?wood:fabric);
      box(1.845,.07,.084,x,3.06,10.94,oak);
    }
    // 参照实验十三分格展柜。沿西墙布置期刊架，前沿避开电梯西侧边框。
    const racks={5:[5.28],9:[4.3,6.35],13:[5.46],17:[4.18,6.19]}[level];
    // 沿用实验十三的展柜底部遮蔽和逐层分区。所有家具足迹共用一个批次。
    const shade=racks.map(z=>[-13.53,z,1.32,2.4]);
    // 窗边站读区为示意布局，沿用实验十三木台与分区配色，留出座椅后方通道。
    const counters={5:[0],9:[0,10],13:[0,5],17:[0,5,10]}[level];
    for(const x of counters){
      const z=-10.32;
      shade.push([x,z,3.35,1.15]);
      box(2.86,.08,.74,x,.99,z,oak,true);
      for(const side of [-1,1]){
        box(.08,.95,.67,x+side*1.28,.475,z,wood);
        box(.045,.27,.58,x+side*1.32,1.165,z,fabric);
      }
      box(2.52,.06,.06,x,.24,z-.24,metal);
      box(2.6,.13,.04,x,1.095,z-.34,wood);
      for(let j=0;j<3;j++){
        const dx=x-.9+j*.024,y=1.03+j*.048;
        box(.32,.04,.24,dx,y+.02,z,paper);
        box(.33,.008,.25,dx,y+.044,z,[forest,rust,fabric][j]);
      }
      box(.56,.016,.35,x+.54,1.038,z+.05,fabric);
      for(const side of [-1,1]){
        const page=box(.248,.027,.32,x+.54+side*.126,1.073,z+.05,paper);
        page.rotation.z=-side*.1;
      }
      if(!mobile){
        box(.19,.022,.14,x+.97,1.041,z-.21,metal);
        box(.025,.43,.025,x+.97,1.267,z-.21,metal);
        box(.53,.05,.09,x+.72,1.482,z-.21,metal);
        box(.48,.009,.065,x+.72,1.453,z-.21,light);
      }
    }
    // 保留所有借阅锚点，改变靠窗书架排距、视线和端头通道。
    const shelves=[];
    for(const x of [-11,-7,-3])for(const row of [-6,-2,2]){
      const z=row===-6&&x!==-3?{5:-6,9:-6.68,13:-5.52,17:-7.04}[level]:row;
      shelves.push([x,z]);shade.push([x,z,3.94,1.68]);
    }
    for(const bay of alcoves)shade.push([bay.x,bay.z-.8,2.36,1.97],[bay.x,bay.z,.97,.92]);
    for(const [x,z] of desks)shade.push([x,z,5.23,3.24]);
    // 参考实验十三分格柜体，沿东墙嵌入资料柜，避开桌端和窗前转弯空间。
    const archives={5:[],9:[-4.56,3.44],13:[-2.3,3.7],17:[-2.05,3.95]}[level];
    for(const z of archives)shade.push([13.57,z,1.32,3.15]);
    room._addFurnitureContactAO(shade);
    issueDisplay(room,racks,level);
    for(const z of racks){
      box(.39,1.88,1.86,-13.74,.94,z,wood,true);
      for(const [row,y] of [.46,.91,1.36].entries()){
        box(.32,.038,1.86,-13.45,y,z,oak);
        box(.04,.075,1.87,-13.3,y+.033,z,metal);
        if(!mobile)for(let j=-2;j<=2;j++)
          box(.037,.36,.28,-13.433,y+.202,z+j*.338,paper).rotation.z=.33;
      }
      box(.6,.063,1.97,-13.62,1.887,z,oak);
      box(.09,.022,1.71,-13.39,1.84,z,light);
    }
    const set=room.textures.v33?.bookshelf;
    const books=new THREE.MeshStandardMaterial({map:set&&!set.map.isDataTexture?set.map:room._getBookSpineTex(),roughness:.8});
    for(const [i,z] of archives.entries()){
      const x=13.62,h=i===0?1.42:1.84;
      box(.52,h,2.54,x,h/2,z,wood,true);
      box(.62,.066,2.6,x,h+.033,z,oak);
      box(.045,h-.14,2.39,x-.27,h/2,z,books);
      for(const dz of [-.42,.42])box(.09,h,.052,x-.29,h/2,z+dz,wood);
      for(let y=.09;y<h;y+=.43)box(.11,.038,2.48,x-.29,y,z,oak);
      box(.06,.46,2.48,x-.25,h+.296,z,fabric);
      label(room,i?'资料索引  ·  02':'专题文献  ·  01',x-.29,h+.296,z,-Math.PI/2,1.48);
    }
    for(const [x,z] of shelves){
      if(x!==-3&&z< -4&&level>5){
        const h=level===13?1.64:1.23;
        box(2.96,h,.76,x,h/2,z,wood,true);
        box(2.79,h-.16,.79,x,h/2,z,books);
        box(3,.07,.86,x,h+.035,z,oak);
        for(const u of [-.48,.48])box(.062,h,.81,x+u,h/2,z,wood);
        if(!mobile)for(let y=.1;y<h;y+=.49)box(2.84,.027,.82,x,y,z,metal);
        continue;
      }
      box(2.96,2.25,.76,x,1.125,z,wood,true);
      box(2.8,2.04,.795,x,1.11,z,books);
      box(2.98,.085,.85,x,2.27,z,oak);
      for(const side of [-1,1])box(.07,2.25,.82,x+side*.48,1.125,z,wood);
      // 金属压条与顶板同宽，保留书架原有通道及碰撞。
      for(const y of mobile?[.1,1.15,2.15]:[.1,.635,1.15,1.655,2.15])box(2.84,.025,.838,x,y,z,metal);
      // 第十三轮分格书柜的立体书脊，仅在借阅点附近细化，沿用静态批次。
      if((x===-3&&z===-6)||(x===-7&&z===2)){
        const covers=[fabric,rust,forest,metal,paper,wood];
        for(let row=0;row<4;row++){
          if(mobile&&row!==2)continue;
          // 低档保留书脊纹理与可取书本，减少细小标签和独立书脊实例。
          for(let j=-16;j<=16;j+=mobile?2:1){
            const u=j*.081;
            if(Math.abs(Math.abs(u)-.48)<.08)continue;
            if(row===2&&Math.min(Math.abs(u),Math.abs(Math.abs(u)-.78))<.135)continue;
            const seed=(j+19)*31+row*43+level*3;
            const h=.26+(seed%13)*.012;
            box(.073,h,.05+seed%4*.009,x+u,[.113,.648,1.163,1.668][row]+h/2,z+.408,covers[seed%6]);
            if(!mobile)box(.057,.034,.006,x+u,[.18,.71,1.23,1.74][row],z+.435+seed%4*.0045,paper);
          }
        }
      }
      if(z===2) label(room,x===-11?'01  文学':x===-7?'02  社会科学':'03  自然科学',x,2.05,z+.466,0,1.52);
    }
    if(level>5){
      // 分层展板避开梯口，橡木压条与墙面齐平。
      const width=level===13?4.58:3.91;
      box(width,1.38,.049,2.8,1.86,10.9,wood);
      box(width-.12,1.26,.032,2.8,1.86,10.85,fabric);
      floorPlan(room,level,width,desks,alcoves,counters,racks,shelves,archives,mobile,tint);
    }
    // 靠窗一侧保留回转通道，在背墙设置低柜和分格陈列。
    if(level>5){
      const positions={9:[5.98,8.12],13:[6.28],17:[6.05,8.19,10.33]}[level];
      for(const x of positions){
        box(2.04,.82,.48,x,.41,10.61,wood,true);
        box(2.1,.062,.52,x,.85,10.61,oak);
        box(1.99,.73,.043,x,.43,10.35,fabric);
        box(.018,.72,.012,x,.43,10.322,metal);
        for(const side of [-1,1]){
          box(.17,.025,.035,x+side*.175,.68,10.31,metal);
          box(.84,.53,.26,x+side*.51,1.147,10.63,books);
        }
        box(2.04,.06,.42,x,1.45,10.62,oak);
      }
    }
    for(const bay of alcoves){
      const {x}=bay,z=bay.z-.91;
      box(1.74,.08,.94,x,.75,z,oak,true);
      box(1.76,1.49,.065,x,.745,z-.47,fabric,true);
      for(const side of [-1,1]){
        box(.06,1.37,.94,x+.84*side,.685,z,wood,true);
        box(.046,.41,.38,x+.19*side,.205,z+.91,metal);
      }
      box(1.64,.055,.28,x,1.44,z-.31,wood);
      // 隔间后沿线槽、嵌入式插座和分层资料，不占中央阅读和起身区域。
      box(1.58,.046,.056,x,.813,z-.392,metal);
      const stack=level===17?4:level===13?3:level===9?2:1;
      for(let j=0;j<stack;j++){
        const px=x-.595+.012*Math.sin(j+z),py=.79+.032*j;
        box(.216,.026,.264,px,py+.014,z-.18,paper);
        box(.224,.005,.27,px,py+.029,z-.18,[forest,rust,fabric,wood][j]);
      }
      if(!mobile)for(const dx of [-.052,.052]){
        for(const pin of [-.011,.011])box(.007,.018,.004,x+.54+dx+pin,.937,z-.386,metal);
      }
      box(1.28,.028,.09,x,1.396,z-.235,light);
      box(.32,.12,.035,x+.54,.93,z-.414,metal);
      box(.23,.075,.009,x+.54,.93,z-.393,paper);
      if(!mobile)for(let j=0;j<5;j++)
        box(.028,.23+.033*(j%3),.14,x-.71+.046*j,1.587+.0165*(j%3),z-.32,[rust,forest,wood,paper,fabric][j]);
      box(.49,.08,.48,x,.412,z+.91,fabric);
      box(.49,.52,.065,x,.68,z+1.13,wood);
      room.seats.push(bay);
    }
    for(const [x,z] of desks){
      box(4,.08,1.1,x,.75,z,oak,true);
      for(const side of [-1,1])box(.09,.73,.93,x+1.81*side,.365,z,metal);
      box(3.7,.33,.045,x,.96,z,fabric);
      box(.045,.71,.045,x,1.15,z,metal);
      box(2.76,.04,.13,x,1.505,z,metal);
      box(2.68,.025,.11,x,1.473,z,light);
      // 手机保留灯罩和插座面板，省去桌下遮挡件和微小内芯。
      if(!mobile)box(3.38,.108,.17,x,.641,z,metal);
      for(const side of [-1,1]){
        box(.056,.433,.072,x+side*1.79,1.007,z,metal);
        box(.276,.014,.102,x+side*.77,.797,z-.15,metal);
        if(!mobile)box(.158,.016,.073,x+side*.77,.8,z-.15,paper);
      }
      box(.28,.05,.2,x-.45,.815,z+.27,rust);
      box(.28,.035,.2,x-.46,.86,z+.27,paper);
      for(const dx of [-1.02,1.02])for(const side of [-1,1]){
        const sx=x+dx,sz=z+side*.99;
        // 仅将通勤者可用的末排座椅从静态批次分离。
        const chair=level===5&&side===1&&z===6?new THREE.Group():null;
        if(chair)room.root.add(chair);
        const piece=(...args)=>{
          const mesh=box(...args);
          if(chair){mesh.userData.roomBox=false;chair.add(mesh);}
        };
        piece(.49,.08,.48,sx,.412,sz,fabric);
        piece(.49,.52,.065,sx,.68,sz+side*.22,wood);
        for(const leg of [-1,1])piece(.048,.42,.4,sx+leg*.18,.21,sz,metal);
        room.seats.push({chair,x:sx,z:sz,y:0,yaw:side===1?0:Math.PI,study:true,top:.79,deskEdge:.44,indoor:true,name:'自习座位'});
      }
    }
    for(const [x,z] of [[4.02,-5.01],[eastX-1.02,eastRows.at(-2)+offset+.99],[1.98,6.99]]){
      const reader=room._spawnInteriorNpc({x,z,state:'Sit',variant:x>6?'female':'male'});
      studyDesk(reader,room.seats.find(s=>Math.abs(s.x-x)<.01&&Math.abs(s.z-z)<.01),x>6?'book':x>3?'laptop':'phone');
    }
    if(alcoves.length)label(room,'独立阅览区  ·  '+level+'F',-6,2.39,10.9,Math.PI,2.82);
    label(room,level+'F  学科文献阅览室',-4,2.6,10.9,Math.PI,4);
    finishSigns(room,mobile);
    room._addPottedPlant(-12,-9,1.2);
    return;
  }
  room._addRoomShell(7.2,3.65,10,floor,wall,wall.clone());
  room._addExitDoor(0,4.8,Math.PI);
  room._addWindowWithView(4,2.5,0,1.95,-4.88,0);
  const bedding=['#acbdcf','#a4c6c0','#caad95','#abb6c8'].map(c=>material(c));
  for(const side of [-1,1])for(const z of [-2.5,1]){
    const x=side*2.9;
    box(1.22,.12,2.31,x,1.86,z,metal);
    box(1.15,.15,2.21,x,2,z,bedding[(side>0?2:0)+(z>0?1:0)]);
    box(.86,.12,.4,x,2.13,z-.8,wall);
    for(const dz of [-1.1,1.1]){
      box(1.18,1.88,.08,x,.94,z+dz,wood,true);
      box(.08,2.35,.08,x-side*.56,1.175,z+dz,metal);
    }
    box(.06,.24,1.38,x-side*.56,2.21,z-.38,metal);
    box(.74,.78,2.12,x+side*.19,.39,z,oak,true);
    box(.53,1.79,.67,x-side*.24,.895,z-.74,wood,true);
    for(const edge of [.44,.96])box(.09,1.9,.056,x-side*.62,.95,z+edge,metal,true);
    for(let j=0;j<6;j++)box(.12,.055,.5,x-side*.62,.29+j*.32,z+.7,metal);
    box(.46,.46,.43,x-side*.86,.23,z,fabric,true);
    box(.07,.4,.43,x-side*1.05,.61,z,fabric);
    box(.48,.06,1.37,x+side*.17,1.48,z+.32,oak);
    for(let i=0;i<7;i++){
      const h=.21+.07*Math.sin(i*1.8+z);
      box(.19,h,.05,x+side*.22,.78+h/2,z+.46+i*.06,[paper,forest,rust,fabric][i%4]);
    }
    box(.31,.026,.46,x,.8,z,metal);
    box(.026,.29,.46,x+side*.15,.94,z,metal);
    box(.012,.245,.417,x+side*.127,.94,z,fabric);
    box(.055,.08,.14,x-side*.53,1,z-.5,metal);
  }
  label(room,'宿舍样板间',0,3.42,-4.89);
}

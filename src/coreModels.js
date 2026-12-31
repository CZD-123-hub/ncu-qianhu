import * as THREE from 'three';
import {makeSignTexture} from './textures.js';
import {coreTrim,campusWings} from './corePlan.js';
import {buildCourtyardEnsembles} from './courtyardEnsembles.js';
import {campusAccessPaths,onConnector} from './districtPaths.js';

// v334: ALL 27 named campus wings now carry true 3D extruded bevelled Chinese lettering baked directly inside their .glb!
const SIGN_3D_WINGS=new Set([
  'office-north','office-edu','zhihua-s','pool-drum','arts','concert',
  'civil','mechanical','mech-college','science','materials',
  'waijing-south','humanities-east','grad-school','canteen-west-main',
  'econ-mgmt','tourism-college','journalism','law-building','pubadmin-building',
  'software','campus-hospital','commercial-mall',
  'med-teaching-1','med-basic-lab','med-zhuanhua','med-queen-mary',
]);

const wingLabels={
  'office-north':['办公楼',-12.66,12.2,3.2,-Math.PI/2,true,1.28,'#2c3035'],
  'zhihua-s':['智华科技楼',50.5,33.5,11.78,0,true,1.58,'#f5dca0'],
  'pool-drum':['游泳馆',-37.75,14.5,0,-Math.PI/2,false,1.12,'#26323e'],
  arts:['艺术楼',-16.8,15.6,16.25,0,true,1.42,'#343940'],
  civil:['建工楼',32,34,7.87,0,true],
  mechanical:['机电楼',-12,19,8.72,0,true],
  'mech-college':['机电工程学院',0,5.3,8.96,0],
  science:['理科生命大楼',-68,28,10.05,0,true],
  materials:['材料科学与工程学院',29.36,4.94,-23.5,Math.PI/2],
  concert:['前湖音乐厅',0,5.02,5.36,0,false,.82,'#262b31'],
  'waijing-south':['外经楼',0,15.6,8.72,0],
  journalism:['新闻与传播学院',0,15.4,12.24,0],
  'humanities-east':['人文楼',-18,12.5,9.38,0,true],
  'law-building':['法学院',0,15.2,9.72,0],
  'pubadmin-building':['公共管理学院',0,15.2,9.72,0],
  'econ-mgmt':['经济管理学院',0,15.4,8.72,0],
  'tourism-college':['旅游学院',0,15.4,8.72,0],
  'office-edu':['教务处',-7.82,12.5,0,-Math.PI/2,true],
  software:['软件学院',0,15.2,7.32,0],
  'med-teaching-1':['第四实验大楼',0,20.2,17.35,0],
  'med-basic-lab':['基础医学实验楼',0,19.8,14.35,0],
  'grad-school':['研究生院',-18,10.2,12.88,0,true],
  'canteen-west-main':['学生食堂',0,10.4,25.32,0],
  'campus-hospital':['南昌大学医院',0,9.8,9.82,0],
  'commercial-mall':['香樟里商业街',0,10.8,27.82,0],
  'med-zhuanhua':['转化医学研究院',0,19.4,14.82,0],
  'med-queen-mary':['玛丽女王学院',0,19.6,18.35,0]
};
// 原楼只保留为加载回退，碰撞不随显示精度变化。
export function coreAnchor(root,physics,b,p,y){
  const anchor=new THREE.Group();
  anchor.position.set(p.x,y,p.z);
  anchor.rotation.y=-(b.rot||0)*Math.PI/180;
  anchor.name='core-'+p.id;
  anchor.userData.noBatch=true;
  anchor.userData.cullCenter=[p.x,p.z];
  anchor.userData.cullDist=p.height>30?1200:950;
  root.add(anchor);
  if(p.id==='rotunda'){
    for(let i=0;i<22;i++){
      physics.terrain.addFlatDeck(p.x,p.z+24.6-i*.45,6.5,.23,y+.35+4*i/22);
    }
    for(const side of [-1,1])physics.addBox(p.x+side*6.4,y+2.75,p.z+20,.105,2.75,4.9,0,'exterior');
  }
  let geometry;
  if(b.poly){
    const outline=new THREE.Shape(b.poly.map(([x,z])=>new THREE.Vector2(x-p.x,p.z-z)));
    geometry=new THREE.ExtrudeGeometry(outline,{depth:p.height,bevelEnabled:false});
    geometry.rotateX(-Math.PI/2);
    // 弧形外墙逐边布置薄碰撞盒，保留转角前的人行空间。
    for(let i=0;i<b.poly.length;i++){
      const [x,z]=b.poly[i],[u,v]=b.poly[(i+1)%b.poly.length];
      physics.addBox((x+u)/2,y+p.height/2,(z+v)/2,Math.hypot(u-x,v-z)/2+.08,
        p.height/2,.23,-Math.atan2(v-z,u-x), 'exterior');
    }
  }else{
    geometry=new THREE.BoxGeometry(b.w,p.height,b.d).translate(0,p.height/2,0);
    const solid=(x,z,w,d,h=p.height)=>physics.addBox(p.x+x,y+h/2,p.z+z,w/2,h/2,d/2,anchor.rotation.y,'exterior');
    // 三个历史文件名对应校界外不同的光伏楼，按原正射轮廓分块碰撞。
    const roofBlocks={
      'east-materials':[[0,7,66,27],[-5,-13.5,54,14]],
      'east-food':[[0,4,66,33],[-21,-16.5,15,8],[17,-16.5,15,8]],
      'east-chem':[[-4,0,58,41],[29,-3,8,31]]
    }[p.id];
    if(roofBlocks){
      for(const [x,z,w,d] of roofBlocks){
        const center=new THREE.Vector3(x,0,z).applyEuler(anchor.rotation);
        solid(center.x,center.z,w,d);
      }
    }else if(p.id==='materials'){
      solid(0,0,56,17);
      for(const x of [-22,-6,10])solid(x,9.68,.92,.92);
      for(const sign of [-1,1]){
        solid(22.5,-23.5+sign*10.5,13,9);
        for(const x of [18,26])solid(x,-23.5+sign*5.4,.64,.64,3.9);
      }
      physics.addBox(p.x+22,y+(p.height+3.9)/2,p.z-23.5,6,(p.height-3.9)/2,6,0,'exterior');
    }else if(p.id==='information'){
      solid(.32,0,b.w+.64,b.d);
      for(const z of [-8.8,-3.1,3.1,8.8])solid(11.56,z,.48,.46);
    }else if(p.id==='teaching_2'){
      // 首层退入柱廊，西侧楼梯间和中间门厅仍为实体。
      solid(0,0,b.w,13.9);
      solid(-26,0,8,18);
      solid(0,0,9.2,17.6,3.4);
      for(const side of [-1,1]){
        for(const x of [-18,-12,-6,6,12,18,24,30])solid(x,side*8.59,.57,.81);
        physics.terrain.addFlatDeck(p.x,p.z+side*7.94,b.w/2,1.04,y+.24);
      }
    }else if(p.id==='civil'){
      solid(-26,0,21,15,18.5);
      solid(26,0,21,15);
    }else if(p.id==='concert'){
      solid(0,-2.6,22,5.6);
      for(const x of [-9.2,-4.6,4.6,9.2])solid(x,3.35,.88,.88,4.6);
    }else if(p.id==='office-atrium'){
      solid(1.2,0,22.8,30);
      for(const z of [-9,-3.5,3.5,9])solid(-14.6,z,.48,.48,4.4);
    }else solid(0,0,b.w,b.d);
    if(p.id==='science')solid(-52,11.6,11.4,4.65,19.5);
    if(p.id==='laboratory')solid(6,12.85,13,2,22.6);
    if(p.id==='pool-drum'){
      for(const z of [-12,-7.2,-2.4,2.4,7.2,12]){
        const center=new THREE.Vector3(-36.75,0,z).applyEuler(anchor.rotation);
        solid(center.x,center.z,1.51,1.32);
      }
    }
  }
  const fallbackGroup=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:b.wall||'#d3d1ca'}));
  fallbackGroup.castShadow=fallbackGroup.receiveShadow=true;
  anchor.add(fallbackGroup);
  const inscription=SIGN_3D_WINGS.has(p.id)?null:wingLabels[p.id];
  if(inscription&&typeof document!=='undefined'){
    const [title,x,h,z,yaw,vertical,scale,ink]=inscription;
    const canvas=document.createElement('canvas');
    canvas.width=vertical?96:512;
    canvas.height=vertical?96*title.length:96;
    const c=canvas.getContext('2d');
    c.font='bold 76px STKaiti,KaiTi,serif';
    c.textAlign='center'; c.textBaseline='middle';
    c.fillStyle=ink||(['office-north','science'].includes(p.id)?'#323436':'#f5dca0');
    [...title].forEach((char,i)=>c.fillText(char,vertical?48:(i+.5)*512/title.length,vertical?48+96*i:48));
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    const ch=scale||1.1;
    const plate=new THREE.Mesh(new THREE.PlaneGeometry(vertical?ch:5.1*(scale||1),vertical?title.length*ch:.96*(scale||1)),
      new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
    plate.rotation.y=yaw;
    plate.position.set(x,h,z);
    anchor.add(plate);
  }
  if(p.id==='information'&&typeof document!=='undefined'){
    const plaque=new THREE.Mesh(new THREE.PlaneGeometry(9.8,1.14),
        new THREE.MeshBasicMaterial({map:makeSignTexture('信息工程学院',{bg:'#12395c',fg:'#faf6e6',w:1024,h:128,fontSize:84})}));
    plaque.rotation.y=Math.PI/2;
    plaque.position.set(10.28,4.58,0);
    anchor.add(plaque);
    // 面向东侧道路，题字单独绘制，不把文字烘进远景贴图。
    {
      const label='信工楼';
      const canvas=document.createElement('canvas');
      canvas.width=128;canvas.height=768;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#222530';ctx.font='bold 78px STKaiti,KaiTi,serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      [...label].forEach((c,i)=>ctx.fillText(c,64,65+i*121));
      const map=new THREE.CanvasTexture(canvas);
      const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.04,12.24),
        new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
      sign.rotation.y=Math.PI/2;
      sign.position.set(10.58,12.15,20.55);
      anchor.add(sign);
    }
  }
  return {anchor,fallbackGroup,landmark:p,streamRadius:campusWings.some(([id])=>id===p.id)||p.id==='teaching_1'||p.id==='teaching_2'?950:0};
}

// 小构件只随附近地标请求。进入与离开采用不同距离，避免来回跳变。
// 门区草床使用同一份 Blender 叶片。保留 Meshopt 解量化的局部变换。
function plantGateBeds(scene,low,shrubs=false){
  const tuft=scene.children.find(n=>n.isMesh&&n.material.name.startsWith(shrubs?'Crown':'Tufts'));
  if(!tuft)return;
  const rows=shrubs?(low?5:12):(low?4:10);
  const bands=shrubs?[9.88,12.12]:[4.18,9.52,12.42];
  const grass=new THREE.InstancedMesh(tuft.geometry,tuft.material,rows*2*bands.length);
  grass.name=shrubs?'gate-bed-shrubs':'gate-bed-grass';
  grass.receiveShadow=true;
  grass.userData.noBatch=true;
  tuft.updateMatrix();
  const pose=new THREE.Object3D();
  let index=0;
  for(const side of [-1,1])for(const x of bands){
    const center=x<5;
    for(let i=0;i<rows;i++){
      const a=i*2.4+x*3+side;
      const t=(i+.5+.32*Math.sin(a))/rows;
      pose.position.set(side*x+.1*Math.cos(a),center?.506:shrubs?.93:.988,center?-109-30*t:-105-36*t);
      pose.rotation.y=a;
      if(shrubs){
        const width=1.35+.26*Math.sin(a*3);
        pose.scale.set(width,.78+.16*Math.cos(a),width);
      }else pose.scale.setScalar((center?.48:.92)+.19*Math.sin(a*3));
      pose.updateMatrix();
      grass.setMatrixAt(index++,pose.matrix.multiply(tuft.matrix));
      grass.setColorAt(index-1,new THREE.Color(1+.14*Math.sin(a),.93+.12*Math.cos(a),.87));
    }
  }
  scene.remove(tuft);
  scene.add(grass);
}

function shadeBooths(scene){
  const prototype=scene.children.find(n=>n.isMesh&&n.material.name.startsWith('Blind'));
  if(!prototype)return;
  const blinds=new THREE.InstancedMesh(prototype.geometry,prototype.material,8);
  blinds.name='gate-blinds';
  blinds.receiveShadow=true;
  blinds.userData.noBatch=true;
  prototype.updateMatrix();
  const pose=new THREE.Object3D();
  let i=0;
  for(const side of [-1,1])for(const [x,width,depth] of [[8,5.8,5],[23,4.3,7]])for(const face of [-1,1]){
    // 靠侧窗内收，中央递件口和桌面始终留空。
    pose.position.set(side*(x-width*.365),2.39,-156+face*(depth/2-.16));
    pose.rotation.y=face<0?Math.PI:0;
    pose.scale.set(width*.19,.54+.20*Math.cos(i*2.4),1);
    pose.updateMatrix();
    blinds.setMatrixAt(i++,pose.matrix.multiply(prototype.matrix));
  }
  scene.remove(prototype);
  scene.add(blinds);
}

function furnishBooths(scene){
  const prototype=scene.children.find(n=>n.isMesh&&n.material.name.startsWith('Desk'));
  if(!prototype)return;
  const desks=new THREE.InstancedMesh(prototype.geometry,prototype.material,8);
  desks.name='gate-workstations';
  desks.receiveShadow=true;
  desks.userData.noBatch=true;
  prototype.updateMatrix();
  const pose=new THREE.Object3D();
  let i=0;
  for(const side of [-1,1])for(const [x,depth] of [[8,5],[23,7]])for(const face of [-1,1]){
    pose.position.set(side*x,1.33,-156+face*depth/2);
    pose.rotation.y=face<0?Math.PI:0;
    pose.updateMatrix();
    desks.setMatrixAt(i,pose.matrix.multiply(prototype.matrix));
    desks.setColorAt(i++,new THREE.Color(1,.94+.05*face,.89+.08*side));
  }
  scene.remove(prototype);
  scene.add(desks);
}

export function registerTrim(lm,parent,loader,low,inserts,loads,limestone){
  if(!loader)return;
  for(const file of coreTrim[lm.id]||[]){
    const island=file==='gate-island';
    const booth=file==='guard-kit';
    const offsets={portal:-82,arcade:-82,checkpoint:-156,'gate-verge':-126,'gate-island':-10,'guard-kit':-140};
    const offset=offsets[file]??0;
    const landscape=island||booth||file==='arcade'||file==='gate-verge';
    const version=file==='teaching'?'?v=313':booth?'?v=290':landscape?'?v=284':'';
    const url=name=>'./models/'+name+'.glb'+version;
    let radius=(low?65:113)+(file==='grandstand'?80:file==='arena'?47:0);
    if(landscape)radius=low?48:92;
    if(island)radius=low?31:54;
    if(booth)radius=low?40:63;
    const preload=booth?10:island?(low?2:8):24;
    let mounted,pending=false,retry=0;
    inserts.push(pos=>{
      const d=Math.hypot(pos.x-lm.x,pos.z-lm.z-offset);
      if(mounted){
        mounted.visible=d<radius+(mounted.visible?18:0);
        return;
      }
      if(d>radius+preload||pending||globalThis.navigator?.connection?.saveData||performance.now()<retry)return;
      pending=true;
      // 高清文件不可用时仅降级一次，低档不反向请求大文件。
      // 进入门区时再读取网络档位，支持途中切换网络及重试。
      const lite=low||(booth&&['slow-2g','2g','3g'].includes(globalThis.navigator?.connection?.effectiveType));
      const asset=landscape&&lite?file+'.lod':file;
      let useLite=lite;
      const fetchDetail=async()=>{
        try{return await loader.loadAsync(url(asset))}
        catch(error){
          if(!landscape||lite)throw error;
          useLite=true;
          return loader.loadAsync(url(file+'.lod'));
        }
      };
      const request=fetchDetail().then(({scene})=>{
        scene.name='detail-'+file;
        scene.userData.noBatch=true;
        scene.traverse(node=>{
          if(!node.isMesh)return;
          node.castShadow=!low;
          node.receiveShadow=true;
          const mat=node.material;
          mat.envMapIntensity=1.04;
          if(booth){
            mat.side=THREE.DoubleSide;
            mat.envMapIntensity=.66;
            node.castShadow=false;
          }
          if((file==='gate-verge'||island)&&['Young','Laurel'].includes(mat.name)){
            mat.side=THREE.DoubleSide;
            mat.envMapIntensity=.68;
            node.castShadow=false;
          }
          // 复用已载入的门楼贴图，不影响旗杆、阴缝和其他地标。
          if((file==='portal'||file==='arcade') && limestone?.map && !limestone.map.isDataTexture &&
              (mat.name==='Porcelain'||mat.name==='Pearl')){
            mat.map=limestone.map;
            mat.normalMap=limestone.normalMap||null;
            mat.normalScale.set(.38,.38);
            mat.roughnessMap=limestone.roughnessMap||null;
            mat.roughness=.94;
            mat.metalness=0;
            mat.color.set(mat.name==='Pearl'?'#f6f7fa':'#fcfdff');
          }
        });
        if(booth){
          furnishBooths(scene);
          shadeBooths(scene);
          plantGateBeds(scene,useLite);
          plantGateBeds(scene,useLite,true);
        }
        mounted=scene;
        mounted.visible=false;
        parent.add(scene);
      }).catch(e=>{
        retry=performance.now()+60000;
        console.warn('地标细节暂未加载',file,e.message);
      }).finally(()=>{pending=false;loads.delete(request);});
      loads.add(request);
    });
  }
}

// 入口铺地与台面使用同一组尺寸。绿植按距道路的位置布置，入口中线保持畅通。
export function courtAprons(root,terrain,physics,textures,props,env=null,buildings=[],quality=null,roads=[]){
  const paving=textures.pbr.granite_paving;
  const curbMat=new THREE.MeshStandardMaterial({color:'#8b8984',roughness:.78});
  const trees=[],shrubs=[],treeMeta=[];
  const aprons=[
    [628,-646,66,34,0,0],[-335.5,-601,42,22,0,0],
    [-398,-522,42,22,0,0],[643,-744,44,28,0,0],
    [292,-268,48,68,0,1],[134,-1046,164,48,0,0],
    [118,-1100,152,36,0,0],[-136,-120,62,36,0,0],
    [862,-1082,36,64,Math.PI/10,1],[948,-1128,128,50,Math.PI/10,0],
    [503,-917.5,14,44,0,1],[325,-1055.4,48,11,.10472,0],
    [-318.5,340.5,36,16,0,0],[-421,365,46,12,.391,0],
    [-168,-132,54,22,0,0],[-374,-256,64,22,0,0],
    [-401,-472,62,22,0,0],[-466,-250,36,48,0,1],
    [796,-1032,52,24,0,0],[628,-1216,42,52,0,1],
    [-424,992,86,32,-.244,0],[-418,918,86,28,-.244,0],
  ];
  // Build OBB building + road/driveway + other-apron overlap clearance (spatial.py pattern)
  const hitsBldg=(px,pz,pad=1.3)=>{
    for(const b of buildings){
      if(!b||!Number.isFinite(b.cx))continue;
      const rad=((b.rot||0)*Math.PI)/180,dx=px-b.cx,dz=pz-b.cz;
      const lx=dx*Math.cos(rad)-dz*Math.sin(rad),lz=dx*Math.sin(rad)+dz*Math.cos(rad);
      if(Math.abs(lx)<(b.w||16)*.5+pad&&Math.abs(lz)<(b.d||16)*.5+pad)return true;
    }
    return false;
  };
  const ptSeg=(px,pz,ax,az,bx,bz)=>{
    const dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz;
    if(l2<1e-6)return Math.hypot(px-ax,pz-az);
    const t=Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/l2));
    return Math.hypot(px-(ax+t*dx),pz-(az+t*dz));
  };
  const roadSegs=[];
  for(const r of roads){
    const pts=r.pts||[],hw=(r.width||8)*.5+1.8;
    for(let i=0;i<pts.length-1;i++)roadSegs.push([pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],hw]);
  }
  for(const p of campusAccessPaths){
    if(!p.road)continue;
    const pts=p.pts||[],hw=(p.width||8)*.5+1.6;
    for(let i=0;i<pts.length-1;i++)roadSegs.push([pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],hw]);
  }
  const hitsRoad=(px,pz,pad=0)=>{
    if(Number.isFinite(terrain.street?.height?.(px,pz,-Infinity)))return true;
    for(const [ax,az,bx,bz,hw] of roadSegs){
      if(ptSeg(px,pz,ax,az,bx,bz)<hw+pad)return true;
    }
    return false;
  };
  const hitsOtherApron=(px,pz,selfIdx)=>{
    for(let j=0;j<aprons.length;j++){
      if(j===selfIdx)continue;
      const [ox,oz,ow,od,oa]=aprons[j];
      const dx=px-ox,dz=pz-oz,oc=Math.cos(oa),os=Math.sin(oa);
      const lx=dx*oc-dz*os,lz=dx*os+dz*oc;
      if(Math.abs(lx)<ow*.5+1.5&&Math.abs(lz)<od*.5+1.5)return true;
    }
    return false;
  };
  for(let idx=0;idx<aprons.length;idx++){
    const [x,z,w,d,angle,side]=aprons[idx];
    const y=terrain.getHeight(x,z)+.088;
    const map=paving.map.clone();
    map.repeat.set(w/4,d/4);
    map.needsUpdate=true;
    const base=new THREE.Mesh(new THREE.BoxGeometry(w,.68,d),new THREE.MeshStandardMaterial({
      map,color:'#ded7ca',roughness:.74
    }));
    base.rotation.y=angle;
    base.position.set(x,y-.34,z);
    base.receiveShadow=true;
    root.add(base);
    // 广场四周深灰花岗岩路缘镶边（深埋 0.64m，杜绝坡地边角露出悬空薄边）
    const border=new THREE.Mesh(new THREE.BoxGeometry(w+.7,.64,d+.7),curbMat);
    border.rotation.y=angle;
    border.position.set(x,y-.36,z);
    border.receiveShadow=true;
    root.add(border);
    terrain.addFlatDeck(x,z,w/2,d/2,y,angle);
    const c=Math.cos(angle),s=Math.sin(angle);
    for(const sign of [-1,1]){
      // Place trees strictly clear of buildings, driving roads, overlapping entrance aprons, and pool portico axis
      const cands=side
        ?[[-(w/2-2.0),sign*(d/2-3.5)],[w/2-2.0,sign*(d/2-3.5)]]
        :[[sign*(w/2-2.4),d/2-2.0],[sign*(w/2-2.4),-(d/2-2.0)]];
      let picked=null;
      for(const [u,v] of cands){
        const tx=x+c*u+s*v,tz=z-s*u+c*v;
        if(!hitsBldg(tx,tz,1.4)&&!hitsRoad(tx,tz,0.6)&&!hitsOtherApron(tx,tz,idx)){picked=[tx,tz];break;}
      }
      if(!picked)continue;
      const [tx,tz]=picked;
      const ty=Math.max(y,terrain.getHeight(tx,tz)+.088);
      if(props?.has('tree_tall')){
        trees.push({x:tx,y:ty,z:tz,scale:.71+.04*sign,rotY:tx});
        treeMeta.push({x:tx,y:ty,z:tz,angle});
        physics.addBox(tx,ty+1.5,tz,.17,1.5,.17,0,'exterior');
        for(const t of [-1,0,1])shrubs.push({x:tx+t*c,y:ty,z:tz-t*s,scale:.72,rotY:tz+t});
      }else if(props?.has('planter_stone')){
        const pot=props.cloneProp('planter_stone',{x:tx,y:ty,z:tz,scale:.83});
        if(pot){
          root.add(pot);
          physics.addBox(tx,ty+.31,tz,.58,.31,.58,0,'exterior');
        }
      }
    }
  }
  if(trees.length)root.add(props.createInstanced('tree_tall',trees,{maxDist:178}),
    props.createInstanced('shrub',shrubs,{maxDist:95}));
  // v333 DUT-style micro-landscape ensembles: tree pits, granite planters, CC0 shrubs, bollards, courtyard lamps, benches & fallen leaves
  buildCourtyardEnsembles({root,aprons,buildings,roads,treeCoords:treeMeta,terrain,physics,textures,props,env,quality});
}

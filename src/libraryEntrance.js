import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// 图书馆东面实拍可辨蓝底竖幅与上层百叶。沿用主场景楼层和入口标高，构件尺寸为估计。
const axis=5.24;

export function libraryInscription(canvas, plaqueX){
  // 题字占原来左侧 256×1024 像素。右上格用几何书页图案示意竖幅，不嵌入原片。
  const c=canvas.getContext('2d');
  c.save();
  c.translate(384,0);
  c.shadowColor='transparent';
  const ink=c.createLinearGradient(0,0,0,576);
  ink.addColorStop(0,'#09233e');
  ink.addColorStop(1,'#246492');
  c.fillStyle=ink;
  c.fillRect(-128,0,256,576);
  c.fillStyle=c.strokeStyle='#e7dbc1';
  c.lineWidth=3;
  for(const r of [54,64]){
    c.beginPath();c.arc(0,153,r,0,Math.PI*2);c.stroke();
  }
  for(const side of [-1,1]){
    c.beginPath();c.moveTo(0,138);
    c.quadraticCurveTo(15*side,127,35*side,131);
    c.lineTo(35*side,167);
    c.quadraticCurveTo(15*side,164,0,175);c.closePath();c.stroke();
  }
  c.font='24px Georgia, serif';
  c.textAlign='center';c.textBaseline='middle';
  for(const [i,line] of ['NANCHANG','UNIVERSITY','LIBRARY'].entries())
    c.fillText(line,0,397+i*35,208);
  c.fillRect(-56,348,112,2);
  c.restore();
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  const title=new THREE.PlaneGeometry(3.12,16.2).translate(plaqueX,42.2,14.04);
  const banner=new THREE.PlaneGeometry(3.16,7.11).translate(axis,18.61,14.32);
  for(const plane of [title,banner]){
    const uv=plane.attributes.uv;
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i);
      if(plane===title)uv.setX(i,u*.5);
      else uv.setXY(i,(258+u*252)/512,1-(2+(1-v)*572)/1024);
    }
  }
  return new THREE.Mesh(mergeGeometries([title,banner]),new THREE.MeshStandardMaterial({
    map:texture,transparent:true,alphaTest:.08,metalness:.41,roughness:.39,
  }));
}

export function buildEastEntrance(group,addBox,{stone,metal,steel,glass,glow},low){
  const box=(...args)=>addBox(group,...args);
  // 折回的石材侧壁、退后的玻璃衬底和挑出的百叶形成入口上方的深凹口。
  box(glass,axis,19.8,14.105,7.32,11.52,.16);
  box(metal,axis,18.61,14.25,3.33,7.26,.116);
  for(const s of [-1,1]){
    box(stone,axis+s*3.72,19.8,15.06,.4,11.66,2.22,true);
    box(metal,axis+s*3.47,19.8,14.49,.12,11.5,.72);
    box(steel,axis+s*1.65,18.61,14.31,.055,7.32,.067);
  }
  box(stone,axis,25.52,15.06,7.83,.32,2.22,true);
  box(stone,axis,14.12,15.06,7.83,.29,2.22,true);
  for(let i=0;i<6;i++)
    box(metal,axis,22.83+i*.395,14.71+i*.132,6.89,.122,.98,true);
  // 中央竖窗在楼板交接处留出侧亮窗和横向挑边，与上方塔冠连成一线。
  box(glass,15.12,42.13,14.08,2.42,55.94,.13);
  box(metal,15.12,42.13,14.17,.085,55.94,.087);
  for(let i=5;i<=20;i++)box(stone,15.12,i*3.4,14.34,2.49,.132,.56,true);

  // 细长拉杆从上层檐底接至下层雨棚前缘，避开题字、门扇和既有柱网。
  for(const side of [-1,1]){
    const x=side*7.52;
    const tie=box(steel,x,8.2,21.13,.085,Math.hypot(3.14,5.7),.085,true);
    tie.rotation.x=-Math.atan2(5.7,3.14);
    box(metal,x,9.76,18.28,.39,.18,.51);
    box(metal,x,6.64,23.98,.36,.19,.47);
  }
  // 沿正式版玻璃的下表面布置实验十三的压条、侧框和三条嵌灯。
  for(const side of [-1,1]){
    box(metal,side*8.66,6.56,20.82,.12,.24,7.18,true);
    box(steel,side*8.66,6.704,20.82,.16,.048,7.18);
  }
  for(let i=-4;i<=4;i++){
    const x=i*1.92;
    box(metal,x,6.49,20.82,.087,.12,7.16,true);
    if(i%3===0)box(glow,x,6.413,20.86,.086,.034,4.72);
  }
  for(const z of [17.29,19.61,21.93,24.31])
    box(steel,0,6.526,z,17.27,.046,.076);
  if(!low){
    for(const side of [-1,1]){
      for(let i=1;i<=7;i++)
        box(metal,axis+side*3.726,14.28+i*1.38,16.174,.39,.018,.014);
      box(steel,axis+side*3.55,19.8,16.184,.048,11.26,.038);
    }
  }
  box(metal,0,6.57,24.44,17.68,.38,.13,true);
  box(steel,0,6.78,24.45,17.75,.048,.21);
  box(glow,0,6.36,24.46,17.31,.033,.049);
  if(!low){
    for(let i=-4;i<=4;i++)box(steel,2.16*i,6.575,24.515,.025,.31,.026);
    for(let i=-10;i<=10;i++)box(metal,i*.82,9.754,19.49,.071,.108,8.11);
    for(const side of [-1,1]){
      const x=side*4.26;
      box(metal,x,2.02,15.235,2.65,.38,.024);
      box(steel,x,2.232,15.247,2.65,.034,.04);
      for(let i=-3;i<=3;i++)box(steel,x+i*.36,2.91,15.237,.131,.051,.028);
    }
  }
  // 按正式版五级踏面计算防滑双槽、前缘竖缝与立柱落点。中心不增设立柱。
  for(let st=0;st<5;st++){
    const y=.36+st*.28,z=24.45-st*1.1;
    for(const inset of [.177,.248])box(metal,0,y+.003,z-inset,25.94,.006,.025);
    if(!low)for(let i=-7;i<=7;i++)
      box(metal,i*1.64+(st%2)*.82,y-.15,z+.002,.013,st?.222:.075,.005);
  }
  for(const x of [-12.5,-5.8,5.8,12.5]){
    const posts=[[17.7,1.48],[19.7,1.48],[21.9,.92],[24.1,.36]];
    for(let i=0;i<posts.length;i++){
      const [z,y]=posts[i];
      box(steel,x,y+.46,z,.069,.92,.069,true);
      box(steel,x,y+.025,z,.21,.05,.21);
      if(!i)continue;
      const [pz,py]=posts[i-1];
      const rail=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,Math.hypot(z-pz,y-py)+.047,8),steel);
      rail.position.set(x,(y+py)*.5+.92,(z+pz)*.5);
      rail.rotation.x=Math.atan2(z-pz,y-py);
      rail.castShadow=rail.receiveShadow=true;
      group.add(rail);
    }
  }
}

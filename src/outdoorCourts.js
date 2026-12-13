import {avenueTrees} from './districtPaths.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// 取自 world.fields 的两片篮球场。场内线宽、篮架与铺装颜色为模拟值。
function courtTexture(width,length){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=1024;
  const c=canvas.getContext('2d');
  c.scale(512/width,1024/length);
  c.translate(width/2,length/2);
  c.fillStyle='#527f79';c.fillRect(-width/2,-length/2,width,length);
  c.fillStyle='#a96551';c.fillRect(-7.5,-14,15,28);
  c.lineWidth=.085;c.strokeStyle='#f6eedf';
  const arc=(z,r,a=0,b=Math.PI*2)=>{
    c.beginPath();c.arc(0,z,r,a,b);c.stroke();
  };
  for(let side=0;side<2;side++){
    c.rotate(Math.PI);
    c.fillStyle='#467679';c.fillRect(-2.45,-14,4.9,5.8);
    c.strokeRect(-2.45,-14,4.9,5.8);
    arc(-8.2,1.8);
    arc(-12.425,6.75,.21,Math.PI-.21);
    c.beginPath();
    for(const x of [-6.6,6.6]){c.moveTo(x,-14);c.lineTo(x,-11.01);}
    c.stroke();
  }
  c.strokeRect(-7.5,-14,15,28);
  c.beginPath();c.moveTo(-7.5,0);c.lineTo(7.5,0);c.stroke();
  arc(0,1.8);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

export function addCourts(root,fields,terrain,physics){
  const group=new THREE.Group();
  group.userData.batchBoundary=true;
  group.userData.cullDist=280;
  group.userData.cullCenter=[1045,-646];
  const parts=new Map(),nets=[];
  function piece(material,geo,x,y,z){
    if(!parts.has(material))parts.set(material,[]);
    parts.get(material).push(geo.translate(x,y,z));
  }
  const frame=new THREE.MeshStandardMaterial({color:'#215454',roughness:.69});
  const white=new THREE.MeshStandardMaterial({color:'#e2e8dd'});
  const red=new THREE.MeshStandardMaterial({color:'#de592f'});
  const surfaces=new Map();
  for(const {x,z} of avenueTrees){
    physics.addBox(x,terrain.getHeight(x,z)+1.7,z,.29,1.7,.29);
  }
  for(const {kind,cx,cz,d,w,rot} of fields){
    if(kind!=='basketball'||rot!==90||cx<984||cx>1106||cz< -685||cz> -608)continue;
    if(!surfaces.has(d))surfaces.set(d,new THREE.MeshStandardMaterial({map:courtTexture(d,w),roughness:.87}));
    const top=terrain.getHeight(cx,cz)+.048;
    const geo=new THREE.PlaneGeometry(d,w).rotateX(-Math.PI/2);
    terrain.addFlatDeck(cx,cz,d/2,w/2,top);
    piece(surfaces.get(d),geo,cx,top,cz);
    for(const sign of [-1,1]){
      const z=cz+sign*15.45,y=terrain.getWalkHeight(cx,z);
      const box=(mat,x,h,offset,a,b,c)=>piece(mat,new THREE.BoxGeometry(a,b,c),cx+x,y+h,z+sign*offset);
      box(frame,0,1.69,0,.18,3.38,.2);
      box(frame,0,.22,0,.55,.44,1.18);
      box(frame,0,3.34,-1.29,.15,.16,2.64);
      physics.addBox(cx,y+.22,z,.275,.22,.59);
      physics.addBox(cx,y+1.69,z,.1,1.69,.1);
      box(white,0,3.5,-2.65,1.8,1.05,.065);
      for(const dir of [-1,1]){
        box(red,dir*.29,3.28,-2.689,.04,.45,.014);
        box(red,0,3.28+dir*.21,-2.689,.62,.04,.014);
      }
      const rz=z-sign*3.025;
      box(red,0,3.05,-2.77,.14,.05,.19);
      piece(red,new THREE.TorusGeometry(.225,.016,5,20).rotateX(Math.PI/2),cx,y+3.05,rz);
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5;
        for(const dir of [-1,1])nets.push(cx+.222*Math.cos(a),y+3.05,rz+.222*Math.sin(a),
          cx+.13*Math.cos(a+dir*.62),y+2.67,rz+.13*Math.sin(a+dir*.62));
      }
    }
  }
  for(const [mat,geos] of parts){
    const mesh=new THREE.Mesh(mergeGeometries(geos),mat);
    mesh.receiveShadow=true;
    mesh.castShadow=!mat.map;
    group.add(mesh);
    for(const geo of geos)geo.dispose();
  }
  const net=new THREE.BufferGeometry();
  net.setAttribute('position',new THREE.Float32BufferAttribute(nets,3));
  group.add(new THREE.LineSegments(net,new THREE.LineBasicMaterial({color:'#efe9d9'})));
  root.add(group);
}

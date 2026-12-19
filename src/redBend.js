import * as THREE from 'three';
import {bendPoints,walks} from './campusAxis.js';

// 共用断面，转弯处路缘、涂线和步行三角面不会各走一条折线。
export function buildRedBend(group,lm,gy,terrain,surface,paint,kerb){
  const wall=walks.find(w=>w.id==='red_wall');
  // 保留卫星图控制点，弧长约一米一段，边线、路肩与行走面共用法向。
  const curve=new THREE.CatmullRomCurve3(bendPoints.map(([x,z])=>new THREE.Vector3(x,0,z)));
  const samples=curve.getPoints(8*(bendPoints.length-1)).map(p=>[p.x,p.z]);
  const sections=[];
  let length=0;
  const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
  for(let i=0;i<samples.length;i++){
    const p=samples[i],q=samples[i+1];
    const incoming=i?angle(samples[i-1],p):Math.PI/2-wall.angle;
    const outgoing=q?angle(p,q):incoming;
    const a=i?(incoming+outgoing)/2:incoming;
    const m=1/Math.cos(a-incoming);
    const [x,z]=p;
    if(i)length+=Math.hypot(x-samples[i-1][0],z-samples[i-1][1]);
    const dx=-m*Math.sin(a),dz=m*Math.cos(a);
    // 每两米采样两侧高程，涂线跟随同一个横坡。
    const prev=sections.at(-1);
    const count=prev?Math.ceil((length-prev.length)/2):1;
    for(let k=1;k<=count;k++){
      const mix=(a,b)=>a===undefined?b:a+(b-a)*k/count;
      const u=mix(prev?.x,x),v=mix(prev?.z,z),nx=mix(prev?.dx,dx),nz=mix(prev?.dz,dz);
      const edge=side=>i?terrain.getHeight(u+side*nx,v+side*nz)+.16:gy+wall.level;
      const left=edge(-2),right=edge(2);
      sections.push({x:u,z:v,y:(left+right)/2,slope:(right-left)/4,dx:nx,dz:nz,length:mix(prev?.length,length)});
    }
  }
  function strip(lo,hi,mat,road){
    const coords=[],uv=[],faces=[],top=[];
    for(const {x,z,y,slope,dx,dz,length} of sections){
      const start=coords.length/3;
      const profile=mat===kerb?(lo<0?[[lo,-.36],[lo,0],[hi,0]]:[[lo,0],[hi,0],[hi,-.36]]):road?[[lo,-.36],[lo,0],[hi,0],[hi,-.36]]:[[lo,.006],[hi,.006]];
      const stride=profile.length;
      for(const [u,v] of profile){
        coords.push(x+u*dx,y+v+slope*u,z+u*dz);
        uv.push((u+2)/4,length/4);
      }
      if(!start)continue;
      for(let j=0;j<stride-1;j++){
        const k=start+j;
        const tri=[k-stride,k-stride+1,k,k,k-stride+1,k+1];
        faces.push(...tri);
        if(road&&j===(mat===kerb&&lo>0?0:1))top.push(...tri);
      }
    }
    if(road)terrain.street.add(coords,top);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(faces);
    geo.translate(-lm.x,-gy,-lm.z);
    const flat=geo.toNonIndexed();
    flat.computeVertexNormals();
    const mesh=new THREE.Mesh(flat,mat);
    mesh.receiveShadow=true;
    group.add(mesh);
  }
  strip(-2,2,surface,true);
  if(kerb){
    strip(-2.18,-2,kerb,true);
    strip(2,2.18,kerb,true);
  }
  for(const side of [-1,1])strip(side*1.84-.035,side*1.84+.035,paint,false);
}

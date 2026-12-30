import * as THREE from 'three';
import { connectors } from './districtPaths.js';

// 相邻段法向的交点定义转角。画面和行走高度使用完全相同的三角网。
export function ribbon(group,lm,gy,terrain,line,material,left,right,register){
  const normals=line.slice(1).map(([x,z],i)=>{
    const dx=x-line[i][0],dz=z-line[i][1],len=Math.hypot(dx,dz);
    return [-dz/len,dx/len];
  });
  const vertices=[],uv=[],index=[];
  line.forEach(([x,z,y],i)=>{
    const a=normals[i-1]||normals[0],b=normals[i]||a;
    const k=1+a[0]*b[0]+a[1]*b[1];
    for(const w of [left,right]){
      const u=x+w*(a[0]+b[0])/k,v=z+w*(a[1]+b[1])/k;
      vertices.push(u,y,v);
      uv.push((u-lm.x)/105,(v-lm.z)/105);
    }
    if(i){
      const j=i*2;
      index.push(j-2,j,j-1,j-1,j,j+1);
    }
  });
  if(register)terrain.street.add(vertices,index);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(index);
  geo.translate(-lm.x,-gy,-lm.z);
  geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,material);
  mesh.receiveShadow=true;
  group.add(mesh);
}

export function paveConnections(group,lm,gy,terrain,stone,trim,dorm){
  const pave=(line,width)=>{
    ribbon(group,lm,gy,terrain,line,stone,width,-width,true);
    for(const side of [-1,1]){
      const outer=side*width,inner=outer-side*.16;
      ribbon(group,lm,gy,terrain,line,trim,Math.max(outer,inner),Math.min(outer,inner),true);
    }
  };
  if(!dorm){
    for(const path of connectors.slice(0,2))pave(path.map(([x,z])=>[x,z,gy+.064]),2.04);
    return;
  }
  // 方荫路只在现有沥青面上施划标线。两侧缓坡分别连接道路和石材广场。
  const [[x,south],[,north]]=connectors[2];
  const centre=-206.55;
  const height=z=>terrain.street.height(x,z,terrain.getHeight(x,z)+.045);
  pave([[x,south,gy+.11],[x,centre+2.85,height(centre+2.6)+.012],[x,centre+2.6,height(centre+2.6)+.012]],2.34);
  pave([[x,centre-2.6,height(centre-2.6)+.012],[x,north,terrain.getHeight(x,north)+.13]],2.34);
  const paint=new THREE.MeshStandardMaterial({color:0xf1eddc,roughness:.84});
  for(let j=-3;j<=3;j++){
    const z=centre+j*.74;
    ribbon(group,lm,gy,terrain,[[x,z+.19,height(z+.19)+.017],[x,z-.19,height(z-.19)+.017]],paint,1.98,-1.98,false);
  }
}

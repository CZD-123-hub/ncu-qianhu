import * as THREE from 'three';

// 04:58 的红花冠、绿篱剪口和草坪分格。只沿原有种植台布置枝叶，不改变通行边界。
export function gardenFringe(parent,z0,low){
  const data=[];
  let seed=298;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  for(const [a,b,y,N] of [[7.55,4.10,.88,900],[5.75,3.12,1.26,700],[4.28,2.24,1.60,520],[3.45,1.58,1.9,820]]){
    const red=y>1.8;
    for(let i=0;i<N;i++){
      const t=rand()*Math.PI*2,r=red?.97*Math.sqrt(rand()):.78+.216*rand();
      const x=Math.sin(t)*a*r,z=z0-(red?.25:(7.55-a)*.08)+Math.cos(t)*b*r;
      if(z<.26)continue;
      const tint=new THREE.Color().setHSL(red?.972+.056*rand():.207+.076*rand(),
        red?.61+.24*rand():.38+.27*rand(),(red?.33:.182)+.112*rand()+.032*Math.sin(t*11)).convertSRGBToLinear();
      const size=.046+.071*rand();
      if(!low||i%2===0)data.push([x,y+.024*rand()+.012*Math.cos(17*t),z,size,t,tint]);
    }
  }
  const mesh=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),
    new THREE.MeshStandardMaterial({roughness:.91}),data.length);
  const obj=new THREE.Object3D();
  data.forEach(([x,y,z,r,t,c],i)=>{
    obj.position.set(x,y,z);obj.rotation.set(.15,t,.22*Math.sin(i));
    obj.scale.set(r,.61*r,1.27*r);obj.updateMatrix();
    mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,c);
  });
  mesh.receiveShadow=true;
  mesh.userData.noBatch=true;
  mesh.userData.cullDist=low?36:65;
  mesh.computeBoundingSphere();
  parent.add(mesh);
  return mesh;
}

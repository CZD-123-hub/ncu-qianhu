import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// 沿既有北岸等高线的示范步行线，宽度和转折为估计。脚下仍使用原始地形碰撞。
export const promenade=[[-12,-153],[-24,-155],[-34,-160],[-47,-168],[-57,-171],[-66,-169],[-77,-162],[-85,-155]];
export function bankDistance(x,z){
  if(x< -90||x> -7||z< -177||z> -148)return 20;
  let best=400;
  for(let i=1;i<promenade.length;i++){
    const [a,b]=promenade[i-1],u=promenade[i][0]-a,v=promenade[i][1]-b;
    const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
    best=Math.min(best,(x-a-u*t)**2+(z-b-v*t)**2);
  }
  return Math.sqrt(best);
}

// RG 分别记录树下遮蔽及踩踏。一次写入，不占用逐帧阴影相机。
export function bankMask(){
  const size=768;
  const map=new THREE.DataTexture(new Uint8Array(size*size*2),size,size,THREE.RGFormat);
  map.magFilter=map.minFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}
export function imprint(map,plants){
  if(!map)return;
  const {width:n,data}=map.image;
  data.fill(0);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i+.5)/4-128,z=(j+.5)/4-224;
    const d=bankDistance(x,z);
    if(d<2)data[(j*n+i)*2+1]=255*Math.min(1,(2-d)*.82);
  }
  for(const {x,z,scale,s} of plants){
    const cx=4*(x+128)-.5,cy=4*(z+224)-.5,r=scale?14*scale:4*s;
    for(let j=Math.max(0,Math.ceil(cy-r));j<=Math.min(n-1,cy+r);j++)
      for(let i=Math.max(0,Math.ceil(cx-r));i<=Math.min(n-1,cx+r);i++){
        const d=((i-cx)**2+(j-cy)**2)/(r*r),k=(j*n+i)*2;
        if(d<1)data[k]=Math.max(data[k],255*(.49*(1-d)**2+.51*Math.exp(-d*39)));
      }
  }
  map.needsUpdate=true;
}

// 同一骨架生长枝条和叶簇。柳枝向水面伸长再下垂，背坡常绿树保留偏心主枝。
export function bankTree(willow,form){
  const wood=[],leaves=[],up=new THREE.Vector3(0,1,0);
  let seed=1335+form*223+(willow?171:0);
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const v=(...p)=>new THREE.Vector3(...p);
  function limb(a,b,r,t){
    const axis=b.clone().sub(a);
    const g=new THREE.CylinderGeometry(t,r,axis.length(),6,1,true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,axis.normalize()));
    g.translate(...a.clone().lerp(b,.5).toArray());
    wood.push(g.toNonIndexed());
  }
  function spray(center,angle,width,height,drop){
    const g=new THREE.PlaneGeometry(width,height,1,2).toNonIndexed();
    const {position:p,normal}=g.attributes;
    const rgb=new THREE.BufferAttribute(new Float32Array(p.count*3),3);
    const tone=(willow?.68:.82)+.19*rand();
    for(let i=0;i<p.count;i++){
      const t=.5-p.getY(i)/height;
      const q=v(p.getX(i)*(drop?1-.48*t:1),p.getY(i),.35*Math.sin(t*Math.PI));
      q.applyAxisAngle(v(1,0,0),drop?.09:-.45-.46*form).applyAxisAngle(up,angle).add(center);
      p.setXYZ(i,q.x,q.y,q.z);
      normal.setXYZ(i,...v(q.x*.39,1.2+.18*q.y,q.z*.39).normalize().toArray());
      const lum=tone*(.64+.071*q.y);
      rgb.setXYZ(i,lum*(willow?1.19:.93),lum,lum*.78);
    }
    g.setAttribute('color',rgb);
    leaves.push(g);
  }
  const base=v(0,.53,0),fork=v(.16,2.2+form*.46,-.08);
  limb(v(0,-.38,0),base,.38,.23);
  limb(base,fork,.23,.175);
  for(let j=0;j<6+form;j++){
    const angle=j*2.4+rand()*.32;
    const ray=v(Math.cos(angle),0,Math.sin(angle));
    const len=.84+rand()*1.66+.55*ray.x;
    const elbow=fork.clone().addScaledVector(ray,len*.45);
    elbow.y+=.95+rand();
    const tip=elbow.clone().addScaledVector(ray,len*.55);
    tip.y+=.41+rand()*1.32+(willow?0:1.1);
    limb(fork,elbow,.114,.073);
    limb(elbow,tip,.076,.021);
    // 迎水侧副枝向下展开，近地层保留透空，打破等高伞形轮廓。
    if(j%2===form){
      const side=elbow.clone().add(v(-ray.z*1.21,.45+rand(),ray.x*1.21));
      limb(elbow,side,.061,.015);
      spray(side,angle,2.61,2.47,false);
      if(willow)spray(side.add(v(0,-1,0)),angle+.4,1.7,2.57,true);
    }
    for(let h=0;h<3;h++){
      const a=angle+(h-1)*.94;
      const end=tip.clone().add(v(.79*Math.cos(a),rand()*.64,.79*Math.sin(a)));
      limb(tip,end,.035,.008);
      spray(end,1.57-a,1.9+rand(),1.85+rand(),false);
      if(willow){
        const length=Math.min(end.y-1.02,1.75+rand()*2.58);
        end.y-=length*.42;
        spray(end,1.57-a+rand()*.57,1.24+rand()*.8,length,true);
      }else spray(end,a,.98+rand(),2.65,true);
    }
  }
  return {trunkGeo:mergeGeometries(wood),crownGeo:mergeGeometries(leaves)};
}

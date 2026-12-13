import * as THREE from 'three';
import { roadCentre, walks } from './campusAxis.js';

// 桥西端接石台，东端接高出 28 厘米的木台。末段三次曲线在接点保持原切线，落地时水平。
export function runxiHeight(x) {
  const base = .2 + 2.15 * (1 - (x / 16.5) ** 2);
  const t = Math.max(0, (x - 13.5) / 3);
  return base + .28*t*t*(3-2*t) + (4.3/16.5)*3*t*t*(t-1);
}

const crossings = walks.filter(w => w.kind === 'crossing');
export function lipHeight(x) {
  const gap = Math.min(...crossings.map(w => Math.abs(x-w.x)-Math.ceil(w.width/2)),
    Math.abs(x-139.8)-5, x+170, 190-x);
  return .105 * THREE.MathUtils.clamp((gap-.4)/1.6,0,1);
}

// 用现有车道路面作基准，路缘石避开斑马线和支路。顶面三角形同时用于脚底采样。
export function axisKerbs(group,lm,gy,terrain,stone) {
  const points=[], uv=[], indices=[], top=[];
  for(const side of [-1,1]) {
    for(let start=-170;start<190;start++){
      if(!lipHeight(start)&&!lipHeight(start+1))continue;
      const i=points.length/3;
      for(const x of [start,start+.018,start+.982,start+1]){
        const z=roadCentre(x)+side*4.19;
        const h=terrain.street.height(x,z,-Infinity);
        if(!Number.isFinite(h))break;
        // 接缝两侧磨边，顶面连续，避免脚底在每米整数处掉回沥青。
        const level=h+Math.max(0,lipHeight(x)-(Number.isInteger(x) ? .006 : 0));
        for(const [offset,y] of [[0,h-.018],[0,level],[.21,level],[.21,h-.17]]){
          points.push(x,y,z+side*offset);
          uv.push(x/3,(offset+y-gy)/3);
        }
      }
      if(points.length/3!==i+16){points.length=i*3;uv.length=i*2;continue}
      for(let j=i;j<i+12;j+=4)for(let a=j;a<j+3;a++){
        const tri=side>0?[a,a+1,a+4,a+1,a+5,a+4]:[a,a+4,a+1,a+1,a+4,a+5];
        indices.push(...tri);
        if(a===j+1)top.push(...tri);
      }
    }
  }
  if(!indices.length)return;
  terrain.street.add(points,top);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.translate(-lm.x,-gy,-lm.z);
  const flat=geo.toNonIndexed();
  flat.computeVertexNormals();
  const kerbs=new THREE.Mesh(flat,stone);
  kerbs.receiveShadow=true;
  group.add(kerbs);
}

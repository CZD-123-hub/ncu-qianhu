import {bankDistance} from './lakeGrove.js';
import * as T from 'three';
import {onWalk} from './campusAxis.js';
import {onConnector} from './districtPaths.js';

// 模型经 Meshopt 量化，必须先恢复节点的米制变换，不能直接写回归一化整数。
export function meadowGeometry(scene){
  scene.updateMatrixWorld(true);
  let mesh;
  scene.traverse(o=>{if(o.isMesh)mesh=o});
  const geo=mesh.geometry, pos=geo.getAttribute('position');
  const array=new Float32Array(pos.count*3),p=new T.Vector3();
  for(let i=0;i<pos.count;i++)p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).toArray(array,3*i);
  geo.setAttribute('position',new T.BufferAttribute(array,3));
  geo.deleteAttribute('normal');
  geo.computeVertexNormals();
  return geo;
}

export function insideLawn(b,x,z){
  const dx=x-b.x,dz=z-b.z;
  if(b.ring){
    const r=dx*dx+dz*dz;
    return dz<-.46&&r>11.55**2&&r<22.45**2&&
      (Math.abs(dx)>4.35||Math.abs(dz+b.radius)>3.84);
  }
  if(b.palm)return dx*dx+dz*dz>.46**2&&Math.abs(dx*b.c+dz*b.s)<b.w/2-.27&&
    Math.abs(dz*b.c-dx*b.s)<b.d/2-.27;
  return Math.abs(dx)<b.w/2-.25&&Math.abs(dz)<b.d/2-.25;
}

export function createMeadow(terrain,world,loader,low){
  const group=new T.Group(), time={value:0}, feet={value:new T.Vector2()};
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.88});
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uGrassTime:time,uFoot:feet});
    s.vertexShader='attribute float aReach; uniform float uGrassTime; uniform vec2 uFoot;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 root=instanceMatrix[3].xz;
      vec2 d=root-uFoot;
      float dist=length(d);
      float tip=smoothstep(.015,.18,position.y);
      vec2 wind=vec2(.028,.013)*(sin(uGrassTime*1.55+dot(root,vec2(.45,.19)))+.35*sin(root.y*2.+uGrassTime*3.));
      float press=1.-smoothstep(.07,.61,dist);
      vec2 push=wind+d*(.26*press);
      transformed.xz+=vec2(dot(push,instanceMatrix[0].xz),dot(push,instanceMatrix[2].xz))*tip;
      transformed.y*=1.-.67*press;
      transformed*=1.-smoothstep(.48*aReach,aReach,dist);
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb*=gl_FrontFacing?1.:1.14;
    `);
  };
  const types=['sedge','clover','straw','turf','tuft'];
  const layers=[], cache=new Map();
  let pending=[],cx,cz,dirty=0;
  // 三层始终叠加。预取范围覆盖半个网格对角线和两次调度之间的位移。
  const limits=low?[9,32,50]:[14,54,100];
  const size=6, step=2, margin=step*Math.SQRT1_2+.35;
  const preload=size*Math.SQRT1_2+margin+step*2;
  const buildings=[...world.buildings,...world.fields].filter(b=>b.cx!=null&&b.w&&b.d).map(b=>{
    const a=(b.rot||0)*Math.PI/180;
    return {...b,c:Math.cos(a),s:Math.sin(a),radius:Math.hypot(b.w,b.d)/2+6};
  });
  const decks=terrain.flatDecks;
  function sample(i,j,lod){
    const x0=i*size,z0=j*size;
    const near=b=>Math.abs(b.cx-x0-3)+Math.abs(b.cz-z0-3)<(b.hw+b.hd)*1.5+8;
    const pads=decks.filter(near);
    const beds=terrain.lawnBeds?.filter(b=>Math.abs(b.x-x0-3)+Math.abs(b.z-z0-3)<
      (b.ring?42:b.w+b.d+8));
    const blocks=buildings.filter(b=>(b.cx-x0-3)**2+(b.cz-z0-3)**2<b.radius*b.radius);
    let seed=(Math.imul(i,73856093)^Math.imul(j,19349663)^278^Math.imul(lod,83492791))>>>0;
    const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const plants=[];
    const fine=low?38:86;
    const n=lod?(low?[0,6,1]:[0,10,1])[lod]:fine*(low?3:4);
    for(let k=0;k<n;k++){
      const x=x0+size*random(),z=z0+size*random(),r=random(),angle=random()*6.283;
      const bed=beds?.find(b=>insideLawn(b,x,z));
      if(bed){
        if(bed.axis){
          const u=Math.abs(x-bed.axis.x),v=Math.abs(z-bed.axis.z);
          if((bed.w<bed.d?[17,21,25].some(n=>Math.abs(u-n)<.35):[19,22,25].some(n=>Math.abs(v-n)<.35))||
            Math.max(u-10.4,v-14.4)<3.2)continue;
        }
        const patch=Math.sin(x*1.18+Math.sin(z*.71))*Math.cos(z*.88);
        const mown=bed.ring||bed.palm;
        const scale=mown?.39+.36*r+.13*patch:.52+.24*r;
        plants.push({x,y:bed.y,z,angle,scale,type:k>=fine?4:lod?lod+2:mown&&r<.07?2:r<.36?1:0});
        continue;
      }
      if(bankDistance(x,z)<1.53||onWalk(x,z,.34)||onConnector(x,z)||terrain.meadowBlocked(x,z))continue;
      const y=terrain.lawnHeight(x,z);
      if(y<.78||Number.isFinite(terrain.street.height(x,z,-Infinity)))continue;
      if(pads.some(b=>{
        const u=x-b.cx,v=z-b.cz;
        return b.y>y-.04&&b.y<y+3&&Math.abs(u*b.cos+v*b.sin)<b.hw+.25&&Math.abs(v*b.cos-u*b.sin)<b.hd+.25;
      })||blocks.some(b=>Math.abs((x-b.cx)*b.c+(z-b.cz)*b.s)<b.w/2+.35&&
        Math.abs((z-b.cz)*b.c-(x-b.cx)*b.s)<b.d/2+.35))continue;
      if(Math.abs(terrain.lawnHeight(x+.35,z)-y)+Math.abs(terrain.lawnHeight(x,z+.35)-y)>.19)continue;
      const patch=Math.sin(x*.54+Math.sin(z*.41))*Math.cos(z*.58);
      // 低矮草毡填补高草之间的空隙，不增加新的材质和绘制批次。
      if(k>=fine)plants.push({x,y,z,angle,scale:.41+r*.33+patch*.12,type:4});
      else plants.push({x,y,z,angle,scale:.72+r*.55+patch*.21,type:lod?lod+2:r<.19?2:r<.48?1:0});
    }
    return plants;
  }
  // 固定五次绘制上限，缓存与世界网格绑定。移动只生成新进入视野的格子。
  function upload(x,z){
    const m=new T.Object3D();
    for(const layer of layers)layer.count=0;
    for(const {plants,lod} of cache.values())for(const p of plants){
      // 每株的消隐终点略有差异，避免出现一圈同步缩放的草叶。
      const reach=limits[lod]*(.78+.22*p.angle/6.283);
      if((p.x-x)**2+(p.z-z)**2>(reach+margin)**2)continue;
      const mesh=layers[p.type];
      if(mesh.count>=mesh.instanceMatrix.count)continue;
      mesh.geometry.attributes.aReach.setX(mesh.count,reach);
      const w=p.scale*(lod===2?2.65:lod===1?2.1:p.type===4?1.55:1);
      m.position.set(p.x,p.y-.006,p.z);m.rotation.y=p.angle;m.scale.set(w,p.scale,w);
      m.updateMatrix();mesh.setMatrixAt(mesh.count++,m.matrix);
    }
    for(const layer of layers){
      for(const attr of [layer.instanceMatrix,layer.geometry.attributes.aReach]){
        if(!layer.count)continue;
        attr.clearUpdateRanges();
        attr.addUpdateRange(0,layer.count*attr.itemSize);
        attr.needsUpdate=true;
      }
    }
  }
  function schedule(x,z){
    const keys=new Set(), queue=[];
    const a=Math.floor(x/size),b=Math.floor(z/size);
    for(let lod=0;lod<limits.length;lod++){
      const range=limits[lod]+preload,n=Math.ceil(range/size);
      for(let i=a-n;i<=a+n;i++)for(let j=b-n;j<=b+n;j++){
        const d=(i+.5)*size-x,h=(j+.5)*size-z,r2=d*d+h*h;
        if(r2>range*range)continue;
        const key=i+','+j+','+lod;
        keys.add(key);
        if(!cache.has(key))queue.push({i,j,lod,key,d:r2});
      }
    }
    for(const k of cache.keys())if(!keys.has(k))cache.delete(k);
    pending=queue.sort((a,b)=>b.d-a.d);
  }
  Promise.all(types.map(name=>loader.loadAsync('./models/'+name+'.glb'))).then(models=>{
    models.forEach(({scene},i)=>{
      const mesh=new T.InstancedMesh(meadowGeometry(scene),mat,(low?[560,350,210,720,1350]:[1750,1050,700,3250,6500])[i]);
      mesh.geometry.setAttribute('aReach',new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count),1).setUsage(T.DynamicDrawUsage));
      mesh.name='meadow-'+types[i];mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      group.add(mesh);layers.push(mesh);
    });
  }).catch(e=>console.warn('草簇保留基础层',e));
  return {group,update(t,p,dt){
    time.value=t;feet.value.set(p.x,p.z);
    if(layers.length!==5)return;
    const i=Math.floor(p.x/step),j=Math.floor(p.z/step);
    const changed=cx!==i||cz!==j;
    if(changed){cx=i;cz=j;schedule((i+.5)*step,(j+.5)*step)}
    if(!pending.length&&!changed)return;
    const end=performance.now()+(low ? .55 : dt>.045 ? .8 : 1.1);
    while(pending.length){
      const cell=pending.pop();
      cache.set(cell.key,{lod:cell.lod,plants:sample(cell.i,cell.j,cell.lod)});
      if(performance.now()>end)break;
    }
    if(changed||!pending.length||++dirty>=3){upload((i+.5)*step,(j+.5)*step);dirty=0}
  },season(s){mat.color.copy(terrain.seasonTintUniform.value)}};
}

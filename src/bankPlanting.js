import {bankDistance} from './lakeGrove.js';
import * as THREE from 'three';

// 从水边到坡顶的三个高度带。局部采样避让门前广场、拱桥和栈道，不增加硬碰撞。
export function bankSamples(terrain,low){
  const patches=[];
  for(const [cx,cz,w,d] of [[-47,-164,94,61],[-28,-44,49,28],[28,-196,55,46],[339,-1243,64,34],[402,-1195,65,36]]){
    const grass=[],stones=[],shrubs=[],litter=[];
    let seed=105+cx*17;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const count=Math.floor(w*d*(low ? .105 : .24));
    for(let i=0;i<count;i++){
      const x=cx+(rnd()-.5)*w,z=cz+(rnd()-.5)*d;
      if(z<-1000&&(Math.abs(z+1218)<10||Math.hypot(x-385,z+1218)<23))continue;
      if(z<-1000&&terrain.flatPads.some(p=>Math.abs(x-p.x)<p.rx&&Math.abs(z-p.z)<p.rz))continue;
      const y=terrain.getHeight(x,z);
      if(y<-.12||y>3.5||terrain.getWalkHeight(x,z)>y+.015||
          Number.isFinite(terrain.street.height(x,z,-Infinity)))continue;
      const grove=Math.sin(x*.31+Math.cos(z*.36))+Math.cos(z*.49+x*.16);
      const rot=rnd()*Math.PI*2;
      if(y<.48){
        const s=.25+.75*rnd();
        // 低处浸水石颜色偏冷，干燥上缘较浅，避免岸线成为等亮的白边。
        const wet=1-THREE.MathUtils.smoothstep(y,-.06,.38);
        const color=new THREE.Color('#c5bba2').lerp(new THREE.Color('#666e65'),wet)
          .multiplyScalar(.88+.12*Math.cos(rot*3));
        stones.push({x,y:y-.05,z,rot,s,color});
      }
      if(y<.07)continue;
      if(grove>1.06&&y>1.05&&rnd()>.45){
        shrubs.push({x,y:y-.08,z,s:.52+.53*rnd(),rot,color:rnd()>.5?'#557534':'#789743'});
      }
      if(y>1.16&&rnd()<.28){
        litter.push({x,y:y+.012,z,rot,s:.07+rnd()*.09});
      }
      if(grove<-.68||y>2.3&&rnd()<.4)continue;
      const s=(y<1 ? .37 : .16)+rnd()*(.16+.08*grove);
      const color=y<1?'#819448':grove>.8?'#658238':'#9a9c4e';
      grass.push({x,y:y-.035,z,s,rot,color});
      // 矮草沿局部坡度聚生，避开桥头与已注册的铺装。
      for(let n=1;n<=(low?1:3);n++){
        const a=x+.43*Math.cos(rot+n*2.4),b=z+.43*Math.sin(rot+n*2.4);
        const h=terrain.getHeight(a,b);
        if(h<.06||Math.abs(b+1218)<10||terrain.getWalkHeight(a,b)>h+.015||
            Number.isFinite(terrain.street.height(a,b,-Infinity)))continue;
        grass.push({x:a,y:h-.035,z:b,s:s*(.56+.12*n),rot:rot+n,color});
      }
    }
    const offPath=p=>bankDistance(p.x,p.z)>=1.63;
    patches.push({cx,cz,grass:grass.filter(offPath),stones,shrubs:shrubs.filter(offPath),litter});
  }
  return patches;
}

// 每张枝片上有主枝和成对的椭圆叶。贴图随距离过滤，复用原有的 68 张枝片。
export function twigTexture(){
  const n=128, pixels=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=(x+.5)/n-.5,v=(y+.5)/n;
    const stem=u-.042*Math.sin(v*5);
    let value=Math.abs(stem)<.021-.014*v ? .43 : 0;
    for(let i=0;i<6;i++){
      const side=i%2?1:-1;
      const base=.12+i*.126;
      const dx=(u-.042*Math.sin(5*base))*side,dy=v-base;
      const along=dx*.82+dy*.572,across=dy*.82-dx*.572;
      const reach=.43-i*.035;
      if((along*2/reach-1)**2+(across/.117)**2<1)
        value=.6+.3*along/reach+.12*Math.cos(100*across+along*60)+.19*Math.exp(-Math.abs(across)*95);
    }
    if(value>0){
      const k=(y*n+x)*4;
      pixels[k]=pixels[k+1]=pixels[k+2]=Math.min(255,242*value);
      pixels[k+3]=255;
    }
  }
  const map=new THREE.DataTexture(pixels,n,n);
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

function shrubGeometry(){
  const pos=[],tints=[],uv=[];
  for(let i=0;i<68;i++){
    const a=i*2.39996,h=(i+.5)/68;
    const s=Math.sin(a),c=Math.cos(a),r=Math.sqrt(1-h*h)*(.59+.14*Math.sin(i*8));
    const reach=.31+.095*Math.cos(i*2);
    const point=(t,sign)=>{
      const d=r*(.53+.74*t);
      const twist=.085*Math.cos(i*4)*sign;
      return [c*d-s*reach*sign,-.11+.39*h+t*(.46+.25*h+.09*s)+twist,s*d+c*reach*sign];
    };
    const left=point(0,-1),right=point(0,1),tl=point(1,-1),tr=point(1,1);
    pos.push(...left,...right,...tr,...left,...tr,...tl);
    uv.push(0,0,1,0,1,1,0,0,1,1,0,1);
    for(const shade of [.34,.34,1.31,.34,1.31,1.18]){
      const v=shade*(.66+.53*h);
      tints.push(v,v,v);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  return geo;
}
export function plantBanks(root,terrain,low,leafMat,rockGeo,rockMat,seasonal,edge,leafTexture){
  const bush=shrubGeometry(),bloom=meadowGeometry(low);
  // 草甸的细叶短于挺水芦苇，根部埋进土里，不复用穗头。
  const turf=new THREE.BufferGeometry(),blades=[],shades=[];
  for(let i=0;i<(low?10:16);i++){
    const a=i*2.4,s=Math.sin(a),c=Math.cos(a),h=.38+.36*Math.abs(Math.sin(5*i));
    const r=.06+.26*((i*7)%11)/11,x=c*r,z=s*r;
    const bend=.16+.25*Math.cos(3*i),w=.018+.009*Math.sin(i*4);
    const point=(t,side)=>[x+c*bend*t*t+s*w*side,h*t-.16*(1-t),z+s*bend*t*t-c*w*side];
    blades.push(...point(0,-1),...point(0,1),...point(.58,1),...point(0,-1),...point(.58,1),...point(.58,-1),
      ...point(.58,-1),...point(.58,1),...point(1,0));
    for(const k of [.32,.32,.9,.32,.9,.9,.9,.9,1.34])shades.push(k,k,.84*k);
  }
  turf.setAttribute('position',new THREE.Float32BufferAttribute(blades,3));
  turf.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));
  turf.computeVertexNormals();
  const shrubMat=new THREE.MeshStandardMaterial({map:leafTexture||twigTexture(),alphaTest:leafTexture ? .19 : .32,
    side:THREE.DoubleSide,vertexColors:true,roughness:.88});
  // 每张枝片的正反面都借用树冠向上的法线，避免背面黑片。补偿枝叶照片的烘入暗部。
  shrubMat.onBeforeCompile=shader=>{
    leafMat.onBeforeCompile(shader);
    if(!leafTexture)return;
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        diffuseColor.rgb=diffuseColor.rgb*vec3(1.4,1.75,1.1)+vec3(.026,.059,.009)*(.38+.74*vMapUv.y);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 crownUp=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
        normal=normalize(.31*normal+.69*crownUp);`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        reflectedLight.directSpecular*=.16;`);
  };
  // 落叶用一对带中脊的薄面，避免近景石块形状。复用实例矩阵与颜色。
  const fallen=new THREE.BufferGeometry();
  fallen.setAttribute('position',new THREE.Float32BufferAttribute([
    -1,0,0,-.15,0,.91,1,.29,0,-.12,.12,-.88,0,.78,0
  ],3));
  fallen.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);
  fallen.computeVertexNormals();
  const litterMat=new THREE.MeshStandardMaterial({color:'#ad8042',roughness:.98});
  const o=new THREE.Object3D(),tint=new THREE.Color();
  const sites=bankSamples(terrain,low);
  if(edge){
    const cells=new Map();
    for(const layer of ['grass','shrubs'])for(const p of edge[layer]){
      if(bankDistance(p.x,p.z)<1.63)continue;
      const cx=Math.floor(p.x/48)*48+24,cz=Math.floor(p.z/48)*48+24,key=cx+','+cz;
      if(!cells.has(key))cells.set(key,{cx,cz,grass:[],shrubs:[],stones:[],litter:[]});
      cells.get(key)[layer].push({...p,margin:true});
    }
    sites.push(...cells.values());
  }
  for(const {cx,cz,grass,shrubs,stones,litter} of sites){
    const flowers=grass[0]?.margin?[]:meadowSites(grass,low);
    for(const [points,geo,mat,range] of [
      [flowers,bloom,leafMat,86],
      [grass,turf,leafMat,105],[shrubs,bush,shrubMat,218],[stones,rockGeo,rockMat,132],[litter,fallen,litterMat,62]
    ]){
      if(!points.length)continue;
      const mesh=new THREE.InstancedMesh(geo,mat,points.length);
      mesh.userData.noBatch=true;
      mesh.userData.cullCenter=[cx,cz];
      mesh.userData.cullDist=range*(low ? .82 : 1);
      mesh.receiveShadow=true;
      mesh.castShadow=!low&&points===shrubs;
      points.forEach(({x,y,z,rot,s,color},i)=>{
        o.position.set(x,y,z);
        o.rotation.set(0,rot,0);
        if(points===litter||points===stones){
          const du=(terrain.getHeight(x+.2,z)-terrain.getHeight(x-.2,z))/.4;
          const dv=(terrain.getHeight(x,z+.2)-terrain.getHeight(x,z-.2))/.4;
          o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-du,1,-dv).normalize());
          o.rotateY(rot);
          if(points===stones)o.scale.set((1.5+.37*Math.sin(rot))*s,.61*s,s);
          else o.scale.set(s,.012,s*.42);
        }else if(points===grass)o.scale.set(2.3*s,s,2.3*s);
        else o.scale.set(s*(1.18+.22*Math.cos(rot*3)),s,s*(1+.17*Math.sin(rot*2)));
        o.updateMatrix();
        mesh.setMatrixAt(i,o.matrix);
        mesh.setColorAt(i,color?tint.set(color):tint.setScalar(.51+.36*Math.abs(Math.cos(rot))));
      });
      if(points===shrubs&&leafTexture){
        for(const p of points)p.color=new THREE.Color(p.color).lerp(new THREE.Color('#edeebb'),.75);
        points.forEach((p,i)=>mesh.setColorAt(i,p.color));
      }
      if(points===grass||points===shrubs||points===flowers)seasonal.push({leaves:mesh,points,flowers:points===flowers});
      mesh.computeBoundingSphere();
      root.add(mesh);
    }
  }
}

// 用草甸已验证的落点，按坡脚湿度与片区分布花丛，保留散步和观景空隙。
export function meadowSites(grass,low){
  const sites=[],occupied=new Set();
  for(const p of grass){
    const {x,y,z}=p;
    if(y<.31||y>2.48||Math.sin(x*.7+z*.34)+Math.sin(z*.85)<-.25)continue;
    const gap=low?1.45:1.1;
    const cell=Math.floor(x/gap)+','+Math.floor(z/gap);
    if(occupied.has(cell))continue;
    occupied.add(cell);
    sites.push({...p,s:.43+.38*Math.sin(p.rot)**2,color:y<1.07?'#aba1ec':Math.sin(x*.42+z*.39)>.12?'#fff6dd':'#ffd060'});
  }
  return sites;
}

// 每株的茎、披针叶、花瓣和花心共用一个批次。复用岸草风场，茎根不动。
export function meadowGeometry(low){
  const positions=[],colors=[];
  function tri(a,b,c,r,g,bv){
    positions.push(...a,...b,...c);
    for(let j=0;j<3;j++)colors.push(r,g,bv);
  }
  for(let k=0;k<(low?5:8);k++){
    const angle=k*2.4,r=.09+.045*k,x=r*Math.cos(angle),z=r*Math.sin(angle);
    const h=.36+.26*Math.cos(k*5)**2;
    const foot=[x*.52,-.13,z*.52],tip=[x,h,z];
    tri(foot,[foot[0]+.018,-.13,foot[2]+.01],tip,.23,.48,.10);
    tri(foot,[foot[0]-.01,-.13,foot[2]+.018],tip,.23,.48,.10);
    for(const a of [angle,angle+2.4]){
      const c=Math.cos(a),s=Math.sin(a);
      const v=[x*.78+.12*c,h*.44,z*.78+.12*s];
      const l=[v[0]-.04*s,v[1],v[2]+.04*c],m=[v[0]+.04*s,v[1],v[2]-.04*c];
      tri(foot,l,m,.14,.34,.065);
      tri(l,[x+.25*c,h*.59,z+.25*s],m,.31,.57,.14);
    }
    const petal=(a,len,dy)=>[x+Math.cos(a)*len,h+dy+Math.sin(a+angle)*len*.4,z+Math.sin(a)*len];
    for(let j=0;j<5;j++){
      const a=j*2*Math.PI/5+angle;
      const l=petal(a-.56,.064,.023),m=petal(a+.56,.064,.023);
      tri(tip,l,m,1.18,1.09,.98);
      tri(l,petal(a,.082,.031),m,1.39,1.24,1.14);
    }
    tri(petal(0,.026,.014),petal(2.1,.026,.014),petal(4.2,.026,.014),1.8,.64,.026);
  }
  const mesh=new THREE.BufferGeometry();
  mesh.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  mesh.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  mesh.computeVertexNormals();
  return mesh;
}

import { lakeEdge } from './lakeEdge.js';
import * as THREE from 'three';
import { plantBanks } from './bankPlanting.js';
import { breeze } from './survey.js';

// Work from the existing water boundaries and DEM. The shoreline itself stays fixed.
export function buildShoreDetails(water, terrain, quality, stone, leafTexture) {
  const root = new THREE.Group();
  root.name = 'shore-details';
  const low = quality.id === 'low';
  const hubs = [[-24,-66,43],[-27,-159,78],[192,-120,125],[481,-570,150],[388,-1218,160],[-660,980,145]];
  const stem = new THREE.BufferGeometry();
  const positions = [];
  for (let i=0;i<7;i++) {
    const a=i*2.4, s=Math.sin(a), c=Math.cos(a), h=.49+(i%4)*.13;
    const x=s*.095,z=c*.095;
    positions.push(x+c*.019,0,z-s*.019,x-c*.019,0,z+s*.019,
      x-c*.022+s*.056,h*.58,z+s*.022+c*.056,
      x+c*.019,0,z-s*.019,x-c*.022+s*.056,h*.58,z+s*.022+c*.056,
      x+c*.022+s*.056,h*.58,z-s*.022+c*.056,
      x+c*.022+s*.056,h*.58,z-s*.022+c*.056,
      x-c*.022+s*.056,h*.58,z+s*.022+c*.056,x+s*.28,h,z+c*.28);
  }
  // 近岸芦苇的细茎和穗部共用叶片的风场与实例批次。
  // 岸边低垂的宽叶与直立芦苇共用风场和绘制批次。
  if(!low)for(let i=0;i<5;i++){
    const a=i*2.4,c=Math.cos(a),s=Math.sin(a);
    const mid=[c*.25,.23,s*.25],tip=[c*.52,.14,s*.52];
    for(const side of [-1,1]){
      const edge=[mid[0]-side*s*.061,.19,mid[2]+side*c*.061];
      positions.push(0,0,0,...mid,...edge,...edge,...mid,...tip);
    }
  }
  const bladeVertices=positions.length/3;
  if(!low)for(const angle of [0,Math.PI/2]){
    const sx=Math.cos(angle),sz=Math.sin(angle);
    for(const [start,end,half] of [[0,.92,.008],[.92,1.14,.024]]){
      const point=(h,sign)=>[.09*h*h+sign*sx*half,h,sign*sz*half];
      positions.push(...point(start,-1),...point(start,1),...point(end,1),
        ...point(start,-1),...point(end,1),...point(end,-1));
    }
  }
  stem.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  const vertexTint=[];
  for(let i=0;i<positions.length/3;i++){
    const h=positions[i*3+1],shade=.53+Math.min(h,.8)*.75;
    if(i>=bladeVertices&&h>=.92)vertexTint.push(2.2,1.46,.91);
    else vertexTint.push(shade,shade,shade);
  }
  stem.setAttribute('color',new THREE.Float32BufferAttribute(vertexTint,3));
  stem.computeVertexNormals();
  const leafMat = new THREE.MeshStandardMaterial({
    color:'#ffffff',vertexColors:true,roughness:.94,side:THREE.DoubleSide,
  });
  const rockMat = new THREE.MeshStandardMaterial({map:stone?.map??null,normalMap:stone?.normalMap??null,normalScale:new THREE.Vector2(.38,.38),color:'#c7b9a1',roughness:.93});
  const wave = {value: 0}, gust = {value: .73};
  leafMat.onBeforeCompile = shader => {
    shader.uniforms.uReedTime = wave;
    shader.uniforms.uReedWind = gust;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>','#include <common>\nuniform float uReedTime;\nuniform float uReedWind;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        float reedPhase = instanceMatrix[3].x*.22 + instanceMatrix[3].z*.31;
        float gustBand=sin(reedPhase*.31-uReedTime*.76);
        float tip=position.y*position.y;
        transformed.y-=tip*.027*abs(gustBand)*uReedWind;
        transformed.z+=tip*.061*gustBand*uReedWind;
        transformed.x += sin(uReedTime*1.65+reedPhase)*position.y*position.y*.18*uReedWind;
        transformed.z += cos(uReedTime*1.1+reedPhase)*position.y*.044*uReedWind;`);
  };
  // 依照图书馆实拍中细窄的浅色石岸，按已有水域折线铺设低矮护坡碎石。
  // 石面半埋进坡脚，不向水面扩张步行区域。
  const edge=lakeEdge(water,terrain);
  const toes=edge.stones;
  const clusters=new Map();
  const colors=['#56663d','#657749','#788154','#898152'];
  let state=49;
  const random=()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296;};
  for (const {outer} of water) {
    if (outer?.length < 3 || !outer) continue;
    for (let i=0;i<outer.length;i++) {
      const [x,z]=outer[i], [x2,z2]=outer[(i+1)%outer.length];
      const length=Math.hypot(x2-x,z2-z);
      if(length < .1) continue;
      const nx=(z-z2)/length,nz=(x2-x)/length;
      for (let d=1;d<length;d+=low?4.1:2.8) {
        const t=d/length, x0=THREE.MathUtils.lerp(x,x2,t), z0=THREE.MathUtils.lerp(z,z2,t);
        if (!hubs.some(([a,b,r])=>(x0-a)**2+(z0-b)**2<r*r) || random()<.21) continue;
        // Keep the existing Runxi bridge and the main gate causeway clear.
        if ((x0>333&&x0<402&&Math.abs(z0+1218)<9)||(x0>164&&x0<218&&z0<-99&&z0>-221)) continue;
        const sign=terrain.getHeight(x0+nx*1.7,z0+nz*1.7)>terrain.getHeight(x0-nx*1.7,z0-nz*1.7)?1:-1;
        const setback=sign*(.67+random()*1.23);
        const a=x0+nx*setback,b=z0+nz*setback,y=terrain.getHeight(a,b);
        if(y<-.29||y>2.6||terrain.getWalkHeight(a,b)>y+.07||
          Number.isFinite(terrain.street.height(a,b,-Infinity)))continue;
        const key=Math.floor(a/52)+','+Math.floor(b/52);
        if(!clusters.has(key))clusters.set(key,[]);
        // 桥两端避让道路，绿岸植物以小簇分布，稀疏段保留透水视线。
        if(!low&&y<1.05&&Math.sin(a*.19+b*.13)>.24){
          for(let j=1;j<=3;j++){
            const u=a+nz*(j-2)*.49+nx*sign*(.38+.18*Math.sin(a+j));
            const v=b-nx*(j-2)*.49+nz*sign*(.38+.18*Math.sin(a+j));
            const ground=terrain.getHeight(u,v);
            if(ground<-.18||ground>1.6||terrain.getWalkHeight(u,v)>ground+.02||
               Number.isFinite(terrain.street.height(u,v,-Infinity)))continue;
            clusters.get(key).push({x:u,z:v,y:ground,s:.42+.17*Math.cos(b+j),rot:a+j*2.4,color:colors[(i+j)%4]});
          }
        }
        const band=.5+.5*Math.sin(a*.56+b*.33);
        const height=.46+.39*band+random()*.51;
        clusters.get(key).push({x:a,z:b,y,s:height,rot:random()*6.28,color:colors[Math.floor(band*3.99)]});
        // 低水位侧的短叶与背坡高秆错开，共用原实例批次。
        if(!low&&band>.27){
          const u=a-nx*sign*.32,v=b-nz*sign*.32,h=terrain.getHeight(u,v);
          if(h>-.14&&h<.48&&terrain.getWalkHeight(u,v)<=h+.02&&!Number.isFinite(terrain.street.height(u,v,-Infinity)))
            clusters.get(key).push({x:u,z:v,y:h,s:height*.53,rot:b*.43,color:colors[1]});
        }
      }
    }
  }
  // 与既有岸线共用采样点，按季节改变叶色，保留岸石颜色。
  let currentSeason;
  const patches=[];
  const tintSeason={spring:0xc4ed87,summer:0xffffff,autumn:0xffd17d,winter:0xc2ac93};
  const rockGeo = new THREE.DodecahedronGeometry(.34,low?0:1);
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  for (const points of clusters.values()) {
    const group = new THREE.Group();
    group.userData.noBatch=true;
    group.userData.cullCenter=[points[0].x,points[0].z];
    group.userData.cullDist=low?98:150;
    const leaves=new THREE.InstancedMesh(stem,leafMat,points.length);
    const rockPoints=points.filter((p,i)=>i%3===0||(!low&&p.y<.34&&Math.cos(p.x*.25+p.z*.16)>.2));
    const rocks=new THREE.InstancedMesh(rockGeo,rockMat,rockPoints.length);
    points.forEach(({x,y,z,s,rot,color:tint},i)=>{
      dummy.position.set(x,Math.max(-.20,y),z);
      const wet=1-THREE.MathUtils.smoothstep(y,.12,.9);
      dummy.rotation.set(.08*Math.sin(x),rot,.1*Math.cos(z));
      dummy.scale.set(s*1.35,s*(.8+.46*wet+.17*Math.sin(.43*x+.39*z)),s*1.35);dummy.updateMatrix();
      leaves.setMatrixAt(i,dummy.matrix);leaves.setColorAt(i,color.set(tint));
    });
    rockPoints.forEach(({x,y,z,s,rot},i)=>{
      dummy.position.set(x+.22,terrain.getHeight(x+.22,z-.13)-.06,z-.13);
      dummy.rotation.set(.18+.24*Math.sin(x),rot,.18*Math.cos(z));dummy.scale.set(s*(1.36+.29*Math.cos(x)),s*(.55+.15*Math.sin(z)),s);dummy.updateMatrix();
      rocks.setMatrixAt(i,dummy.matrix);
      rocks.setColorAt(i,color.setScalar((.68+.25*s)*(.6+.4*THREE.MathUtils.smoothstep(y,0,.55))));
    });
    patches.push({leaves,points});
    leaves.receiveShadow=rocks.receiveShadow=true;
    group.add(leaves,rocks);
    root.add(group);
  }
  // 整圈岸石原来在正面广场仍提交 15.8 万面。按岸线分段，近处保持原网格。
  const banks=[],toeCells=new Map();
  const coarse=low?rockGeo:new THREE.DodecahedronGeometry(.34,0);
  for(const p of toes){
    const key=Math.floor(p.x/54)+','+Math.floor(p.z/54);
    if(!toeCells.has(key))toeCells.set(key,[]);
    toeCells.get(key).push(p);
  }
  for(const toes of toeCells.values()){
    const toe=new THREE.InstancedMesh(coarse,rockMat,toes.length);
    toes.forEach(({x,z,y,width,rot},i)=>{
      dummy.position.set(x,y,z);
      dummy.rotation.set(.14*Math.cos(x),rot,.08*Math.sin(z),'YXZ');
      dummy.scale.set(width*2.25,.49+.12*Math.cos(i*8),1.35+.29*Math.sin(x));
      dummy.updateMatrix();
      toe.setMatrixAt(i,dummy.matrix);
      toe.setColorAt(i,color.setScalar(.78+.17*Math.sin(i*1.95)));
    });
    toe.receiveShadow=true;
    toe.userData.cullDist=330;
    toe.computeBoundingSphere();
    toe.computeBoundingBox();
    toe.userData.cullBounds=toe.boundingBox;
    banks.push(toe);
    root.add(toe);
  }
  plantBanks(root,terrain,low,leafMat,rockGeo,rockMat,patches,edge,leafTexture);
  return {root,update(time,weather,eye){
    if(!low&&eye)for(const batch of banks){
      const near=batch.boundingBox.distanceToPoint(eye)<(batch.geometry===rockGeo?52:43);
      batch.geometry=near?rockGeo:coarse;
    }
    wave.value=time;gust.value=breeze(weather,time);
    const wet=weather==='rain'||weather==='after_rain';
    rockMat.color.set(wet?'#887d6d':'#c7b9a1');
    rockMat.roughness=wet?.43:.93;},
    setSeason(season){
      if(currentSeason===season)return;
      currentSeason=season;
      const tint=new THREE.Color(tintSeason[season]??0xffffff);
      for(const {leaves,points,flowers} of patches){
        if(flowers)leaves.count=season==='winter'?0:points.length;
        points.forEach((p,i)=>{
          color.set(p.color);
          if(season==='winter')color.lerp(tint,.46);
          else if(season!=='summer')color.lerp(tint,season==='autumn'?.21+.1*Math.sin(p.x):.13);
          leaves.setColorAt(i,color);
        });
        leaves.instanceColor.needsUpdate=true;
      }
    }
  };
}

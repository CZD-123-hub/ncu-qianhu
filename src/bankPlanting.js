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
        stones.push({x,y:y-.05,z,rot,s});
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
    patches.push({cx,cz,grass,stones,shrubs,litter});
  }
  return patches;
}

// 多向叶簇，从深色根部过渡到较亮的叶尖，一株只用一份几何。
function shrubGeometry(){
  const pos=[],tints=[];
  for(let i=0;i<68;i++){
    const a=i*2.39996,h=(i+.5)/68;
    const s=Math.sin(a),c=Math.cos(a),r=Math.sqrt(1-h*h)*(.6+.09*Math.sin(i*8));
    const x=r*c,z=r*s,y=.12+h*.72;
    const l=[x-.14*s,y,z+.14*c],m=[x+.14*s,y,z-.14*c];
    const tip=[x+c*.16,y+.13,z+s*.16];
    pos.push(x*.58,y*.45,z*.58,...l,...m,...l,...tip,...m);
    for(const shade of [.29,.8,.65,.8,1.17,.65]){
      const v=shade*(.55+.56*h);
      tints.push(v,v,v);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  geo.computeVertexNormals();
  return geo;
}
export function plantBanks(root,terrain,low,leafMat,rockGeo,rockMat,seasonal){
  const bush=shrubGeometry();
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
  const shrubMat=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,vertexColors:true,roughness:.88});
  const fallen=new THREE.OctahedronGeometry(1);
  const litterMat=new THREE.MeshStandardMaterial({color:'#ad8042',roughness:.98});
  const o=new THREE.Object3D(),tint=new THREE.Color();
  for(const {cx,cz,grass,shrubs,stones,litter} of bankSamples(terrain,low)){
    for(const [points,geo,mat,range] of [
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
        if(points===litter){
          const du=(terrain.getHeight(x+.2,z)-terrain.getHeight(x-.2,z))/.4;
          const dv=(terrain.getHeight(x,z+.2)-terrain.getHeight(x,z-.2))/.4;
          o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-du,1,-dv).normalize());
          o.rotateY(rot);
          o.scale.set(s,.012,s*.42);
        }else if(points===grass)o.scale.set(2.3*s,s,2.3*s);
        else if(points===stones)o.scale.set(1.79*s,.61*s,s);
        else o.scale.set(s*1.18,s,s);
        o.updateMatrix();
        mesh.setMatrixAt(i,o.matrix);
        mesh.setColorAt(i,color?tint.set(color):tint.setScalar(.51+.36*Math.abs(Math.cos(rot))));
      });
      if(points===grass||points===shrubs)seasonal.push({leaves:mesh,points});
      mesh.computeBoundingSphere();
      root.add(mesh);
    }
  }
}

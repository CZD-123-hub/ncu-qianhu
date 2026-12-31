import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {courts} from './teachingPlan.js';

// 水平坐标按教学楼原点，草面为零。铺地和地面查询共用同一套矩形。
export function teachingFinishes(textures){
  function metric(source,repeat=32,ns=.48){
    if(!source||!source.map)return null;
    const map=source.map.clone();
    const normalMap=source.normalMap?source.normalMap.clone():null;
    const roughnessMap=source.roughnessMap?source.roughnessMap.clone():null;
    for(const tex of [map,normalMap,roughnessMap]){
      if(!tex)continue;
      tex.repeat.set(repeat,repeat);
      tex.wrapS=tex.wrapT=T.RepeatWrapping;
      tex.needsUpdate=true;
    }
    return {map,normalMap,roughnessMap,normalScale:new T.Vector2(ns,ns)};
  }
  const stone=metric(textures.archStone||textures.v31?.gateLimestone,1,.42);
  const concrete=metric(textures.v31?.castConcrete,1,.36);
  const clay=metric(textures.v31?.terracottaTile||textures.v31?.stadiumBrick,1.25,.55);
  const granite=metric(textures.graniteWall||textures.v31?.plazaGranite,1,.5);
  const zinc=metric(textures.v31?.gymZincRib,1.5,.38);
  return {
    Masonry:metric(textures.v31?.stadiumBrick,32,.52),
    CastStone:metric(textures.v31?.castConcrete,32,.42),
    Porcelain:stone,
    Ivory:concrete,
    Clay:clay,
    Granite:granite,
    Slate:concrete,
    Ash:concrete,
    Zinc:zinc,
  };
}

export function teachingCourt(root,terrain,textures,leafTexture){
  const tile=textures.pbr.granite_paving;
  const paving=new T.MeshStandardMaterial({map:tile.map,normalMap:tile.normalMap,
    normalScale:new T.Vector2(.52,.52),roughness:.82,vertexColors:true});
  const green=new T.MeshStandardMaterial({roughness:.95,map:leafTexture,alphaTest:.37,side:T.DoubleSide,envMapIntensity:.3,
    color:new T.Color(1.45,2.4,1.35),emissive:0x172309});
  const sprays=mergeGeometries([0,1,2].map(i=>new T.PlaneGeometry(1,1)
    .rotateX(-.25-i*.36).rotateY(i*2.09)));
  for(const p of courts){
    const group=new T.Group(),h=terrain.getHeight(p.x,p.z);
    group.name='court-'+p.id;
    group.position.set(p.x,h,p.z);
    group.userData.cullDist=185;
    group.userData.cullCenter=[p.x,p.z];
    root.add(group);
    let seed=p.style+434;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const parts=[];
    function stone(x,z,w,d,y,tint){
      const geo=new T.PlaneGeometry(w,d).rotateX(-Math.PI/2).translate(x,y,z);
      const {position,uv}=geo.attributes;
      const col=new T.Color(tint).multiplyScalar(.89+.19*rand());
      const rgb=[];
      for(let i=0;i<4;i++){
        uv.setXY(i,position.getX(i)/3,position.getZ(i)/3);
        col.toArray(rgb,i*3);
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      parts.push(geo);
    }
    function path(x,z,w,d){
      const y=.038;
      stone(x,z,w,d,y-.012,'#615d55');
      const nx=Math.ceil(w/1.45),nz=Math.ceil(d/.94);
      for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
        const edge=i===0||j===0||i===nx-1||j===nz-1;
        stone(x-w/2+(i+.5)*w/nx,z-d/2+(j+.5)*d/nz,w/nx-.016,d/nz-.014,y,edge?'#999893':'#d2c9b9');
      }
      terrain.addFlatDeck(p.x+x,p.z+z,w/2,d/2,h+y);
    }
    path(0,10.6,p.width+3,3.2);
    path(0,17.4,6,10.4);
    path(0,24.5,p.width+3,3.8);
    const pavingMesh=new T.Mesh(mergeGeometries(parts),paving);
    pavingMesh.receiveShadow=true;
    group.add(pavingMesh);
    for(const g of parts)g.dispose();
    // 沿步道外缘散布草簇，一次提交。避免把整个草坪铺成高开销的透明层。
    const blades=[],tints=[];
    function blade(x,z,height,orientation){
      const dx=.016*Math.cos(orientation),dz=.016*Math.sin(orientation);
      const lean=.22*height;
      blades.push(x-dx,-.01,z-dz,x+dx,-.01,z+dz,x+lean*Math.sin(orientation),height,z-lean*Math.cos(orientation));
      const v=.62+.62*rand();
      tints.push(.048,.065,.014,.065,.092,.016,.28*v,.37*v,.076*v);
    }
    for(const side of [-1,1])for(let i=0;i<560;i++){
      const edge=i<210;
      const x=side*(edge?3.09+.68*rand()**3:3.75+rand()*(p.width/2-4));
      const z=edge?13.7+rand()*8.45:14.6+7.83*rand();
      const height=(.046+rand()**2*.128)*(.74+.32*Math.sin(x*2.8+z*.8));
      for(let j=0;j<6;j++)blade(x+side*rand()*.083,z+rand()*.1,height*(.55+rand()*.76),rand()*6.28);
    }
    const fringeGeo=new T.BufferGeometry();
    fringeGeo.setAttribute('position',new T.Float32BufferAttribute(blades,3));
    fringeGeo.setAttribute('color',new T.Float32BufferAttribute(tints,3));
    const fringe=new T.Mesh(fringeGeo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
    fringe.userData.cullCenter=[p.x,p.z+18];fringe.userData.cullDist=45;
    group.add(fringe);
    const shrubs=[];
    for(const s of [-1,1])for(let k=0;k<p.width/2-6;k++){
      const x=s*(4.6+k);
      for(let j=0;j<8;j++){
        const z=12.94+.55*rand(),r=.66+.39*rand(),y=.21+.16*rand()+.06*Math.sin(k);
        const c=new T.Color().setHSL(.19+.08*rand(),.32+.29*rand(),.68+.24*rand(),T.SRGBColorSpace);
        shrubs.push([x+rand()-.5,y,z,r,c]);
      }
    }
    // 低矮绿篱为可穿过的枝叶，无硬质花池或新增障碍。
    const mesh=new T.InstancedMesh(sprays,green,shrubs.length);
    const obj=new T.Object3D();
    shrubs.forEach(([x,y,z,r,c],i)=>{
      obj.position.set(x,y,z);obj.scale.set(1.4*r,r,r);obj.rotation.set(rand()*.34,rand()*6,rand()*.45-.22);
      obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,c);
    });
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
    // 靠墙、篱下和挑檐处的环境遮蔽。阴天仍能读出墙根与草地的接缝。
    const ao=new T.PlaneGeometry(p.width,7,48,14).rotateX(-Math.PI/2).translate(0,.046,12.5);
    const pos=ao.attributes.position,colors=[];
    for(let i=0;i<pos.count;i++){
      const x=Math.abs(pos.getX(i)),z=pos.getZ(i)-9;
      const shade=.54*Math.exp(-2*z)+.66*Math.exp(-((z-4.2)**2))*T.MathUtils.smoothstep(x,3,5)
        +.26*Math.exp(-.5*z)*(1-T.MathUtils.smoothstep(x,3,7));
      colors.push(.03,.025,.014,shade);
    }
    ao.setAttribute('color',new T.Float32BufferAttribute(colors,4));
    const contact=new T.Mesh(ao,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));
    group.add(contact);
  }
}

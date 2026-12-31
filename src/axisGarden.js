import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getSoftContactAoTexture } from './photoRealShader.js';
import { onWalk, walks } from './campusAxis.js';

// 树根从树干内起笔，末端沉到种植面以下。弧度和伸展长度按方位错开。
export function exposedRoot(angle){
  const geo=new THREE.CylinderGeometry(.118,.022,1,6,4,true);
  const {position,uv}=geo.attributes;
  const length=.52+.115*Math.sin(angle*4.2);
  for(let i=0;i<position.count;i++){
    const t=1-uv.getY(i);
    const bend=.064*Math.sin(Math.PI*t)*Math.cos(angle*2);
    position.setXYZ(i,position.getX(i)+bend,
      .182*(1-t)**2-.058*t+position.getZ(i)*.82,.103+t*length);
  }
  // 沿 -Y 的原轴变为 +Z，局部 +Z 对应 +Y。
  geo.computeVertexNormals();
  return geo;
}

// 以一张带顶点色的起伏网格衔接红褐地被与绿色内圈，避免平板直角悬边。
export function bedSurface(w,d,innerWidth,lime,low,phase){
  const geo=new THREE.PlaneGeometry(w-.34,d-.34,low?20:32,low?10:16);
  geo.rotateX(-Math.PI/2);
  const {position,uv}=geo.attributes,values=[];
  const outer=new THREE.Color('#bb403e'),inner=new THREE.Color(lime?'#9fb94a':'#629047');
  const tint=new THREE.Color();
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i);
    const patch=Math.sin(phase+x*4.8+z)*Math.cos(z*6.2-x);
    const edge=Math.min(innerWidth*.5-Math.abs(x),d*.5-.77-Math.abs(z));
    const mix=THREE.MathUtils.smoothstep(edge+.17*patch,-.29,.29);
    const rim=Math.min((w-.34)/2-Math.abs(x),(d-.34)/2-Math.abs(z));
    const lift=THREE.MathUtils.smoothstep(rim,0,.35);
    position.setY(i,lift*(.097+.039*patch+.042*mix));
    uv.setXY(i,x/1.45,z/1.45);
    tint.copy(outer).lerp(inner,mix).multiplyScalar(.91+.19*patch+.12*lift);
    values.push(tint.r,tint.g,tint.b);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(values,3));
  geo.computeVertexNormals();
  // 用同一个材质封住花坛四边，去掉原先与植被表层重叠的盒顶。
  const sides=new THREE.BoxGeometry(w-.34,.096,d-.34).translate(0,-.048,0);
  const keep=[];
  for(let i=0;i<sides.index.count;i++){
    const v=sides.index.getX(i);
    if(sides.attributes.normal.getY(v)===0)keep.push(v);
  }
  sides.setIndex(keep);
  const sideTint=new Float32Array(sides.attributes.position.count*3);
  for(let i=0;i<sideTint.length;i+=3)outer.toArray(sideTint,i);
  sides.setAttribute('color',new THREE.BufferAttribute(sideTint,3));
  const result=mergeGeometries([geo,sides]);
  geo.dispose();
  sides.dispose();
  return result;
}

// Coordinates are relative to the plaza group. Planting is confined to soil inside raised beds and existing lawns.
export function buildAxisGarden(group, origin, plantingBeds, lawns, terrain, low, verges = true) {
  let state = 43837;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const compose = (geometries) => {
    const pieces = geometries.map(geo => geo.index ? geo.toNonIndexed() : geo.clone());
    const result = mergeGeometries(pieces);
    pieces.forEach(geo => geo.dispose());
    geometries.forEach(geo => geo.dispose());
    return result;
  };
  function foliageBlade(width,length,rise) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute([
      0,0,0, -width,.014,length*.51, 0,rise,length*.53,
      width,.015,length*.48, 0,.027,length,
    ],3));
    geo.setIndex([0,1,2, 0,2,3, 1,4,2, 2,4,3]);
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([.5,0,0,.51,.5,.53,1,.48,.5,1],2));
    geo.computeVertexNormals();
    return geo;
  }
  const plant = compose([
    new THREE.CylinderGeometry(.008, .014, .22, 5).translate(0, .11, 0),
    ...[0, 2.1, 4.2].map(a => foliageBlade(.032,.11,.039).rotateX(-.38).translate(0,.11,.018).rotateY(a)),
  ]);
  // 外层叶片舒展，内层短叶上举。叶脉两侧错高，避免整株连成平面星形。
  const rosette=compose(Array.from({length:9},(_,i)=>{
    const layer=i%3, length=.178-layer*.028+.016*Math.sin(i*7);
    const width=.042-.004*layer+.005*Math.cos(i*3);
    const leaf=foliageBlade(width,length,.037);
    if(!low){
      leaf.setAttribute('position',new THREE.Float32BufferAttribute([
        0,0,0,
        -width*.69,.016,length*.32, 0,.028,length*.32, width*.66,.013,length*.32,
        -width,.026,length*.64, .004,.043,length*.64, width*.93,.021,length*.64,
        .011,.012,length
      ],3));
      leaf.setAttribute('uv',new THREE.Float32BufferAttribute([
        .5,0,0,.32,.5,.32,1,.32,0,.64,.5,.64,1,.64,.5,1
      ],2));
      leaf.setIndex([0,1,2,0,2,3,1,4,2,2,4,5,2,5,3,3,5,6,4,7,5,5,7,6]);
      leaf.deleteAttribute('normal');
      leaf.computeVertexNormals();
    }
    return leaf.rotateX(-.19-layer*.29-.1*Math.cos(i)).translate(0,.012,.005).rotateY(i*2.4);
  }));
  const petals = compose(Array.from({length: 5}, (_, i) => foliageBlade(.034,.082,.022)
    .translate(0,.233,.008).rotateY(i * Math.PI * .4)));
  const centres = new THREE.SphereGeometry(.025, 7, 4).scale(1, .63, 1).translate(0, .242, 0);
  const grass = new THREE.BufferGeometry();
  const blades = [];
  // 草叶高低错落，近景在叶腰向外弯折。低档仍为每丛四个三角形。
  for (const [i,a] of [0, 2.09, 4.18, 1.04].entries()) {
    const s = Math.sin(a), c = Math.cos(a), h=[.116,.169,.095,.143][i];
    const point=(r,y,w)=>[s*r+c*w,y*h,c*r-s*w];
    const l=point(.021,0,-.014),r=point(.021,0,.014),tip=point(.082+i*.008,1,.017-i*.009);
    if(low)blades.push(...l,...r,...tip);
    else{
      const mid=point(.039,.65,-.008),b=point(.039,.65,.008);
      blades.push(...l,...r,...mid,...mid,...r,...b,...mid,...b,...tip);
    }
  }
  grass.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3));
  grass.computeVertexNormals();
  // 顶点色与每株的实例色相乘，保留根部遮蔽和嫩叶的黄绿色。
  for(const geo of [plant,rosette,grass]){
    const pos=geo.attributes.position,values=[];
    geo.computeBoundingBox();
    const {min,max}=geo.boundingBox;
    for(let i=0;i<pos.count;i++){
      const t=(pos.getY(i)-min.y)/(max.y-min.y);
      values.push(.44+.93*t,.53+.73*t,.43+.53*t);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(values,3));
  }

  const ground = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const leafLitter = new THREE.CircleGeometry(.055, 5).rotateX(-Math.PI / 2);
  const green = new THREE.MeshStandardMaterial({vertexColors:true, color: '#ffffff', roughness: .94, side: THREE.DoubleSide});
  const blossom = new THREE.MeshStandardMaterial({color: '#fffaf4', roughness: .76, side: THREE.DoubleSide});
  const stamen = new THREE.MeshStandardMaterial({color: '#dfad42', roughness: .9});
  const litterMat = new THREE.MeshStandardMaterial({color: '#e8c9a8', roughness: 1});
  const patchMat = new THREE.MeshBasicMaterial({
    map: getSoftContactAoTexture(), color: '#473523', transparent: true, opacity: .46, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2,
  });
  const palette = ['#ca526d', '#eda5a9', '#fff1c9', '#b67ea7', '#de6c49'];
  const greens = ['#35582f', '#55733f', '#496735', '#657d45'];
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  function emit(parent, geometry, material, items, offset = 0) {
    if (!items.length) return;
    const instances = new THREE.InstancedMesh(geometry, material, items.length);
    items.forEach((item, i) => {
      const {x,z,y,s = 1,rot = 0,color, width = s, length = s} = item;
      dummy.position.set(x - origin.x, y + offset, z - origin.z);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.set(width,s,length);
      dummy.updateMatrix();
      instances.setMatrixAt(i, dummy.matrix);
      if (color) instances.setColorAt(i, tint.set(color));
    });
    instances.receiveShadow = true;
    instances.computeBoundingSphere();
    parent.add(instances);
  }
  const zones = new Map();
  const zone = (x,z) => {
    const cx = Math.floor(x / 42) * 42 + 21, cz = Math.floor(z / 42) * 42 + 21;
    const key = cx + ',' + cz;
    if (!zones.has(key)) zones.set(key, {cx, cz, flowers: [], stems: [], lichen: [], leaves: [], tufts: [], rosettes: []});
    return zones.get(key);
  };

  for (const {x,z,w,d,y:base,angle,tree,innerWidth=0,tone = 0} of plantingBeds) {
    const y=base+(innerWidth?.088:0);
    const c = Math.cos(angle), sine = Math.sin(angle);
    const flowerCount = Math.round((low ? 78 : 124) * Math.min(1,w*d/40));
    const area = zone(x,z);
    for (let i = 0; i < flowerCount; i++) {
      const cluster = i % 5;
      const localX = ((cluster + .5) / 5 - .5) * (w - .55) + (random() - .5) * (w - .8) / 5;
      const line = Math.floor(i / 5) % 2 ? 1 : -1;
      const localZ = line * (d * .32 - random() * .26) + (random() - .5) * d * .31;
      if (Math.hypot(localX,localZ) < (tree ? .95 : .62)) continue;
      const point = {x: x + localX*c + localZ*sine, z: z - localX*sine + localZ*c, y,
        s: .78 + random() * .75, rot: random() * Math.PI * 2};
      area.flowers.push({...point, color: palette[(cluster + Math.floor(x / 18) + tone + 500) % palette.length]});
      area.stems.push({...point, color: greens[i % greens.length]});
      const clearance=Math.min(w*.5-Math.abs(localX),d*.5-Math.abs(localZ));
      const s=Math.min(1.6+random()*1.25,Math.max(0,clearance-.11)/.21);
      if(s<.4)continue;
      area.rosettes.push({...point,width:s,length:s,s:s*.52,rot:point.rot + .51,color:greens[(i+1) % greens.length]});
    }
    if (tree) area.lichen.push({x,z,y: y+.008,width: 2.3,length: 2.05});
    // 以花坛自身坐标生成疏密相间的小簇地被，独立序列不移动已有花和树。
    const density=Math.min(1,w*d/65);
    const groups=Math.round(density*(low?46:52));
    for(let i=0;i<groups;i++){
      const u=(.5+i*.61803399)%1, v=(.5+i*.75487767)%1;
      const x0=(u-.5)*(w-.7),z0=(v-.5)*(d-.7);
      for(let j=0;j<3;j++){
        const a=i*2.4+j*2.09;
        const dx=x0+.13*Math.sin(a),dz=z0+.14*Math.cos(a);
        if(Math.abs(dx)>w/2-.32||Math.abs(dz)>d/2-.32||Math.hypot(dx,dz)<.76)continue;
        const inner=Math.abs(dx)<innerWidth/2 && Math.abs(dz)<d/2-.77;
        area.tufts.push({x:x+dx*c+dz*sine,z:z-dx*sine+dz*c,y:y+(innerWidth ? .004 : 0),
          s:.85+.24*Math.sin(i*1.7+j),width:1.65,length:1.41,rot:a+angle,
          color:innerWidth&&!inner?(i%2?'#9c5140':'#813e34'):greens[(i+j)%4]});
      }
    }
    for (let i = 0; i < (low ? 45 : 72); i++) {
      const lx = (random() - .5) * (w - .76);
      const lz = (random() - .5) * (d - .73);
      if (Math.hypot(lx,lz) < .68 || Math.sin(lx * 2.6)*Math.cos(lz*3.7) < -.42) continue;
      const clearance=Math.min(w*.5-Math.abs(lx),d*.5-Math.abs(lz));
      const width=Math.min(1.2+random()*1.4,(clearance-.11)/.21);
      area.rosettes.push({x:x+lx*c+lz*sine,z:z-lx*sine+lz*c,y,width,length:width,
        s:width*.56,rot:random()*6.28,color:greens[i%greens.length]});
    }
    for (let i = 0; i < (tree ? 12 : 5); i++) {
      const a = random() * Math.PI * 2, distance = .4 + random() * .8;
      area.leaves.push({x:x+Math.sin(a)*distance,z:z+Math.cos(a)*distance,y:y+.012,
        s: .68 + random(), rot: a, color: i % 2 ? '#aa743e' : '#867546'});
    }
  }

  for (const {x,z,w,d,y} of lawns) {
    const area = zone(x,z);
    const count = low ? 115 : 215;
    for (let i = 0; i < count; i++) {
      const dx = (random() - .5) * (w - .42), dz = (random() - .5) * (d - .42);
      const wx = x + dx, wz = z + dz;
      const edge = Math.min(w / 2 - Math.abs(dx), d / 2 - Math.abs(dz));
      const u=Math.abs(wx-origin.x),v=Math.abs(wz-origin.z);
      const radius=Math.max(u-10.4,v-14.4);
      const ring=Math.abs(radius-.84)<.41||Math.abs(radius-1.71)<.32||Math.abs(radius-2.65)<.27;
      const nearStone=ring||(w<d?[17,21,25].some(n=>Math.abs(u-n)<.27):[19,22,25].some(n=>Math.abs(v-n)<.27));
      if (nearStone || onWalk(wx,wz,.09) || Math.sin(wx*.83)*Math.cos(wz*.62) < -.42) continue;
      area.tufts.push({x:wx,z:wz,y,s:(.38 + random() * .75)*Math.min(1, .45+edge*.38),
        rot:random()*Math.PI*2,color:greens[i % greens.length]});
    }
  }
  for (const walk of verges ? walks.filter(w => w.kind === 'red') : []) {
    const sine = Math.sin(walk.angle), cosine = Math.cos(walk.angle);
    for (let metre = 1; metre < walk.length - 1; metre += low ? .66 : .38) {
      const offset = walk.width * .5 + .15 + random() * 1.42;
      const x = walk.x1 + metre*sine + offset*cosine;
      const z = walk.z1 + metre*cosine - offset*sine;
      if (onWalk(x,z,.12) || random() < .22) continue;
      const area=zone(x,z),y=terrain.getWalkHeight(x,z)-group.position.y+.008;
      const damp=.5+.5*Math.sin(.43*x+.2*z)*Math.cos(.53*z);
      if(!low&&damp>.66){
        area.lichen.push({x,z,y,width:.53+damp,length:.36,rot:walk.angle});
        for(let k=0;k<3;k++){
          const lx=x+.11*Math.sin(metre+k*4),lz=z+.09*Math.cos(k+metre);
          area.leaves.push({x:lx,z:lz,y:terrain.getWalkHeight(lx,lz)-group.position.y+.014,
            width:.53,length:1.16,rot:k*2+metre,color:k?'#9b693a':'#b49650'});
        }
      }
      area.tufts.push({x,z,y,
        s:.42 + random()*.6,rot:random()*6.28,color:greens[Math.floor(random()*greens.length)]});
    }
  }
  for (const {cx,cz,flowers,stems,lichen,leaves,tufts,rosettes} of zones.values()) {
    const patch = new THREE.Group();
    patch.name = verges ? 'axis-garden-detail' : 'campus-garden-detail';
    patch.userData.noBatch = true;
    patch.userData.cullCenter = [cx,cz];
    patch.userData.cullDist = low ? 47 : 84;
    emit(patch, rosette, green, rosettes);
    emit(patch, plant, green, stems);
    emit(patch, petals, blossom, flowers);
    // Matching scale/rotation keeps the yellow centres within the petal ring.
    emit(patch, centres, stamen, flowers.map(({color, ...flower}) => flower));
    emit(patch, grass, green, tufts);
    emit(patch, ground, patchMat, lichen);
    emit(patch, leafLitter, litterMat, leaves);
    group.add(patch);
  }
}

// 00:24、05:02 池畔低篱。截面收圆，黄绿镶边和红叶斑块共用一个顶点色网格。
export function plazaHedge(width,length,height,red,low,seed){
  const g=new THREE.BoxGeometry(width,height,length,low?8:16,2,Math.ceil(length*(low?1.5:3)));
  const {position:p,uv}=g.attributes,colors=[];
  const border=new THREE.Color('#bade45'),core=new THREE.Color(red?'#b43249':'#52822d');
  const c=new THREE.Color(),tips=new THREE.Color(red?'#dc7275':'#93ac39');
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),t=p.getY(i)/height+.5;
    const edge=Math.min(width*.5-Math.abs(x),length*.5-Math.abs(z));
    const noise=Math.sin(x*7+seed+z*5)*Math.cos(z*3.2-x);
    const rim=THREE.MathUtils.smoothstep(edge,.01,.32);
    const patch=Math.sin(z*1.13+seed)+.56*Math.sin(x*3+z);
    const mix=THREE.MathUtils.smoothstep(edge+.09*noise+.13*patch,.12,.46);
    p.setXYZ(i,x*(1-.026*t*t),height*t+(.046*noise+.08*rim-.057)*t*t,z*(1-.058*t*t/length));
    // 00:24 红叶群块边缘露出黄绿底层，内侧新梢随枝团起伏。
    const wave=Math.sin(z*.78+seed)*.63;
    const shoot=THREE.MathUtils.smoothstep(patch+.34*noise,.24,1.38);
    const inset=red?.68*THREE.MathUtils.smoothstep(Math.abs(x-wave),.58,1.76)*shoot:0;
    c.copy(border).lerp(core,mix*(1-inset)).lerp(tips,.36*shoot*rim)
      .multiplyScalar((.38+.76*t)*(.98+.12*noise+.09*patch));
    colors.push(c.r,c.g,c.b);
    uv.setXY(i,(x+.5*width)*.78,(z+.5*length+t*.17)*.78);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}

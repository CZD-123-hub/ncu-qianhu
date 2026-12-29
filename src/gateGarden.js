import * as THREE from 'three';

// 折叠的羽叶沿着叶轴弯曲。叶根在 UV 底端，叶尖下垂，避免从地面仰视只剩一条线。
export function palmFactory(bark, frond, low) {
  const blade = new THREE.PlaneGeometry(1, 1, 2, low?7:10);
  const p = blade.attributes.position, shades=[];
  frond.vertexColors=true;
  for (let i=0; i<p.count; i++) {
    const x = p.getX(i), t = p.getY(i)+.5;
    // 叶心背光偏深，叶尖日晒泛黄，两侧羽片弯折略有差异。
    const sun=.65+.4*t+.09*Math.sin(t*9+x*3);
    shades.push(sun+.16*t*t,sun,sun*(1-.24*t));
    p.setXYZ(i, x*2.14*( .38+.69*Math.sin(Math.PI*Math.pow(t,.82)))+.14*t*t, 5.78*t-6.64*t*t-Math.abs(x)*.78*Math.sin(Math.PI*t)+x*.29*Math.sin(5*t), 4.35*t);
  }
  blade.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));
  blade.computeVertexNormals();
  const trunkGeo = new THREE.CylinderGeometry(.245,.36,6.2,14,12);
  const tp=trunkGeo.attributes.position;
  for(let i=0;i<tp.count;i++){
    const t=(tp.getY(i)+3.1)/6.2, k=1+.23*Math.exp(-t*12)+.036*Math.cos(t*31);
    tp.setXYZ(i,tp.getX(i)*k,tp.getY(i),tp.getZ(i)*k);
  }
  trunkGeo.computeVertexNormals();
  const uv = trunkGeo.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setY(i,uv.getY(i)*3);
  const collar = new THREE.CylinderGeometry(.31,.24,.29,10);
  const tiers = low ? [8,8,7,5] : [12,13,11,8];
  let serial=0;
  return () => {
    // 航拍入口两列棕榈冠幅和倾角不同，主干与原有树池同轴。
    const seed=++serial*2.39996;
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeo,bark);
    trunk.position.y=3.1;
    trunk.castShadow=trunk.receiveShadow=true;
    tree.add(trunk);
    for(let j=0;j<9;j++){
      const ring=new THREE.Mesh(collar,bark);
      ring.position.y=4.52+j*.205;
      ring.rotation.set(.05*Math.cos(j),j,.06*Math.sin(j));
      ring.scale.setScalar(1+j*.045);
      tree.add(ring);
    }
    tiers.forEach((count,layer)=>{
      for(let i=0;i<count;i++){
        const leaf=new THREE.Mesh(blade,frond);
        const angle=2*Math.PI*i/count+layer*2.4+seed+.11*Math.sin(i*34+seed);
        leaf.position.y=5.96+.18*layer+.058*Math.cos(seed+3*i);
        leaf.position.x=.09*Math.sin(seed+angle);
        leaf.position.z=.08*Math.cos(seed+angle);
        leaf.rotation.set(.59-.37*layer+.18*Math.sin(7*i+layer+seed),angle,.2*Math.cos(i*4),'YXZ');
        leaf.scale.setScalar([.76,1.02,.97,.77][layer]+.1*Math.cos(9*i+seed)+.055*Math.sin(seed));
        // 低档保留中层投影，减少上下层重叠的透明裁剪。
        leaf.castShadow=!low||layer===1||layer===2;
        leaf.receiveShadow=true;
        tree.add(leaf);
      }
    });
    return tree;
  };
}

// 树池内的小叶丛与杯状花冠分别实例化。固定种子使双端的种植位置可复查。
export function plantBeds(group, radius, low, foliage) {
  let seed=103;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const leaves=[], petals=[];
  function plant(x,y,z,bloom){
    const size=.72+random()*.62;
    if(low&&!bloom&&random()<.45)return;
    leaves.push([x,y,z,size,random()*6.28,new THREE.Color().setHSL(.207+random()*.045,.61,.288+random()*.132).convertSRGBToLinear()]);
    if(bloom) petals.push([x,y+.136*size,z,size,random()*6.28,new THREE.Color(bloom).multiplyScalar(.72+random()*.46)]);
  }
  for(const side of [-1,1]){
    for(let i=0;i<209;i++)for(let j=0;j<17;j++){
      const z=-radius-21.93-(i+random())*.182;
      const x=side*(9.36+(j+random())*.193);
      const flower=(j<2||j>14)&&random()>.59;
      plant(x,1.015+random()*.06,z,flower?(Math.sin(z*.87+side)>.45?'#efa737':'#c33743'):null);
      if(j===0||j===16)for(let n=0;n<3;n++)
        plant(side*(10.98+Math.sign(j-1)*1.66),.54+.16*n+random()*.07,z,null);
    }
  }
  for(let i=0;i<43;i++)for(let j=0;j<21;j++){
    plant((i+random()-21.5)*.2,.575+random()*.05,-radius-13.3+(j+random())*.2,
      Math.abs(j-10)<4?'#d92e43':'#ffd552');
  }
  // 00:18 中央带为修剪过的绿色图案，两侧棕榈花带仍保留。
  // 依照 00:18 岛头与中段的留白分开放样。每条曲线用切线的垂线控制剪口宽度。
  const hedgeMat=foliage.clone();
  hedgeMat.vertexColors=true;
  hedgeMat.color.set('#89aa53');
  hedgeMat.roughness=.97;
  hedgeMat.emissive.set('#17260d');
  const tufts=[];
  // 00:19 顶部平剪，短枝伸出剪口，侧面按高度逐渐变暗。
  const shoot=(x,y,z,tone)=>tufts.push([x,y,z,.48+.59*random(),random()*6.28,
    new THREE.Color().setHSL(.208+random()*.052,.39+.28*random(),tone*(.79+.31*random()+.065*Math.sin(z*1.62))).multiplyScalar(.56)]);
  const ribbons=[
    [[-1,-138.8],[-2.55,-136.4],[-2,-134],[1,-132.6],[2.5,-130],[1.4,-127.5]],
    [[1.3,-137.6],[2.6,-136.6],[2.3,-134.6]],
    [[-.6,-130.5],[-2.65,-127],[-2,-124],[-.3,-122.2],[2.5,-120.1],[2.7,-117.6]],
    [[.35,-126.5],[2.35,-125.4],[2.36,-123]],
    [[-2.6,-120.4],[-2.75,-117.1],[-1,-115.1],[1,-113.9],[1.9,-111.7],[1.2,-109.3]],
    [[-2.5,-114],[-2.8,-112.6],[-2.47,-111.5]]
  ];
  const footprint=[];
  for(const points of ribbons){
    const curve=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,0,z)));
    const n=Math.ceil(curve.getLength()*(low?4:7)),coords=[],indices=[],colors=[],uv=[];
    for(let i=0;i<=n;i++){
      const u=i/n,{x,z}=curve.getPointAt(u),dir=curve.getTangentAt(u);
      const h=1.15+.032*Math.cos(z*1.4)+.021*Math.sin(z*12);
      const w=(points.length>3?1.04:.62)*(.72+.28*Math.sin(Math.PI*u))+.025*Math.sin(42*u);
      if(i%2===0||i===n)footprint.push({x,z,w});
      for(const [dx,y,k] of [[-w,.50,.49],[-w*.94,h-.05,1.02],[0,h,1.16],[w*.94,h-.05,1.02],[w,.50,.49]]){
        coords.push(x+dx*dir.z,y,z-dx*dir.x);
        uv.push(curve.getLength()*u*1.8,(dx+y)*1.8);
        const tone=k*(.98+.087*Math.sin(4*z)+.064*Math.cos(17*z+dx));
        colors.push(tone,tone,tone*.9);
      }
      if(i)for(let j=0;j<4;j++){
        const k=i*5+j;
        indices.push(k-5,k,k-4,k-4,k,k+1);
      }
      const count=low?8:14;
      for(let j=0;j<count;j++){
        const d=w*((j+random())/count*2-1),t=(random()-.5)*.23;
        shoot(x+d*dir.z+t*dir.x,h-.063,z-d*dir.x+t*dir.z,.264);
      }
      for(const s of [-1,1])for(let j=0;j<(low?3:6);j++){
        const r=random(),d=s*w*(.96+.06*random()),t=(random()-.5)*.19;
        shoot(x+d*dir.z+t*dir.x,.54+r*(h-.61),z-d*dir.x+t*dir.z,.13+.12*r);
      }
    }
    for(const k of [0,n*5]){
      const cap=[k,k+1,k+2,k,k+2,k+3,k,k+3,k+4];
      indices.push(...(k?cap.reverse():cap));
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    const clipped=geo.toNonIndexed();clipped.computeVertexNormals();geo.dispose();
    const relief=new THREE.Mesh(clipped,hedgeMat);
    relief.castShadow=relief.receiveShadow=true;
    group.add(relief);
  }
  // 草坪基部的短草集中在边缘，不向石材压边和步行侧道扩散。
  for(let k=0;k<(low?360:1150);k++){
    const z=-139.5+random()*31;
    const fringe=.5+.5*Math.sin(1.41*z+.68*Math.cos(z*.93)+k%2*2);
    const x=(k%2?1:-1)*(4.39-(.43+.81*fringe)*random());
    const tone=.21+.064*Math.sin(z*1.45)+.042*random();
    leaves.push([x,.515,z,.24+random()*.23,random()*6.28,
      new THREE.Color().setHSL(.192+.034*fringe,.49,tone).convertSRGBToLinear(),true]);
  }
  function scatter(items,flower,hedge=false){
    const pos=[],indices=[],colors=[];
    const count=low?3:5;
    for(let i=0;i<count;i++){
      const a=i*2*Math.PI/count,c=Math.cos(a),s=Math.sin(a);
      const r=flower?.064:hedge?.154:.127+.032*Math.cos(i*3.7);
      const h=flower?.05:.105+.055*Math.sin(i*8);
      const w=flower?.042:.039;
      const k=pos.length/3;
      const lift=flower?.99:.73+.19*Math.sin(i*31);
      pos.push(0,0,0,c*r*.58-s*w,h*lift,s*r*.58+c*w,c*r,h,s*r,c*r*.58+s*w,h*lift,s*r*.58-c*w);
      indices.push(k,k+1,k+2,k,k+2,k+3);
      for(const f of [.15,.61,1,.56])colors.push(f,f,f);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,
      roughness:hedge?1:.86,envMapIntensity:hedge?.25:1});
    const mesh=new THREE.InstancedMesh(geo,mat,items.length);
    const obj=new THREE.Object3D();
    items.forEach(([x,y,z,size,angle,color,grass],i)=>{
      obj.position.set(x,y,z);
      if(grass)obj.scale.set(size*.58,size*1.55,size*.57);
      else obj.scale.setScalar(size);
      obj.rotation.set(.24*Math.sin(angle*7),angle,.24*Math.cos(angle*3),'YXZ');
      obj.updateMatrix();
      mesh.setMatrixAt(i,obj.matrix);
      mesh.setColorAt(i,color);
    });
    mesh.receiveShadow=true;
    mesh.userData.noBatch=true;
    mesh.userData.cullDist=hedge?(low?48:85):low?92:115;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  scatter(tufts,false,true);
  scatter(leaves,false);
  scatter(petals,true);
  // 静态草面烘入绿篱根部的接触暗部，沿用实际曲线和剪口宽度。
  return (x,z)=>{
    let distance=1;
    for(const p of footprint){
      if(Math.abs(p.z-z)>2.2)continue;
      distance=Math.min(distance,Math.hypot(x-p.x,z-p.z)-p.w);
    }
    return 1-.36*(1-THREE.MathUtils.smoothstep(distance,-.1,.57));
  };
}

// 草岛十株共用一个几何体。新梢从三角面内部生出，避免缩放后与树冠脱离。
export function clippedCrown(base,low){
  const {position:p,uv,color}=base.attributes;
  const xyz=Array.from(p.array),st=Array.from(uv.array),rgb=Array.from(color.array);
  const a=new THREE.Vector3(),b=a.clone(),c=a.clone(),up=new THREE.Vector3(0,1,0);
  const normals=[];
  for(let i=0;i<p.count;i++){
    a.fromBufferAttribute(p,i).normalize();
    normals.push(a.x,a.y,a.z);
  }
  const vertex=(pt,n,t,u,v)=>{
    xyz.push(pt.x,pt.y,pt.z);
    normals.push(n.x,n.y,n.z);
    rgb.push(t*.91,t,t*.74);
    st.push(u,v);
  };
  for(let i=0;i<p.count;i+=low?6:3){
    const root=a.fromBufferAttribute(p,i).add(b.fromBufferAttribute(p,i+1))
      .add(c.fromBufferAttribute(p,i+2)).multiplyScalar(1/3);
    if(root.y<-.32)continue;
    const n=root.clone().normalize();
    const side=new THREE.Vector3().crossVectors(up,n).normalize().applyAxisAngle(n,i*2.4);
    const along=new THREE.Vector3().crossVectors(n,side);
    const mid=root.clone().addScaledVector(n,.044).addScaledVector(along,.026);
    const left=mid.clone().addScaledVector(side,-.031),right=mid.clone().addScaledVector(side,.031);
    const tip=root.clone().addScaledVector(n,.064+.021*Math.cos(i)).addScaledVector(along,.083);
    const t=.97+.24*Math.sin(i*1.64)+.13*n.y;
    vertex(root,n,.58,0,0);vertex(right,n,t,.18,0);vertex(tip,n,t*1.14,.18,.24);
    vertex(root,n,.58,0,0);vertex(tip,n,t*1.14,.18,.24);vertex(left,n,t,0,.24);
  }
  const geo=new THREE.BufferGeometry();
  for(const [key,data,size] of [['position',xyz,3],['normal',normals,3],['color',rgb,3],['uv',st,2]])
    geo.setAttribute(key,new THREE.Float32BufferAttribute(data,size));
  return geo;
}

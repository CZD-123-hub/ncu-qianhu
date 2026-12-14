import * as THREE from 'three';

const {clamp,smoothstep}=THREE.MathUtils;
const vec=()=>new THREE.Vector3();
const q=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0);
const dir=vec(), axis=vec(), pole=vec(), bend=vec(), delta=vec();
const probes=new WeakMap();

// 左右或前后探针跨过台阶时，中点不在两端连线上，保持鞋面水平。
export function soleGradient(a,b,mid,span){
  if(span<.06 || Math.abs(b-a)>.36*span || Math.abs((a+b)*.5-mid)>.009)return 0;
  return clamp((b-a)/span,-.32,.32);
}

// 两款 GLB 的几何经过量化，按各自包围盒分区，只缓存顶点编号，不缓存变形结果。
function soleIndices(geometry){
  if(probes.has(geometry))return probes.get(geometry);
  geometry.computeBoundingBox();
  const {min,max}=geometry.boundingBox, a=geometry.attributes.position;
  const bins=[[],[]];
  for(let i=0;i<a.count;i++){
    const row=bins[a.getX(i)>0?0:1];
    const j=Math.min(5,Math.floor(6*(a.getZ(i)-min.z)/(max.z-min.z)));
    if(row[j]==null||a.getY(i)<a.getY(row[j]))row[j]=i;
  }
  // 蹬地时鞋尖接近竖直，静止时最低的顶点无法代表此时的接触点。
  for(const [side,row] of bins.entries()){
    let front=row.at(-1),back=row[0];
    for(let i=0;i<a.count;i++){
      if((a.getX(i)>0?0:1)!==side)continue;
      if(a.getZ(i)>a.getZ(front))front=i;
      if(a.getZ(i)<a.getZ(back))back=i;
    }
    row.unshift(back);
    row.push(front);
  }
  probes.set(geometry,bins);
  return bins;
}

function makeFeet({bones,shoes}){
  return soleIndices(shoes.geometry).map((indices,i)=>{
    const side=i?'r':'l';
    return {hip:bones[side+'UpLeg'],knee:bones[side+'Leg'],ankle:bones[side+'Foot'],
      samples:indices.map(index=>({index,p:vec()})),target:vec(),rotation:new THREE.Quaternion(),
      tilt:new THREE.Quaternion(),origin:vec(),joint:vec()};
  });
}

// 保持原动作的膝盖方向，以当前骨长求解膝关节。世界坐标中的鞋朝向独立于屈膝。
function align(bone,child,to){
  bone.parent.getWorldQuaternion(q).invert();
  dir.copy(to).applyQuaternion(q).normalize();
  axis.copy(child.position).normalize().applyQuaternion(bone.quaternion);
  bone.quaternion.premultiply(q.setFromUnitVectors(axis,dir));
}
function solve(f,model){
  const {hip,knee,ankle,origin,joint,target,a,b}=f;
  hip.getWorldPosition(origin);
  knee.getWorldPosition(joint);
  delta.subVectors(target,origin);
  const d=clamp(delta.length(),Math.abs(a-b)+.001,a+b-.0001);
  delta.normalize();
  const along=(a*a-b*b+d*d)/(2*d);
  pole.subVectors(joint,origin);
  pole.addScaledVector(delta,-pole.dot(delta));
  axis.set(0,0,1).transformDirection(model.matrixWorld);
  axis.addScaledVector(delta,-axis.dot(delta));
  if(pole.lengthSq()<.0004||pole.dot(axis)<0)pole.copy(axis);
  bend.copy(delta).multiplyScalar(along).addScaledVector(pole.normalize(),Math.sqrt(Math.max(0,a*a-along*along)));
  align(hip,knee,bend);
  align(knee,ankle,delta.multiplyScalar(d).sub(bend));
  ankle.parent.getWorldQuaternion(q);
  ankle.quaternion.copy(q.invert()).multiply(f.rotation);
}

// 在混合动作和上身姿势之后执行。只调整渲染骨架，不改变碰撞、导航或镜头。
export function fitFeet(inst,height,dt,weight=1,steps={run:.32,rise:.175,center:0,half:3.2,width:10}){
  const {root,model,shoes,footShadow}=inst;
  if(!shoes||!inst.bones.lFoot||!inst.bones.rFoot)return;
  if(footShadow){
    footShadow.quaternion.identity();
    if(weight<=0&&footShadow.position.y>0)footShadow.position.y=.025;
  }
  if(weight<=0){inst.drop=0;return}
  const feet=inst.feet??=makeFeet(inst);
  root.updateMatrixWorld(true);
  // 图书馆折返梯，利用前后探针识别踏步方向，按空间相位交替锁脚。
  const {x,z}=root.position;
  const {run,rise:step,center:midZ,half,width}=steps;
  const local=z-midZ;
  const inside=Math.abs(x)<width/2&&Math.abs(local)<half+run+.02;
  const rise=inside?height(x,z+run)-height(x,z-run):0;
  const flight=[1,2].some(n=>Math.abs(Math.abs(rise)-n*step)<.003);
  const sign=Math.sign(rise);
  const phase=local*sign/run-.5;
  const facing=Math.cos(root.rotation.y);
  const stair=flight&&inside;
  const stopped=stair&&Math.abs((inst.prevZ??z)-z)<.015*dt;
  inst.prevZ=z;
  inst.settle=stair?THREE.MathUtils.damp(inst.settle??0,stopped?1:0,13,dt):0;
  let lower=0;
  for(const f of feet){
    const {samples,hip,knee,ankle,origin,joint,target,tilt,rotation}=f;
    hip.getWorldPosition(origin);
    knee.getWorldPosition(joint);
    ankle.getWorldPosition(target);
    f.a=origin.distanceTo(joint);
    f.b=joint.distanceTo(target);
    let sole=Infinity;
    for(const s of samples){
      shoes.getVertexPosition(s.index,s.p).applyMatrix4(shoes.matrixWorld);
      sole=Math.min(sole,s.p.y-root.position.y);
    }
    if(stair){
      const parity=f===feet[0]?0:1;
      const anchor=2*Math.floor((phase-parity+.5)/2)+parity;
      const t=clamp(phase-anchor-.5,0,1);
      const a=midZ+sign*(anchor+.5)*run,b=a+sign*2*run;
      const stride=THREE.MathUtils.lerp(smoothstep(t,0,1),Math.round(t),inst.settle);
      const floor=height(x,a),next=height(x,b);
      // 上行先抬脚再前移，下行越过踏鼻才落脚。
      const lift=THREE.MathUtils.lerp(floor,next,THREE.MathUtils.lerp(smoothstep(t,0,.78),Math.round(t),inst.settle))+.118*Math.sin(Math.PI*t)*(1-inst.settle);
      const center=THREE.MathUtils.lerp(a,b,stride);

      dir.subVectors(samples.at(-2).p,samples[1].p).normalize();
      axis.copy(dir);axis.y=0;axis.normalize();
      tilt.setFromUnitVectors(dir,axis);
      ankle.getWorldQuaternion(rotation).premultiply(tilt);
      ankle.getWorldPosition(joint);
      let edge=-Infinity;
      for(const sample of samples){
        delta.copy(sample.p).sub(joint).applyQuaternion(tilt);
        edge=Math.max(edge,sign*delta.z);
      }
      // 侧身时最靠近踏鼻的是鞋外沿，需补上半鞋宽的投影。
      const sideReach=.058*Math.abs(Math.sin(root.rotation.y));
      target.z=center+sign*(run*.5-.038-edge-sideReach);
      target.x=x+(parity?1:-1)*.102*facing;
      let bottom=Infinity;
      for(const sample of samples){
        delta.copy(sample.p).sub(joint).applyQuaternion(tilt);
        bottom=Math.min(bottom,delta.y);
      }
      target.y=lift+.009-bottom;
      const span=(target.x-origin.x)**2+(target.z-origin.z)**2;
      lower=Math.max(lower,origin.y-target.y-Math.sqrt(Math.max(0,(f.a+f.b-.001)**2-span)));
      continue;
    }
    const heel=samples[1].p, toe=samples.at(-2).p;
    const contact=1-smoothstep(sole,.025,.115);
    const h0=height(heel.x,heel.z),h1=height(toe.x,toe.z);
    const mid=height(target.x,target.z);
    dir.subVectors(toe,heel);dir.y=0;
    const length=dir.length();
    dir.normalize();
    const dx=dir.z*.055,dz=-dir.x*.055;
    const left=height(target.x-dx,target.z-dz),right=height(target.x+dx,target.z+dz);
    const flat=Math.max(Math.abs(h0-mid),Math.abs(h1-mid),Math.abs(left-mid),Math.abs(right-mid))<.001;
    const slope=length>.12&&Math.abs(h1-h0)>.001
      ? soleGradient(h0,h1,height((heel.x+toe.x)*.5,(heel.z+toe.z)*.5),length):0;
    const roll=length>.12 ? soleGradient(left,right,mid,.11):0;
    axis.set(-dir.x*slope-dir.z*roll,0,-dir.z*slope+dir.x*roll)
      .clampLength(0,.32).multiplyScalar(contact*weight).add(up).normalize();
    tilt.setFromUnitVectors(up,axis);
    ankle.getWorldQuaternion(rotation).premultiply(tilt);
    let lift=-Infinity;
    for(const s of samples){
      delta.subVectors(s.p,target).applyQuaternion(tilt).add(target);
      const ground=flat ? mid : height(delta.x,delta.z);
      if(Math.abs(ground-root.position.y)<.32)lift=Math.max(lift,ground+.003-delta.y);
    }
    // 摆腿期只防穿地，不把腾空的鞋拉回地面。
    const kerb=Math.max(h0,h1,left,right)-Math.min(h0,h1,left,right)>.065;
    const correction=Number.isFinite(lift)?clamp(lift,-.19*contact,kerb?.31:.22):0;
    target.y+=correction*weight;
    const span=(target.x-origin.x)**2+(target.z-origin.z)**2;
    const vertical=Math.sqrt(Math.max(0,(f.a+f.b-.001)**2-span));
    lower=Math.max(lower,(origin.y-target.y-vertical)*contact);
  }
  lower=Math.min(.14,lower);
  inst.drop=Math.max(lower,THREE.MathUtils.damp(inst.drop??0,lower,14,dt));
  model.position.y-=inst.drop*weight;
  for(const f of feet){
    if(weight<1){
      const {hip,knee,ankle}=f;
      const saved=f.saved??=[hip.quaternion.clone(),knee.quaternion.clone(),ankle.quaternion.clone()];
      saved[0].copy(hip.quaternion);saved[1].copy(knee.quaternion);saved[2].copy(ankle.quaternion);
      solve(f,model);
      hip.quaternion.slerp(saved[0],1-weight);
      knee.quaternion.slerp(saved[1],1-weight);
      ankle.quaternion.slerp(saved[2],1-weight);
    }else solve(f,model);
    if(stair&&weight===1){
      f.hip.updateWorldMatrix(true,true);
      let raise=0;
      for(const s of f.samples){
        shoes.getVertexPosition(s.index,delta).applyMatrix4(shoes.matrixWorld);
        raise=Math.max(raise,height(delta.x,delta.z+sign*.048*Math.abs(Math.sin(root.rotation.y)))+.014-delta.y);
      }
      if(raise>.001){
        f.target.y+=Math.min(.25,raise);
        solve(f,model);
      }
    }
  }
  if(footShadow){
    const {x,z}=root.position;
    const dx=height(x+.2,z)-height(x-.2,z), dz=height(x,z+.2)-height(x,z-.2);
    axis.set(clamp(-dx,-.13,.13),.4,clamp(-dz,-.13,.13)).normalize();
    root.getWorldQuaternion(q);
    footShadow.quaternion.setFromUnitVectors(up,axis.applyQuaternion(q.invert())).slerp(q.identity(),1-weight);
    footShadow.position.y=.018+clamp(height(x,z)-root.position.y,-.12,.12);
  }
}

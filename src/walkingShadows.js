import * as T from 'three';

// 近处四人共享一张透明图集。以关节投影近似人体轮廓，静态阴影图无需随动作重绘。
export function walkingShadows(root,terrain){
  const canvas=document.createElement('canvas');
  const size=96,span=4;
  canvas.width=canvas.height=size*2;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const tex=new T.CanvasTexture(canvas);
  tex.generateMipmaps=false;
  tex.minFilter=T.LinearFilter;
  const material=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,
    color:0x101823,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(48),3);
  const uv=[],index=[];
  for(let i=0;i<4;i++){
    const x=i%2*.5,y=1-Math.floor(i/2)*.5,n=i*4;
    uv.push(x,y,x+.5,y,x,y-.5,x+.5,y-.5);
    index.push(n,n+2,n+1,n+1,n+2,n+3);
  }
  geo.setIndex(index);
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('position',pos);
  const mesh=new T.Mesh(geo,material);
  mesh.name='walking-sun';mesh.frustumCulled=false;mesh.visible=false;
  root.add(mesh);
  const joint=new T.Vector3(),points={},actors=[];
  const limbs=[['hips','spine2',.33],['spine2','neck',.26],['lArm','rArm',.18],['neck','head',.18]];
  for(const s of ['l','r']){
    limbs.push([s+'UpLeg',s+'Leg',.155],[s+'Leg',s+'Foot',.114],
      [s+'Arm',s+'ForeArm',.105],[s+'ForeArm',s+'Hand',.086]);
  }
  const keys=new Set(limbs.flatMap(([a,b])=>[a,b]));
  for(const k of keys)points[k]=new T.Vector2();
  function draw(actor,sun,i){
    const {bones,root}=actor,center=root.position;
    const h=terrain.getWalkHeight(center.x,center.z);
    if(Math.abs(center.y-h)>.46)return false;
    const dx=-sun.x/sun.y,dz=-sun.z/sun.y;
    const x0=center.x+dx*.9,z0=center.z+dz*.9;
    const x=i%2*size,y=Math.floor(i/2)*size,k=size/span;
    // 坡面使用四角采样。台阶、护岸等不连续面保留原脚底接触影。
    for(let j=0;j<4;j++){
      const xj=x0+(j%2-.5)*span,zj=z0+(Math.floor(j/2)-.5)*span;
      const ground=terrain.getWalkHeight(xj,zj);
      if(Math.abs(h-ground)>.25)return false;
      pos.setXYZ(i*4+j,xj,ground+.034,zj);
    }
    root.updateMatrixWorld(true);
    for(const key of keys){
      const b=bones[key];if(!b)return false;
      joint.setFromMatrixPosition(b.matrixWorld);
      const height=joint.y-h+(key==='head'?.115:0);
      points[key].set(x+size/2+(joint.x-x0+height*dx)*k,y+size/2+(joint.z-z0+height*dz)*k);
    }
    ctx.save();ctx.beginPath();ctx.rect(x+1,y+1,size-2,size-2);ctx.clip();
    ctx.lineCap='round';ctx.strokeStyle=ctx.fillStyle='white';
    for(const [a,b,width] of limbs){
      ctx.lineWidth=width*k;ctx.beginPath();
      ctx.moveTo(points[a].x,points[a].y);ctx.lineTo(points[b].x,points[b].y);ctx.stroke();
    }
    ctx.beginPath();ctx.arc(points.head.x,points.head.y,.124*k,0,Math.PI*2);ctx.fill();
    ctx.restore();
    return true;
  }
  return (player,characters,env,inside)=>{
    mesh.visible=false;
    const sun=env.sunDir;
    if(inside||env.nightFactor>.25||sun.y<.53||!['clear','after_rain'].includes(env.weather))return;
    actors.length=0;
    if(player.avatar?.root.visible&&player.avatar.footShadow.visible)actors.push(player.avatar);
    for(const p of characters.pedestrians){
      if(p.inst.root.visible&&p._d2<14**2&&p.inst.root.parent===characters.pedGroup)actors.push(p.inst);
      if(actors.length===4)break;
    }
    if(!actors.length)return;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    let count=0;
    for(const a of actors)if(draw(a,sun,count))count++;
    if(!count)return;
    material.opacity=(env.weather==='clear'?.38:.25)*T.MathUtils.smoothstep(sun.y,.53,.69);
    pos.needsUpdate=true;tex.needsUpdate=true;
    geo.setDrawRange(0,6*count);mesh.visible=true;
  };
}

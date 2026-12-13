import * as THREE from 'three';

// 外墙中点及外法线按建筑模型估计。大厅取西侧景观，五楼示意区取面向广场的东侧窗景。
export const facades={
  // 西侧相邻教学楼轮廓覆盖 x=-193 至 -161，合并外景取景面，避开楼板和外挑窗框。
  library:[-194.5,4,-264,-1,0],
  library5:[-112,18,-264,1,0],
  classroom:[300,3,-1038,0,-1],
  dorm:[-524,3,-180,0,-1],
  sampleDorm:[-516,6.2,-180,0,-1],
};
export function windowViews({renderer,scene,interiors,exteriorRoot,camera,env,player,culler,quality}){
  const white=new THREE.Color(0xffffff);
  const low=quality.id==='low';
  const target=new THREE.WebGLRenderTarget(low?768:1536,low?320:640);
  const view=new THREE.PerspectiveCamera();
  const frustum=new THREE.Frustum(),clip=new THREE.Matrix4(),bounds=new THREE.Box3();
  let key='',last=0;
  const eye=new THREE.Vector3(),prev=new THREE.Vector3();
  function update(){
    const room=interiors.activeId,anchor=facades[room];
    if(!anchor){key='';return;}
    // 把纹理分辨率留给当前视野里的窗格，保留整扇窗避免边缘拉伸。
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const panes=interiors.panes.filter(p=>{
      p.mesh.updateWorldMatrix(true,false);
      if(!p.mesh.geometry.boundingBox)p.mesh.geometry.computeBoundingBox();
      bounds.copy(p.mesh.geometry.boundingBox).applyMatrix4(p.mesh.matrixWorld).expandByScalar(.12);
      return frustum.intersectsBox(bounds);
    });
    if(!panes.length)return;
    const now=performance.now();
    const stamp=[room,panes[0].u,panes.at(-1).u,env.weather,Math.round(env.timeHours*12),env.season].join('/');
    // 贴窗时对横移更加敏感。静止时低频重绘窗外场景。
    const near=Math.abs(panes[0].plane-(panes[0].side?camera.position.x:camera.position.z))<3;
    const interval=near?(low?210:95):(low?420:175);
    if(key===stamp&&(now-last<interval||
      (now-last<1800&&prev.distanceToSquared(camera.position)<(near ? .0025:.0225))))return;
    let [x,y,z,nx,nz]=anchor;
    const entrance=interiors.portalFrames?.get(room);
    if(entrance){
      // 从入口将窗排中心映到外墙。纵深仍以建筑外沿为准，避开自身裙房。
      const d=interiors.exitDoor;
      const turn=entrance.yaw+Math.PI-d.yaw;
      const tx=(panes[0].side?panes[0].plane:0)-d.x;
      const tz=(panes[0].side?0:panes[0].plane)-d.z;
      if(nx)z=entrance.z+tz*Math.cos(turn)-tx*Math.sin(turn);
      else x=entrance.x+tx*Math.cos(turn)+tz*Math.sin(turn);
      y=entrance.y;
    }
    const sideways=panes[0].side;
    const lateral=sideways?camera.position.z:camera.position.x;
    const depth=sideways?panes[0].plane-camera.position.x:camera.position.z-panes[0].plane;
    if(depth<.06)return;
    const left=Math.min(...panes.map(p=>p.u-p.w/2)),right=Math.max(...panes.map(p=>p.u+p.w/2));
    const bottom=Math.min(...panes.map(p=>p.y-p.h/2)),top=Math.max(...panes.map(p=>p.y+p.h/2));
    // 以整面窗为非对称视锥近裁面，避免后方墙体遮住街景。
    eye.set(x-nx*depth-nz*lateral,y+camera.position.y,z-nz*depth+nx*lateral);
    view.position.copy(eye);
    view.lookAt(eye.x+nx,eye.y,eye.z+nz);
    view.near=depth;view.far=Math.max(camera.far,1200);
    view.projectionMatrix.makePerspective(left-lateral,right-lateral,top-camera.position.y,bottom-camera.position.y,depth,view.far);
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
    const original=renderer.getRenderTarget(),pending=renderer.shadowMap.needsUpdate;
    const avatar=player.avatar?.root,wasVisible=avatar?.visible;
    const sky=env.cityHorizon,wasSky=sky?.visible;
    const skyline=sky?.position.clone(),tint=env.cityHorizonMat?.color.clone();
    const outside=exteriorRoot.visible,inside=interiors.root.visible;
    try{
      if(avatar)avatar.visible=false;
      if(sky){
        sky.visible=true;
        sky.position.set(eye.x,84,eye.z);
        env.cityHorizonMat.color.copy(env.skyHorizon).lerp(white,.35);
      }
      interiors.root.visible=false;
      exteriorRoot.visible=true;
      culler.update(1,eye,true);
      renderer.shadowMap.needsUpdate=false;
      renderer.setRenderTarget(target);
      renderer.render(scene,view);
    }finally{
      renderer.setRenderTarget(original);
      renderer.shadowMap.needsUpdate=pending;
      exteriorRoot.visible=outside;
      interiors.root.visible=inside;
      if(avatar)avatar.visible=wasVisible;
      if(sky){
        sky.visible=wasSky;
        sky.position.copy(skyline);
        env.cityHorizonMat.color.copy(tint);
      }
    }
    if(stamp!==key){
      for(const p of panes){
        const uv=p.mesh.geometry.attributes.uv;
        for(let i=0;i<4;i++){
          uv.setXY(i,(p.u-left+(i%2-.5)*p.w)/(right-left),
            (p.y-bottom+(i<2?.5:-.5)*p.h)/(top-bottom));
        }
        uv.needsUpdate=true;
        if(p.mesh.material.map!==target.texture){
          p.mesh.material.map=target.texture;
          p.mesh.material.needsUpdate=true;
        }
      }
    }
    key=stamp;last=now;prev.copy(camera.position);
  }
  return {update,reset(){key='';}};
}

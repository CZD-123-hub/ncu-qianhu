import * as THREE from 'three';

// 外墙中点及外法线按建筑模型估计。大厅取西侧景观，五楼示意区取面向广场的东侧窗景。
const facades={
  library:[-172,4,-264,-1,0],
  library5:[-112,18,-264,1,0],
  classroom:[300,3,-1038,0,-1],
  dorm:[-524,3,-180,0,-1],
  sampleDorm:[-516,6.2,-180,0,-1],
};
export function windowViews({renderer,scene,interiors,exteriorRoot,camera,env,player,culler,quality}){
  const low=quality.id==='low';
  const target=new THREE.WebGLRenderTarget(low?768:1536,low?320:640);
  const view=new THREE.PerspectiveCamera();
  let key='',last=0;
  const eye=new THREE.Vector3(),prev=new THREE.Vector3();
  function update(){
    const room=interiors.activeId,anchor=facades[room];
    if(!anchor){key='';return;}
    const panes=interiors.panes;
    if(!panes.length)return;
    const now=performance.now();
    const stamp=[room,env.weather,Math.round(env.timeHours*12),env.season].join('/');
    if(key===stamp&&(now-last<(low?420:150)||prev.distanceToSquared(camera.position)<.0225))return;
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
    try{
      if(avatar)avatar.visible=false;
      if(sky)sky.visible=true;
      interiors.root.visible=false;
      exteriorRoot.visible=true;
      culler.update(1,eye,true);
      renderer.shadowMap.needsUpdate=false;
      renderer.setRenderTarget(target);
      renderer.render(scene,view);
    }finally{
      renderer.setRenderTarget(original);
      renderer.shadowMap.needsUpdate=pending;
      exteriorRoot.visible=false;
      interiors.root.visible=true;
      if(avatar)avatar.visible=wasVisible;
      if(sky)sky.visible=wasSky;
    }
    if(stamp!==key){
      for(const p of panes){
        const uv=p.mesh.geometry.attributes.uv;
        for(let i=0;i<4;i++){
          uv.setXY(i,(p.u-left+(i%2-.5)*p.w)/(right-left),
            (p.y-bottom+(i<2?.5:-.5)*p.h)/(top-bottom));
        }
        uv.needsUpdate=true;
        p.mesh.material.map=target.texture;
        p.mesh.material.needsUpdate=true;
      }
    }
    key=stamp;last=now;prev.copy(camera.position);
  }
  return {update,reset(){key='';}};
}

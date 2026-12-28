import {renderOutside} from './lighting.js';
import * as THREE from 'three';

// 外墙中点及外法线按建筑模型估计。大厅取西侧景观，五楼示意区取面向广场的东侧窗景。
export const facades={
  // 西侧相邻教学楼轮廓覆盖 x=-193 至 -161，合并外景取景面，避开楼板和外挑窗框。
  library:[-194.5,4,-264,-1,0],
  // 沿塔楼估算层高取窗外实景，使用独立缓存键。
  ...Object.fromEntries([5,9,13,17].map(level=>['library'+level,[-112,18+3.05*(level-5),-264,1,0]])),
  classroom:[300,3,-1038,0,-1],
  dorm:[-524,3,-180,0,-1],
  sampleDorm:[-516,6.2,-180,0,-1],
};
export function windowViews({renderer,scene,interiors,exteriorRoot,camera:mainCamera,env,player,culler,quality}){
  const low=quality.id==='low';
  const target=new THREE.WebGLRenderTarget(low?768:1536,low?320:640);
  const view=new THREE.PerspectiveCamera();
  const frustum=new THREE.Frustum(),clip=new THREE.Matrix4(),bounds=new THREE.Box3();
  let key='',last=0,baseDepth=0;
  const sampled=new THREE.Vector3();
  // 缓存的视锥在窗框外多留一圈，平移时用同一个远景平面重投影所有窗格。
  // 超出边界必须重拍，不能让纹理边缘被拉成条纹。
  function project(panes,left,right,bottom,top,scale=1,du=0,dv=0){
    for(const p of panes){
      const uv=p.mesh.geometry.attributes.uv;
      for(let i=0;i<4;i++){
        uv.setXY(i,((p.u+(i%2-.5)*p.w)*scale+du-left)/(right-left),
          ((p.y+(i<2?.5:-.5)*p.h)*scale+dv-bottom)/(top-bottom));
      }
      uv.needsUpdate=true;
      if(p.mesh.material.map!==target.texture){
        p.mesh.material.map=target.texture;
        p.mesh.material.needsUpdate=true;
      }
    }
  }
  const eye=new THREE.Vector3(),prev=new THREE.Vector3();
  // 门外看向室内时传入映射后的门洞相机，不能用室外玩家的世界坐标投影窗户。
  function update(camera=mainCamera,room=interiors.activeId,preview=null){
    const anchor=facades[room];
    if(!anchor)return false;
    // 把纹理分辨率留给当前视野里的窗格，保留整扇窗避免边缘拉伸。
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const panes=preview?.panes??interiors.panes.filter(p=>{
      p.mesh.updateWorldMatrix(true,false);
      if(!p.mesh.geometry.boundingBox)p.mesh.geometry.computeBoundingBox();
      bounds.copy(p.mesh.geometry.boundingBox).applyMatrix4(p.mesh.matrixWorld).expandByScalar(.12);
      return frustum.intersectsBox(bounds);
    });
    if(!panes.length)return true;
    const now=performance.now();
    const stamp=[!!preview,room,panes[0].u,panes.at(-1).u,env.weather,Math.round(env.timeHours*12),env.season].join('/');
    const sideways=panes[0].side;
    const lateral=sideways?camera.position.z:camera.position.x;
    const depth=sideways?panes[0].plane-camera.position.x:camera.position.z-panes[0].plane;
    if(depth<.06)return false;
    const near=depth<3,age=now-last;
    const motion=prev.distanceToSquared(camera.position);
    let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
    for(const p of panes){
      left=Math.min(left,p.u-p.w/2);right=Math.max(right,p.u+p.w/2);
      bottom=Math.min(bottom,p.y-p.h/2);top=Math.max(top,p.y+p.h/2);
    }
    const padX=Math.min(1.4,(right-left)*.12),padY=(top-bottom)*.10;
    if(key===stamp&&age<1800){
      // 由当前眼点穿过窗格的射线与估计背景相交，再投回上次渲染的近裁面。
      const far=preview?36:room.startsWith('library')&&room!=='library'?68:24,weight=far/(far+baseDepth),ratio=baseDepth/depth;
      const scale=1+weight*(ratio-1);
      const du=weight*((sideways?prev.z:prev.x)-ratio*lateral);
      const dv=weight*(prev.y-ratio*camera.position.y);
      const covered=left*scale+du>=left-padX&&right*scale+du<=right+padX&&
        bottom*scale+dv>=bottom-padY&&top*scale+dv<=top+padY;
      const fast=motion>(near?.09:.28)**2;
      const period=preview?(fast?(low?285:158):(low?650:350)):
        fast?(low?130:75):near?(low?210:95):(low?420:175);
      if(covered&&(age<period||motion<(near?.0025:.0225))){
        if(sampled.distanceToSquared(camera.position)>1e-8){
          project(panes,left-padX,right+padX,bottom-padY,top+padY,scale,du,dv);
          sampled.copy(camera.position);
        }
        return true;
      }
    }
    left-=padX;right+=padX;top+=padY;bottom-=padY;
    // 门外预览里的远窗只占屏幕的一小部分，入室后恢复原分辨率。
    if(low)target.setSize(preview?512:768,preview?208:320);
    let [x,y,z,nx,nz]=anchor;
    const entrance=interiors.portalFrames?.get(room);
    if(entrance){
      // 从入口将窗排中心映到外墙。纵深仍以建筑外沿为准，避开自身裙房。
      const d=preview?.door??interiors.exitDoor;
      const turn=entrance.yaw+Math.PI-d.yaw;
      const tx=(panes[0].side?panes[0].plane:0)-d.x;
      const tz=(panes[0].side?0:panes[0].plane)-d.z;
      if(nx)z=entrance.z+tz*Math.cos(turn)-tx*Math.sin(turn);
      else x=entrance.x+tx*Math.cos(turn)+tz*Math.sin(turn);
      y=entrance.y;
    }
    // 以整面窗为非对称视锥近裁面，避免后方墙体遮住街景。
    eye.set(x-nx*depth-nz*lateral,y+camera.position.y,z-nz*depth+nx*lateral);
    view.position.copy(eye);
    view.lookAt(eye.x+nx,eye.y,eye.z+nz);
    view.near=depth;view.far=Math.max(camera.far,1200);
    view.projectionMatrix.makePerspective(left-lateral,right-lateral,top-camera.position.y,bottom-camera.position.y,depth,view.far);
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
    const original=renderer.getRenderTarget(),pending=renderer.shadowMap.needsUpdate;
    const avatar=player.avatar?.root,wasVisible=avatar?.visible;
    const outside=exteriorRoot.visible,inside=interiors.root.visible;
    try{
      if(avatar)avatar.visible=false;
      interiors.root.visible=false;
      exteriorRoot.visible=true;
      culler.update(1,eye,true);
      renderer.shadowMap.needsUpdate=false;
      renderer.setRenderTarget(target);
      renderOutside(renderer,scene,view,env);
    }finally{
      renderer.setRenderTarget(original);
      renderer.shadowMap.needsUpdate=pending;
      exteriorRoot.visible=outside;
      interiors.root.visible=inside;
      if(avatar)avatar.visible=wasVisible;
      if(preview)culler.update(1,mainCamera.position,true);
    }
    project(panes,left,right,bottom,top);
    sampled.copy(camera.position);
    baseDepth=depth;
    key=stamp;last=now;prev.copy(camera.position);
    return true;
  }
  return {update,reset(){key='';}};
}

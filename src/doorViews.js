import {renderOutside} from './lighting.js';
import {renderRoom} from './roomLight.js';
import * as THREE from 'three';

// 门洞是观察另一侧场景的离轴视窗。只有接近门且面向门时才更新。
export function doorViews({scene,renderer,camera,player,exteriorRoot,interiors,quality,passages,culler,env}){
  const low=quality.id==='low';
  const target=new THREE.WebGLRenderTarget(low?256:512,low?320:640);
  const view=new THREE.PerspectiveCamera(),prev=new THREE.Vector3();
  const pane=new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({map:target.texture,fog:false}));
  pane.visible=false;
  scene.add(pane);
  const facing=new THREE.Vector3();
  const frustum=new THREE.Frustum(),clip=new THREE.Matrix4(),bounds=new THREE.Box3();
  let key='',time=0;
  function update(){
    pane.visible=false;
    if(!passages.ready()||player.autoTour||player.ridingShuttle)return;
    const id=interiors.activeId;
    camera.getWorldDirection(facing);
    for(const outer of passages.portals){
      if(id&&id!==outer.id)continue;
      const source=id?interiors.exitDoor:outer;
      const nx=Math.sin(source.yaw),nz=Math.cos(source.yaw);
      const dx=camera.position.x-source.x,dz=camera.position.z-source.z;
      const depth=nx*dx+nz*dz,u=dx*nz-dz*nx;
      if(depth<.15||depth>10||Math.abs(u)>5||facing.x*nx+facing.z*nz>-.12)continue;
      if(!id&&(outer.door.open<.04||Math.abs(player.pos.y-source.y)>1))continue;
      const width=id?2.46:outer.door.slideMax*2+.03;
      const height=id?2.5:outer.door.leafH;
      const base=id?0:outer.y;
      // 按门洞实际宽高检查可见性。贴着门侧身走过时不必重绘另一侧场景。
      const rx=Math.abs(nz)*width/2+.12,rz=Math.abs(nx)*width/2+.12;
      bounds.min.set(source.x-rx,base,source.z-rz);
      bounds.max.set(source.x+rx,base+height,source.z+rz);
      frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      if(!frustum.intersectsBox(bounds))continue;
      const eye=camera.position.y-base;
      const tag=[id?'out':'in',outer.id,env.weather,env.season,Math.round(env.timeHours*12)].join('/');
      const now=performance.now();
      const diner=!id&&outer.id==='canteen'&&interiors.commuter?.meal;
      if(key!==tag||now-time>(outer.passing||diner?.remaining>105?85:380)||(now-time>(low?115:55)&&prev.distanceToSquared(camera.position)>.0025)){
        const previous=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate;
        const avatar=player.avatar?.root,shown=avatar?.visible;
        let restore;
        try{
          const room=id?null:interiors.previewRoom(outer.id);
          if(room)for(const p of room.panes)p.mesh.material.map=interiors.textures.windowView;
          if(diner)restore=interiors.journeys.previewDiner(interiors.root);
          const dest=id?outer:room.door;
          const s=Math.sin(dest.yaw),c=Math.cos(dest.yaw);
          view.position.set(dest.x-s*depth-c*u,(id?outer.y:0)+eye,dest.z-c*depth+s*u);
          view.lookAt(view.position.x+s,view.position.y,view.position.z+c);
          view.near=depth+.32;
          view.far=Math.max(camera.far,1000);
          const scale=view.near/depth;
          view.projectionMatrix.makePerspective((-width/2-u)*scale,(width/2-u)*scale,
            (height-eye)*scale,-eye*scale,view.near,view.far);
          view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
          if(avatar)avatar.visible=false;
          exteriorRoot.visible=!!id;
          interiors.root.visible=!id;
          if(id)culler.update(1,view.position,true);
          renderer.shadowMap.needsUpdate=false;
          renderer.setRenderTarget(target);
          if(id)renderOutside(renderer,scene,view,env);
          else renderRoom(renderer,scene,view,interiors,outer.id,env);
          key=tag;prev.copy(camera.position);time=now;
        }finally{
          restore?.();
          renderer.setRenderTarget(previous);
          renderer.shadowMap.needsUpdate=shadow;
          exteriorRoot.visible=!id;
          if(id)interiors.root.visible=true;
          else interiors.hidePreview();
          if(avatar)avatar.visible=shown;
        }
      }
      pane.visible=true;
      const offset=id?-.09:.018;
      pane.position.set(source.x+nx*offset,base+height/2,source.z+nz*offset);
      pane.rotation.y=source.yaw;
      pane.scale.set(width,height,1);
      return;
    }
    key='';
  }
  return {update,reset(){key='';pane.visible=false;},hide(){pane.visible=false;}};
}

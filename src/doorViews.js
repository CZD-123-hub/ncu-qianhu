import {renderOutside} from './lighting.js';
import {renderRoom} from './roomLight.js';
import * as THREE from 'three';

// 未配置外墙锚点的房间才用静态窗景，按窗框间距裁切。
// 进屋后 windowViews 会重新投影实时外景，不能复用上次进屋留下的 UV。
function previewWindows(panes,map){
  if(!panes.length)return;
  const left=Math.min(...panes.map(p=>p.u-p.w/2));
  const right=Math.max(...panes.map(p=>p.u+p.w/2));
  const span=right-left,aspect=(map.image?.width||1)/(map.image?.height||1);
  for(const p of panes){
    const uv=p.mesh.geometry.attributes.uv;
    const height=Math.min(1,p.h*aspect/span);
    for(let i=0;i<4;i++){
      uv.setXY(i,(p.u-left+(i%2-.5)*p.w)/span,.5+(i<2?.5:-.5)*height);
    }
    uv.needsUpdate=true;
    p.mesh.material.map=map;
  }
}

// 门洞是观察另一侧场景的离轴视窗。只有接近门且面向门时才更新。
export function doorViews({scene,renderer,camera,player,exteriorRoot,interiors,quality,passages,culler,env,views,pedestrians}){
  const low=quality.id==='low';
  const target=new THREE.WebGLRenderTarget(low?256:512,low?320:640);
  const view=new THREE.PerspectiveCamera(),prev=new THREE.Vector3();
  const pane=new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({map:target.texture,fog:false}));
  pane.visible=false;
  scene.add(pane);
  const facing=new THREE.Vector3();
  const frustum=new THREE.Frustum(),clip=new THREE.Matrix4(),bounds=new THREE.Box3();
  let key='',time=0;
  // 近裁面穿过门口等待者时会只留下手和鞋。仅在门洞渲染期间按整人裁剪。
  function outsideView(outer,cam){
    const hidden=[];
    const nx=Math.sin(outer.yaw),nz=Math.cos(outer.yaw);
    try{
      for(const root of pedestrians?.children??[]){
        if(!root.visible)continue;
        const dx=root.position.x-outer.x,dz=root.position.z-outer.z;
        const depth=dx*nx+dz*nz;
        if(depth>-.8&&depth<.82&&Math.abs(dx*nz-dz*nx)<3){
          hidden.push(root);root.visible=false;
        }
      }
      renderOutside(renderer,scene,cam,env);
    }finally{for(const root of hidden)root.visible=true;}
  }
  const savedPosition=new THREE.Vector3(),savedRotation=new THREE.Quaternion();
  const trailing=new THREE.PerspectiveCamera(),up=new THREE.Vector3(0,1,0);
  const ray=new THREE.Vector3();
  // 身体已换区时，把目的地与玩家投到原来的门洞，再从原空间画门框。
  function crossing(){
    const walk=player.walkThrough;
    if(!walk)return false;
    const {from,dest,entering,delta,span}=walk;
    const sn=Math.sin(dest.yaw),cs=Math.cos(dest.yaw);
    const dx=camera.position.x-dest.x,dz=camera.position.z-dest.z;
    const behind=-dx*sn-dz*cs,u=dz*sn-dx*cs;
    const facingDot=camera.getWorldDirection(facing).dot(up.set(sn,0,cs));
    if(player.mode!=='third'||player.portalBehind!==dest||!player.portalNear||
       facingDot<.7||behind<.36||Math.abs(u)>2.4||entering!==(interiors.activeId==='library')){
      player.walkThrough=null;
      return false;
    }
    const outer=entering?from:dest;
    const width=entering?outer.door.glassWidth:2.46,height=entering?outer.door.leafH:2.5;
    const eye=camera.position.y-(entering?0:outer.y);
    // 两端碰撞预留距离不计作一步。门框沿原有行进方向离开视野。
    const depth=behind+span*THREE.MathUtils.smootherstep(behind,.36,2.4);
    const nx=Math.sin(from.yaw),nz=Math.cos(from.yaw),base=entering?outer.y:0;
    trailing.copy(camera,false);
    trailing.position.set(from.x+nx*depth+nz*u,base+eye,from.z+nz*depth-nx*u);
    trailing.rotateOnWorldAxis(up.set(0,1,0),-delta);
    trailing.near=player.portalNear;
    trailing.updateProjectionMatrix();
    trailing.updateMatrixWorld();
    // 镜头贴门时仅投影屏幕能看到的部分。固定纹理预算，避免放大整扇门造成糊屏。
    const offset=entering?.018:-.09;
    let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
    for(let i=0;i<4;i++){
      ray.set(i&1?1:-1,i&2?1:-1,.5).unproject(trailing).sub(trailing.position);
      const denom=-ray.x*nx-ray.z*nz;
      if(denom<=0){left=-width/2;right=width/2;bottom=0;top=height;break;}
      const k=(depth-offset)/denom;
      const x=u+(ray.x*nz-ray.z*nx)*k,y=eye+ray.y*k;
      left=Math.min(left,x);right=Math.max(right,x);
      bottom=Math.min(bottom,y);top=Math.max(top,y);
    }
    left=Math.max(-width/2,left-.012);right=Math.min(width/2,right+.012);
    bottom=Math.max(0,bottom-.012);top=Math.min(height,top+.012);
    if(left>=right||bottom>=top)return false;
    const portrait=camera.aspect<.85;
    const pixels=low?384:640;
    target.setSize(portrait?pixels:Math.round(pixels*1.6),portrait?Math.round(pixels*1.6):pixels);
    view.position.copy(camera.position);
    view.lookAt(view.position.x+sn,view.position.y,view.position.z+cs);
    view.near=behind+(entering?.14:.32);
    view.far=Math.max(camera.far,1000);
    const scale=view.near/(depth-offset);
    view.projectionMatrix.makePerspective((left-u)*scale,(right-u)*scale,
      (top-eye)*scale,(bottom-eye)*scale,view.near,view.far);
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
    const avatar=player.avatar.root,shown=avatar.visible;
    const previous=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate;
    savedPosition.copy(avatar.position);
    savedRotation.copy(avatar.quaternion);
    let mounted=false;
    try{
      renderer.setRenderTarget(target);
      if(entering)renderRoom(renderer,scene,view,interiors,'library',env);
      else outsideView(outer,view);
      renderer.setRenderTarget(previous);
      renderer.shadowMap.needsUpdate=false;
      // 同一骨架在门平面两侧分别按相机相对位置绘制。门板的深度测试
      // 只让尚未跨过门槛的部分露出，避免鞋和小腿突然被截掉。
      avatar.position.sub(camera.position).applyAxisAngle(up,-delta).add(trailing.position);
      avatar.rotateOnWorldAxis(up,-delta);
      exteriorRoot.visible=entering;
      interiors.root.visible=!entering;
      if(!entering){interiors.previewRoom('library');mounted=true;}
      pane.visible=true;
      const mid=(left+right)/2;
      pane.position.set(from.x+nx*offset+nz*mid,base+(bottom+top)/2,from.z+nz*offset-nx*mid);
      pane.rotation.y=from.yaw;
      pane.scale.set(right-left,top-bottom,1);
      if(entering)renderOutside(renderer,scene,trailing,env);
      else renderRoom(renderer,scene,trailing,interiors,'library',env);
      return true;
    }finally{
      key='';pane.visible=false;
      if(mounted)interiors.hidePreview();
      renderer.setRenderTarget(previous);
      renderer.shadowMap.needsUpdate=shadow;
      avatar.position.copy(savedPosition);
      avatar.quaternion.copy(savedRotation);
      avatar.updateMatrixWorld(true);
      avatar.visible=shown;
      exteriorRoot.visible=!entering;
      interiors.root.visible=entering;
    }
  }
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
      const width=id?2.46:outer.door.glassWidth;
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
      const drift=prev.distanceToSquared(camera.position);
      const moving=drift>.0025&&now-time>(drift>.14**2?(low?62:32):(low?115:55));
      if(key!==tag||now-time>(outer.passing||diner?.remaining>105?85:380)||moving){
        const previous=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate;
        const avatar=player.avatar?.root,shown=avatar?.visible;
        let restore,frame,frameVisible;
        try{
          const room=id?null:interiors.previewRoom(outer.id);
          // 展开至整幅玻璃，侧窗和门扇后使用同一相机，避免两幅不同大厅拼接。
          const pixels=low?320:576;
          target.setSize(Math.min(low?960:1920,Math.round(pixels*width/height)),pixels);
          if(diner)restore=interiors.journeys.previewDiner(interiors.root);
          const dest=id?outer:room.door;
          const s=Math.sin(dest.yaw),c=Math.cos(dest.yaw);
          // 预览与落点使用同一碰撞余量，避免换区时大厅突然放大。
          const gap=player.mode==='third'?(player.pos.x-source.x)*nx+(player.pos.z-source.z)*nz:Infinity;
          const advance=outer.id==='library'&&player.mode==='third'&&Math.abs(u)<2.4?
            1.39*(1-THREE.MathUtils.smootherstep(gap,.76,4.2)):0;
          const distance=Math.max(.1,depth-advance);
          view.position.set(dest.x-s*distance-c*u,(id?outer.y:0)+eye,dest.z-c*distance+s*u);
          view.lookAt(view.position.x+s,view.position.y,view.position.z+c);
          frame=room?.door.frame;
          if(frame){frameVisible=frame.visible;frame.visible=false;}
          view.near=frame?distance:distance+.32;
          view.far=Math.max(camera.far,1000);
          const scale=view.near/depth;
          view.projectionMatrix.makePerspective((-width/2-u)*scale,(width/2-u)*scale,
            (height-eye)*scale,-eye*scale,view.near,view.far);
          view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
          if(room&&room.panes.length&&!views.update(view,outer.id,room))
            previewWindows(room.panes,interiors.textures.windowView);
          if(avatar)avatar.visible=false;
          exteriorRoot.visible=!!id;
          interiors.root.visible=!id;
          if(id)culler.update(1,view.position,true);
          renderer.shadowMap.needsUpdate=false;
          renderer.setRenderTarget(target);
          if(id)outsideView(outer,view);
          else renderRoom(renderer,scene,view,interiors,outer.id,env);
          key=tag;prev.copy(camera.position);time=now;
        }finally{
          if(frame)frame.visible=frameVisible;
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
  return {update,crossing,reset(){key='';pane.visible=false;},hide(){pane.visible=false;}};
}

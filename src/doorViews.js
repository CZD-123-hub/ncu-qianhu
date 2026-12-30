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
export function doorViews({scene,renderer,camera,player,exteriorRoot,interiors,quality,passages,culler,env,views,pedestrians,warmLibrary=false}){
  const low=quality.id==='low';
  const target=new THREE.WebGLRenderTarget(low?256:512,low?320:640);
  const view=new THREE.PerspectiveCamera(),prev=new THREE.Vector3();
  const pane=new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({map:target.texture,fog:false}));
  pane.visible=false;
  scene.add(pane);
  const facing=new THREE.Vector3();
  const frustum=new THREE.Frustum(),clip=new THREE.Matrix4(),bounds=new THREE.Box3();
  let key='',time=0;
  // 门外的人和相机沿同一条视线做等比变换，保留屏幕大小及骨骼姿态。
  // 只在离屏绘制时把贴门的双手、鞋移过裁剪面，不改行人的仿真位置。
  const corrections=[];
  function outsideView(outer,cam){
    let count=0;
    const nx=Math.sin(outer.yaw),nz=Math.cos(outer.yaw);
    const distance=(outer.x-cam.position.x)*nx+(outer.z-cam.position.z)*nz;
    try{
      for(const root of pedestrians?.children??[]){
        if(!root.visible)continue;
        const dx=root.position.x-outer.x,dz=root.position.z-outer.z;
        const depth=dx*nx+dz*nz;
        if(depth<-.05||depth>=.95||Math.abs(dx*nz-dz*nx)>3||distance<.25)continue;
        const item=corrections[count]??={pos:new THREE.Vector3(),scale:new THREE.Vector3()};
        count++;
        item.root=root;item.pos.copy(root.position);item.scale.copy(root.scale);
        const factor=(distance+.32)/Math.max(.12,distance+depth-.63);
        root.position.sub(cam.position).multiplyScalar(factor).add(cam.position);
        root.scale.multiplyScalar(factor);
      }
      renderOutside(renderer,scene,cam,env);
    }finally{
      for(let i=0;i<count;i++){
        const item=corrections[i],root=item.root;
        root.position.copy(item.pos);root.scale.copy(item.scale);
        root.updateMatrixWorld(true);item.root=null;
      }
    }
  }
  const savedPosition=new THREE.Vector3(),savedRotation=new THREE.Quaternion();
  const trailing=new THREE.PerspectiveCamera(),up=new THREE.Vector3(0,1,0);
  // 过门时直接使用跟随相机的像素坐标。斜看门框不会再把大幅侧景压进窄纹理。
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.ShaderMaterial({
    uniforms:{imageMap:{value:target.texture}},
    vertexShader:`varying vec4 projected;
      void main(){projected=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=projected;}`,
    fragmentShader:`uniform sampler2D imageMap;
      varying vec4 projected;
      void main(){
        gl_FragColor=texture2D(imageMap,projected.xy/projected.w*.5+.5);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  screen.visible=false;scene.add(screen);
  const plane=new THREE.Plane(),edge=new THREE.Vector3(),q=new THREE.Vector4(),cut=new THREE.Vector4();
  const size=new THREE.Vector2();
  function screenView(dest,sn,cs,bias){
    view.copy(camera,false);
    view.near=player.portalNear;
    view.updateProjectionMatrix();
    view.updateMatrixWorld();
    // 门槛是倾斜近裁剪面。只替换投影深度行，保持横纵坐标与玩家镜头一致。
    edge.set(dest.x+sn*bias,0,dest.z+cs*bias);
    plane.setFromNormalAndCoplanarPoint(facing.set(sn,0,cs),edge).applyMatrix4(view.matrixWorldInverse);
    cut.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    q.set(Math.sign(cut.x),Math.sign(cut.y),1,1).applyMatrix4(view.projectionMatrixInverse);
    cut.multiplyScalar(2/cut.dot(q));
    const e=view.projectionMatrix.elements;
    e[2]=cut.x;e[6]=cut.y;e[10]=cut.z+1;e[14]=cut.w;
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
  }
  // 维持完整投影与纹理尺寸，只给门洞投影覆盖的像素着色。斜切近面时保守回退。
  const corner=new THREE.Vector4();
  function clipDoor(width,height,from,base,nx,nz,offset){
    const w=target.width,h=target.height;
    target.scissorTest=false;
    player.portalPixels=w*h;
    if(!low)return;
    let l=w,r=0,b=h,t=0;
    for(let i=0;i<4;i++){
      const side=i&1?width/2:-width/2;
      corner.set(from.x+nx*offset+nz*side,base+(i&2?height:0),from.z+nz*offset-nx*side,1)
        .applyMatrix4(trailing.matrixWorldInverse).applyMatrix4(trailing.projectionMatrix);
      if(corner.w<=trailing.near)return;
      const x=(corner.x/corner.w+1)*w/2,y=(corner.y/corner.w+1)*h/2;
      l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y);
    }
    l=Math.max(0,Math.floor(l)-3);b=Math.max(0,Math.floor(b)-3);
    r=Math.min(w,Math.ceil(r)+3);t=Math.min(h,Math.ceil(t)+3);
    if(l>=r||b>=t)return;
    target.scissor.set(l,b,r-l,t-b);
    target.scissorTest=true;
    player.portalPixels=(r-l)*(t-b);
  }
  // 四个视锥角都通过出口净空时，整屏已是室外。不再绘制看不到的大厅和门框。
  const ray=new THREE.Vector3();
  function clearOpening(depth,u,eye,nx,nz){
    for(let i=0;i<4;i++){
      ray.set(i&1?1:-1,i&2?1:-1,.5).unproject(trailing).sub(trailing.position);
      const forward=-ray.x*nx-ray.z*nz;
      if(forward<=0)return false;
      const k=(depth+.12)/forward;
      const x=u+(ray.x*nz-ray.z*nx)*k,y=eye+ray.y*k;
      if(Math.abs(x)>.87||y<.13||y>2.42)return false;
    }
    return true;
  }
  // 身体已换区时，把目的地与玩家投到原来的门洞，再从原空间画门框。
  function crossing(){
    player.portalPixels=0;player.singleDoorPass=false;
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
    const offset=entering?.018:-.09;
    screenView(dest,sn,cs,entering?.14:.32);
    if(low&&!entering&&depth<1.1&&clearOpening(depth,u,eye,nx,nz)){
      key='';
      player.singleDoorPass=true;
      outsideView(outer,view);
      return true;
    }
    renderer.getDrawingBufferSize(size);
    const ratio=Math.min(1,Math.sqrt((low?208000:910000)/(size.x*size.y)));
    target.setSize(Math.max(1,Math.round(size.x*ratio)),Math.max(1,Math.round(size.y*ratio)));
    clipDoor(width,height,from,base,nx,nz,offset);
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
      screen.visible=true;
      screen.position.set(from.x+nx*offset,base+height/2,from.z+nz*offset);
      screen.rotation.y=from.yaw;
      screen.scale.set(width,height,1);
      if(entering)renderOutside(renderer,scene,trailing,env);
      else renderRoom(renderer,scene,trailing,interiors,'library',env);
      return true;
    }finally{
      key='';screen.visible=false;target.scissorTest=false;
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
  // 近距离只为落在视口内的门面分配像素。侧看时若视线平行门面，保留整块玻璃。
  function visiblePane(depth,u,eye,nx,nz,w,h){
    let l=w/2,r=-l,b=h,t=0;
    for(let i=0;i<4;i++){
      ray.set(i&1?1:-1,i&2?1:-1,.5).unproject(camera).sub(camera.position);
      const forward=-ray.x*nx-ray.z*nz;
      if(forward<=0)return null;
      const x=u+(ray.x*nz-ray.z*nx)*depth/forward,y=eye+ray.y*depth/forward;
      l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y);
    }
    l=Math.max(-w/2,l-.04);r=Math.min(w/2,r+.04);
    b=Math.max(0,b-.04);t=Math.min(h,t+.04);
    return r-l>.05&&t-b>.05?{l,r,b,t}:null;
  }
  // 首次进馆有三种程序组合：窗外离屏、门厅离屏和主画布。按真实灯光组合
  // 编译，绝不跨异步边界保留房间、渲染目标或物理状态的临时切换。
  let stage=0,busy=false;
  const library=passages.portals.find(p=>p.id==='library');
  const canWarm=warmLibrary&&renderer.extensions.has('KHR_parallel_shader_compile');
  function prepare(){
    if(!canWarm||busy||stage>=3||!library||interiors.activeId||player.autoTour||player.ridingShuttle)return;
    const dx=player.pos.x-library.x,dz=player.pos.z-library.z;
    if(dx<0||dx>112||Math.abs(dz)>119||dx*dx+dz*dz>15900)return;
    if(!passages.ready()){passages.preload();return}
    const previous=renderer.getRenderTarget(),wasVisible=exteriorRoot.visible;
    const hall=stage!==0;
    busy=true;
    try{
      if(hall)interiors.previewRoom('library');
      exteriorRoot.visible=!hall;
      renderer.setRenderTarget(stage===2?null:target);
      // 仅借用网格引用，目标场景统一收集光源。直接编译整个场景会重复计入隐藏室内灯。
      const batch=new THREE.Group();
      (hall?interiors.root:exteriorRoot).traverseVisible(node=>{
        if(node.isMesh&&!node.children.length)batch.children.push(node);
      });
      stage++;
      renderer.compileAsync(batch,camera,scene).catch(e=>{
        stage=3;console.warn('图书馆预编译回退',e);
      }).finally(()=>{busy=false});
    }catch(e){
      stage=3;console.warn('图书馆预编译回退',e);
    }finally{
      renderer.setRenderTarget(previous);
      exteriorRoot.visible=wasVisible;
      if(hall)interiors.hidePreview();
    }
  }
  function update(){
    prepare();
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
      if(!id&&((outer.door.open<.04&&outer.id!=='library')||Math.abs(player.pos.y-source.y)>1))continue;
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
      const offset=id?-.09:.018;
      const close=outer.id==='library'&&player.mode==='first'&&depth<3.6;
      const crop=close&&visiblePane(depth-offset,u,eye,nx,nz,width,height);
      const {l,r,b,t}=crop||{l:-width/2,r:width/2,b:0,t:height};
      const cropKey=crop?[l,r,t,b,depth,u,eye].map(v=>v.toFixed(4)).join(','):'';
      const tag=[cropKey,id?'out':'in',outer.id,env.weather,env.season,Math.round(env.timeHours*12)].join('/');
      const now=performance.now();
      const diner=!id&&outer.id==='canteen'&&interiors.commuter?.meal;
      const drift=prev.distanceToSquared(camera.position);
      const crossing=outer.id==='library'&&depth<4.4&&Math.abs(u)<1.4&&drift>.0004;
      const moving=crossing||drift>.0025&&now-time>(drift>.14**2?(low?62:32):(low?115:55));
      if(key!==tag||now-time>(outer.passing||diner?.remaining>105?85:380)||moving){
        const previous=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate;
        const avatar=player.avatar?.root,shown=avatar?.visible;
        let restore,frame,frameVisible;
        try{
          const room=id?null:interiors.previewRoom(outer.id);
          // 展开至整幅玻璃，侧窗和门扇后使用同一相机，避免两幅不同大厅拼接。
          const pixels=low?320:576;
          if(crop){
            renderer.getDrawingBufferSize(size);
            const ratio=Math.min(1,Math.sqrt((low?265000:910000)/(size.x*size.y)));
            target.setSize(Math.round(size.x*ratio),Math.round(size.y*ratio));
          }else target.setSize(Math.min(low?960:1920,Math.round(pixels*width/height)),pixels);
          if(diner)restore=interiors.journeys.previewDiner(interiors.root);
          const dest=id?outer:room.door;
          const s=Math.sin(dest.yaw),c=Math.cos(dest.yaw);
          // 预览与落点使用同一碰撞余量，避免换区时大厅突然放大。
          const gap=(player.pos.x-source.x)*nx+(player.pos.z-source.z)*nz;
          // 第一人称眼点可先越过门平面，投影仍以原门框的屏幕范围为准。
          const advance=outer.id==='library'&&Math.abs(u)<2.4?
            1.39*(1-THREE.MathUtils.smootherstep(gap,.76,4.2)):0;
          const distance=depth-advance;
          view.position.set(dest.x-s*distance-c*u,(id?outer.y:0)+eye,dest.z-c*distance+s*u);
          view.lookAt(view.position.x+s,view.position.y,view.position.z+c);
          frame=room?.door.frame;
          if(frame){frameVisible=frame.visible;frame.visible=false;}
          view.near=Math.max(.055,frame?distance:distance+.32);
          view.far=Math.max(camera.far,1000);
          const scale=view.near/(crop?depth-offset:depth);
          view.projectionMatrix.makePerspective((l-u)*scale,(r-u)*scale,
            (t-eye)*scale,(b-eye)*scale,view.near,view.far);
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
      const mid=(l+r)/2;
      pane.position.set(source.x+nx*offset+nz*mid,base+(b+t)/2,source.z+nz*offset-nx*mid);
      pane.rotation.y=source.yaw;
      pane.scale.set(r-l,t-b,1);
      return;
    }
    key='';
  }
  return {update,crossing,reset(){key='';pane.visible=false;},hide(){pane.visible=false;}};
}

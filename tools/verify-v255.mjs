import assert from 'node:assert/strict';
import * as T from 'three';
import {doorViews} from '../src/doorViews.js';

// 斜看门洞时，画面每一点的屏幕坐标应保持不变，深度单独按门平面裁剪。
for(const aspect of [16/9,9/16])for(const yaw of [0,.62,-.62]){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,aspect,.25,1000);
 camera.position.set(0,1.75,1.4);camera.rotation.y=yaw;camera.updateMatrixWorld();
 const dest={x:0,y:0,z:0,yaw:Math.PI,id:'library'},from={x:0,z:0,yaw:0};
 const avatar=new T.Group(),ped=new T.Group(),pedestrians=new T.Group();
 ped.position.set(.35,0,-.26);pedestrians.add(ped);
 const saved=ped.position.clone();
 const player={avatar:{root:avatar},portalNear:.25,mode:'third',portalBehind:dest,
  walkThrough:{from,dest,delta:0,entering:false,span:1.39}};
 const interiors={activeId:null,root:new T.Group(),rooms:new Map(),previewRoom(){},hidePreview(){}};
 const env={sun:{intensity:1},macroSun:{intensity:0},sunDir:new T.Vector3(1,1,1),nightFactor:0};
 let target=null,checked=false;
 const renderer={getRenderTarget:()=>target,setRenderTarget:t=>target=t,shadowMap:{needsUpdate:true},
  getDrawingBufferSize:v=>v.set(aspect>1?1280:720,aspect>1?720:1280),
  render(scene,view){
   if(!target)return;
   assert.ok(target.width*target.height<=209000);
   assert.ok(ped.visible);
   for(const pt of [new T.Vector3(.5,.7,-3),new T.Vector3(-.4,1,-6)]){
    const a=pt.clone().project(camera),b=pt.clone().project(view);
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-6);
   }
   assert.ok(new T.Vector3(0,1,0).project(view).z < -1);
   assert.ok(new T.Vector3(0,1,-1).project(view).z > -1);
   const a=saved.clone().project(camera),b=ped.position.clone().project(view);
   assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-6 && b.z>=-1);
   checked=true;
  }};
 const door=doorViews({scene,camera,renderer,env,player,interiors,exteriorRoot:new T.Group(),quality:{id:'low'},pedestrians});
 assert.ok(door.crossing()&&checked);
 assert.ok(ped.position.equals(saved)&&ped.scale.equals(new T.Vector3(1,1,1))&&ped.visible);
 assert.ok(!target && renderer.shadowMap.needsUpdate);
 renderer.render=()=>{throw Error('测试还原')};
 assert.throws(()=>door.crossing(),/测试还原/);
 assert.ok(ped.position.equals(saved)&&ped.scale.equals(new T.Vector3(1,1,1))&&ped.visible);
}
console.log('横竖屏正面及左右斜视、近门行人、像素预算和异常还原通过');

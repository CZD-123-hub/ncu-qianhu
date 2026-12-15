import {nearbyInstances} from './perfOptimizer.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';

// 长椅 局部靠背在 -Z，座面高 0.45 m。角色根节点面向 -Z。
// 统一在地标台面注册之后按椅子的位置计算坐标，人物不可再自行指定朝向。
export const benches = [
  ...[-242,-286].flatMap(z=>[-82,-66,-50,-34].map(x=>({
    x,z,rot:z===-242?0:Math.PI,name:'世纪广场长椅'
  }))),
  {x:172,z:-238,rot:Math.PI/2,name:'树人广场西侧长椅'},
  {x:208,z:-238,rot:-Math.PI/2,name:'树人广场东侧长椅'},
  {x:462,z:-482,rot:0.3,name:'正气广场西侧长椅'},
  {x:500,z:-482,rot:-0.3,name:'正气广场东侧长椅'},
  {x:378.5,z:-1214.4,rot:Math.PI,name:'润溪湖栈道南侧长椅'},
  {x:378.5,z:-1221.6,rot:0,name:'润溪湖栈道北侧长椅'},
  {x:165.5,z:-329.5,rot:Math.PI-0.25,name:'校训文化墙林荫长椅'},
  {x:288,z:-962,rot:Math.PI,name:'智慧之眼临湖长椅'},
  {x:174,z:-252,rot:Math.PI-0.75,name:'树人广场池畔长椅'},
  {x:465,z:-522,rot:Math.PI-0.7,name:'正气广场水池观景椅'}
];
export const readers = [0,2,5,8,12];
export function seatPose(b,terrain,side=0){
  const c=Math.cos(b.rot),s=Math.sin(b.rot);
  return {name:b.name,x:b.x+side*c+0.035*s,z:b.z-side*s+0.035*c,
    yaw:Math.atan2(-s,-c),y:terrain.getWalkHeight(b.x,b.z)+(b.lift||0)};
}
export function buildSeats(root,terrain,physics,textures,quality){
  const wood=new THREE.MeshStandardMaterial({map:textures.woodDeck.map,color:'#c69670',roughness:.75});
  const iron=new THREE.MeshStandardMaterial({color:'#35484a',metalness:.52,roughness:.55});
  const items=benches.map(({x,z,rot})=>{
    const y=terrain.getWalkHeight(x,z);
    physics.addBox(x,y+.23,z,1.225,.23,.335,rot,'exterior');
    physics.addBox(x-.29*Math.sin(rot),y+.65,z-.29*Math.cos(rot),1.225,.22,.055,rot,'exterior');
    for(const side of [-1,1]){
      physics.addBox(x+side*1.04*Math.cos(rot),y+.575,z-side*1.04*Math.sin(rot),.04,.125,.26,rot,'exterior');
    }
    return {x,y,z,rotY:rot};
  });
  // 共用完整的坐板、靠背与支架，替代原网格缺面的扶手和悬空椅腿。
  const boards=[],supports=[];
  const box=(pieces,w,h,d,x,y,z,tilt=0)=>{
    const geo=new RoundedBoxGeometry(w,h,d,1,.009);
    geo.rotateX(tilt);geo.translate(x,y,z);pieces.push(geo);
  };
  for(let i=0;i<6;i++)box(boards,2.38,.055,.083,0,.4225,-.195+i*.095);
  for(let i=0;i<4;i++)box(boards,2.38,.08,.045,0,.535+i*.096,-.24-i*.014,-.14);
  for(const x of [-1.04,1.04]){
    for(const z of [-.2,.22]){
      box(supports,.062,.39,.062,x,.195,z);
      box(supports,.12,.024,.125,x,.012,z);
    }
    box(supports,.082,.07,.56,x,.365,0);
    box(supports,.057,.52,.057,x,.61,-.303,-.14);
    box(supports,.045,.29,.045,x,.52,.185);
    box(supports,.072,.042,.51,x,.68,-.042);
  }
  const dummy=new THREE.Object3D();
  const furniture=new THREE.Group();
  for(const [pieces,mat] of [[boards,wood],[supports,iron]]){
    const mesh=new THREE.InstancedMesh(mergeGeometries(pieces),mat,items.length);
    mesh.castShadow=quality.id!=='low';
    mesh.receiveShadow=true;
    items.forEach(({x,y,z,rotY},i)=>{
      dummy.position.set(x,y,z);dummy.rotation.y=rotY;dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
    });
    furniture.add(mesh);
  }
  if(quality.id==='low')nearbyInstances(furniture,items.map(b=>[b.x,b.y,b.z]),125);
  root.add(furniture);
  // 亭内靠背沿半径向外，座面高出亭内地坪 0.52 m。
  const a=Math.PI/8;
  const pavilion={name:'润溪湖八角亭美人靠',x:390+3.56*Math.cos(a),z:-1218+3.56*Math.sin(a),rot:-a-Math.PI/2,lift:.07};
  return [...benches,pavilion].map((b,i)=>seatPose(b,terrain,readers.includes(i)?.56:0));
}

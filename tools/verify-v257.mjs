import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {rainGear,packAllowance} from '../src/rainGear.js';

function reader(){
 const umbrella=new Group();
 umbrella.visible=false;
 umbrella.add(new Group());
 return {umbrella,root:new Group(),backpack:new Group()};
}
for(const hz of [20,30,60])for(const speed of [2.15,5.27]){
 test('雨天交会与门廊收伞 '+hz+'Hz / '+speed,()=>{
  const inst=reader(),dt=1/hz;
  const u=inst.umbrella;
  for(let i=0;i<hz;i++)rainGear(inst,true,6,4,dt);
  assert.ok(u.visible&&u.scale.x>.99);
  let last=1;
  for(let r=5;r>.6;r-=speed*dt){
   rainGear(inst,true,r,Math.max(.82,r-1.1),dt);
   assert.ok(u.userData.open<=last+.001);
   if(u.visible){
    const fabric=u.children[0];
    assert.ok(Math.abs(fabric.position.y+fabric.scale.y*.865-.865)<1e-6);
   }
   if(r<1.15)assert.ok(!u.visible);
   last=u.userData.open;
  }
  for(let i=0;i<hz;i++)rainGear(inst,true,5,.86,dt);
  assert.ok(u.userData.open<.1);
  for(let i=0;i<hz;i++)rainGear(inst,true,6,3,dt);
  assert.ok(u.visible&&u.scale.x>.99);
  rainGear(inst,false,6,3,dt);
  assert.ok(!u.visible);
 });
}
test('从背后跟随时留出包身厚度，正面会车时不多占通道',()=>{
 const inst=reader();
 for(const angle of [0,Math.PI/2,Math.PI]){
  inst.root.rotation.y=angle;
  const x=Math.sin(angle),z=Math.cos(angle);
  assert.ok(packAllowance(inst,-x,-z)>.18);
  assert.equal(packAllowance(inst,x,z),0);
 }
 inst.backpack.visible=false;
 assert.equal(packAllowance(inst,0,1),0);
});

// Architectural inserts, in the local metre frames of src/landmarks.js.
// Estimated from ref/ncu_library.jpg and ref/ncu_wisdom_eye.jpg, not surveyed.
import {BoxGeometry} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Document, NodeIO} from '@gltf-transform/core';
import {meshopt,weld} from '@gltf-transform/functions';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptEncoder} from 'meshoptimizer';
await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
async function asset(name, build) {
  const doc=new Document(), buf=doc.createBuffer(), scene=doc.createScene();
  const batches={stone:[],metal:[]};
  build((key,x,y,z,w,h,d,a=0)=>{
    batches[key].push(new BoxGeometry(w,h,d).toNonIndexed().rotateZ(a).translate(x,y,z));
  });
  for (const [key,parts] of Object.entries(batches)) {
    const geo=mergeGeometries(parts), prim=doc.createPrimitive();
    for (const [attr,id] of Object.entries({position:'POSITION',normal:'NORMAL',uv:'TEXCOORD_0'})){
      const a=geo.attributes[attr];
      prim.setAttribute(id,doc.createAccessor().setType('VEC'+a.itemSize).setArray(a.array).setBuffer(buf));
    }
    prim.setMaterial(doc.createMaterial(key).setBaseColorFactor(key==='stone'?[.88,.85,.80,1]:[.11,.14,.17,1]));
    scene.addChild(doc.createNode(key).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  await doc.transform(weld(),meshopt({encoder:MeshoptEncoder,level:'medium'}));
  await io.write('public/models/'+name+'.glb',doc);
}
await asset('library-gallery',box=>{
  // Two flights within the open crown. Return flight sits behind the landing.
  for (const side of [1,-1]) {
    const z=side===1?8:5;
    for(let i=0;i<24;i++){
      const x=7.7+side*(i-11.5)*.235, y=52.4+(side===1?0:5.4)+(i+1)*.225;
      box('stone',x,y-.08,z,.25,.16,2.25);
      if(i%3===0)box('metal',x,y+.44,z+1,.06,1.02,.06);
    }
    box('metal',7.7,56.21+(side===1?0:5.4),z+1,7.86,.09,.08,side*.764);
    box('metal',7.7,54.91+(side===1?0:5.4),z,7.86,.21,1.6,side*.764);
  }
  box('stone',10.64,57.68,6.5,.75,.24,5.3);
  for(let row=0;row<7;row++)for(let col=0;col<6;col++){
    const x=3.25+col*1.65,y=19.2+row*4.55;
    for(const s of [-1,1])box('stone',x+s*.57,y,14.27,.105,1.86,.54);
    box('metal',x,y+.34,14.31,1,.052,.07);
  }
  for(let n=0;n<16;n++)box('metal',-7.5,15+n*3.46,13.13,16,.13,.22);
});
await asset('wisdom-oculus',box=>{
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24,c=Math.cos(a),s=Math.sin(a);
    box('stone',4.67*c,9.65+4.67*s,-2.1,.58,.597,.74,a);
    box('metal',4.34*c,9.65+4.34*s,-2.43,.085,.58,.78,a);
    if(i%4===0)box('metal',4.58*c,9.65+4.58*s,-1.72,.48,.038,.048,a);
  }
});

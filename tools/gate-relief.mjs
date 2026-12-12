// Extract the silhouette of the four metal characters from the repository's frontal photograph.
// Work in the local frame of the sign. No image or font is required on the client.
import sharp from 'sharp';
import { ShapePath, ExtrudeGeometry } from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import { weld } from '@gltf-transform/functions';
const W = 310, H = 72;
const pixels = await sharp('ref/wiki_0.jpg').extract({left:325, top:128, width:W, height:H}).removeAlpha().raw().toBuffer();
const inside = (x,y) => {
  const i=(y*W+x)*3;
  return x>=0 && y>=0 && x<W && y<H && pixels[i]-pixels[i+2]>23 && pixels[i+1]<97;
};
const edges = new Map();
const key = (x,y)=>y*(W+1)+x;
function edge(x,y,a,b) {
  const id=key(x,y);
  if(!edges.has(id)) edges.set(id,[]);
  edges.get(id).push(key(a,b));
}
for(let y=0;y<H;y++) for(let x=0;x<W;x++) if(inside(x,y)){
  if(!inside(x,y-1)) edge(x,y,x+1,y);
  if(!inside(x+1,y)) edge(x+1,y,x+1,y+1);
  if(!inside(x,y+1)) edge(x+1,y+1,x,y+1);
  if(!inside(x-1,y)) edge(x,y+1,x,y);
}
const paths=new ShapePath();
while(edges.size){
  const start=edges.keys().next().value, loop=[];
  let id=start;
  do {
    loop.push([id%(W+1),Math.floor(id/(W+1))]);
    const next=edges.get(id);
    if(next.length===1)edges.delete(id);
    id=next.pop();
  }while(id!==start);
  if(loop.length<10)continue;
  // Smooth the staircase from the source pixels before extrusion.
  const points=loop.map((_,i)=>[0,1].map(k=>[1,2,3,2,1].reduce((s,w,j)=>s+w*loop[(i+j-2+loop.length)%loop.length][k],0)/9));
  for(let i=0;i<points.length;i+=2){
    const [x,y]=points[i];
    paths[i?'lineTo':'moveTo']((x-W/2)*0.043,(H/2-y)*0.036);
  }
  paths.currentPath.closePath();
}
const shapes=paths.toShapes(false);
if(shapes.length<4)throw Error('Missing lettering');
const mesh=new ExtrudeGeometry(shapes,{depth:0.12,bevelEnabled:false});
const doc=new Document(), buf=doc.createBuffer();
const prim=doc.createPrimitive();
for(const name of ['position','normal']){
  prim.setAttribute(name.toUpperCase(),doc.createAccessor().setType('VEC3').setArray(mesh.attributes[name].array).setBuffer(buf));
}
doc.createScene().addChild(doc.createNode('南昌大学').setMesh(doc.createMesh().addPrimitive(prim)));
await doc.transform(weld());
await new NodeIO().write('public/models/gate-relief.glb',doc);
console.log(shapes.length, 'outlines',mesh.attributes.position.count/3,'triangles');

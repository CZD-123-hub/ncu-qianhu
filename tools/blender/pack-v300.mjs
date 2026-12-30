import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,join,meshopt,prune,weld} from '@gltf-transform/functions';
import {MeshoptEncoder} from 'meshoptimizer';
import {wallProfile} from '../../src/entranceProfile.js';
await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
// 保留原始烘焙顶点色，将构件从草稿坐标映射至既有建筑轮廓。
for(const [file,wings,w,d] of [['teaching_1',3,90,18],['teaching_2',2,60,18],['motto_wall',0]]){
  for(const low of wings?[false,true]:[false]){
    const src=low&&wings===2?'teaching.lod':file;
    const doc=await io.read('tools/blender/source300/'+src+'.glb');
    const root=doc.getRoot(),scene=root.listScenes()[0];
    for(const node of root.listNodes()){
      if(!node.getMesh())continue;
      const name=node.getName(),prim=node.getMesh().listPrimitives()[0];
      const pos=prim.getAttribute('POSITION'),min=pos.getMin([]),max=pos.getMax([]);
      // 复用同一烘焙盒体。每份拷贝使用独立顶点，保留索引和材质。
      function box(x,y,z,width,height,depth,slope=0){
        const p=prim.clone(),a=pos.clone();
        a.setArray(pos.getArray().slice());
        const uv=prim.getAttribute('TEXCOORD_0')?.clone();
        if(uv)uv.setArray(uv.getArray().slice());
        for(let i=0;i<a.getCount();i++){
          const [u,v,t]=pos.getElement(i,[]).map((q,j)=>(q-min[j])/(max[j]-min[j])-.5);
          const X=x+u*width,Y=y+v*height+(v+.5)*u*slope,Z=z+t*depth;
          a.setElement(i,[X,Y,Z]);
          if(!wings&&uv)uv.setElement(i,[(X+28)/2.25,Math.max(0,Y)/2.42]);
        }
        p.setAttribute('POSITION',a);
        if(uv)p.setAttribute('TEXCOORD_0',uv);
        scene.addChild(doc.createNode(name).setMesh(doc.createMesh().addPrimitive(p)));
      }
      if(!wings){
        if(name==='MainWall'){
          for(let i=1;i<wallProfile.length;i++){
            const [l,h]=wallProfile[i-1],[r,k]=wallProfile[i];
            const height=(h+k)/2+.18;
            box((l+r)/2,height/2-.18,0,r-l,height,.99,k-h);
          }
        }
        if(name==='WallBase')box(0,.075,0,27.2,.15,1.02);
        if(name==='WallCoping')box(0,3.965,0,27.2,.065,1.02);
      }else{
        const m=/^Wing(\d+)_(.+)/.exec(name);
        if(m){
          const span=w/wings,x=(Number(m[1])-(wings-1)/2)*span;
          if(m[2]==='Body')box(x,9.2,0,span,18.4,d);
          if(m[2]==='Base')box(x,.55,0,span,1.1,d+.08);
          if(m[2]==='Roof'){
            box(x,18.5,0,span,.2,d+.18);
            // 用屋面混凝土材质做窗框和挑檐，合批后不增加材质数。
            for(const side of [-1,1])for(let floor=0;floor<5;floor++){
              const y=2.35+floor*3.6;
              box(x,y+1.19,side*(d/2+.17),span-.02,.16,.4);
              for(const dx of [-9,-3,3,9]){
                const wx=x+dx*span/24;
                box(wx,y,side*(d/2+.09),.12,2.2,.1);
                box(wx,y+.52,side*(d/2+.087),4.65,.1,.08);
                if(!low){
                  for(const offset of [-1.15,1.15])box(wx+offset,y,side*(d/2+.08),.065,2.16,.08);
                  box(wx,y-1.1,side*(d/2+.13),4.93,.13,.32);
                }
              }
            }
          }
          if(m[2]==='Base'){
            for(const side of [-1,1]){
              for(const dx of [-1,1])box(x+dx*(span/2-.8),9.7,side*(d/2+.048),1.55,17.2,.1);
              for(let i=1;i<5;i++)box(x,3.6*i+.47,side*(d/2+.026),span-3.15,1.08,.06);
            }
          }
          const win=/^Win(\d+)_(-?\d+)/.exec(m[2]);
          if(win){
            const y=2.35+Number(win[1])*3.6,wx=x+(Number(win[2])+1)*span/24;
            for(const side of [-1,1]){
              box(wx,y,side*(d/2+.035),4.6,2.18,.06);
            }
          }
        }
      }
      node.dispose();
    }
    for(const mat of root.listMaterials())if(mat.getName()==='Teach_Glass'){
      mat.setAlphaMode('OPAQUE').setBaseColorFactor([.09,.17,.23,1]);
    }
    await doc.transform(prune(),dedup(),join(),weld(),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16}));
    const out=low?(wings===2?'teaching.lod':'teaching_1.lod'):file;
    await io.write('public/models/'+out+'.glb',doc);
  }
}

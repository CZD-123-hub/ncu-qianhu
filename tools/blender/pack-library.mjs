import {NodeIO} from '@gltf-transform/core';
import {meshopt,weld} from '@gltf-transform/functions';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptEncoder} from 'meshoptimizer';
await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const assets=process.argv.slice(2);
for(const name of assets.length?assets:['library','library.lod','library-hall','library-reading']){
  const doc=await io.read('tools/blender/.raw/'+name+'.glb');
  // 16 位保留 85 米体量上的细压条，避免门框微小错层。
  await doc.transform(weld(),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16}));
  await io.write('public/models/'+name+'.glb',doc);
}

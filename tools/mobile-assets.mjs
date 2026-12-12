// Generate mobile textures at build time, not after downloading desktop assets.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {execFileSync} from 'node:child_process';

const root='dist/pbr', output='dist/mobile/pbr';
let before=0, after=0;
for(const dir of await fs.readdir(root)) {
  if(dir==='hdri') continue;
  const folder=path.join(root,dir);
  if(!(await fs.stat(folder)).isDirectory()) continue;
  await fs.mkdir(path.join(output,dir),{recursive:true});
  const files=(await fs.readdir(folder)).filter(f=>f.endsWith('.webp'));
  for(let i=0;i<files.length;i+=4) {
    await Promise.all(files.slice(i,i+4).map(async file=>{
      const input=await fs.readFile(path.join(folder,file));
      const detail=/(_norm|_rough|_metal|_emissive)\.webp$/.test(file);
      const size=detail?256:512;
      const resized=await sharp(input).resize(size,size,{fit:'inside',withoutEnlargement:true})
        .webp({quality:detail?76:82,alphaQuality:95}).toBuffer();
      const result=input.length < resized.length ? input : resized;
      await fs.writeFile(path.join(output,dir,file),result);
      before+=input.length;
      after+=result.length;
    }));
  }
}
console.log('Mobile WebP bytes',before,'->',after);
await fs.mkdir(path.join(output,'hdri'),{recursive:true});
for(const name of ['day_clear_1k.hdr','overcast.hdr','night.hdr','sunset.hdr']){
  execFileSync(process.execPath,['tools/downsample-hdri.mjs',path.join(root,'hdri',name),path.join(output,'hdri',name)],{stdio:'inherit'});
}

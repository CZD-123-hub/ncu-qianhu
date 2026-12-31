import {axisViews} from '../src/axisSurvey.js';
import fs from 'node:fs';

// 用统一镜头导出航拍参考角度。由各自的构建版本提供场景。
export async function axisPhotos(page,dir){
  const shots=[
    ['gate17','gate_front',[171,14,-73,201,9,-103],67],
    ['gate20','gate_guard',[191,21,-118,191,2,-183],62],
    ['west282','library_front',[-240,33,-291,-133,38,-263],66],
    ['north284','library_front',[-135,29,-347,-133,21,-264],58],
    ...axisViews.filter(([t])=>[289,296].includes(t)).map(([t,p])=>['axis'+t,'red_path',p,62])
  ];
  for(const [id,cam,pose,fov] of shots){
    const jpg=await page.evaluate(async ([cam,pose,fov])=>{
      __setPaused(true);__setTime(15);
      if(!__setCam(cam))throw Error(cam);
      await __prepareDetail();
      return __captureJpeg(.94,pose,fov);
    },[cam,pose,fov]);
    fs.writeFileSync(dir+'/'+id+'.jpg',Buffer.from(jpg.split(',')[1],'base64'));
  }
}

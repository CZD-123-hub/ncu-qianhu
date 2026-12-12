// Local, offline review board for a CI checkout. Project photographs stay outside dist/.
import fs from 'node:fs';
import path from 'node:path';
import {CAM_PRESETS} from '../src/config.js';
const refs=JSON.parse(fs.readFileSync('data/viewpoints.json'));
const before=process.argv[2],after=process.argv[3]||'.ci-shots';
const image=(dir,file)=> {
  if(!dir||!file||!fs.existsSync(path.join(dir,file)))return '<span>待补充</span>';
  return '<img loading="lazy" src="data:image/jpeg;base64,'+fs.readFileSync(path.join(dir,file)).toString('base64')+'">';
};
const cards=Object.entries(refs).map(([id,file])=>{
  const cam=CAM_PRESETS[id];
  return '<section><h2>'+cam.label+'</h2><p>'+id+' · X '+cam.x+' m · Z '+cam.z+' m</p><div>'+
    [image('ref',file),image(before,id+'.jpg'),image(after,id+'.jpg')].join('')+'</div></section>';
});
fs.mkdirSync('.ci-shots',{recursive:true});
fs.writeFileSync('.ci-shots/review.html',`<!doctype html><html lang="zh"><meta charset="utf-8"><title>前湖校区实景复核</title>
<style>body{background:#f2f5f7;color:#153754;font:16px system-ui;padding:2vw}
section{border-top:1px solid #b3c6d5;margin-bottom:28px}div,nav{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
img,span{width:100%;height:19vw;background:#e4eaee;object-fit:contain;text-align:center}nav{position:sticky;top:0;background:#173b54;color:white;padding:14px;text-align:center}p{color:#536e82}</style>
<h1>前湖校区实景复核</h1><p>实拍视角和日期各异，仅作建筑形态参考。前后两版请使用相同的相机和天气。</p>
<nav><b>实拍参考</b><b>旧版</b><b>本版</b></nav>${cards.join('')}</html>`);

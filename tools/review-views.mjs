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
const frames={gate_entry:18,gate_guard:18,causeway:18,century:286,red_path:292,library_axis:296,dorm_zone:132,stadium:100};
const aerial=[['286','湖岸、红道和广场侧行道树'],['292','校训墙西侧路口与绿岛'],['296','校徽花坛及墙前草地']].map(([sec,title])=>
  '<section><h2>'+title+'</h2><p>航拍 04:'+(Number(sec)-240)+' · 模拟镜位为估算，未作测绘配准</p><div class="pair">'+
  image('.ci-shots/drone',sec+'.jpg')+image(after,'axis_'+sec+'.jpg')+'</div></section>'
).join('');
const cards=Object.entries(refs).map(([id,file])=>{
  const cam=CAM_PRESETS[id];
  const sec=frames[id];
  const frame=sec&&String(sec).padStart(3,'0')+'.jpg';
  const hint=sec?'航拍 '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'):(file?'实拍 · 外形核对':'D · 缺少参考');
  return '<section><h2>'+cam.label+'</h2><p>'+id+' · X '+cam.x+' m · Z '+cam.z+' m · 偏航 '+(cam.yaw*180/Math.PI).toFixed(1)+'° · 俯仰 '+(cam.pitch*180/Math.PI).toFixed(1)+'° · '+hint+'</p><div>'+
    [frame&&fs.existsSync(path.join('.ci-shots/drone',frame))?image('.ci-shots/drone',frame):image('ref',file),image(before,id+'.jpg'),image(after,id+'.jpg')].join('')+'</div></section>';
});
fs.mkdirSync('.ci-shots',{recursive:true});
fs.writeFileSync('.ci-shots/review.html',`<!doctype html><html lang="zh"><meta charset="utf-8"><title>前湖校区实景复核</title>
<style>.pair{grid-template-columns:1fr 1fr}.pair img{height:27vw}@media(max-width:680px){.pair{grid-template-columns:1fr}.pair img{height:52vw}}body{background:#f2f5f7;color:#153754;font:16px system-ui;padding:2vw}
section{border-top:1px solid #b3c6d5;margin-bottom:28px}div,nav{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
img,span{width:100%;height:19vw;background:#e4eaee;object-fit:contain;text-align:center}nav{position:sticky;top:0;background:#173b54;color:white;padding:14px;text-align:center}p{color:#536e82}</style>
<h1>前湖校区实景复核</h1><p>实拍视角和日期各异，仅作建筑形态参考。前后两版请使用相同的相机和天气。</p>
${aerial}<nav><b>实拍参考</b><b>旧版</b><b>本版</b></nav>${cards.join('')}</html>`);

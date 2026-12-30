import fs from 'node:fs';
import assert from 'node:assert/strict';
const [base,next,edition]=process.argv.slice(2);
const second=edition==='302';
const before=second?301:300;
const names={library_shore_photo:'图书馆 · 实拍方向',library_slope:'近岸草坡',angle:'三翼楼 · 斜视',teaching_1:'三翼楼 · 正面',garden:'林下步道',corner:'双翼楼 · 转角',teaching_2:'双翼楼 · 正面',gate_front:'正校门',gate_verge:'岗亭步道',library_front:'图书馆',library_lakeside:'湖岸',motto_wall:'校训墙'};
const read=tag=>JSON.parse(fs.readFileSync('.ci-shots/'+tag+'/stats.json'));
const sets=second?[[base,next,'省电'],['eye301','eyeFinal','高画质']]:[[base,next,'']];
const items=sets.flatMap(([base,next,tier])=>{
  const a=read(base),b=read(next);
  assert.deepEqual(a.map(r=>r.id),b.map(r=>r.id));
  const order=second?a.map(r=>r.id):Object.keys(names).slice(2);
  return order.map(id=>{
  const label=(tier?tier+' · ':'')+names[id];
  const views=[a,b].map((rows,i)=>{
    const result=rows.find(r=>r.id===id);
    assert(result&&result.meters>0&&result.dpr===1,id);
    return {...result,img:'data:image/jpeg;base64,'+fs.readFileSync('.ci-shots/'+[base,next][i]+'/'+id+'.jpg').toString('base64')};
  });
  return {label,views};
  });
});
fs.writeFileSync('.ci-shots/compare-v'+(before+1)+'.html',`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>前湖 · 实机对照</title>
<style>
*{box-sizing:border-box}body{background:#101918;color:#f5f2e9;font:15px/1.65 system-ui;margin:auto;padding:3vw;max-width:1360px}
h1{margin:0;font-size:clamp(24px,3.5vw,42px);font-weight:600}p{color:#b5c7c1;margin:.45em 0 1em}
nav{display:flex;gap:7px;flex-wrap:wrap;margin:18px 0}button{font:inherit;font-size:14px;cursor:pointer;border:1px solid #41534c;background:none;border-radius:6px;color:inherit;padding:6px 12px}button[aria-pressed=true]{background:#b9e1c9;color:#11261f}
figure{margin:0;position:relative;overflow:hidden;aspect-ratio:16/9;--split:50%;background:black}
img{width:100%;position:absolute;display:block}#prior{clip-path:inset(0 calc(100% - var(--split)) 0 0)}
figure:after{content:"";position:absolute;left:var(--split);top:0;bottom:0;border-left:2px solid #fff;pointer-events:none}
b{position:absolute;top:3%;left:2%;background:#0a191ae0;border-radius:5px;padding:4px 10px}b+b{left:auto;right:2%}input{width:100%;accent-color:#b9e1c9;cursor:ew-resize}
section{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:12px 0;font-variant-numeric:tabular-nums}small{color:#95ada4}
</style><h1>前湖校园 · 同机位对照</h1><p>晴天 15:00　·　1440 × 810　·　${second?'第一人称':'省电档'}　·　Iris Xe　·　Chrome 无窗口运行</p>
<nav></nav><figure><img id="current" alt="新版"><img id="prior" alt="旧版"><b>v${before}</b><b>v${before+1}</b></figure>
<input aria-label="拖动比较前后画面" type="range" value="50" min="0" max="100"><section></section>
<small>拖动滑块查看同机位原始截图。数据为截图后按住 W 约 2.3 秒的单次短测。人物与环境动画相位可能不同。P95 为 95% 帧不超过的时间，越低越好。${second?'新版核显高画质默认采用直接渲染，关闭 N8AO、辉光、SMAA 与暗角，保留场景日影、材质和水面反射。两代均为 DPR 1。':'楼栋对应关系及门窗细节为推定。'}</small>
<script>
const shots=${JSON.stringify(items)};
const el=s=>document.querySelector(s),range=el('input');
range.oninput=()=>el('figure').style.setProperty('--split',range.value+'%');
shots.forEach(({label,views},i)=>{
 const btn=document.createElement('button');btn.textContent=label;el('nav').append(btn);
 btn.onclick=()=>{
   for(const b of el('nav').children)b.setAttribute('aria-pressed',String(b===btn));
   el('#prior').src=views[0].img;el('#current').src=views[1].img;
   el('section').replaceChildren(...views.map((v,k)=>{const d=document.createElement('span');d.textContent='v'+(${before}+k)+'　'+v.fps+' FPS　P95 '+v.p95+' ms　'+v.calls+' 次绘制';return d}));
 };
});
el('button').click();
</script></html>`);

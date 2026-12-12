// 在仓库根目录执行 node tools/road-overlay.mjs，结果仅留在本地。
import fs from 'node:fs';
import {alignAxisRoads,walks,beds,court,wallAnchor} from '../src/campusAxis.js';
import {lon2px,lat2px,toLatLon} from '../tools/geo.mjs';
const roads=JSON.parse(fs.readFileSync('public/world/world.json')).roads;
const pt=(x,z)=>{const {lon,lat}=toLatLon(x,z);return [(lon2px(lon,18)-215382*256).toFixed(1),(lat2px(lat,18)-109263*256).toFixed(1)]};
const line=(ps,color,width=3)=>'<polyline fill="none" stroke="'+color+'" stroke-width="'+width+'" points="'+ps.map(p=>pt(...p).join(',')).join(' ')+'"/>';
const network=r=>r.filter(p=>p.pts&&p.kind!=='waterway'&&p.kind!=='trackline').map(p=>line(p.pts,'#42e8ff')).join('');
const marker=(p,label,color)=>{const [x,y]=pt(p.x,p.z);return '<g transform="translate('+x+' '+y+')"><circle r="6" fill="'+color+'"/><text x="10" y="-8" style="paint-order:stroke;stroke:#092027;stroke-width:3;fill:white;font-size:15px">'+label+'</text></g>'};
const html=`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>前湖校园道路对照</title>
<style>body{background:#102e31;color:#fff;margin:1.5vw;font:16px system-ui}button,select{padding:8px;margin:4px;border:0;border-radius:6px}svg{width:100%;height:76vh;touch-action:none;cursor:grab}p{margin:6px 0;font-size:14px}b{font-size:22px}</style>
<b>前湖校区 · 道路核对</b>　<select id="area"><option value="2180 2410 1000 455">图书馆至校训墙</option><option value="2560 2420 810 900">正门与迎宾轴线</option><option value="3110 1860 900 630">正气广场</option><option value="4100 1150 1050 1200">运动区</option><option value="1200 2250 1000 950">宿舍与食堂</option><option value="0 0 5376 6400">全校</option></select><button onclick="mode(0)">卫星原图</button><button onclick="mode(1)">v44 旧路网</button><button onclick="mode(2)">v45 新路网</button><button onclick="reset()">复位</button>
<p>青色为数据路网，黄色为独立步道，红色为慢行道，绿色为广场种植带。拖动平移，滚轮缩放。仅供相对位置核对，未标出全部装饰铺面。</p>
<svg viewBox="2180 2410 1000 455"><image href="../ref/sat-z18.jpg" width="5376" height="6400"/>
<g id="old" visibility="hidden">${network(roads)+line([[-14,-254],[156,-254]],'#ffda42',5)+line([[11,-272.6],[85,-272.6]],'#42e8ff')+marker({x:48,z:-296},'原校训墙','#faa')}</g>
<g id="fresh">${network(alignAxisRoads(roads))+walks.map(w=>line([[w.x1,w.z1],[w.x2,w.z2]],w.kind==='red'?'#ff3846':'#ffda42',4)).join('')+beds.map(p=>line([[p.x-6,p.z],[p.x+6,p.z]],'#71f493',6)).join('')+marker(wallAnchor,'校训墙','#ffa647')+marker(court,'圆形前庭','#ffa647')}</g></svg>
<script>const svg=document.querySelector('svg'),select=document.querySelector('select');function mode(i){old.setAttribute('visibility',i===1?'visible':'hidden');fresh.setAttribute('visibility',i===2?'visible':'hidden')}function reset(){svg.setAttribute('viewBox',select.value)}select.onchange=reset;let drag=null;function point(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())}svg.onpointerdown=e=>{svg.setPointerCapture(e.pointerId);drag=point(e)};svg.onpointermove=e=>{if(!drag)return;let p=point(e),v=svg.viewBox.baseVal;v.x+=drag.x-p.x;v.y+=drag.y-p.y};svg.onlostpointercapture=()=>drag=null;svg.onwheel=e=>{e.preventDefault();let v=svg.viewBox.baseVal,p=point(e),k=e.deltaY>0?1.2:1/1.2;if(v.width*k<100||v.width*k>8000)return;v.x=p.x+(v.x-p.x)*k;v.y=p.y+(v.y-p.y)*k;v.width*=k;v.height*=k};</script>`;
fs.mkdirSync('.ci-shots',{recursive:true});
fs.writeFileSync('.ci-shots/roads.html',html);

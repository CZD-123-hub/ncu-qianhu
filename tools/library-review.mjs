// 原片仅在本机嵌入，不把包含航拍和校方照片的报告放入 public、dist 或 Git。
import fs from 'node:fs';
import sharp from 'sharp';
const root='.ci-shots/';
const read=f=>JSON.parse(fs.readFileSync(root+f+'.json','utf8'));
const folder=process.env.SHOTS||'ship303',run=process.env.WALK||'walkShip303';
const raw='ref/ncu_library.jpg',ref=root+'catalog160/photos/';
const frames=[
 ['library_shore_photo','湖岸全景',raw,'湖岸正片，横幅宽高比不同。对齐屋顶转角后可看见三层裙楼，但右侧树木仍太整齐。'],
 ['library_front','塔楼正面',null,'缺正对入口的同机位实拍。检查白肋、架空层、题字带及高处方孔。'],
 ['library_corner','塔楼北侧仰视',ref+'18-15.jpg','P18-15 仅对照幕墙分格与冠顶。拍摄距离、焦距不同，照片有前景遮挡。'],
 ['west','西墙窗阵',root+'drone/282.jpg','航拍 04:42。对照窄窗列与十四排窗，沿用原墙宽。'],
 ['corner','西北转角',root+'drone/283.jpg','航拍 04:43。两面相接的方向一致，机位高度及透视未精确配准。'],
 ['north','北幕墙与柱廊',root+'drone/284.jpg','航拍 04:44。下部玻璃退后，实拍墙段更亮，仍缺走廊深处细节。'],
 ['wing','裙楼与连廊',raw,'参考仅显示远景轮廓。近处窗梃和开间按建筑尺度推定，未核实内部连通关系。'],
 ['library_slope','湖岸柳树',raw,'只参考岸线树高和遮挡。柳树下垂枝条取代统一圆冠，不能核定单株树种。'],
 ['grass','近景草地',null,'没有对应地面特写。观察草坡、树根和灌木阴影，岸草仍有片状轮廓。'],
 ['water','水面反射',ref+'00-02.jpeg','P00-02 为秋季平水面。这里只比较倒影色块，波高、风力及岸位不同。'],
 ['walk','第一人称步行',null,'缺对应行人机位。土路随地形铺设，是示范动线推定，未测绘。'],
 ['library_door','建筑入口',null,'缺入口同角度照片。保留现有自动门与门厅，独立记录首次过门帧耗时。'],
 ['library_lakeside','远景整体空间',ref+'00-02.jpeg','隔水远观，参考图为竖幅秋景。只看白墙、幕墙、裙楼与水面关系。']
];
const photo=(file,title)=>file&&fs.existsSync(file)?'<figure><img loading="lazy" alt="'+title+'" src="data:image/jpeg;base64,'+fs.readFileSync(file).toString('base64')+'"><figcaption>'+title+'</figcaption></figure>':'<figure class="none">缺对应实景资料</figure>';
function shot(dir,id){return root+dir+'/'+id+'.jpg'}
function triplet(a,b,c){return '<div class="row">'+a+b+c+'</div>'}
const sections=frames.map(([id,name,f,caption],i)=>'<section><h2>'+String(i+1).padStart(2,'0')+'　'+name+'</h2>'+triplet(photo(f,'实景参考'),photo(shot('base303',id),'v302'),photo(shot(folder,id),'v303'))+'<p>'+caption+'</p></section>').join('');
const route=read(run+'/route');
let html=`<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>前湖图书馆 | v303 实机复核</title>
<style>section div[style] figure{min-width:24%}section div[style] img{aspect-ratio:390/844}body{max-width:1640px;background:#0c191f;color:#f4f4ee;margin:auto;padding:4%;font:16px/1.65 system-ui}h1{font-size:clamp(30px,4vw,66px);margin:.25em 0}h2{font-size:23px}p,figcaption{color:#b7cad2}a,b,small{color:#e1c185}section{border-top:1px solid #3b4d51;padding:20px 0}figure{margin:0}.row{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.none{background:#14272f;display:grid;place-items:center;color:#95a8ac}img{width:100%;aspect-ratio:16/9;object-fit:contain;background:#081318;cursor:zoom-in}dialog{border:0;padding:0;background:#050b0d}dialog img{display:block;width:92vw;height:90vh;cursor:zoom-out}dialog::backdrop{background:#000d}table{border-collapse:collapse;width:100%;font:14px/1.65 system-ui;font-variant-numeric:tabular-nums;white-space:nowrap}td,th{text-align:right;padding:5px 9px;border-bottom:1px solid #2a424a}td:first-child{text-align:left}th{color:#c3dbce}.list{overflow:auto}tr:nth-child(even){background:#16262d}@media(max-width:760px){.row{grid-template-columns:1fr}.none{padding:20px}}</style>
<small>前湖校区　/　第三轮实景重建　/　2026.12.30　/　本机资料，勿公开分发</small>
<h1>从湖岸到图书馆</h1><p>实景参考　·　v302　·　v303　　点击任意图放大，再次点击关闭。游戏截图均为实际渲染，无调色。固定晴天 15 时、第一人称、省电档、1440 × 810。三个空中机位仅用于核对立面。</p>
<p><a href="#walk">连续路线</a>　<a href="#metrics">帧耗时与资源</a>　<a href="#test">方案对照</a></p>
<p><b>画面变化</b>　同一组玻璃和竖肋区域，实景亮度 74 / 234，v302 为 129 / 129，v303 为 92 / 155。两块区域明暗差由约 0 拉开至 63，低于实拍的 160。将画面等高居中后取左上角 (501,130) 的 27 × 112 区域及 (546,137) 的 24 × 107 区域，按 sRGB 数值加权，只用来比较画面层次。</p>
<p>按原片 1017 × 529 的画幅计算，塔冠东南角参考约 (536,92)，模型投影约 (540,92)。眼位 (92,4.01,−115)，竖向视野 38.53°。水线约在画面下方三分之一，远处裙楼的可见性明显改善。正片向阳面比下午实机亮。单点对齐无法验证整个楼体和岸线的绝对尺寸。</p>
${sections}<section id="walk"><h2>从湖边出发，穿过自动门，再回头看塔楼</h2>
<p>按游戏导航与碰撞走了 ${route.metres.toFixed(1)} 米，${route.steps} 个 40 ms 仿真步，两次换区。仅起点设位。最大水平步长 ${route.peak.toFixed(3)} 米，最大竖向变化 ${route.rise.toFixed(2)} 米。关键帧回放不测实时帧率，不能排除中间闪烁。</p>
<div class="row">${route.stops.map((s,i)=>photo(shot(run,s.name),['出发','水岸','树下','沿湖','裙楼','入口','门厅','离馆','回望'][i]+' · '+s.metres+' m')).join('')}</div></section>
<h2>正式候选 · 实时过门</h2><p>正式候选从广场向西连续行进约 80 米，首次门前最长帧 3,937 ms，换区 1,389 ms，接近途中另有 2,250 和 2,100 ms 两次长帧。第二次从约 20 米处走入最长 68 ms。起点和缓存不同，不能按这两次的比值宣称加速。</p><p>下图为启动专用路线后，分别设在广场和近门处，实时按 W 进馆的两次截图。其余同机位图为加入路线预编译前的普通启动对照，场景与画质保持一致。</p>
<div class="row">${photo(shot('release303','plazaWalk-inside'),'第一次进馆')}${photo(shot('release303','entryWalk-inside'),'同一页面再进馆')}</div>
<section id="test"><h2>同一视角的取舍</h2>`;
for(const id of ['library_shore_photo','library_slope','wing']){
  html+=triplet(...['base303','A303',folder].map((d,i)=>photo(shot(d,id),['v302','A · 幕墙与结构','B · 加入林带、地面、分段岸石'][i]+'　'+read(d+'/stats').find(v=>v.id===id).fps+' FPS')));
}
html+='<p>A 方案仍遮挡裙楼，窗洞近看过暗。B 方案恢复窗面纹理，调整枝形和树高。下方为高档直绘、同机位完整后处理与早晨光向实验，第三张为不同时间和视角的补充观察。</p>';
html+=triplet(photo(shot('shipHi303','library_lakeside'),'高档直绘'),photo(shot('shipHi303','library_lakeside_post'),'完整后处理'),photo(shot(run,'library_shore_photo'),'上午 9 时 · 另机位'));
html+='<section><h2>竖屏检查</h2><div style="display:flex;gap:1%;overflow:auto">'+['library_walk','library_front','library_lakeside','library_slope'].map(id=>photo(shot('phone303',id),id)).join('')+'</div><p>桌面 Chrome 模拟 390 × 844 触控视口，非真机。</p></section><section id="metrics"><h2>性能与资源</h2><p>Chrome · Intel Iris Xe · 1440 × 810 · DPR 1。每点预热 0.7 秒后向前走至少 2.3 秒。P95、P99 和最长帧单位为毫秒。绘制和物件数为末帧快照，堆为 JS MiB，不代表显存。样本少时 P99 等于最大值。省电阴影 1536，高档 2048。仅后处理行开启 AO。设备负载及着色器缓存会影响短测，v302 高档与 Blender 作业部分重叠。</p><div class="list"><table><tr><th>版本与机位</th><th>帧数</th><th>FPS</th><th>P95</th><th>P99</th><th>最长</th><th>调用</th><th>三角形</th><th>纹理</th><th>几何体</th><th>堆</th></tr>';
for(const [d,label] of [['base303','v302 省电'],[folder,'v303 省电'],['A303','A 省电'],['phone303','v303 竖屏 390×844 关阴影'],['touch303','示范路线竖屏冷启动'],['repeatLow302','v302 省电复测'],['baseHi303','v302 高'],['repeatHi302','v302 高复测'],['shipHi303','v303 高']]){
  const rows=read(d+'/stats');
  if(d.includes('Hi'))rows.push({id:'湖岸完整后处理',...read(d+'/post')});
  for(const r of rows)html+='<tr>'+[label+' · '+(frames.find(f=>f[0]===r.id)?.[1]||r.id),r.n,r.fps,r.p95,r.p99,r.max,r.calls,r.triangles,r.textures,r.geometries,r.heap].map(v=>'<td>'+v+'</td>').join('')+'</tr>';
}
html+='</table></div><p>已解决裙楼遮挡、统一树冠、步道长草与整圈岸石远距离高模提交。仍有灌木片感、远岸重复及门厅冷启动长帧。缺入口、步道、草坡的同机位测量和去光照纹理。移动端真机、持续热负载、长时间雨夜穿门未经验证。</p><p>后续独立复测，v302 与 v303 的高档正面分别为 25.5 与 26.3，湖岸 36.1 与 35.4，完整后处理 16.4 与 16.6 FPS。省电前六点均值 59.1 与 67.2 FPS。首次直接设位进馆最大帧约 13.0 与 15.8 秒。</p><p>历史基准为高档正面 20.9、隔湖 22.5、后处理 12.7 FPS，省电六点平均 46.1。入口换区的首次编译尖峰单列在表中，不纳入六点均值。对照细节见 V303_REVIEW.md。</p></section><dialog><img alt="大图"></dialog><script>const d=document.querySelector("dialog");document.querySelectorAll("figure img").forEach(i=>i.onclick=()=>{d.firstChild.src=i.src;d.showModal()});d.onclick=()=>d.close()</script></html>';
fs.writeFileSync(root+'library-v303.html',html);
const tiles=[];
for(const [i,id] of ['library_shore_photo','library_slope','library_front'].entries()){
  for(const [j,dir] of ['base303',folder].entries()){
    tiles.push({input:await sharp(shot(dir,id)).resize(800,450).toBuffer(),left:804*j,top:454*i});
  }
}
await sharp({create:{width:1604,height:1358,channels:3,background:'#fff'}}).composite(tiles).jpeg({quality:92}).toFile('docs/v303-comparison.jpg');

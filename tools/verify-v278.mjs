import {chromium} from 'playwright';
import {preview} from 'vite';
import assert from 'node:assert/strict';
import {projection} from '../src/cartography.js';
import {links} from '../src/campusAxis.js';
import fs from 'node:fs';
const world=JSON.parse(fs.readFileSync('public/world/world.json'));
for(const a of [0,.8,2.3,4.5])for(const tilt of [0,.48,.68,.92]){
  const v=projection(275,382,.33,a,tilt);
  for(const l of links)for(const p of l.pts){
    const [x,z]=v.inverse(...v.project(...p));
    assert(Math.hypot(x-p[0],z-p[1])<1e-6);
  }
}
for(const l of links)for(let i=1;i<l.pts.length;i++){
  const [x,z]=l.pts[i-1],[u,v]=l.pts[i],n=Math.ceil(Math.hypot(u-x,v-z)*2);
  for(let j=0;j<=n;j++){
    const px=x+(u-x)*j/n,pz=z+(v-z)*j/n;
    for(const b of world.buildings){
      if(!b.w||!b.d)continue;
      const a=(b.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),dx=px-b.cx,dz=pz-b.cz;
      assert(Math.hypot(Math.max(0,Math.abs(dx*c+dz*s)-b.w/2),Math.max(0,Math.abs(dz*c-dx*s)-b.d/2))>=l.w/2,l.id+' intersects '+b.cx+','+b.cz);
    }
  }
}
console.log('投影往返、矩形建筑净空通过');
if(process.argv.includes('--static'))process.exit(0);
const server=await preview({preview:{host:'127.0.0.1',port:4378,strictPort:false}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,args:['--ignore-gpu-blocklist']});
fs.mkdirSync('.ci-shots',{recursive:true});
try{
 await Promise.all([false,true].map(async mobile=>{
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:940,height:620},hasTouch:mobile,isMobile:mobile});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,250))});
  page.on('console',m=>{if(m.text().includes("草簇"))console.log(m.text());if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,380))}});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  const prefix='.ci-shots/v278-'+(mobile?'phone':'wide');
  await page.goto(server.resolvedUrls.local[0]+'?cam=red_path&quality='+(mobile?'low':'medium'));
  await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),null,{timeout:150000});
  await page.evaluate(()=>{__setPaused(true);__gta.player.teleport(44,-334,1.5,undefined,-.28)});
  await page.waitForFunction(()=>__gta.meadow.group.children.length===5,null,{timeout:20000});
  const counts=await page.evaluate(()=>{
    const {meadow,player,physics}=__gta;
    for(let i=0;i<80;i++)meadow.update(1,player.pos,.016);
    console.log('草簇',JSON.stringify([player.pos,physics.terrain.getHeight(44,-334),physics.terrain.meadowBlocked(44,-334)]));
    return meadow.group.children.map(m=>m.count);
  });
  console.log('实例',counts);
  const capture=await page.evaluate(()=>__captureJpeg(.91,[44,3.12,-334,41,2.5,-334]));
  fs.writeFileSync(prefix+'-grass.jpg',Buffer.from(capture.split(',')[1],'base64'));
  await page.evaluate(()=>{__setPaused(true);document.querySelector('#btn-minimap').click()});
  await page.waitForSelector('.map-photo.loaded',{state:'attached'});
  for(const [i,mode] of ['航拍','导览','立体'].entries()){
    await page.locator('.map-layers button').nth(i).click();
    if(i===2){
      await page.locator('#map-orbit button').last().click();
      await page.locator('#zoom-in').click();
    }
    await page.screenshot({path:prefix+i+'.jpg'});
  }
  const gaps=await page.evaluate(links=>links.map(l=>{
    const t=__gta.physics.terrain,points=[];
    for(let i=1;i<l.pts.length;i++){
      const [x,z]=l.pts[i-1],[u,v]=l.pts[i];
      for(let j=1;j<20;j++){
        const a=x+(u-x)*j/20,b=z+(v-z)*j/20;
        if(!Number.isFinite(t.street.height(a,b,-Infinity)))points.push([a,b]);
      }
    }
    return [l.id,points.length];
  }),links);
  console.log('路面未覆盖采样数',gaps);
  assert(gaps.every(([,n])=>n===0));
  await page.locator('#bigmap-canvas').evaluate(c=>{
    const pt=(kind,x,id)=>c.dispatchEvent(new PointerEvent(kind,{pointerId:id,pointerType:'touch',clientX:x,clientY:200}));
    // 合成双指事件无原生捕获，测试只替代捕获接口。
    c.setPointerCapture=()=>{};
    pt('pointerdown',110,10);pt('pointerdown',180,11);pt('pointermove',260,11);
    pt('pointerup',260,11);pt('pointerup',110,10);
    delete c.setPointerCapture;
  });
  assert(await page.locator('#panel-map').isVisible());
  await page.locator('#map-filter button').last().click();
  assert.equal(await page.locator('.lm-item:visible').count(),2);
  await page.locator('#map-filter button').first().click();
  await page.fill('#map-search','图书馆');
  assert.equal(await page.locator('.lm-item:visible').count(),1);
  await page.locator('.lm-item:visible').click();
  await page.waitForSelector('#panel-map.hidden',{state:'attached'});
  assert.deepEqual(errors,[]);
  assert(counts[0]>0);
  console.log(prefix,'草地、三图层、旋转、缩放、筛选、传送通过');
  await page.close();
 }));
}finally{await browser.close();server.httpServer.close()}

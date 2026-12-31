import fs from 'node:fs';
import {preview} from 'vite';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const dir='.ci-shots/'+process.argv[2];
fs.mkdirSync(dir,{recursive:true});
const mobile=!!process.env.MOBILE;
const srv=await preview({build:{outDir:process.env.AUDIT_DIST||'dist'},preview:{host:'127.0.0.1',port:0}});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:true});
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:810},isMobile:mobile,hasTouch:mobile});
  const errors=[];
  if(process.env.TRACE){
    page.on('pageerror',e=>console.log(e.message));
    page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))});
  }
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  const url=(process.env.SITE||srv.resolvedUrls.local[0])+'?clean=1&cam='+(process.env.START_CAM||'gate_front')+'&weather=clear&time=15&quality='+(process.env.TIER||'low');
  const started=Date.now();
  await page.goto(url+(process.env.EXTRA||''));
  if(process.env.TRACE)setInterval(async()=>{if(!page.isClosed())console.log(await page.evaluate(()=>document.body.innerText.slice(-145)).catch(()=>''))},15000).unref();
  await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),null,{timeout:210000});
  console.log(await page.evaluate(()=>[document.querySelector('script[type=module]').src,__perfStats()]));
  if(process.env.FIRST)await page.evaluate(()=>{if(__gta.player.mode!=='first')__gta.player.toggleMode()});
  fs.writeFileSync(dir+'/session.json',JSON.stringify({startupMs:Date.now()-started,...await page.evaluate(()=>({entry:document.querySelector('script[type=module]').src,...__perfStats()}))}));
  const visits={plazaWalk:{x:-38,z:-264,yaw:Math.PI/2,pitch:-.02},entryWalk:{x:-98,z:-264,yaw:Math.PI/2,pitch:-.02},wing:{x:-106,z:-192,yaw:1.11,pitch:.15},walk:{x:-75,z:-171,yaw:.46,pitch:-.08},water:{x:-47,z:-157,yaw:-2.9,pitch:-.19},grass:{x:-55,z:-166,yaw:-2.04,pitch:-.38},angle:{x:-197,z:-855,yaw:.8,pitch:.17},corner:{x:-339,z:-414,yaw:1.03,pitch:.25},garden:{x:-229,z:-862,yaw:-.75,pitch:.07}};
  if(process.env.INTERIOR){
    await page.evaluate(async()=>{
      __setPaused(true);
      await __enterInterior('library');
      if(!__gta.interiors.activeId)throw Error('图书馆未载入');
    });
    fs.writeFileSync(dir+'/inside.jpg',Buffer.from((await page.evaluate(()=>__captureJpeg(.95))).split(',')[1],'base64'));
    assert.deepEqual(errors,[]);
  }
  if(process.env.ROUTE){
    await (await import('./library-route.mjs')).libraryRoute(page,dir);
    assert.deepEqual(errors,[]);
  }
  if(process.env.AXIS_PHOTOS)await (await import('./axis-photos.mjs')).axisPhotos(page,dir);
  if(process.env.AXIS_ROUTE)await (await import('./axis-route.mjs')).axisRoute(page);
  const rows=[];
  const stops=(process.env.STOPS||'teaching_1,angle,corner,garden,teaching_2,gate_front,gate_verge,library_front,library_lakeside,motto_wall').split(',');
  if(process.env.CHECK_POST)stops.push('library_lakeside_post');
  for(const id of stops){
    if(id.endsWith('_post')){
      await page.evaluate(()=>{if(!__perfStats().ao)document.getElementById('btn-toggle-ao').click()});
      await page.waitForFunction(()=>__perfStats().ao);
      await page.waitForTimeout(2000);
    }
    await page.evaluate(async ([cam,time])=>{
      __setPaused(true);__setTime(time);assertCam();
      function assertCam(){if(!__setCam(cam))throw Error(JSON.stringify(cam))}
      await __prepareDetail();
      __captureJpeg(.4);
    },[visits[id]||id.replace(/_post$/,''),Number(process.env.HOUR||15)]);
    if(process.env.PROBE)console.log(await page.evaluate(()=>{
      const {env,renderer,player}=__gta,l=env.sun,s=l.shadow;
      return {shadow:renderer.shadowMap.enabled,sun:l.castShadow,map:s.map?.width,quality:env.quality.id,
        target:l.target.position.toArray(),eye:player.pos.toArray(),dir:env.sunDir.toArray(),intensity:l.intensity,
        trees:player.scene.getObjectByName('realistic-trees').children.filter(x=>x.visible&&x.castShadow).length,
        coord:player.pos.clone().applyMatrix4(s.matrix).toArray()};
    }));
    if(id==='library_front'&&process.env.MULTI){
      for(const [file,pose] of Object.entries({west:[-226,36,-268,-134,42,-265],corner:[-198,33,-328,-133,42,-264],north:[-130,20,-351,-133,36,-264]})){
        const jpeg=await page.evaluate(p=>__captureJpeg(.95,p),pose);
        fs.writeFileSync(dir+'/'+file+'.jpg',Buffer.from(jpeg.split(',')[1],'base64'));
      }
    }
    if(process.env.DOOR_TRACE){
      // 区分换区仿真、室外窗景、室内画布与浏览器等待。同页第二次经过用于判断冷启动。
      const trace=await page.evaluate(async()=>{
        const {passages,interiors:r,renderer,player:p,env}=__gta;
        const events=[['parallel',+renderer.extensions.has('KHR_parallel_shader_compile')]],undo=[];
        for(const [obj,name] of [[renderer,'render'],[renderer,'compileAsync'],[r,'enter'],[r,'update'],[passages,'update'],[env,'update'],[p,'update']]){
          const fn=obj[name];
          obj[name]=function(...args){
            const t=performance.now();
            try{return fn.apply(this,args)}
            finally{
              const dt=performance.now()-t;
              if(dt>30)events.push([name,Math.round(dt),r.activeId,!!renderer.getRenderTarget(),Math.round(t)]);
            }
          };
          undo.push(()=>obj[name]=fn);
        }
        __setPaused(false);
        let last=performance.now(),inside=0;
        try{
          for(let i=0;i<5200;i++){
            await new Promise(requestAnimationFrame);
            const now=performance.now();
            if(now-last>60)events.push(['frame',Math.round(now-last),r.activeId,Math.round(now)]);
            last=now;
            if(i>=8)p.keys.add('KeyW');
            if(r.activeId&&++inside>=24)break;
          }
          if(!r.activeId)throw Error('实际行走未能过门 '+p.pos.toArray());
          return events;
        }finally{
          p.keys.clear();undo.forEach(f=>f());
        }
      });
      const jpg=await page.evaluate(()=>__captureJpeg(.92));
      fs.writeFileSync(dir+'/'+id+'-inside.jpg',Buffer.from(jpg.split(',')[1],'base64'));
      assert.deepEqual(errors,[]);
      fs.appendFileSync(dir+'/door.jsonl',JSON.stringify(trace)+'\n');
      continue;
    }
    if(process.env.PROFILE){
      const counts=await page.evaluate(()=>{
        const {player:{scene,camera}}=__gta, seen=[],restore=[];
        scene.traverseVisible(o=>{
          if(!o.isMesh)return;
          const old=o.onBeforeRender;
          o.onBeforeRender=function(...args){
            if(args[2]===camera){
              const names=[];
              for(let node=o;node;node=node.parent)if(node.name)names.push(node.name);
              const g=o.geometry;
              seen.push([Math.round((g.index||g.attributes.position).count/3*(o.isInstancedMesh?o.count:1)),names.slice(0,3).join('/'),o.material.map?.name||o.material.type]);
            }
            old.apply(this,args);
          };
          restore.push(()=>o.onBeforeRender=old);
        });
        try{__captureJpeg(.3)}finally{restore.forEach(f=>f())}
        return seen.sort((a,b)=>b[0]-a[0]);
      });
      fs.writeFileSync(dir+'/'+id+'.json',JSON.stringify(counts));
    }
    const data=await page.evaluate(()=>__captureJpeg(.95));
    const meta=await page.evaluate(()=>{
      const {renderer:r,player:{camera:c},env}=__gta;
      return {eye:c.position.toArray(),yaw:c.rotation.y,pitch:c.rotation.x,fov:c.getEffectiveFOV(),sun:env.sunDir.toArray(),shadow:r.shadowMap.enabled?env.sun.shadow.mapSize.x:0,ao:__perfStats().ao,res:[r.domElement.width,r.domElement.height]};
    });
    fs.writeFileSync(dir+'/'+id+'.jpg',Buffer.from(data.split(',')[1],'base64'));
    await page.evaluate(()=>__setPaused(false));
    await page.waitForTimeout(700);
    if(process.env.PROBE)continue;
    await page.keyboard.down('w');
    const row=await page.evaluate(async()=>{
      const f=[],p=__gta.player.pos,origin=p.clone(),room=__gta.interiors.activeId;
      const start=performance.now();let last=start;
      while(last-start<2300){
        await new Promise(r=>requestAnimationFrame(r));
        const now=performance.now();f.push(now-last);last=now;
      }
      const {calls,triangles,dpr}=__perfStats();
      const {textures,geometries}=__gta.renderer.info.memory;
      f.sort((a,b)=>a-b);
      return {textures,geometries,heap:Math.round(performance.memory.usedJSHeapSize/1048576),n:f.length,p99:+f[Math.ceil(f.length*.99)-1].toFixed(1),max:+f.at(-1).toFixed(1),calls,triangles,dpr,meters:room===__gta.interiors.activeId?+origin.distanceTo(p).toFixed(2):null,zone:__gta.interiors.activeId||"outside",fps:+(1000*f.length/(last-start)).toFixed(1),p95:+f.sort((a,b)=>a-b)[Math.ceil(.95*f.length)-1].toFixed(1)};
    });
    Object.assign(row,meta);
    await page.keyboard.up('w');
    if(id.endsWith('_post'))fs.writeFileSync(dir+'/post.json',JSON.stringify(row));
    else rows.push({id,...row});
    console.log(id,JSON.stringify(row));
    fs.writeFileSync(dir+'/stats.json',JSON.stringify(rows,null,2));
    assert.deepEqual(errors,[]);
  }
}finally{await browser?.close();srv.httpServer.close()}

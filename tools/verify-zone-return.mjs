import {preview} from 'vite';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const server=await preview({preview:{host:'127.0.0.1',port:4451,strictPort:true}});
let browser;
try{
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  for(const mobile of [true,false]){
    const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:360,height:640}:{width:800,height:450}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.goto(server.resolvedUrls.local[0]+'?quality=low&cam=gate_entry');
    await page.waitForFunction(()=>window.__gta&&!document.getElementById('loading-screen'),undefined,{timeout:210000});
    const result=await page.evaluate(async()=>{
      __setPaused(true);
      const {characters:c,interiors:r,renderer,player,physics}=__gta;
      const list=['library','gym','classroom','canteen','dorm','library','classroom','gym','dorm','canteen'];
      const seen=new Map(),rows=[];
      for(const id of list){
        __setCam('gate_entry');
        if(physics.isInterior)throw Error('未退出房间');
        __setTime(7+rows.length*1.5);
        __setWeather(rows.length%2?'rain':'clear');
        await __enterInterior(id);
        for(let i=0;i<12;i++){player.update(.04);r.update(.04,i*.04)}
        const jpeg=__captureJpeg(.7);
        const saved=r.rooms.get(id);
        if(seen.has(id)&&seen.get(id)!==saved)throw Error('复访丢失房间 '+id);
        seen.set(id,saved);
        if(r.activeId!==id||!physics.isInterior||r.residentRooms.size>2||
          !r.root.children.length||jpeg.length<1500||!Number.isFinite(player.pos.y))throw Error('室内异常 '+id);
        rows.push([id,renderer.info.memory.geometries,r.residentRooms.size]);
      }
      __setCam('gate_front');
      for(const rain of [false,true,false]){
        for(let i=0;i<100;i++)c.update(.04,player.pos,false,8,rain?'rain':'clear');
        if(!c.pedestrians.every(p=>Number.isFinite(p.dist)))throw Error('人物坐标异常');
      }
      return rows;
    });
    assert.equal(result.length,10);assert.deepEqual(errors,[]);
    console.log(mobile,result);
    await page.close();
  }
}finally{await browser?.close();await server.close()}

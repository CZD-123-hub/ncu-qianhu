import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:1200,height:900}});
 await page.goto(new URL('./compare-campus.html',import.meta.url).href);
 const menu=page.locator('select');
 const options=await page.locator('option').evaluateAll(list=>list.map(o=>o.value));
 assert.equal(options.length,51);
 for(const value of options){
   await menu.selectOption(value);
   await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
 }
 await menu.selectOption('axis_302');
 await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
 await page.locator('#mark').click();
 const frame=page.locator('figure'),rect=await frame.boundingBox();
 for(const x of [.25,.35])await frame.click({position:{x:x*rect.width,y:180}});
 assert.match(await page.locator('#measure').innerText(),/10\.00%/);
 await page.locator('#undo').click();
 assert.equal(await page.locator('#marks span').count(),1);
 await page.locator('#clear').click();
 assert.equal(await page.locator('#marks span').count(),0);
 console.log('PASS 51 对本地图片及投影偏差、撤销与清空');
}finally{await browser.close()}

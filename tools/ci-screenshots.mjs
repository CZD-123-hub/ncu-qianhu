import {huiyuanLinks} from '../src/districtPaths.js';
import { axisViews } from '../src/axisSurvey.js';
import { preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(process.cwd(), process.env.QA_MOBILE === '1' ? '.ci-shots/phone' : '.ci-shots');
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const PORT = Number(process.env.QA_PORT || 4173);
fs.mkdirSync(OUT_DIR, { recursive: true });

// 1. Strict Cloudflare Pages 25 MB Single-File Guardrail (v28 #10!)
function assertDistFileSizes(dir) {
  const MAX_BYTES = 25 * 1024 * 1024;
  const walk = (d) => {
    for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, ent.name);
      if (ent.isDirectory()) walk(full);
      else {
        const st = fs.statSync(full);
        if (st.size >= MAX_BYTES) {
          throw new Error(`Cloudflare Pages 25 MB limit exceeded: ${full} (${(st.size / 1048576).toFixed(2)} MB)`);
        }
      }
    }
  };
  if (fs.existsSync(dir)) walk(dir);
}
assertDistFileSizes(DIST_DIR);

// 2. Exterior landmarks, seasonal lighting and public interiors.
const survey=JSON.parse(fs.readFileSync(new URL('./survey-views.json',import.meta.url),'utf8'));
// 相同视线下检查曝光、积水与材质变化。每组明示天气，防止沿用上一帧。
const conditions=['gate_guard','motto_front','red_bend','library_corner','library_front','lake_west',
  'zhengqi','wisdom_eye','stadium','gym_front','runxi_bridge','canteen_front','dorm_zone','library_shore_photo','gate_island','library_door',
  'library_lakeside','library_slope','gate_arc','gate_wings','bench_study','gate_entry','causeway','library_crossing',
  'red_path','court_arc','axis_beds','library_axis','century','gate_detail','gate_front','peace_plaza','motto_wall',
  'motto_close','runxi_lake','humanities','gym_side','canteen_side','dorm_side','medical_campus']
  .flatMap(cam=>[[6.4,'clear'],[12,'clear'],[17.6,'clear'],[21,'clear'],[13,'rain'],[15,'after_rain']]
    .map(([time,weather],i)=>({cam,time,weather,file:'light_'+cam+'_'+i})));
// 新楼逐批验收，不增加每次发布的默认截图开销。
const wingViews=(process.env.QA_WINGS==='334'?[
  ['med_lab4',-432,7,1030,-419,10,976],['med_basic',-408,10,952,-404,21,918],
  ['hospital_front',787,5,-992,787,6,-1029],['mall_front',646,9,-1181,646,12.5,-1216],
  ['econ_front',-326,5,-152,-326,9,-171],['law_front',-374,6,-310,-374,15,-334],
  ['dorm_v334',-602,7,-134,-602,10,-170],['rotunda_v334',-335,6,-582,-335,8,-633],
  ['software_front',512,8,-866,512,14,-898],
]:process.env.QA_WINGS==='312'?[
  ['long_side',-182,8,-850,-222,9,-880],['gallery_side',-390,5,-405,-368,8,-432],
  ['north_stair',289,4,-1072,305,10,-1051],['eye_entry',309,3,-970,300,5,-990],
]:process.env.QA_WINGS==='308'?[
  ['civil',628,4,-604,633,18,-669],['civil_arch',628,3,-643,628,9,-669],
  ['civil_sign',660,14,-622,660,28,-661],['mech_front',642,16,-654,640,22,-676],
  ['civil_air',607,102,-586,645,8,-711],['mechanical',696,5,-681,652,10,-684],
  ['mech_college',645,4,-804,644,10,-764],['mech_air',681,57,-812,652,8,-748],
  ['science',-389,4,-622,-411,16,-656],['stair',-388,3,-628,-386,9,-645],
  ['science_air',-373,96,-570,-339,7,-643],['life',-257,5,-811,-263,10,-770],
  ['lab',-393,3,-515,-400,11,-544],['lab_air',-445,45,-500,-405,9,-544],
  ['atrium',-335,3,-585,-335,7,-633],['atrium_door',-335,3,-606,-335,5,-616],
  ['huiyuan_walk',295,3,-970,300,7,-991],['huiyuan_side',274,3,-967,304,9,-992],
  ['huiyuan_west',252,3,-978,213,4,-978],['huiyuan_east',350,3,-977,353,3,-998],
  ['solar_air',1130,141,-685,1289,12,-698],['mat_entry',-214,3,-632,-254,9,-632],['info_entry',533,3,-917,500,10,-917],
  ['env',-365,5,-570,-370,9,-607],['mat',-297,5,-575,-297,9,-607],
  ['arts_roof',-157,38,-109,-130,8,-152],['arts_front',-151,4,-116,-144,8,-151],
  ['pool_front',847,5,-1068,905,8,-1086],['pool_gate',854,3,-1072,875,4,-1076]
]:[
  ['office',257,4,-263,314,8,-268],['office_door',287,3,-267,304,4,-266],
  ['office_air',247,60,-225,319,6,-275],['office_side',291,6,-221,310,8,-248],
  ['pool',863,6,-1138,915,8,-1087],['pool_door',854,3,-1072,874,3.4,-1076],
  ['pool_air',928,106,-988,945,4,-1097],['pool_side',979,4,-1162,975,7,-1112],
  ['tech',181,5,-1019,165,15,-1071],['tech_door',118,3,-1040,118,7,-1062],
  ['tech_air',147,95,-976,118,0,-1100],['tech_bridge',154,4,-1100,118,10,-1100],
  ['arts',-112,4,-100,-130,8,-151],['arts_side',-96,5,-139,-116,8,-150],
  ['arts_air',-92,63,-103,-134,3,-153],['arts_wing',-157,3,-113,-144,9,-139],
  ['concert',-135,3,-108,-135,5,-133],['concert_door',-135,2.6,-119,-135,4,-130],
  ['concert_side',-124,3,-123,-135,4,-131],['concert_arcade',-140,2.5,-125,-135,3,-132],
]).map(([file,...aerial])=>({file,aerial,cam:{x:aerial[0],z:aerial[2],yaw:0},fov:60}));
const SHOTS = [
  ...(process.env.QA_WINGS ? wingViews : []),
  ...survey.map(([second,cam,label,aerial,fov],i)=>({fov,file:'survey_'+(second??'site')+'_'+i,cam,aerial})),
  {file:'west_plinth',cam:'library_front',aerial:[-250,30,-251,-164,18,-264]},
  {file:'island_relief',cam:'gate_guard',aerial:[188,12,-124,191,.6,-159]},
  { file: 'gate_arc', cam: 'gate_arc' },
  { file: 'gate_island', cam: 'gate_island' },
  { file: 'gate_wings', cam: 'gate_wings' },
  { file: 'motto_front', cam: 'motto_front' },
  ...conditions,
  { file:'gate_golden',cam:'gate_front',time:17.5,weather:'clear',season:'summer' },
  { file:'court_overcast',cam:'court_arc',time:14,weather:'overcast' },
  { file:'glass_after_rain',cam:'library_front',aerial:[-38,9,-148,-132,29,-252],time:15.5,weather:'after_rain' },
  { file:'window_detail',cam:'humanities',aerial:[-360,5.3,-275,-372,6,-283],time:10.3,weather:'clear' },
  { file:'window_evening',cam:'humanities',aerial:[-360,5.3,-275,-372,6,-283],time:20.5,weather:'clear' },
  { file:'humanities_shadows',cam:'humanities',time:9,weather:'clear' },
  { file: 'gate_front', cam: 'gate_front' },
  { file:'gate_companions', cam:'gate_front', pair:true },
  { file: 'bench_study', cam: 'bench_study' },
  { file: 'shuttle_ride', shuttle: true },
  { file: 'gate_entry', cam: 'gate_entry' },
  { file: 'gate_guard', cam: 'gate_guard' },
  { file: 'gate_court', cam: 'gate_court' },
  { file: 'gate_garden', cam: 'gate_garden' },
  { file: 'gate_booth', cam: 'gate_booth' },
  { file: 'gate_lane', cam: 'gate_lane' },
  { file: 'gate_lawn', cam: 'gate_lawn' },
  { file: 'gate_verge', cam: 'gate_verge' },
  { file: 'gate_exit', cam: 'gate_exit' },
  { file: 'causeway', cam: 'causeway' },
  { file: 'red_path', cam: 'red_path' },
  { file: 'library_crossing', cam:'library_crossing' },
  { file:'red_bend', cam:'red_bend' },
  { file:'court_arc', cam:'court_arc' },
  { file:'axis_beds', cam:'axis_beds',time:9,weather:'clear' },
  { file:'bed_canopy',cam:'axis_beds',aerial:[23,4.1,-282,28,8.2,-288],time:10,weather:'clear' },
  { file:'bed_moon',cam:'axis_beds',aerial:[23,4.1,-282,28,8.2,-288],time:21,weather:'clear' },
  { file:'tree_base',cam:'axis_beds',aerial:[26.2,4.28,-286.3,28,3.85,-288],time:10,weather:'clear' },
  { file:'stone_wet',cam:'axis_beds',aerial:[24,3.32,-282,26,2.43,-283.6],time:15,weather:'after_rain' },
  { file:'stone_dry',cam:'axis_beds',aerial:[24,3.32,-282,26,2.43,-283.6],time:15,weather:'clear' },
  { file:'bed_foliage',cam:'axis_beds',aerial:[24,3.85,-284,26,3.13,-286.4],time:9,weather:'clear' },
  ...axisViews.map(([second,aerial])=>({file:'axis_'+second,cam:'red_path',aerial})),
  { file: 'library_axis', cam: 'library_axis' },
  { file: 'century', cam: 'century' },
  { file: 'gate_detail', cam: 'gate_detail' },
  { file: 'peace_plaza', cam: 'peace_plaza' },
  { file: 'motto_close', cam: 'motto_close' },
  { file: 'stadium', cam: 'stadium' },
  { file: 'motto_wall', cam: 'motto_wall' },
  { file:'library_corner',cam:'library_corner',time:14 },
  { file:'library_west',cam:'library_front',aerial:[-226,36,-268,-134,42,-265],time:15 },
  { file:'library_return',cam:'library_front',aerial:[-198,33,-328,-133,42,-264],time:15 },
  { file:'library_north',cam:'library_crossing',aerial:[-130,20,-351,-133,36,-264],time:12 },
  ...(process.env.QA_WINGS==='312'?['teaching_1','teaching_2'].map(cam=>({file:cam,cam})):[]),
  ...['exchange_west','exchange_hall','information','teaching_north'].map(cam=>({file:cam,cam})),
  { file: 'library_front', cam: 'library_front' },
  { file: 'library_door', cam: 'library_door' },
  // 对照 ncu_library.jpg 的斜向构图，并从门前抬头检查楼板与门楣净空。
  { file: 'library_shore_photo', cam:'library_shore_photo' },
  { file: 'library_lakeside', cam:'library_lakeside' },
  { file: 'library_slope', cam:'library_slope' },
  { file: 'library_waterfront', cam:'library_front', aerial:[-20,2.4,-104,-127,23,-247] },
  { file: 'library_bank', cam:'library_front', aerial:[-42,2.25,-148,-60,1.05,-161] },
  { file:'bridge_stride', cam:'runxi_bridge', gait:true },
  { file:'bridge_shoes', cam:'runxi_bridge', gait:true },
  { file:'runxi_join', cam:'runxi_bridge', aerial:[375,3.48,-1217.1,371,2.14,-1218] },
  { file:'axis_kerb', cam:'library_crossing', aerial:[-111,3.65,-312,-103,2.45,-310.5] },
  { file:'wall_approach', cam:'motto_wall', aerial:[154,4.1,-316,149,2.5,-307] },
  { file: 'runxi_bank', cam:'runxi_bridge', aerial:[338,2.15,-1231,355,1.2,-1239] },
  { file: 'shore_grass', cam:'library_front', aerial:[-52,3.68,-168,-44,1.1,-158] },
  { file: 'library_oblique', cam:'library_front', aerial:[-38,9,-148,-132,29,-252] },
  { file: 'library_header', cam:'library_door', aerial:[-113.8,5.4,-263.1,-118,6.62,-264] },
  { file: 'zhengqi', cam: 'zhengqi' },
  { file: 'wisdom_eye', cam: 'wisdom_eye' },
  { file: 'runxi_bridge', cam: 'runxi_bridge' },
  {"file":"court_south","cam":"court_south"},
  {"file":"court_north","cam":"court_north"},
  {"file":"gym_steps","cam":"gym_steps"},
  {"file":"gym_east","cam":"gym_east"},
  {"file":"dorm_link","cam":"dorm_link"},
  {"file":"fangyin","cam":"fangyin"},
  {"file":"tianyou","cam":"tianyou"},
  {"file":"lake_west","cam":"lake_west"},
  {"file":"lake_return","cam":"lake_return"},
  {"file":"axis_return","cam":"axis_return"},
  { file: 'gym_front', cam: 'gym_front' },
  { file: 'gym_side', cam: 'gym_side' },
  { file: 'canteen_front', cam: 'canteen_front' },
  { file: 'canteen_side', cam: 'canteen_side' },
  { file: 'dorm_zone', cam: 'dorm_zone' },
  { file: 'dorm_side', cam: 'dorm_side' },
  { file: 'medical_campus', cam: 'medical_campus' },
  { file: 'humanities', cam: 'humanities' },
  { file: 'zhihua', cam: 'zhihua' },
  { file: 'cainiao', cam: 'cainiao' },
  { file: 'library_autumn', cam: 'library_front', season: 'autumn' },
  { file: 'library_rain', cam: 'library_front', weather: 'rain', season: 'summer' },
  { file: 'shore_rain', cam:'library_slope', weather:'rain', time:14 },
  { file: 'library_dawn', cam: 'library_front', weather: 'clear', time: 6.1 },
  { file: 'library_sunset', cam: 'library_front', weather: 'clear', time: 18.65 },
  { file: 'library_night', cam: 'library_front', weather: 'clear', time: 21.0 },
  { file: 'shore_night', cam:'library_lakeside', weather:'clear', time:21 },
  { file: 'interior_library', interior: 'library', time: 10.2 },
  { file: 'interior_canteen', interior: 'canteen', time: 10.2 },
  { file: 'interior_classroom', interior: 'classroom', time: 10.2 },
  { file: 'interior_gym', interior: 'gym', time: 10.2 },
  { file: 'interior_dorm', interior: 'dorm', time: 10.2 },
  { file:'west_day',interior:'library',eye:[0,-8.4,0,-.08],time:16 },
  { file:'east_upper',interior:'library',annex:'library5',eye:[0,-8.4,0,-.13],time:9 },
  { file:'west_night',interior:'library',eye:[0,-5.1,0,-.12],time:21 },
  { file:'west_rain',interior:'library',eye:[0,-5.1,0,-.12],time:15,weather:'rain' },
  { file:'study_notes',interior:'library',eye:[1.3,.32,-1.24,-.49] },
  { file:'study_sip',time:10.2,interior:'library',eye:[5.63,-6.24,1.9,-.51] },
  { file:'study_keys', time:10.2,interior:'library',eye:[5.63,-6.24,1.9,-.51] },
  { file:'study_phone',interior:'library',eye:[-1.43,-3.54,1.9,-.49] },
  { file:'study_book',interior:'library',eye:[-5.41,-6.76,-1.24,-.49] },
  { file:'study_upper',interior:'library',annex:'library5',eye:[5.25,-5.76,1.9,-.51] },
  { file:'lift_indicator',interior:'library',eye:[-11,8.85,Math.PI,.2] },
  { file:'walking_stairs',interior:'library',annex:'stairs',eye:[-3.75,4.8,0,.18] },
  { file:'dorm_room',interior:'dorm',annex:'sampleDorm',eye:[0,4,0,-.13] },
  { file:'laundry',interior:'dorm',annex:'laundry',eye:[0,4.6,0,-.15] },
  { file:'computer_lab',interior:'classroom',annex:'lab',eye:[0,4.8,0,-.12] },
  { file:'lecture_listen',interior:'classroom',eye:[-5.9,3, -.78,-.11],time:8.25,seconds:6 },
  { file:'lunch_pickup',interior:'canteen',eye:[-8.6,-4.65,-.98,-.2],time:11.9,seconds:2.15 },
  ...['gate_front','gate_guard','peace_plaza','motto_front','library_front','lake_west','dorm_zone','gym_front'].flatMap(cam=>
    [['spring',7.2,'overcast'],['summer',13,'rain'],['autumn',17,'after_rain'],['winter',20,'clear']]
      .map(([season,time,weather])=>({cam,season,time,weather,file:'cycle_'+cam+'_'+season}))),
  { file:'canteen_line',interior:'canteen',eye:[-6.15,.2,0,-.15] },
];

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Preview server failed to respond at ${url}`);
}

const server=await preview({preview:{host:'127.0.0.1',port:PORT,strictPort:true}});
try {
  const baseUrl = `http://127.0.0.1:${PORT}`;
  await waitForServer(baseUrl);

  const { chromium } = await import('playwright');
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_BIN || undefined,
    args: process.env.QA_NATIVE_GPU ? [] : [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  });
  const mobile = process.env.QA_MOBILE === '1';
  const page = await browser.newPage(mobile
    ? { viewport: {width: 390,height: 844}, isMobile:true, hasTouch:true }
    : { viewport: {width: 1024,height: 576} });
  const errors = [];
  const failedReqs = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('requestfailed', (req) => failedReqs.push(`FAILED ${req.url()} (${req.failure()?.errorText || 'err'})`));
  page.on('response', (res) => {
    if (res.status() >= 400) failedReqs.push(`HTTP ${res.status()} ${res.url()}`);
  });

  const testQuality = process.env.QA_QUALITY || (mobile ? 'low' : 'medium');
  await page.goto(`${baseUrl}/?cam=gate_front&clean=1&quality=${testQuality}${mobile ? '&view=first' : ''}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => document.querySelector('#loading-screen.is-error') ||
    (Boolean(window.__captureJpeg) && !document.getElementById('loading-screen')), undefined, {timeout:210000});
  const startupError = await page.locator('#loading-screen.is-error #loading-text').textContent({timeout:1000}).catch(()=>null);
  if (startupError) throw new Error(startupError);
  await page.evaluate(() => window.__setPaused(true));
  await page.waitForTimeout(300);

  if(process.env.QA_HUIYUAN==='1'){
    const walks=await page.evaluate(paths=>paths.map(points=>{
      const {physics}=window.__gta;
      physics.teleport(points[0][0],undefined,points[0][1]);
      let length=0,fall=0,y=physics.terrain.getWalkHeight(...points[0]);
      for(let i=1;i<points.length;i++){
        const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z;
        const span=Math.hypot(dx,dz),steps=Math.ceil(span/.09);
        for(let j=1;j<=steps;j++){
          const q=physics.movePlayer(dx/steps,-.22,dz/steps);
          fall=Math.max(fall,Math.abs(y-q.y));y=q.y;
          if(!q.grounded||Math.hypot(q.x-x-j*dx/steps,q.z-z-j*dz/steps)>.3||fall>.28)
            return {failed:true,x:q.x,z:q.z,y,fall};
        }
        length+=span;
      }
      return {length,fall};
    }),[...huiyuanLinks.map(p=>[[300,-980.6],[p[0][0]+Math.sign(300-p[0][0])*2,-980.6],...p]),[[-226,-632],[-292,-632]]]);
    console.log('主教西、东、材料门洞',JSON.stringify(walks));
    if(walks.some(w=>w.failed))errors.push('连续步行回归失败');
  }
  const requested = (process.env.QA_VIEWS || undefined)?.split(',') || (process.env.QA_WINGS ? wingViews.map(s=>s.file) : null);
  const views = requested ? SHOTS.filter(shot=>requested.includes(shot.file))
    : mobile && process.env.QA_ALL !== '1' ? SHOTS.filter(shot=>!shot.file.endsWith('_side')) : SHOTS;
  if (!views.length || requested?.some(name=>!views.some(shot=>shot.file===name))) {
    throw new Error('找不到指定截图机位');
  }
  for (const shot of views) {
    if (shot.interior) await page.evaluate(() => { window.__setSeason?.('summer'); window.__setWeather?.('clear'); });
    if (shot.season) await page.evaluate((s) => window.__setSeason?.(s), shot.season);
    if (shot.weather) await page.evaluate((w) => window.__setWeather?.(w), shot.weather);
    if (shot.time !== undefined) await page.evaluate((h) => window.__setTime?.(h), shot.time);
    if (shot.interior) {
      await page.evaluate((id) => window.__enterInterior?.(id), shot.interior);
      if(shot.eye)await page.evaluate(({annex,eye,time,seconds=0})=>{
        const {player,physics,interiors}=window.__gta;
        if(annex){interiors.enter(annex);physics.syncWorld();}
        if(player.mode!=='first')player.toggleMode();
        player.teleport(eye[0],eye[1],eye[2],undefined,eye[3]);
        interiors.hour=time??window.__gta.env.timeHours;
        for(let i=0;i<20+Math.round(seconds/.04);i++)interiors.update(.04,i*.04);
      },shot);
      await page.waitForTimeout(300);
    } else if (shot.shuttle) {
      await page.evaluate(() => {
        if (!window.__boardShuttle()) throw new Error('无法乘坐观光车');
      });
    } else if (shot.cam) {
      await page.evaluate((c) => window.__setCam?.(c), shot.cam);
      if (shot.time !== undefined || shot.weather) await page.waitForTimeout(450);
    }
    if (!shot.interior) await page.evaluate(() => window.__prepareDetail());
    if (wingViews.includes(shot)){
      await page.evaluate(() => window.__prepareDetail());
      shot.aerial=await page.evaluate(([x,h,z,u,v,w])=>{
        const t=window.__gta.physics.terrain;
        return [x,t.getWalkHeight(x,z)+(h<4?1.72:h),z,u,t.getHeight(u,w)+v,w];
      },shot.aerial);
    }
    // 竖屏从读者局部坐标取侧前方，确保手和学习用品都在画面里。
    if(shot.file==='study_notes'||shot.file==='study_sip'||mobile&&shot.file.startsWith('study_')){
      const kind={study_notes:'notes',study_sip:'laptop',study_keys:'laptop',study_phone:'phone',study_book:'book',study_upper:'laptop'}[shot.file];
      shot.aerial=await page.evaluate(({kind,sip})=>{
        const actor=__gta.interiors.interiorNpcs.find(n=>(kind==='notes'?n.inst.pen:n.inst.studyKind===kind)&&!n.inst.visitor)?.inst;
        if(!actor)throw Error('缺少目标读者 '+kind);
        if(sip){
          const r=__gta.interiors;
          for(let i=0;i<700&&actor.cup.rotation.x<.979;i++)r.update(.04,i*.04);
          if(actor.cup.rotation.x<.979)throw Error('未举杯');
        }
        const point=(x,y,z)=>actor.root.localToWorld(actor.root.position.clone().set(x,y,z)).toArray();
        if(sip)return [...point(-1.15,1.48,-1.05),...point(0,1.2,-.27)];
        return [...point(1.35,1.4,-.95),...point(0,1.02,-.32)];
      },{kind,sip:shot.file==='study_sip'});
    }
    if(shot.pair){
      shot.aerial=await page.evaluate(mobile=>{
        const {characters:c,player}=__gta;
        for(let i=0;i<60;i++)c.update(.04,player.pos,false,10.2,'clear');
        const b=c.pedestrians.find(p=>p.leader),a=b?.leader;
        if(!a?.inst.root.visible||!b.inst.root.visible)throw Error('正门缺少同行者');
        const x=(a.wx+b.wx)/2,y=a.inst.root.position.y,z=(a.wz+b.wz)/2;
        return [x+1.28,y+1.42,z-(mobile?4.6:3.1),x,y+.94,z];
      },mobile);
    }
    if(shot.gait){
      shot.aerial=await page.evaluate(({close,mobile})=>{
        const {characters,player}=__gta;
        for(let i=0;i<12;i++)characters.update(1/60,player.pos,false,10,'clear');
        // 行人在栈道东端可能暂时走出桥面，按实时时间步等待同一批行人折返。
        let actor;
        for(let step=0;step<=600;step++){
          actor=characters.pedestrians.filter(p=>p.inst.root.visible&&Math.abs(p.wz+1218)<1.6&&p.wx>340&&p.wx<373)
            .sort((a,b)=>Math.abs(a.wx-350)-Math.abs(b.wx-350))[0];
          if(actor)break;
          characters.update(.04,player.pos,false,10,'clear');
        }
        if(!actor?.inst.feet)throw Error('润溪湖缺少近景步行者');
        const {x,y,z}=actor.inst.root.position;
        const side=z>-1218?-1:1;
        if(close){
          const {lFoot,rFoot}=actor.inst.bones;
          const point=()=>actor.inst.root.position.clone();
          const mid=lFoot.getWorldPosition(point()).lerp(rFoot.getWorldPosition(point()),.5);
          return [mid.x-(mobile ? 1.08 : .61),mid.y+.27,mid.z+side*(mobile ? 1.83 : 1.03),mid.x,mid.y,mid.z];
        }
        return [x-1.88,y+1.27,z+side*2.22,x,y+.89,z];
      },{close:shot.file==='bridge_shoes',mobile});
    }
    // 竖屏窄视野单独对准水池，横屏保留航拍中的塔楼和广场。
    const eye=mobile&&shot.file==='axis_302'?[218,16,-291,190,6,-266]:shot.aerial;
    const dataUrl = await page.evaluate(eye => window.__captureJpeg(.84,eye.coords,eye.fov),{coords:eye,fov:shot.fov});
    if (!shot.interior) {
      const alignment=await page.evaluate(()=>{
        const {sun,sunDir}=window.__gta.env;
        return sun.position.clone().sub(sun.target.position).normalize().dot(sunDir);
      });
      if(!(alignment>0.999)) errors.push('Sun mismatch '+shot.file);
    }
    const b64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');
    const buf = Buffer.from(b64, 'base64');
    fs.writeFileSync(path.join(OUT_DIR, `${shot.file}.jpg`), buf);
    const stats = await page.evaluate(() => (window.__perfStats ? window.__perfStats() : {}));
    fs.writeFileSync(path.join(OUT_DIR, shot.file+'.stats.json'),JSON.stringify(stats,null,2));
    console.log(`Captured ${shot.file}.jpg (${(buf.length / 1024).toFixed(1)} KB) | calls=${stats.calls} tris=${stats.triangles}`);
  }

  await browser.close();

  // Strict CI zero-error & zero-404 gates!
  if (failedReqs.length) {
    throw new Error(`Failed network requests (${failedReqs.length}):\n${failedReqs.slice(0, 8).join('\n')}`);
  }
  if (errors.length) {
    throw new Error(`Console/Page errors (${errors.length}):\n${errors.slice(0, 8).join('\n')}`);
  }
  console.log(`CI QA PASS: ${views.length} views captured, 0 console errors, 0 failed network requests, all dist files < 25 MB.`);
} finally {
  await server.close();
}

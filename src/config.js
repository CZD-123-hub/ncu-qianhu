import { gateAnchor } from './entranceProfile.js';
import { wallAnchor } from './campusAxis.js';

export const QUALITY_PRESETS = {
  low: {
    id: 'low',
    label: '省电流畅',
    dpr: 1.0,
    shadows: false,
    shadowSize: 1024,
    shadowRange: 36,
    viewDist: 820,
    treeCount: 900,
    grassCount: 1400,
    rainCount: 350,
    gtao: false,
    antialias: false,
  },
  medium: {
    id: 'medium',
    label: '均衡流畅',
    dpr: 1.0,
    shadows: true,
    shadowSize: 2048,
    shadowRange: 24,
    viewDist: 1050,
    treeCount: 1250,
    grassCount: 2600,
    rainCount: 550,
    gtao: false,
    antialias: true,
  },
  high: {
    id: 'high',
    label: '高画质',
    dpr: 1.35,
    shadows: true,
    shadowSize: 2048,
    shadowRange: 28,
    viewDist: 1450,
    treeCount: 2000,
    grassCount: 6000,
    rainCount: 900,
    gtao: false,
    antialias: true,
  },
};

export function detectQuality() {
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth < 820;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  if (isMobile) {
    if (cores >= 6 && mem >= 6) return QUALITY_PRESETS.medium;
    return QUALITY_PRESETS.low;
  }
  return QUALITY_PRESETS.medium;
}

/**
 * Core campus landmarks & teleport points (local meters, x = east, z = south).
 * Coordinates match real Qianhu Campus satellite geometry; spawns place the visitor
 * directly on photographic granite plazas facing each landmark at cinematic framing.
 */
export const LANDMARKS = [
  {
    id: 'main_gate',
    name: '正校门（亚洲第一大门）',
    tag: '核心地标',
    ...gateAnchor,
    // Directly on the warm granite plaza facing the real pure-white twin-pier portal (matching ref/wiki_0.jpg framing!)
    spawn: { x: 191, z: -64, yaw: 0 },
    radius: 108,
    excludeRadius: 88,
    pad: [98, 98, 2.35],
    desc: '世界和平女神像坐落在门前绿岛。学府大道 999 号前湖校区一号门，全长 323 米的半圆形弧形敞开式大门，融入“三江汇合”历史文脉，是南昌大学最著名的地标。',
  },
  {
    id: 'peace_plaza',
    name: '中心广场',
    tag: '核心地标',
    x: 190,
    z: -266,
    spawn: { x: 190, z: -239, yaw: 0.0 },
    radius: 56,
    excludeRadius: 34,
    pad: [46, 46, 2.35],
    desc: '穿过正门仪仗桥后迎面展开的迎宾核心广场，中央设有红色花形雕塑与倒影水池，西接世纪广场直望图书馆。',
  },
  {
    id: 'motto_wall',
    name: '校训文化墙（格物致新）',
    tag: '核心地标',
    ...wallAnchor,
    spawn: { x: 197.5, z: -318.0, yaw: 0.25 },
    radius: 42,
    excludeRadius: 34,
    pad: [58, 38, 2.35],
    desc: '矗立于前湖主轴北侧山林前的标志性校训文化墙，连绵山峦折线印度红花岗岩长墙中央高悬青花白底樟树校徽，两侧镌刻华文行楷贴金“格物致新、厚德泽人”八字校训，前拥四层同心绿篱红花坛与汀步草坪。',
  },
  {
    id: 'library',
    name: '前湖校区图书馆',
    tag: '可进室内',
    x: -133,
    z: -264,
    spawn: { x: -58, z: -248, yaw: 1.35 },
    radius: 86,
    excludeRadius: 34,
    pad: [110, 56, 2.35],
    interiorId: 'library',
    desc: '21 层高耸挺拔的前湖校区最高地标建筑，东向正对世纪广场与主轴线，正面题有范曾先生所书金色“图书馆”大字，可进入大厅与阅览区参观。',
  },
  {
    id: 'zhengqi_plaza',
    name: '正气广场',
    tag: '核心地标',
    x: 481.5,
    z: -539.5,
    spawn: { x: 481.5, z: -492, yaw: 0.0 },
    radius: 102,
    excludeRadius: 92,
    desc: '半径 92 米、深 5.5 米的标志性圆形下沉式广场，紧邻龙腾湖，中央矗立“中华正气龙”雕塑与贝莲喷泉，气势恢宏。',
  },
  {
    id: 'wisdom_eye',
    name: '智慧之眼（主教学楼）',
    tag: '可进室内',
    x: 300,
    z: -990,
    spawn: { x: 304.0, z: -958.0, yaw: 0.12 },
    radius: 66,
    excludeRadius: 48,
    pad: [52, 46, 2.2],
    interiorId: 'classroom',
    desc: '临润溪湖而建的标志性现代主教学楼，俯视恰似睁开的眼睛，中央庭院盘旋着著名的双螺旋楼梯，可进入走廊与阶梯教室参观。',
  },
  {
    id: 'runxi_lake',
    name: '润溪湖 & 湖畔观景亭',
    tag: '山水景观',
    x: 385,
    z: -1218,
    spawn: { x: 374.5, z: -1214.0, yaw: -1.32 },
    radius: 54,
    excludeRadius: 20,
    pad: [18, 12, 1.35],
    desc: '前湖校区水域风光最秀丽的润溪湖畔，南望润溪湖主桥与智慧之眼，碧波荡漾、垂柳依依，设有湖畔木栈道、观景亭与白石拱桥。',
  },
  {
    id: 'stadium',
    name: '白帆体育场',
    tag: '体育地标',
    x: 1038,
    z: -831,
    spawn: { x: 1044, z: -762, yaw: 0.80 },
    radius: 112,
    excludeRadius: 115,
    pad: [88, 110, 2.4],
    desc: '校区东侧主运动场，西侧看台采用标志性的“白帆”张拉膜造型，寓意乘风破浪，标准 400 米红色塑胶跑道环绕绿茵球场。',
  },
  {
    id: 'gym_arena',
    name: '综合体育馆',
    tag: '可进室内',
    x: 998,
    z: -544,
    spawn: { x: 1007.2, z: -460, yaw: 0.0 },
    radius: 88,
    excludeRadius: 64,
    pad: [58, 94, 2.4],
    interiorId: 'gym',
    desc: '紧邻二号门与白帆体育场。正面银檐下是蓝灰色玻璃门厅和双跑台阶，侧面可见波形屋盖与白色斜撑。',
  },
  {
    id: 'canteen',
    name: '学生食堂（修贤广场）',
    tag: '可进室内',
    x: -487,
    z: -250,
    spawn: { x: -435, z: -254, yaw: 1.57 },
    radius: 52,
    excludeRadius: 36,
    pad: [57, 39, 2.35],
    interiorId: 'canteen',
    desc: '位于修贤广场一侧的三层学生食堂。浅色墙面配粉褐色窗套和竖式标牌，可进入用餐大厅。',
  },
  {
    id: 'dorm_zone',
    name: '修贤园学生公寓',
    tag: '可进室内',
    x: -524,
    z: -170,
    spawn: { x: -524, z: -128, yaw: 0.0 },
    radius: 58,
    excludeRadius: 34,
    pad: [48, 52, 2.35],
    interiorId: 'dorm',
    desc: '修贤园的一栋六层学生公寓，米白墙面搭配封闭阳台、砖红墙脚和端墙通风窗，可进入一层公共大厅与走廊。',
  },
  {
    id: 'medical_campus',
    name: '医学部（南院）',
    tag: '校园片区',
    x: -581,
    z: 1002,
    spawn: { x: -581, z: 960, yaw: 3.14 },
    radius: 70,
    excludeRadius: 0,
    desc: '位于前湖校区南部的医学部片区，拥有湖心岛广场、传统坡顶建筑群与独立运动场，绿树成荫、静谧优雅。',
  },
];

export const INTERIORS_META = {
  library: { id: 'library', name: '前湖图书馆 · 大厅与阅览区', spawn: [0, 0, 5.8], yaw: 0 },
  classroom: { id: 'classroom', name: '智慧之眼 · 走廊与阶梯教室', spawn: [-2.6, 0, 4.4], yaw: -0.58 },
  canteen: { id: 'canteen', name: '前湖学生食堂 · 用餐大厅', spawn: [0, 0, 5.4], yaw: 0 },
  gym: { id: 'gym', name: '综合体育馆 · 室内篮球场', spawn: [0, 0, 6.4], yaw: 0 },
  dorm: { id: 'dorm', name: '学生宿舍楼 · 公共大厅与走廊', spawn: [-4.6, 0, 1.4], yaw: -1.48 },
};

/**
 * Comparison camera viewpoints accessible via `?cam=<id>` or `window.__setCam(id)`.
 * Used by mobile/desktop visual regression tests and GitHub Actions CI screenshots.
 */
export const CAM_PRESETS = {
  gate_arc: {id:'gate_arc',label:'红廊与棕榈树池',x:153,z:-42,yaw:0.98,pitch:0.12,minAspect:1.12},
  gate_island: {id:'gate_island',label:'世界和平女神像',x:191,z:-60,yaw:Math.PI,pitch:0.16,minAspect:0.85},
  gate_wings: {id:'gate_wings',label:'正校门红白交界',x:191,z:-47,yaw:0.42,pitch:0.095,minAspect:1.25},
  motto_front: {id:'motto_front',label:'校训墙正立面',x:190,z:-308,yaw:0,pitch:0.025,minAspect:0.98},
  bench_study: {id:'bench_study',label:'世纪广场长椅',x:-80.6,z:-239.5,yaw:.65,pitch:-.29,minAspect:.82},
  gate_entry: {id:'gate_entry',label:'一号门内侧',x:198,z:-106,yaw:0,pitch:0},
  gate_guard: {id:'gate_guard',label:'一号门岗亭',x:197.5,z:-154,yaw:-0.08,pitch:0.025,minAspect:0.88},
  causeway: { id: 'causeway', label: '迎宾步道', x:198, z:-142, yaw:0, pitch:0.015 },
  library_crossing:{id:'library_crossing',label:'红道至图书馆过街口',x:-103,z:-322.5,yaw:Math.PI,pitch:-.14},
  red_path: {id:'red_path',label:'校训墙至图书馆红色步道',x:181,z:-318.23,yaw:1.55,pitch:0.01},
  library_axis: {id:'library_axis',label:'图书馆前广场',x:-31,z:-264,yaw:1.57,pitch:0.19},
  century: { id: 'century', label: '世纪广场步道', x:123, z:-258, yaw:1.54, pitch:0.08 },
  gate_detail: { id:'gate_detail', label:'校名与门柱', x:191, z:-76, yaw:0, pitch:0.21, minAspect:0.70 },
  gate_front: { id: 'gate_front', label: '正校门', x: 191, z: -64, yaw: 0, pitch: -0.04 },
  peace_plaza: { id: 'peace_plaza', label: '中心广场', x: 205.0, z: -237.0, yaw: 0.48, pitch: 0.08 },
  motto_wall: { id: 'motto_wall', label: '校训文化墙', x: 197.5, z: -318.0, yaw: 0.25, pitch: 0.02 },
  motto_close: { id: 'motto_close', label: '校训文化墙近景', x: 190.0, z: -327.5, yaw: 0.0, pitch: 0.05 },
  library_front: { id: 'library_front', label: '前湖图书馆全景', x: -24.0, z: -251.0, yaw: 1.45, pitch: 0.22 },
  library_door: { id: 'library_door', label: '图书馆门前台阶', x: -115.6, z: -264.0, yaw: 1.57, pitch: -0.02 },
  zhengqi: { id: 'zhengqi', label: '正气广场', x: 481.5, z: -492.0, yaw: 0.0, pitch: 0.02 },
  wisdom_eye: { id: 'wisdom_eye', label: '智慧之眼主楼', x: 304.0, z: -958.0, yaw: 0.12, pitch: 0.10 },
  runxi_bridge: { id: 'runxi_bridge', label: '润溪湖亭与拱桥', x: 346.5, z: -1218.0, yaw: -1.48, pitch: -0.04 },
  runxi_lake: { id: 'runxi_lake', label: '润溪湖与亲水栈道', x: 346.5, z: -1218.0, yaw: -1.48, pitch: -0.04 },
  humanities: { id: 'humanities', label: '人文楼与玻璃连廊', x: -353.5, z: -265.0, yaw: 1.57, pitch: 0.15 },
  zhihua: { id: 'zhihua', label: '智华科技楼与连廊', x: 162.0, z: -1100.0, yaw: 1.57, pitch: 0.14 },
  gym_front: { id: 'gym_front', label: '综合体育馆', x: 998.0, z: -460.0, yaw: 0.0, pitch: 0.03 },
  gym_side: { id: 'gym_side', label: '综合体育馆侧面', x: 930.0, z: -479.0, yaw: -0.81, pitch: 0.08 },
  stadium: { id: 'stadium', label: '白帆体育场', x: 1044.0, z: -762.0, yaw: 0.80, pitch: 0.10 },
  canteen_front: { id: 'canteen_front', label: '学生食堂正面', x: -433.0, z: -254.0, yaw: 1.67, pitch: 0.07 },
  canteen_side: { id: 'canteen_side', label: '学生食堂侧面', x: -438.0, z: -215.0, yaw: 0.95, pitch: 0.09 },
  dorm_zone: { id: 'dorm_zone', label: '修贤园宿舍正面', x: -526.0, z: -128.0, yaw: -0.05, pitch: 0.12 },
  dorm_side: { id: 'dorm_side', label: '修贤园宿舍端墙', x: -482.0, z: -137.0, yaw: 1.01, pitch: 0.12 },
  medical_campus: { id:'medical_campus',label:'医学部湖心广场',x:-581,z:972,yaw:Math.PI,pitch:-.08,minAspect:.79 },
  cainiao: { id: 'cainiao', label: '西区菜鸟驿站与食堂', x: -464.0, z: -196.0, yaw: 1.57, pitch: -0.02 },
};

export const BENCH_STOPS = ['gate_front', 'motto_wall', 'library_front', 'zhengqi', 'wisdom_eye', 'runxi_bridge'];

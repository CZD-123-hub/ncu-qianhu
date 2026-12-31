import {courts} from './teachingPlan.js';
// 校内米制坐标。占地来自 world.json，楼层据航拍和分区记录估算。
export const campusWings=[
  ['civil',628,-669,12,3.7],
  ['mechanical',651.5,-684,6,3.85],
  ['mech-college',643,-764,5,3.8],
  ['science',-334,-656.5,10,3.75],
  ['life',-263,-769.5,6,3.75],
  ['laboratory',-404,-544,5,4.1],
  ['rotunda',-335.5,-633,3,4.55],
  ['environment',-396.5,-604.5,5,3.9],
  ['materials',-278,-608.5,5,3.9],
  ['office-atrium',315,-266,2,4.2],
  ['office-north',313,-289,5,3.85],
  ['office-south',319,-242.5,4,3.85],
  ['pool-drum',905,-1085.5,3,5.2],
  ['pool-hall',982,-1110.5,3,5.2],
  ['zhihua-s',118,-1073.5,9,3.8],
  ['zhihua-n',118,-1127.5,8,3.8],
  ['arts',-130.5,-152,4,4.2],
  ['concert',-135.5,-132.5,2,5.4],
  // v314: 18 newly calibrated 1:1 Blender buildings (West Arts/Humanities, Library flanks, Admin/Eng gaps, East Labs, South Medical)
  ['lib-west-wing',-177,-264.5,5,3.8],
  ['lib-south-annex',-133.5,-207,4,3.9],
  ['waijing-south',-167.5,-146.5,5,3.8],
  ['journalism',-176,-178,5,3.8],
  ['humanities-east',-375,-240,5,3.85],
  ['humanities-mid',-372.5,-290.5,5,3.85],
  ['law-building',-374,-334.5,5,3.8],
  ['pubadmin-building',-372.5,-383.5,5,3.8],
  ['econ-mgmt',-326.5,-171.5,5,3.8],
  ['tourism-college',-325.5,-136.5,5,3.8],
  ['office-edu',327.5,-316.5,5,3.85],
  ['software',512.5,-898,5,3.8],
  ['civil-west',612,-696,5,3.7],
  ['east-materials',1261,-764,7,3.85],
  ['east-food',1289,-697,7,3.85],
  ['east-chem',1307,-623,7,3.85],
  ['med-teaching-1',-419,976.5,6,3.85],
  ['med-basic-lab',-404,918.5,6,3.85],
];
export const coreBlocks=[
  ...campusWings,
  ['exchange-west',-416,382,17,3.45],
  ['exchange-east',-316,381,9,3.65],
  ['exchange-west-base',-420,402,2,4.2],
  ['exchange-east-base',-308,391,2,4.2],
  ['exchange-hall',-318.5,356,2,4.85],
  ['information',490,-917.5,6,3.8],
  // 沿用两栋已描绘的五层楼占地，三翼、双翼立面对应关系为推定。
  ...courts.map(p=>[p.id,p.x,p.z,5,3.72]),
  ['teaching-north',326,-1041,5,3.72],
].map(([id,x,z,floors,rise])=>({id,x,z,floors,rise,height:floors*rise}));
export function coreBlock(b){
  return b.src==='traced'&&coreBlocks.find(p=>p.x===b.cx&&p.z===b.cz);
}
export const coreTrim={
  main_gate:['portal','checkpoint','arcade','gate-verge','gate-island','guard-kit'],peace_plaza:['court'],motto_wall:['motto'],
  library:['library-trim'],wisdom_eye:['teaching'],runxi_lake:['waterfront'],
  stadium:['grandstand'],gym_arena:['arena']
};

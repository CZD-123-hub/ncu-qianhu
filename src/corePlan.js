import {courts} from './teachingPlan.js';
// 校内米制坐标。占地来自 world.json，楼层据航拍和分区记录估算。
export const coreBlocks=[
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

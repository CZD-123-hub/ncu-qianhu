import {coreBlocks,coreTrim} from '../../src/corePlan.js';
import {execFileSync} from 'node:child_process';
const names=coreBlocks.flatMap(p=>[p.id,p.id+'.lod']).concat(Object.values(coreTrim).flat().filter(name=>name!=='guard-kit'),'arcade.lod','gate-verge.lod','gate-island.lod');
execFileSync(process.execPath,['tools/blender/pack-library.mjs',...names],{stdio:'inherit'});

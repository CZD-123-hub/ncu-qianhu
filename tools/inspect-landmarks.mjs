// Inspect all merged traced cells, landmarks, and major buildings to verify landmark placement
import { readFileSync, readdirSync } from 'node:fs';

const files = readdirSync('data/traced').filter((f) => f.endsWith('.json')).sort();
const allCells = JSON.parse(readFileSync('ref/cells/index.json', 'utf8')).map((c) => c.id);
const missing = allCells.filter((id) => !files.includes(id + '.json'));
console.log(`Traced cells: ${files.length}/${allCells.length}`, missing.length ? 'MISSING: ' + missing.join(', ') : 'COMPLETE!');

const w = JSON.parse(readFileSync('public/world/world.json', 'utf8'));
console.log(`Buildings: ${w.buildings.length}, Fields: ${w.fields.length}, Roads: ${w.roads.length}, Water: ${w.water.length}`);
console.log('\n--- ALL TRACED LANDMARKS ---');
for (const lm of w.tracedLandmarks || []) {
  console.log(`${lm.cell.padEnd(14)} (${String(lm.x).padStart(6)}, ${String(lm.z).padStart(6)})  ${lm.note}`);
}
console.log('\n--- NOTABLE / TALL / SPECIAL BUILDINGS ---');
for (const b of w.buildings || []) {
  if (b.src !== 'traced') continue;
  if ((b.floors || 0) >= 10 || ['library', 'gym', 'gate', 'canteen', 'hall', 'admin'].includes(b.kind) || b.note) {
    console.log(`${(b.cell || '').padEnd(14)} (${String(Math.round(b.cx)).padStart(6)}, ${String(Math.round(b.cz)).padStart(6)}) ${String(b.w || 'poly').padStart(4)}x${String(b.d || '').padEnd(4)} rot=${String(b.rot || 0).padStart(4)} ${b.floors || '?'}F [${b.kind}] ${b.note || ''}`);
  }
}

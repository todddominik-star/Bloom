import { generatePlanet } from './src/planetgen.js';
import { MATERIALS } from './src/materials.js';
import { PLANET1 } from './src/planet.js';
let prev = { mats: PLANET1.materials, look: 'ember' }, bad = 0, used = {};
console.log('Ember', PLANET1.materials.join(','), 'roles', JSON.stringify(PLANET1.roles));
for (let i = 1; i <= 14; i++) {
  const P = generatePlanet(1000 + i * 31337, i, 4, prev);
  const share = P.materials.filter((m) => prev.mats.includes(m));
  if (share.length) bad++;
  P.materials.forEach((m) => (used[m] = (used[m] || 0) + 1));
  for (const r of P.refiners) { if (!MATERIALS[r.output]) console.log('MISSING', r.output); }
  console.log(i, P.landmark ? 'LANDMARK' : '        ', P.lookName.padEnd(5), P.materials.join(',').padEnd(52), share.length ? 'SHARED ' + share : '', '|', P.refiners.map((r) => r.output).join(','));
  prev = { mats: P.materials, look: P.lookName };
}
console.log('bad', bad, used);

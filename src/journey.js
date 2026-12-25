// The journey: where you've been, the next planets on offer, missions and relics.
// Everything here is plain data and HTML; main.js wires it into the world.
import { MATERIALS } from './materials.js';

// Relic sets: collect every piece and the old tool comes back to life.
export const RELICS = {
  pick: { name: 'Star pickaxe', pieces: ['Star head', 'Comet haft', 'Anchor grip'], effect: 'Mines anything, 1.5× faster', color: '#ffd65a' },
  axe: { name: 'Star axe', pieces: ['Moon blade', 'Rootwood haft', 'Ember grip'], effect: 'Chops anything, 1.5× faster', color: '#7fe0a0' },
  suit: { name: 'Star suit', pieces: ['Boots', 'Gloves', 'Helmet', 'Body suit', 'Power pack'], effect: 'Twice the air', color: '#6ec6ff' },
  bag: { name: 'Star pack', pieces: ['Frame', 'Straps', 'Pouch', 'Clasp'], effect: '+50 bag space', color: '#ff9fc8' },
};
export const relicDone = (game, k) => (game.relics?.[k] || 0) >= RELICS[k].pieces.length;
export const LOOK_COLOR = { ember: '#d0603f', teal: '#2fb8a6', dusk: '#b46ad0', sand: '#cfa66c' };
const CRITTER_NAMES = ['Pip', 'Moss', 'Bibi', 'Tumble', 'Nib', 'Puddle', 'Dot', 'Wim', 'Bo', 'Fennel', 'Lulu', 'Pebble'];

function rng(seed) { let s = (Math.floor(seed) * 9301 + 49297) % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// Three ways on from here, each a different kind: a voyager's rumour of a relic, a call for help,
// and a delivery of something only this planet has.
export function makeOffers(game, P, generatePlanet) {
  const r = rng((game.seed || 7) * 31 + game.planet * 977 + 13);
  const used = new Set([...(game.visited || []), P.name]);
  const need = Object.keys(RELICS).filter((k) => !relicDone(game, k));
  // the three rewards are always different (while at least three sets are unfinished)
  const usedTools = new Set();
  const pickTool = () => {
    const fresh = need.filter((k) => !usedTools.has(k));
    const pool = fresh.length ? fresh : need;
    const k = pool.length ? pool[Math.floor(r() * pool.length)] : null;
    if (k) usedTools.add(k);
    return k;
  };
  const types = ['relic', 'help', 'delivery'];
  for (let i = types.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [types[i], types[j]] = [types[j], types[i]]; }   // same draws on every browser
  const offers = [];
  for (const type of types) {
    let best = null;
    for (let k = 0; k < 24; k++) {
      const seed = Math.floor(r() * 1e9);
      const dest = generatePlanet(seed, game.planet + 1, undefined, { mats: P.materials, look: P.lookName || 'ember' });
      if (used.has(dest.name)) continue;
      const missing = P.materials.filter((m) => !dest.materials.includes(m) && !MATERIALS[m].special);
      if (type === 'delivery' && !missing.length) { if (!best) best = { seed, dest, missing }; continue; }
      best = { seed, dest, missing }; break;
    }
    if (!best) continue;
    used.add(best.dest.name);
    const o = { seed: best.seed, name: best.dest.name, look: best.dest.lookName || 'teal', type, tool: pickTool(), landmark: !!best.dest.landmark };
    if (type === 'delivery') {
      if (best.missing.length) { o.mat = best.missing[Math.floor(r() * best.missing.length)]; o.amount = 30 + 10 * Math.min(5, game.planet); }
      else o.type = 'relic';
    }
    if (o.type === 'help') o.critter = CRITTER_NAMES[Math.floor(r() * CRITTER_NAMES.length)];
    o.piece = o.tool ? RELICS[o.tool].pieces[game.relics?.[o.tool] || 0] : null;
    offers.push(o);
  }
  return offers;
}

export function offerTitle(o) {
  return (o.landmark ? '★ Landmark world · ' : '') + ( o.type === 'relic' ? 'A voyager\'s log' : o.type === 'help' ? 'A call for help' : 'A delivery');
}
// the reward is worked out when you look (and when you fly): a set you finished meanwhile is skipped
export function rewardTool(o, game) {
  if (o.tool && !relicDone(game, o.tool)) return o.tool;
  return Object.keys(RELICS).find((k) => !relicDone(game, k)) || null;
}
export function offerText(o, P, game) {
  const reward = '';   // the reward is chosen separately (piece or upgrade)
  const big = o.landmark ? ` ${o.name} is a big landmark world, and its river is dammed up, and it has six raw materials and a star beacon tower to light. ` : '';
  if (o.type === 'relic') return big + `"Something hums inside a great rock on ${o.name}." Repair the hut's broken scanner to find it.${reward}`;
  if (o.type === 'help') return big + `"${o.critter} is trapped under a boulder on ${o.name}! Please help." The hut's scanner can find them.${reward}`;
  return big + `${o.name} needs ${o.amount} ${MATERIALS[o.mat].name.toLowerCase()}. There is none there, but ${P.name} has it: load the rocket hold before you go.${reward}`;
}
export const offerIcon = (t) => (t === 'relic' ? '📜' : t === 'help' ? '🆘' : '📦');

// a little star chart: where you've been (left), here, and the three ways on
export function galaxySVG(game, P, offers, course) {
  const log = (game.log || []).slice(-5);
  const W = 340, H = 190, y0 = 70;
  const trail = [...log.map((p) => ({ ...p, past: true })), { name: P.name, look: P.lookName || 'ember', here: true, badge: null }];
  const step = Math.min(64, 200 / Math.max(1, trail.length - 1 || 1));
  const x0 = 34;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block">`;
  // starfield
  const r = rng(game.planet + 5);
  for (let i = 0; i < 46; i++) s += `<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * H).toFixed(1)}" r="${(0.4 + r() * 1.1).toFixed(2)}" fill="#fff" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`;
  const pos = trail.map((p, i) => ({ x: x0 + i * step, y: y0 + (i % 2 ? 14 : -6) }));
  const here = pos[pos.length - 1];
  const opos = offers.map((o, i) => ({ x: Math.min(W - 40, here.x + 110), y: 34 + i * 58 }));
  for (let i = 1; i < pos.length; i++) s += `<line x1="${pos[i - 1].x}" y1="${pos[i - 1].y}" x2="${pos[i].x}" y2="${pos[i].y}" stroke="#9fd8ff" stroke-width="2" opacity=".55"/>`;
  offers.forEach((o, i) => { const sel = course === i; s += `<line x1="${here.x}" y1="${here.y}" x2="${opos[i].x}" y2="${opos[i].y}" stroke="${sel ? '#ffd23f' : '#9fd8ff'}" stroke-width="${sel ? 2.6 : 1.6}" stroke-dasharray="4 5" opacity="${sel ? 1 : 0.6}"/>`; });
  trail.forEach((p, i) => {
    const { x, y } = pos[i], c = LOOK_COLOR[p.look] || '#8aa';
    s += `<circle cx="${x}" cy="${y}" r="${p.here ? 13 : 9}" fill="${c}" stroke="${p.here ? '#fff' : 'none'}" stroke-width="2.5"/>`;
    if (p.badge) s += `<text x="${x + 8}" y="${y - 8}" font-size="11" fill="#ffd65a">★</text>`;
    if (p.critters) s += `<circle cx="${x - 9}" cy="${y + 8}" r="3" fill="#ffb3d1"/>`;
    s += `<text x="${x}" y="${y + (p.here ? 30 : 24)}" font-size="${p.here ? 12 : 10}" font-weight="800" fill="#fff" text-anchor="middle" opacity="${p.here ? 1 : 0.75}">${p.name}</text>`;
  });
  s += `<text x="${here.x}" y="${here.y - 20}" font-size="10" font-weight="800" fill="#ffd23f" text-anchor="middle">you</text>`;
  offers.forEach((o, i) => {
    const { x, y } = opos[i], sel = course === i;
    s += `<circle cx="${x}" cy="${y}" r="11" fill="${LOOK_COLOR[o.look] || '#8aa'}" stroke="${sel ? '#ffd23f' : '#fff'}" stroke-width="${sel ? 3 : 1}" stroke-dasharray="${sel ? '' : '2 3'}"/>`;
    s += `<text x="${x + 17}" y="${y + 4}" font-size="12" font-weight="800" fill="#fff">${o.name}</text>`;
  });
  return s + '</svg>';
}

export function relicsHTML(game) {
  let h = '';
  for (const [k, R] of Object.entries(RELICS)) {
    const have = game.relics?.[k] || 0, done = have >= R.pieces.length;
    h += `<div class="relic${done ? ' done' : ''}"><b>${R.name}</b><span class="pips">${R.pieces.map((p, i) => `<i title="${p}" style="${i < have ? `background:${R.color}` : ''}"></i>`).join('')}</span><span class="rfx">${!done ? `${have}/${R.pieces.length} · ${R.effect}` : game.assembled && game.assembled[k] != null ? `✓ ${R.effect}${game.relicLv && game.relicLv[k] ? ` · level ${game.relicLv[k]}/3` : ''}` : 'All pieces found: assembling…'}</span></div>`;
  }
  return h;
}

// sectors: five worlds each, the fifth a big landmark world
export const sectorOf = (planet) => Math.floor(planet / 5) + 1;
export const worldInSector = (planet) => (planet % 5) + 1;
export const SECTOR_NAMES = ['Ember Reach', 'Tidewell', 'The Lantern Drift', 'Hollowmere', 'Starfall Verge', 'The Quiet Shoal'];
export const sectorName = (planet) => SECTOR_NAMES[(sectorOf(planet) - 1) % SECTOR_NAMES.length] + (sectorOf(planet) > SECTOR_NAMES.length ? ' ' + (Math.floor((sectorOf(planet) - 1) / SECTOR_NAMES.length) + 1) : '');

// the next relic upgrade in line: every assembled relic reaches level n before any reaches n+1
export function relicUpNext(game) {
  const c = Object.keys(RELICS).filter((k) => relicDone(game, k) && game.assembled && game.assembled[k] != null && (game.relicLv?.[k] || 0) < 3);
  if (!c.length) return null;
  const lo = Math.min(...c.map((k) => game.relicLv?.[k] || 0));
  return c.find((k) => (game.relicLv?.[k] || 0) === lo);
}
// gold badges → Stellar Award: every 5 badges make one of its 5 parts; all 5 parts → one bonus pick
export const stellar = (game) => {
  const b = game.badges || 0;
  return { badges: b, towardPart: b % 5, parts: Math.floor(b / 5) % 5, bonus: Math.floor(b / 25) - (game.bonusUsed || 0) };
};
export function stellarHTML(game) {
  const st = stellar(game);
  const pips = (n, full, ch) => Array.from({ length: 5 }, (_, i) => `<span style="opacity:${i < n ? 1 : 0.25}">${ch}</span>`).join('');
  return `<div class="relic"><b>Gold badges</b><span class="pips">${pips(st.towardPart, 5, '★')}</span><span class="rfx">${st.badges} earned · every 5 make a Stellar Award part</span></div>`
    + `<div class="relic"><b>Stellar Award</b><span class="pips">${pips(st.parts, 5, '◆')}</span><span class="rfx">${st.parts}/5 parts · all 5 give a bonus relic piece or upgrade</span></div>`;
}

// ---- sectors: a cluster of regular planets around a landmark world. The cluster (names, missions,
// rewards) is fixed when the sector opens; what each planet is made of is decided when you fly there.
// Sector 0: Ember + 3 planets, then the landmark. Later sectors: 4 planets, then the landmark.
const TYPES = ['relic', 'help', 'delivery'];
// planet names for the sector maps: figures and places from the world's mythologies, in plain English letters
export const MYTH_NAMES = ['Aether', 'Astraea', 'Atlas', 'Aurora', 'Brigid', 'Calypso', 'Ceres', 'Danu', 'Demeter', 'Eos', 'Epona', 'Flora', 'Freya', 'Frigg',
  'Gaia', 'Hebe', 'Helios', 'Hestia', 'Hyperion', 'Idun', 'Iris', 'Janus', 'Juno', 'Luna', 'Maia', 'Nanna', 'Nyx', 'Oceanus', 'Pomona', 'Rhea', 'Selene',
  'Skadi', 'Sol', 'Tethys', 'Themis', 'Vesta', 'Avalon', 'Asgard', 'Elysium', 'Olympus', 'Arcadia', 'Hesperia', 'Lyonesse', 'Tir Na Nog', 'Ys',
  'Freyr', 'Baldur', 'Bragi', 'Njord', 'Sif', 'Heimdall', 'Mimir', 'Ullr', 'Eir', 'Saga', 'Lugh', 'Morrigan', 'Aine', 'Cerridwen', 'Rhiannon', 'Arawn',
  'Bast', 'Hathor', 'Isis', 'Osiris', 'Thoth', 'Anubis', 'Nut', 'Geb', 'Shu', 'Tefnut', 'Pele', 'Hina', 'Maui', 'Tane', 'Rangi', 'Papa', 'Inti', 'Quilla',
  'Pachamama', 'Amaterasu', 'Tsukuyomi', 'Inari', 'Benten', 'Raiden', 'Kaguya', 'Chang E', 'Houyi', 'Nuwa', 'Fuxi', 'Indra', 'Surya', 'Chandra',
  'Ganga', 'Lakshmi', 'Ushas', 'Agni', 'Vayu', 'Mithra', 'Anahita', 'Ishtar', 'Shamash', 'Enki', 'Ninlil', 'Marduk', 'Tiamat', 'Orion', 'Perseus',
  'Andromeda', 'Cassiope', 'Pegasus', 'Phoenix', 'Gryphon', 'Hydra', 'Lyra', 'Cygnus', 'Electra', 'Merope', 'Alcyone', 'Taygete', 'Celaeno', 'Sterope'];
// one more name nobody on this journey (or in this sector) has used yet
function freshName(r, used) {
  const pool = MYTH_NAMES.filter((n) => !used.has(n));
  const n = pool.length ? pool[Math.floor(r() * pool.length)] : 'New ' + MYTH_NAMES[Math.floor(r() * MYTH_NAMES.length)] + ' ' + (used.size + 1);
  used.add(n);
  return n;
}
// an older sector plan could hold the same name twice (or a visited one): rename the later copies
export function fixPlanNames(plan, game, hereName) {
  const used = new Set([...(game.visited || []), hereName]);
  const seen = new Set();
  const r = rng((game.seed || 7) * 17 + plan.sector * 101 + 3);
  let changed = false;
  for (const o of [...plan.planets, plan.landmark]) {
    if (seen.has(o.name)) { const nm = freshName(r, new Set([...used, ...seen])); o.name = nm; changed = true; }
    seen.add(o.name);
  }
  return changed;
}
// landmark missions never repeat the previous landmark's type, and every round of three uses all three
export function nextLandmarkType(history, r) {
  const pos = history.length % 3, last = history[history.length - 1];
  let pool = pos === 0 ? TYPES.filter((t) => t !== last) : TYPES.filter((t) => !history.slice(history.length - pos).includes(t));
  if (!pool.length) pool = TYPES.filter((t) => t !== last);
  return pool[Math.floor(r() * pool.length)];
}
export function makeSectorPlan(game, sector, generatePlanet, hereName) {
  const r = rng((game.seed || 7) * 131 + sector * 7919 + 5);
  const used = new Set([...(game.visited || []), hereName]);
  const need = Object.keys(RELICS).filter((k) => !relicDone(game, k));
  const usedTools = new Set();
  const pickTool = () => {
    const fresh = need.filter((k) => !usedTools.has(k));
    const pool = fresh.length ? fresh : need;
    const k = pool.length ? pool[Math.floor(r() * pool.length)] : null;
    if (k) usedTools.add(k);
    return k;
  };
  const count = sector === 0 ? 3 : 4;
  const types = TYPES.slice();
  for (let i = types.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [types[i], types[j]] = [types[j], types[i]]; }
  if (count === 4) types.push(TYPES[Math.floor(r() * 3)]);
  const firstIdx = sector * 5 + (sector === 0 ? 1 : 0);
  const make = (type, idx, landmark) => {
    let seed = 0, dest = null;
    seed = Math.floor(r() * 1e9); dest = generatePlanet(seed, idx);
    const o = { seed, name: freshName(r, used), look: dest.lookName || 'teal', type, tool: pickTool(), landmark };   // names never repeat
    if (type === 'delivery') o.amount = 30 + 10 * Math.min(5, idx);
    if (type === 'help') o.critter = CRITTER_NAMES[Math.floor(r() * CRITTER_NAMES.length)];
    return o;
  };
  const planets = types.slice(0, count).map((t, i) => make(t, firstIdx + i, false));
  const history = game.lmHistory || [];
  const landmark = make(nextLandmarkType(history, r), sector * 5 + 4, true);
  return { sector, planets, landmark };
}

// the star chart: the planets behind you, you, and this sector's cluster around its landmark
export function sectorSVG(game, P, plan, list, course) {
  const W = 340, H = 200;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block">`;
  const r = rng(game.planet + 5);
  for (let i = 0; i < 46; i++) s += `<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * H).toFixed(1)}" r="${(0.4 + r() * 1.1).toFixed(2)}" fill="#fff" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`;
  const log = (game.log || []).slice(-3);
  const trail = [...log, { name: P.name, look: P.lookName || 'ember', here: true }];
  const pos = trail.map((p, i) => ({ x: 22 + i * 30, y: 100 + (i % 2 ? 12 : -12) }));
  for (let i = 1; i < pos.length; i++) s += `<line x1="${pos[i - 1].x}" y1="${pos[i - 1].y}" x2="${pos[i].x}" y2="${pos[i].y}" stroke="#9fd8ff" stroke-width="2" opacity=".5"/>`;
  trail.forEach((p, i) => {
    const { x, y } = pos[i];
    s += `<circle cx="${x}" cy="${y}" r="${p.here ? 11 : 7}" fill="${LOOK_COLOR[p.look] || '#8aa'}" stroke="${p.here ? '#fff' : 'none'}" stroke-width="2.5"/>`;
    if (p.badge) s += `<text x="${x + 5}" y="${y - 6}" font-size="10" fill="#ffd65a">★</text>`;
  });
  const here = pos[pos.length - 1];
  s += `<text x="${here.x}" y="${here.y - 16}" font-size="10" font-weight="800" fill="#ffd23f" text-anchor="middle">you</text>`;
  s += `<text x="${here.x}" y="${here.y + 25}" font-size="10" font-weight="800" fill="#fff" text-anchor="middle">${P.name}</text>`;
  // the cluster
  const cx = 238, cy = 100, R = 66;
  const avail = new Set(list.map((o) => o.name));
  const n = plan.planets.length;
  const cpos = plan.planets.map((o, i) => { const a = -Math.PI / 2 + (i * Math.PI * 2) / n + 0.35; return { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R * 0.78 }; });
  s += `<ellipse cx="${cx}" cy="${cy}" rx="${R + 22}" ry="${R * 0.78 + 20}" fill="none" stroke="#9fd8ff" stroke-width="1" stroke-dasharray="2 5" opacity=".35"/>`;
  const target = (o) => (o.landmark ? { x: cx, y: cy } : cpos[plan.planets.indexOf(o)]);
  list.forEach((o) => { const t = target(o), sel = course === o.name; s += `<line x1="${here.x}" y1="${here.y}" x2="${t.x}" y2="${t.y}" stroke="${sel ? '#ffd23f' : '#9fd8ff'}" stroke-width="${sel ? 2.6 : 1.4}" stroke-dasharray="4 5" opacity="${sel ? 1 : 0.55}"/>`; });
  plan.planets.forEach((o, i) => {
    const { x, y } = cpos[i], open = avail.has(o.name), sel = course === o.name, done = (game.visited || []).includes(o.name) || o.name === P.name;
    s += `<circle cx="${x}" cy="${y}" r="10" fill="${LOOK_COLOR[o.look] || '#8aa'}" opacity="${open ? 1 : 0.35}" stroke="${sel ? '#ffd23f' : '#fff'}" stroke-width="${sel ? 3 : open ? 1.2 : 0}"/>`;
    if (done) s += `<text x="${x}" y="${y + 4}" font-size="11" font-weight="900" fill="#fff" text-anchor="middle">✓</text>`;
    s += `<text x="${x}" y="${y + 23}" font-size="10" font-weight="800" fill="#fff" text-anchor="middle" opacity="${open ? 1 : 0.5}">${o.name}</text>`;
  });
  const L = plan.landmark, lsel = course === L.name, lopen = avail.has(L.name);
  s += `<circle cx="${cx}" cy="${cy}" r="17" fill="${LOOK_COLOR[L.look] || '#8aa'}" stroke="${lsel ? '#ffd23f' : '#ffe27a'}" stroke-width="${lsel ? 3.5 : 2}" opacity="${lopen ? 1 : 0.75}"/>`;
  s += `<text x="${cx}" y="${cy + 5}" font-size="14" fill="#fff8c0" text-anchor="middle">★</text>`;
  s += `<text x="${cx}" y="${cy + 32}" font-size="10" font-weight="900" fill="#ffe27a" text-anchor="middle">${L.name}</text>`;
  return s + '</svg>';
}

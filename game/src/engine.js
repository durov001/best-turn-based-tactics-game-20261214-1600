// BELLBLOOM engine — deterministic resonance routing, combat, enemy AI.
// The forecast and the resolution call the SAME simulatePulse(), so what
// the panel promises is exactly what the bell does.
import { CLASSES, ENEMIES, BOSSES, ENCOUNTERS, DIFFICULTIES, COMBOS } from './data.js';

export const W = 9, H = 7;
export const DIRS = { N:[0,-1], S:[0,1], E:[1,0], W:[-1,0] };
const OPP = { N:'S', S:'N', E:'W', W:'E' };
export const key = (x, y) => x + ',' + y;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

let uid = 1;
function rng(seed) { let s = seed * 2654435761 >>> 0; return () => (s = s * 1664525 + 1013904223 >>> 0) / 4294967296; }

function blankTiles() {
  const t = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
    t.push({ x, y, h: 0, terrain: 'plain', chan: null, junction: false, alt: null, decor: 0 });
  return t;
}
export const tileAt = (st, x, y) => inBoard(x, y) ? st.tiles[y * W + x] : null;
export const unitAt = (st, x, y) => st.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;

// Lay a channel polyline; each tile records its exits. A junction tile
// also records `alt`: the exit taken while a unit stands on it.
function layChannel(st, path, junctionAt, altPath) {
  const link = (pts) => {
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i], t = tileAt(st, x, y);
      t.terrain = 'channel'; t.chan = t.chan || {};
      if (i > 0) { const [px, py] = pts[i - 1]; t.chan[dirBetween(x, y, px, py)] = true; }
      if (i < pts.length - 1) { const [nx, ny] = pts[i + 1]; t.chan[dirBetween(x, y, nx, ny)] = true; }
    }
  };
  link(path);
  if (altPath) link(altPath);
  if (junctionAt) {
    const t = tileAt(st, junctionAt[0], junctionAt[1]);
    t.junction = true; t.terrain = 'junction';
    t.alt = dirBetween(junctionAt[0], junctionAt[1], altPath[1][0], altPath[1][1]);
  }
}
function dirBetween(x, y, tx, ty) {
  if (tx > x) return 'E'; if (tx < x) return 'W'; if (ty > y) return 'S'; return 'N';
}

const REGION_TERRAIN = [
  ['cover','petal','chime','shrine','high','roots'],
  ['moonwell','shelf','cover','shrine','cloud','lantern'],
  ['glass','mirror','cover','high','lantern','chime'],
  ['cinder','vent','slag','shrine','high','roots'],
  ['moonwell','cloud','chime','shrine','lantern','petal'],
  ['slag','vent','mirror','high','cinder','lantern'],
];

export function newBattle(encIdx, partyIds, diffIdx, stats) {
  const enc = ENCOUNTERS[encIdx], diff = DIFFICULTIES[diffIdx];
  const region = Math.floor(encIdx / 4);
  const st = {
    encIdx, region, diffIdx, round: 1, roundLimit: enc.rounds + diff.rounds,
    tiles: blankTiles(), units: [], log: [], phase: 'player',
    bell: { x: 0, y: 3, dir: 'E', strength: enc.bell, period: 2, inRounds: 1, flipped: {} },
    resonance: 0, combosUsed: new Set(), stats: stats || freshStats(),
    objective: enc.objective, objectiveDone: false, name: enc.name, over: null, lastPulse: null,
    forecastExact: true, allyHurtThisRound: false,
  };
  const rand = rng(encIdx * 37 + 11);
  // terraces: east side rises
  for (const t of st.tiles) { t.h = t.x >= 7 ? 2 : t.x >= 5 ? 1 : 0; t.decor = Math.floor(rand() * 4); }
  if (encIdx === 0) buildOpening(st); else buildGeneric(st, enc, rand);
  // party
  const spots = encIdx === 0 ? null : [[1,5],[2,6],[1,1],[2,0]];
  partyIds.forEach((cid, i) => {
    const c = CLASSES.find(k => k.id === cid);
    const [x, y] = spots ? spots[i] : openingSpots[cid];
    st.units.push(mkUnit({ side:'ally', cls:c, x, y, name:c.name }));
  });
  if (encIdx === 0) { const s = st.units.find(u => u.cls.id === 'orchid'); if (s) s.hp = 8; }
  // enemies
  const espots = enemySpots(st, enc, rand);
  enc.foes.forEach((ei, i) => {
    const e = ENEMIES[ei], [x, y] = espots[i];
    st.units.push(mkUnit({ side:'enemy', foe:e, x, y, name:e.name, diff }));
  });
  if (enc.boss >= 0) {
    const b = BOSSES[enc.boss];
    const [x, y] = bossSpot(st);
    st.units.push(mkUnit({ side:'enemy', foe:b, x, y, name:b.name, boss:true, diff }));
  }
  st.log.push('Round 1 — ' + enc.objective + '.');
  st.log.push('The bell rings at the end of this round: strength ' + st.bell.strength + '.');
  return st;
}
export function freshStats() {
  return { battles:0, won:0, pulses:0, routed:0, combos:0, foesDown:0, alliesSaved:0, rounds:0 };
}
const openingSpots = { bellkeeper:[1,5], windrunner:[4,5], stonewarden:[7,4], orchid:[8,3] };

function mkUnit({ side, cls, foe, x, y, name, boss, diff }) {
  const base = cls || foe;
  const hpScale = side === 'enemy' && diff ? diff.enemyHp : 1;
  const hp = Math.round(base.hp * hpScale);
  return {
    id: uid++, side, cls: cls || null, foe: foe || null, boss: !!boss,
    name, x, y, hp, maxHp: hp, move: base.move, armor: base.armor || 0,
    dmg: foe ? foe.dmg + (diff ? diff.enemyDmg : 0) : 0,
    range: foe ? foe.range : 1, shield: 0, root: 0, mark: 0, burn: 0,
    guardBy: null, acted: false, moved: 0, cds: [0,0,0,0], intent: null,
  };
}

// The opening dilemma, exactly as briefed: pulse 5 down the main channel
// through the armoured Moss Brute, then into the wounded Orchid Singer;
// the junction branch leads north to two small Rust Husks instead.
function buildOpening(st) {
  layChannel(st,
    [[0,3],[1,3],[2,3],[3,3],[4,3],[5,3],[6,3],[7,3],[8,3]],
    [4,3],
    [[4,3],[4,2],[5,2],[6,2],[7,2],[8,2]]);
  const put = (x, y, terrain, h) => { const t = tileAt(st, x, y); t.terrain = terrain; if (h != null) t.h = h; };
  put(2,1,'cover'); put(6,1,'chime'); put(8,1,'shrine',2); put(1,5,'petal');
  put(6,5,'cover',1); put(3,6,'lantern'); put(8,5,'high',2); put(5,0,'cover');
  put(2,2,'petal'); put(7,6,'roots',1);
  tileAt(st, 8, 2).terrain = 'broken'; // branch ends in a broken channel
  st.fixedFoes = [[6,3],[6,2],[7,2]]; // brute on route, husks on branch
}
function buildGeneric(st, enc, rand) {
  const row = 2 + (encIdxOf(st) % 3); // channel row 2..4
  const jx = 4;
  const main = [], alt = [];
  for (let x = 0; x < W; x++) main.push([x, row]);
  const altRow = row <= 3 ? row + 2 : row - 2;
  alt.push([jx, row]);
  let y = row;
  while (y !== altRow) { y += Math.sign(altRow - row); alt.push([jx, y]); }
  for (let x = jx + 1; x < W; x++) alt.push([x, altRow]);
  layChannel(st, main, [jx, row], alt);
  st.bell.y = row;
  // one special channel tile per map, rotating by encounter
  const specials = ['reflective','broken','blocked','mirror','glass'];
  const sp = specials[encIdxOf(st) % specials.length];
  const stTile = tileAt(st, 8, altRow); stTile.terrain = sp;
  const terr = REGION_TERRAIN[st.region];
  let placed = 0;
  for (const t of st.tiles) {
    if (t.chan || t.junction) continue;
    if (rand() < 0.16 && placed < 9) { t.terrain = terr[Math.floor(rand() * terr.length)]; placed++; }
  }
  st.channelRow = row; st.altRow = altRow;
}
function encIdxOf(st) { return st.encIdx; }
function enemySpots(st, enc, rand) {
  if (st.fixedFoes) return st.fixedFoes;
  const spots = [[6, st.channelRow], [7, st.altRow], [8, st.channelRow - 1 < 0 ? 1 : st.channelRow - 1],
                 [7, st.channelRow + 1 > 6 ? 5 : st.channelRow + 1], [8, st.altRow]];
  const used = new Set();
  return enc.foes.map((_, i) => {
    let s = spots[i % spots.length];
    while (used.has(key(s[0], s[1])) || unitAt(st, s[0], s[1])) s = [s[0], (s[1] + 1) % H];
    used.add(key(s[0], s[1])); return s;
  });
}
function bossSpot(st) {
  // Apricot Warden sits in the junction; others hold the east terrace.
  if (st.region === 0) { const j = st.tiles.find(t => t.junction); return [j.x, j.y]; }
  return [8, st.channelRow ?? 3];
}

// ---- Resonance routing: the heart. Pure; used for forecast AND firing.
// overrides: { junctionUnit: unitId|null|'none', guard: {allyId: guardId} }
export function simulatePulse(st, overrides = {}) {
  const route = [], hits = [], seen = new Set(); let reflected = false;
  let x = st.bell.x, y = st.bell.y, dir = st.bell.dir, end = 'spent';
  for (let step = 0; step < 40; step++) {
    const t = tileAt(st, x, y);
    if (!t) { end = 'left the garden'; break; }
    const stateKey = x + ',' + y + ',' + dir;
    if (seen.has(stateKey)) { end = 'loop refused — the note dies'; break; }
    seen.add(stateKey);
    route.push({ x, y });
    const u = unitAt(st, x, y);
    if (u && !(x === st.bell.x && y === st.bell.y)) {
      // Whoever stands on the pressure junction IS the switch: the note
      // passes through them grounded, and they take no pulse damage.
      if (t.junction) hits.push({ unit: u, dmg: 0, note: 'grounded on the junction — the note passes through' });
      else hits.push(pulseHit(st, u, overrides));
    }
    if (t.terrain === 'mirror') {
      const mx = x, my = H - 1 - y, mu = unitAt(st, mx, my);
      if (mu && mu !== u) hits.push(pulseHit(st, mu, overrides, true));
    }
    if (t.terrain === 'broken') { end = 'broken channel — the note dies'; break; }
    if (t.terrain === 'blocked') { end = 'blocked channel — stone stops the note'; break; }
    if (t.terrain === 'reflective') { dir = OPP[dir]; reflected = true; }
    // choose exit
    let exit = null;
    const occupant = overrides.junctionUnit !== undefined && t.junction
      ? (overrides.junctionUnit === 'none' ? null : overrides.junctionUnit)
      : (u ? u.id : null);
    const flipped = st.bell.flipped[key(x, y)];
    if (t.junction && (occupant || flipped)) exit = t.alt;
    else if (t.chan) {
      const exits = Object.keys(t.chan).filter(d => d !== OPP[dir]);
      exit = exits.includes(dir) ? dir : (exits[0] || null);
    }
    if (!exit) { end = 'end of the channel'; break; }
    const [dx, dy] = DIRS[exit];
    x += dx; y += dy; dir = exit;
    if (!inBoard(x, y)) { end = 'rings out over the clouds'; break; }
  }
  return { route, hits, end, strength: st.bell.strength, reflected };
}
function pulseHit(st, u, overrides, mirrored) {
  let dmg = st.bell.strength;
  if (u.cls && u.cls.id === 'bellkeeper') dmg = Math.floor(dmg / 2);
  dmg = Math.max(0, dmg - (u.armor || 0));
  if (u.mark > 0) dmg += 2;
  const t = tileAt(st, u.x, u.y);
  let note = '';
  if (t.terrain === 'chime' && u.side === 'ally') { note = 'chime flowers turn it to healing'; return { unit:u, dmg:-3, note, mirrored }; }
  if (t.terrain === 'glass') { dmg += 2; note = 'glass cracks +2'; }
  const guardId = (overrides.guard && overrides.guard[u.id]) || u.guardBy;
  if (guardId && guardId !== u.id) {
    const g = st.units.find(k => k.id === guardId && k.hp > 0);
    if (g) return { unit:u, dmg:0, note:'guarded by ' + g.name, guardHit:{ unit:g, dmg:Math.ceil(dmg / 2) }, mirrored };
  }
  if (u.shield > 0) note = 'shield absorbs ' + Math.min(u.shield, dmg);
  return { unit:u, dmg, note, mirrored };
}

// ---- movement
export function moveCost(st, u, t) {
  if (u.cls && u.cls.id === 'windrunner' && (t.terrain === 'broken' || t.terrain === 'cinder')) return 1;
  if (t.terrain === 'moonwell' || t.terrain === 'roots') return 2;
  return 1;
}
export function reachable(st, u) {
  const budget = u.move - u.moved, out = new Map();
  if (budget <= 0 || u.root > 0) return out;
  const q = [[u.x, u.y, 0]], seen = new Map([[key(u.x, u.y), 0]]);
  while (q.length) {
    const [x, y, c] = q.shift(), t0 = tileAt(st, x, y);
    for (const d of Object.values(DIRS)) {
      const nx = x + d[0], ny = y + d[1];
      if (!inBoard(nx, ny)) continue;
      const t = tileAt(st, nx, ny);
      if (Math.abs(t.h - t0.h) > 1) continue;
      if (t.terrain === 'shelf') continue;
      const occ = unitAt(st, nx, ny);
      if (occ && occ.side !== u.side) continue;
      const nc = c + moveCost(st, u, t);
      if (nc > budget || (seen.has(key(nx, ny)) && seen.get(key(nx, ny)) <= nc)) continue;
      seen.set(key(nx, ny), nc);
      if (!occ) out.set(key(nx, ny), nc);
      q.push([nx, ny, nc]);
    }
  }
  return out;
}

// ---- damage / healing / combos
export function fireCombo(st, name) {
  const idx = COMBOS.findIndex(c => c[0] === name);
  if (idx < 0 || st.combosUsed.has(idx)) return;
  st.combosUsed.add(idx); st.stats.combos++;
  st.log.push('COMBO: ' + name + ' — ' + COMBOS[idx][2]);
}
export function dealDamage(st, target, raw, source, opts = {}) {
  if (target.hp <= 0 || raw <= 0) return 0;
  let dmg = raw;
  if (!opts.pulse && !opts.true) dmg = Math.max(1, dmg - (target.armor || 0));
  if (target.mark > 0 && !opts.pulse) { dmg += 2; fireCombo(st, 'Marked and Struck'); }
  const t = tileAt(st, target.x, target.y);
  if (t.junction && !opts.pulse) dmg = Math.max(1, dmg - 2); // grounded in the channel
  if (opts.ranged && (t.terrain === 'cover' || t.terrain === 'cloud')) dmg = Math.max(1, dmg - 2);
  if (target.guardBy && !opts.guardHit) {
    const g = st.units.find(k => k.id === target.guardBy && k.hp > 0);
    if (g && g !== target) {
      fireCombo(st, 'Stand Between');
      st.log.push(g.name + ' stands between: ' + target.name + ' is spared.');
      return dealDamage(st, g, Math.ceil(dmg / 2), source, { true:true, guardHit:true });
    }
  }
  const absorbed = Math.min(target.shield, dmg);
  target.shield -= absorbed; dmg -= absorbed;
  if (absorbed > 0 && dmg === 0 && opts.pulse) fireCombo(st, 'Shield Song');
  target.hp -= dmg;
  if (target.side === 'ally') st.allyHurtThisRound = true;
  if (target.hp <= 0) {
    target.hp = 0;
    st.log.push(target.name + ' falls' + (source ? ' to ' + source : '') + '.');
    if (target.side === 'enemy') st.stats.foesDown++;
    checkOver(st);
  }
  return dmg + absorbed;
}
export function healUnit(st, target, amt) {
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + amt);
  return target.hp - before;
}
export function checkOver(st) {
  if (st.over) return;
  const allies = st.units.filter(u => u.side === 'ally' && u.hp > 0);
  const foes = st.units.filter(u => u.side === 'enemy' && u.hp > 0);
  if (foes.length === 0) { st.over = 'victory'; st.stats.won++; st.stats.battles++; }
  else if (allies.length === 0) { st.over = 'defeat'; st.stats.battles++; }
  else if (st.round > st.roundLimit) { st.over = 'defeat'; st.stats.battles++; }
}

// ---- player abilities
export function abilityRange(st, u, ab) {
  let r = ab.range;
  const t = tileAt(st, u.x, u.y);
  if (t.terrain === 'high' || t.terrain === 'lantern') r += 1;
  if (u.cls && u.cls.id === 'lantern' && (t.terrain === 'lantern' || t.terrain === 'high')) r += 1;
  return r;
}
export function useAbility(st, u, abIdx, tx, ty) {
  const ab = u.cls.abilities[abIdx];
  if (u.acted || u.cds[abIdx] > 0) return 'not ready';
  const target = unitAt(st, tx, ty), t = tileAt(st, tx, ty);
  const finish = (msg) => {
    u.acted = true; u.cds[abIdx] = ab.cd;
    st.log.push(u.name + ': ' + ab.name + (msg ? ' — ' + msg : ''));
    checkOver(st); return null;
  };
  switch (ab.kind) {
    case 'strike': {
      if (!target || target.side === u.side) return 'no enemy there';
      let dmg = ab.power;
      const from = tileAt(st, u.x, u.y);
      if (from.h > t.h) { dmg += 2; fireCombo(st, 'High Note'); }
      if (from.terrain === 'lantern') fireCombo(st, 'Lantern Shot');
      if (from.terrain === 'cloud') fireCombo(st, 'Cloud Ambush');
      if (t.terrain === 'cover' && dist(u, target) === 1) fireCombo(st, 'Cover Broken');
      const dealt = dealDamage(st, target, dmg, ab.name, { ranged: ab.range > 1 });
      if (u.cls.id === 'windrunner') u.moved = Math.max(0, u.moved - 2);
      return finish(target.name + ' takes ' + dealt);
    }
    case 'blast': {
      let hit = 0;
      for (const [dx, dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) {
        const v = unitAt(st, tx + dx, ty + dy);
        if (v && v.side !== u.side) { dealDamage(st, v, ab.power, ab.name, {}); hit++; if (ab.tag === 'fire') v.burn = 2; }
      }
      return finish(hit + ' caught in the blast');
    }
    case 'heal': {
      if (!target || target.side !== u.side) return 'no ally there';
      const route = simulatePulse(st).route;
      if (route.some(p => p.x === target.x && p.y === target.y)) fireCombo(st, 'Healer in the Route');
      return finish(target.name + ' +' + healUnit(st, target, ab.power) + ' HP');
    }
    case 'mend_all': {
      let n = 0;
      for (const a of st.units.filter(k => k.side === u.side && k.hp > 0)) if (healUnit(st, a, ab.power) > 0) n++;
      if (n >= 3) fireCombo(st, 'Chorus Line');
      return finish(n + ' allies healed');
    }
    case 'shield': {
      const v = target && target.side === u.side ? target : u;
      v.shield += ab.power; return finish(v.name + ' shielded ' + ab.power);
    }
    case 'guard': {
      if (!target || target.side !== u.side || target === u) return 'choose an ally';
      target.guardBy = u.id; st.stats.alliesSaved++;
      return finish('guarding ' + target.name);
    }
    case 'push': case 'pull': {
      if (!target) return 'no unit there';
      const moved = forcedMove(st, u, target, ab.power, ab.kind);
      if (u.cls.id === 'threadbinder' && ab.kind === 'pull') target.mark = 2;
      return finish(target.name + ' moved ' + moved);
    }
    case 'root': {
      if (!target || target.side === u.side) return 'no enemy there';
      if (tileAt(st, target.x, target.y).terrain === 'moonwell') return 'the current frees it';
      target.root = 1;
      const route = simulatePulse(st).route;
      if (route.some(p => p.x === target.x && p.y === target.y)) fireCombo(st, 'Rooted in the Route');
      return finish(target.name + ' rooted');
    }
    case 'mark': {
      if (!target || target.side === u.side) return 'no enemy there';
      target.mark = 2; return finish(target.name + ' marked (+2 taken)');
    }
    case 'cleanse': {
      if (!target || target.side !== u.side) return 'no ally there';
      target.root = 0; target.mark = 0; target.burn = 0;
      if (u.cls.id === 'mirrorsage') target.shield += 3;
      return finish(target.name + ' cleansed');
    }
    case 'ring': {
      const res = firePulse(st, ab.name);
      return finish(res);
    }
    case 'delay': {
      st.bell.inRounds += ab.power; fireCombo(st, 'Patient Bell');
      return finish('the bell waits ' + st.bell.inRounds + ' more round(s)');
    }
    case 'flip': {
      if (!t.junction) return 'that is not a junction';
      const k = key(tx, ty);
      st.bell.flipped[k] = !st.bell.flipped[k];
      return finish('junction route flipped');
    }
    case 'dash': {
      u.moved = Math.max(0, u.moved - ab.power);
      if (u.cls.id === 'lantern')
        for (const a of st.units) if (a.side === u.side && a !== u && dist(a, u) === 1) a.moved = Math.max(0, a.moved - 1);
      return finish('+' + ab.power + ' move');
    }
    case 'swap': {
      if (!target) return 'no unit there';
      const route = simulatePulse(st).route;
      const wasOn = route.some(p => p.x === target.x && p.y === target.y);
      [u.x, target.x] = [target.x, u.x]; [u.y, target.y] = [target.y, u.y];
      if (wasOn && target.side === u.side) fireCombo(st, 'Swap the Target');
      return finish('swapped with ' + target.name);
    }
  }
  return 'unknown ability';
}
export function forcedMove(st, from, target, steps, kind) {
  if (target.cls && target.cls.id === 'stonewarden') { st.log.push(target.name + ' is rooted in the terrace and does not move.'); return 0; }
  if (target.boss) steps = Math.min(steps, 1);
  let moved = 0;
  const route = simulatePulse(st).route;
  for (let i = 0; i < steps; i++) {
    const dx = Math.sign(target.x - from.x), dy = Math.sign(target.y - from.y);
    const sx = Math.abs(target.x - from.x) >= Math.abs(target.y - from.y) ? dx : 0;
    const sy = sx === 0 ? dy : 0;
    const nx = target.x + (kind === 'push' ? sx : -sx), ny = target.y + (kind === 'push' ? sy : -sy);
    if (!inBoard(nx, ny) || unitAt(st, nx, ny)) break;
    const before = tileAt(st, target.x, target.y), after = tileAt(st, nx, ny);
    target.x = nx; target.y = ny; moved++;
    if (after.h < before.h && !(target.cls && target.cls.id === 'shepherd')) {
      dealDamage(st, target, 2, 'the fall', { true:true }); fireCombo(st, 'Off the Terrace');
    }
    if (after.terrain === 'cinder' || after.terrain === 'slag') { target.burn = 2; fireCombo(st, 'Into the Cinders'); }
    if (after.terrain === 'moonwell') { target.root = 1; fireCombo(st, 'Into the Well'); }
  }
  if (moved && route.some(p => p.x === target.x && p.y === target.y))
    fireCombo(st, kind === 'push' ? 'Pushed Into the Note' : 'Pulled Into the Note');
  return moved;
}

// Does this pulse complete the battle objective? Encounter 1's objective
// is concrete and checkable from the simulation itself: bend the pulse
// through BOTH Rust Husks while no gardener is struck. Any battle also
// completes its objective when the pulse fells the last foe. The forecast
// chain and firePulse() share this predicate, so OBJECTIVE DONE in the
// panel is a promise the resolution keeps.
export function objectiveMetByPulse(st, sim) {
  const foesLeft = st.units.filter(u => u.side === 'enemy' && u.hp > 0);
  const kills = sim.hits.filter(h => h.unit.side === 'enemy' && h.dmg >= h.unit.hp).length;
  if (foesLeft.length > 0 && kills >= foesLeft.length) return true;
  if (st.encIdx !== 0) return false;
  const husksHit = sim.hits.filter(h => h.unit.name === 'Rust Husk' && h.dmg > 0).length;
  const allyHit = sim.hits.some(h => h.unit.side === 'ally' && h.dmg > 0 && !h.guardHit);
  return husksHit >= 2 && !allyHit;
}

// ---- firing the bell (resolution = the forecast, verbatim)
export function firePulse(st, source) {
  const sim = simulatePulse(st);
  st.stats.pulses++;
  const lines = [];
  let enemyHits = 0, allyHits = 0;
  for (const hit of sim.hits) {
    const u = hit.unit;
    if (hit.dmg < 0) { healUnit(st, u, 3); fireCombo(st, 'Chime Bloom'); lines.push(u.name + ' +3 (chime)'); continue; }
    if (hit.guardHit) {
      dealDamage(st, hit.guardHit.unit, hit.guardHit.dmg, 'the bell', { pulse:true, true:true, guardHit:true });
      fireCombo(st, 'Stand Between');
      lines.push(u.name + ' spared — ' + hit.guardHit.unit.name + ' takes ' + hit.guardHit.dmg);
      continue;
    }
    if (hit.dmg > 0) {
      if (u.side === 'enemy') enemyHits++; else allyHits++;
      if (u.mark > 0) fireCombo(st, 'Marked for the Bell');
      if (u.boss) fireCombo(st, 'Boss Toll');
      if (hit.mirrored) fireCombo(st, 'Mirror Strike');
      if (tileAt(st, u.x, u.y).terrain === 'glass') fireCombo(st, 'Glass Song');
      if (u.armor > 0 && u.side === 'enemy') { u.armor--; fireCombo(st, 'Armour Cracked'); }
      dealDamage(st, u, hit.dmg, 'the bell', { pulse:true, true:true });
      lines.push(u.name + ' −' + hit.dmg);
    } else lines.push(u.name + ' untouched (' + (hit.note || 'armour') + ')');
  }
  if (sim.hits.length) fireCombo(st, 'Perfect Forecast'); // forecast and firing share one simulator
  if (source && source !== 'the bell' && source !== 'the mirror' && enemyHits > 0) fireCombo(st, 'Early Toll');
  if (sim.reflected && enemyHits > 0) fireCombo(st, 'Reflected Wrath');
  const jTile = st.tiles.find(t => t.junction);
  const jOcc = jTile && unitAt(st, jTile.x, jTile.y);
  if (jOcc && jOcc.side === 'ally' && enemyHits > 0 && allyHits === 0) {
    fireCombo(st, 'Junction Mercy'); fireCombo(st, 'Friendly Fire Avoided'); st.resonance++;
  }
  if (enemyHits >= 2) { fireCombo(st, 'Double Toll'); st.resonance++; }
  if (enemyHits >= 3) fireCombo(st, 'Triple Toll');
  if (sim.end.includes('broken') && enemyHits > 0) fireCombo(st, 'Broken Promise');
  if (st.tiles.some(t => t.junction && unitAt(st, t.x, t.y))) { st.stats.routed++; }
  if (!st.objectiveDone && objectiveMetByPulse(st, sim)) {
    st.objectiveDone = true;
    st.log.push('OBJECTIVE DONE: ' + st.objective + '.');
    lines.push('OBJECTIVE DONE');
  }
  st.lastPulse = { route: sim.route, lines, end: sim.end, round: st.round, source: source || 'the bell' };
  st.log.push('THE BELL RINGS (' + st.bell.strength + '): ' + (lines.join(', ') || 'no one on the route') + ' — ' + sim.end + '.');
  return lines.join(', ') || 'no one on the route';
}

// ---- enemy AI: channel-aware. Foes step off a doomed route, seize
// junctions to flip the branch onto your healer, then strike.
// The junction seizer: the nearest unrooted Rust Husk / Glass Wasp that
// can actually reach an EMPTY pressure junction this enemy phase. It
// really walks there in enemyPhase() unless the player prevents it —
// by holding the junction, rooting, pushing or felling the seizer.
export function seizePath(st, e) {
  const j = st.tiles.find(t => t.junction);
  if (!j || unitAt(st, j.x, j.y) || e.root > 0) return null;
  const distTo = new Map([[key(e.x, e.y), 0]]), prev = new Map();
  const q = [[0, e.x, e.y]];
  while (q.length) {
    q.sort((a, b) => a[0] - b[0]);
    const [c, x, y] = q.shift(), t0 = tileAt(st, x, y);
    if (x === j.x && y === j.y) {
      const path = [[x, y]]; let k = key(x, y);
      while (prev.has(k)) { const [px, py] = prev.get(k); path.unshift([px, py]); k = key(px, py); }
      return path;
    }
    for (const d of Object.values(DIRS)) {
      const nx = x + d[0], ny = y + d[1];
      if (!inBoard(nx, ny)) continue;
      const t = tileAt(st, nx, ny);
      if (Math.abs(t.h - t0.h) > 1 || t.terrain === 'shelf') continue;
      const occ = unitAt(st, nx, ny);
      if (occ && occ.side !== e.side) continue;
      if (occ && occ !== e && !(nx === j.x && ny === j.y)) continue;
      const nc = c + moveCost(st, e, t);
      if (nc > e.move || (distTo.has(key(nx, ny)) && distTo.get(key(nx, ny)) <= nc)) continue;
      distTo.set(key(nx, ny), nc); prev.set(key(nx, ny), [x, y]); q.push([nc, nx, ny]);
    }
  }
  return null;
}
export function junctionSeizer(st) {
  const j = st.tiles.find(t => t.junction);
  if (!j || unitAt(st, j.x, j.y)) return null;
  let best = null, bestCost = 1e9;
  for (const e of st.units.filter(u => u.side === 'enemy' && u.hp > 0 &&
      (u.name === 'Rust Husk' || u.name === 'Glass Wasp'))) {
    const path = seizePath(st, e);
    if (path && path.length - 1 < bestCost) { best = e; bestCost = path.length - 1; }
  }
  return best;
}
export function planIntents(st) {
  const sim = simulatePulse(st);
  const onRoute = new Set(sim.route.map(p => key(p.x, p.y)));
  const seizer = junctionSeizer(st);
  for (const e of st.units.filter(u => u.side === 'enemy' && u.hp > 0)) {
    const allies = st.units.filter(u => u.side === 'ally' && u.hp > 0)
      .sort((a, b) => dist(e, a) - dist(e, b));
    const target = allies[0];
    let action = 'Advance';
    if (e === seizer) action = 'Seizes the junction';
    else if (e.name === 'Chime Thief' && st.bell.inRounds <= 1) action = 'Delay your bell';
    else if (e.name === 'Mirror Wraith') action = 'Flip the junction';
    else if (e.name === 'Foundry Herald' && st.bell.inRounds > 1) action = 'Ring the bell early';
    else if (e.name === 'Kiln Golem') action = 'Push you onto the channel';
    else if (onRoute.has(key(e.x, e.y)) && st.bell.inRounds <= 1) action = 'Step off the route';
    else if (target && dist(e, target) <= e.move + e.range) action = 'Strike ' + target.name;
    e.intent = { action, target: target ? target.name : '—', dmg: e.dmg };
  }
}
function enemyPhase(st) {
  planIntents(st);
  for (const e of st.units.filter(u => u.side === 'enemy' && u.hp > 0)) {
    if (st.over) break;
    const allies = st.units.filter(u => u.side === 'ally' && u.hp > 0).sort((a, b) => dist(e, a) - dist(e, b));
    if (!allies.length) break;
    const target = allies[0];
    // special behaviours first
    if (e.name === 'Chime Thief' && st.bell.inRounds <= 1) { st.bell.inRounds++; st.log.push(e.name + ' steals the note: the bell is delayed.'); continue; }
    if (e.name === 'Foundry Herald' && st.bell.inRounds > 1) { st.bell.inRounds = 1; st.log.push(e.name + ' heralds an early toll.'); continue; }
    if (e.name === 'Mirror Wraith') {
      const j = st.tiles.find(t => t.junction);
      if (j) { const k = key(j.x, j.y); st.bell.flipped[k] = !st.bell.flipped[k]; st.log.push(e.name + ' flips the junction against you.'); continue; }
    }
    // step off a route that rings this round, if a safe tile is in reach
    const sim = simulatePulse(st);
    const onRoute = sim.route.some(p => p.x === e.x && p.y === e.y) && sim.hits.some(h => h.unit === e && h.dmg > 0);
    if (onRoute && st.bell.inRounds <= 1 && e.root === 0 && !e.boss) {
      const reach = reachable(st, { ...e, moved: 0 });
      const safe = [...reach.keys()].map(k => k.split(',').map(Number))
        .filter(([x, y]) => !sim.route.some(p => p.x === x && p.y === y))
        .sort((a, b) => dist({ x:a[0], y:a[1] }, target) - dist({ x:b[0], y:b[1] }, target))[0];
      if (safe) { e.x = safe[0]; e.y = safe[1]; st.log.push(e.name + ' steps off the resonance route.'); }
    }
    // the designated seizer walks to the empty junction and flips the
    // branch — exactly the intent shown, unless the player prevented it
    const j = st.tiles.find(t => t.junction);
    if (j && e === junctionSeizer(st)) {
      const path = seizePath(st, e);
      if (path) { e.x = j.x; e.y = j.y; st.log.push(e.name + ' seizes the pressure junction — the route flips!'); continue; }
    }
    // advance toward target, then strike
    if (dist(e, target) > e.range && e.root === 0) {
      const reach = reachable(st, { ...e, moved: 0 });
      const best = [...reach.keys()].map(k => k.split(',').map(Number))
        .sort((a, b) => dist({ x:a[0], y:a[1] }, target) - dist({ x:b[0], y:b[1] }, target))[0];
      if (best && dist({ x:best[0], y:best[1] }, target) < dist(e, target)) { e.x = best[0]; e.y = best[1]; }
    }
    const now = st.units.filter(u => u.side === 'ally' && u.hp > 0).sort((a, b) => dist(e, a) - dist(e, b))[0];
    if (now && dist(e, now) <= e.range) {
      if (e.name === 'Kiln Golem') { forcedMove(st, e, now, 1, 'push'); }
      const dealt = dealDamage(st, now, e.dmg, e.name, { ranged: e.range > 1 });
      st.log.push(e.name + ' strikes ' + now.name + ' for ' + dealt + '.');
      if (e.name === 'Archive Moth') now.mark = 2;
      if (e.name === 'Lantern Eater') now.root = 1;
    }
  }
}
function bossRound(st) {
  const boss = st.units.find(u => u.boss && u.hp > 0);
  if (!boss) return;
  const j = st.tiles.find(t => t.junction);
  switch (st.region) {
    case 0: if (j) { const k = key(j.x, j.y); st.bell.flipped[k] = !st.bell.flipped[k]; st.log.push(boss.name + ' shifts its roots: the junction route flips.'); } break;
    case 1: { const c = st.tiles.find(t => t.chan && !t.junction && t.x === 6); if (c) { c.terrain = 'blocked'; st.log.push(boss.name + ' floods the channel at (' + c.x + ',' + c.y + ') — the pulse will stop there.'); } break; }
    case 2: st.log.push(boss.name + ' polishes her mirrors: pulses reflect this round.'); st.reflectRound = true; break;
    case 3: st.bell.strength += 0; st.igniteRound = true; st.log.push(boss.name + ' ignites the channel: pulse hits also burn.'); break;
    case 4: { const a = st.units.filter(u => u.side === 'ally' && u.hp > 0).sort((p, q) => dist(boss, p) - dist(boss, q))[0];
      if (a) { forcedMove(st, boss, a, 2, 'pull'); st.log.push(boss.name + ' drags ' + a.name + ' toward the well.'); } break; }
    case 5: st.bell.inRounds = Math.min(st.bell.inRounds, 1); st.bell.strength++; st.log.push('The First Bell rings itself: strength is now ' + st.bell.strength + '.'); break;
  }
}
function tileEffects(st) {
  for (const u of st.units.filter(k => k.hp > 0)) {
    const t = tileAt(st, u.x, u.y);
    if (u.burn > 0) { dealDamage(st, u, 2, 'burning', { true:true }); u.burn--; }
    switch (t.terrain) {
      case 'shrine': if (healUnit(st, u, 3) === 0 && u.side === 'ally') { st.resonance++; fireCombo(st, 'Shrine Keeper'); } break;
      case 'petal': healUnit(st, u, 1); break;
      case 'chime': if (u.side === 'ally') { st.resonance++; if (u.cls && u.cls.id === 'bloomcaller') healUnit(st, u, 2); } break;
      case 'cinder': if (u.cls && u.cls.id === 'kilnmaster') healUnit(st, u, 1); else dealDamage(st, u, 2, 'the cinders', { true:true }); break;
      case 'slag': if (u.cls && u.cls.id === 'kilnmaster') healUnit(st, u, 1); else dealDamage(st, u, u.armor > 0 ? 1 : 3, 'the slag', { true:true }); break;
      case 'moonwell': u.root = 0; if (u.name === 'Rain Revenant') healUnit(st, u, 2); break;
      case 'vent': { const nx = u.x + 1; if (inBoard(nx, u.y) && !unitAt(st, nx, u.y)) { u.x = nx; const nt = tileAt(st, nx, u.y); if (nt.junction) fireCombo(st, 'Vent Rider'); st.log.push('A kiln vent shoves ' + u.name + ' east.'); } break; }
    }
    if (u.cls && u.cls.id === 'orchid')
      for (const a of st.units) if (a.side === 'ally' && a !== u && dist(a, u) === 1) healUnit(st, a, 1);
  }
}

export function endRound(st) {
  if (st.over) return;
  st.bell.inRounds--;
  if (st.bell.inRounds <= 0) {
    const before = simulatePulse(st);
    firePulse(st);
    if (st.igniteRound) for (const h of before.hits) if (h.dmg > 0) h.unit.burn = 2;
    if (st.reflectRound) { st.log.push('The Matriarch mirrors the pulse back!'); firePulse(st, 'the mirror'); }
    st.igniteRound = false; st.reflectRound = false;
    st.bell.inRounds = st.bell.period;
    if (st.combosUsed.has(COMBOS.findIndex(c => c[0] === 'Triple Toll'))) st.bell.inRounds = 1;
  }
  enemyPhase(st);
  bossRound(st);
  tileEffects(st);
  if (!st.allyHurtThisRound) fireCombo(st, 'Silent Round');
  st.allyHurtThisRound = false;
  for (const u of st.units) {
    u.acted = false; u.moved = 0; u.guardBy = null;
    u.cds = u.cds.map(c => Math.max(0, c - 1));
    if (u.root > 0) u.root--;
    if (u.mark > 0) u.mark--;
  }
  st.round++; st.stats.rounds++;
  planIntents(st);
  checkOver(st);
  if (!st.over) st.log.push('Round ' + st.round + ' — the bell rings in ' + st.bell.inRounds + ' round(s), strength ' + st.bell.strength + '.');
}

// Opening dilemma A/B/C, computed live from the same simulator.
export function openingOptions(st) {
  const singer = st.units.find(u => u.cls && u.cls.id === 'orchid');
  const warden = st.units.find(u => u.cls && u.cls.id === 'stonewarden');
  const runner = st.units.find(u => u.cls && u.cls.id === 'windrunner');
  const a = simulatePulse(st, { junctionUnit: 'none' });
  const b = simulatePulse(st, { junctionUnit: runner ? runner.id : 'x' });
  if (runner && !b.hits.some(h => h.unit === runner))
    b.hits.unshift({ unit: runner, dmg: 0, note: 'grounded on the junction' });
  const c = singer && warden ? simulatePulse(st, { junctionUnit: 'none', guard: { [singer.id]: warden.id } }) : a;
  const fmt = (sim) => sim.hits.map(h => h.guardHit
    ? h.unit.name + ' spared, ' + h.guardHit.unit.name + ' −' + h.guardHit.dmg
    : h.dmg === 0 ? h.unit.name + ' grounded, unharmed'
    : h.unit.name + ' −' + h.dmg).join(' · ') || 'no one hit';
  return [
    { key:'A', label:'KEEP THE ROUTE', sim:a, text:fmt(a) + ' — Brute cracks, Singer bleeds.' },
    { key:'B', label:'RUNNER TO THE JUNCTION', sim:b, text:fmt(b) + ' — Husks sing, Brute lives.' },
    { key:'C', label:'WARDEN GUARDS THE SINGER', sim:c, text:fmt(c) + ' — route kept, guard spent.' },
  ];
}

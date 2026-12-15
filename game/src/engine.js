// TILTBLOOM engine — the hanging garden tips toward the heavier side.
// One pure simulator, simulateTilt(), is both the FORECAST panel and the
// end-of-round resolution, so what the panel promises is exactly what
// the garden does. Lean is verifiable from the board: WEST is the sum of
// WEIGHT of every unit in columns 0-3, EAST the sum in columns 5-8, the
// centre column 4 is the pivot and counts for neither side. Chain lean
// (dragged chains, starting lean) is added openly and shown in the panel.
import { CLASSES, ENEMIES, BOSSES, ENCOUNTERS, DIFFICULTIES, COMBOS } from './data.js';

export const W = 9, H = 7, PIVOT = 4;
export const DIRS = { N:[0,-1], S:[0,1], E:[1,0], W:[-1,0] };
export const key = (x, y) => x + ',' + y;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
// diff -> tip level: 0-2 level, 3-7 tips 1, 8-11 tips 2, 12+ tips 3.
export const tipLevel = (diff) => diff >= 12 ? 3 : diff >= 8 ? 2 : diff >= 3 ? 1 : 0;

let uid = 1;
function rng(seed) { let s = seed * 2654435761 >>> 0; return () => (s = s * 1664525 + 1013904223 >>> 0) / 4294967296; }

function blankTiles() {
  const t = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
    t.push({ x, y, h: 0, terrain: 'plain', decor: 0 });
  return t;
}
export const tileAt = (st, x, y) => inBoard(x, y) ? st.tiles[y * W + x] : null;
export const unitAt = (st, x, y) => st.units.find(u => u.hp > 0 && !u.fell && u.x === x && u.y === y) || null;
export const weightOf = (u) => (u.weight || 1) + (u.heave || 0);

const REGION_TERRAIN = [
  ['cover','petal','bloom','shrine','anchor','roots','ballast','dew'],
  ['moonwell','shelf','cover','shrine','cloud','lantern','dew','updraft'],
  ['glass','mirror','cover','slick','lantern','bloom','updraft','thorns'],
  ['cinder','vent','slag','shrine','anchor','roots','thorns','ballast'],
  ['moonwell','cloud','bloom','shrine','lantern','petal','dew','updraft'],
  ['slag','vent','mirror','cracked','cinder','lantern','ballast','thorns'],
];

export function newBattle(encIdx, partyIds, diffIdx, stats) {
  const enc = ENCOUNTERS[encIdx], diff = DIFFICULTIES[diffIdx];
  const region = Math.floor(encIdx / 5);
  const st = {
    encIdx, region, diffIdx, round: 1, roundLimit: enc.rounds + diff.rounds,
    tiles: blankTiles(), units: [], log: [], phase: 'player',
    leanMod: enc.lean || 0, // chain lean, east positive, shown in the panel
    combosUsed: new Set(), stats: stats || freshStats(),
    objective: enc.objective, objectiveDone: false, name: enc.name, over: null,
    lastTip: null, allyHurtThisRound: false, mirrorRound: false, igniteRound: false,
  };
  const rand = rng(encIdx * 37 + 11);
  for (const t of st.tiles) { t.h = t.x >= 7 ? 1 : 0; t.decor = Math.floor(rand() * 4); }
  if (encIdx === 0) buildOpening(st); else buildGeneric(st, enc, rand);
  const spots = encIdx === 0 ? null : [[1,5],[2,6],[1,1],[2,0]];
  partyIds.forEach((cid, i) => {
    const c = CLASSES.find(k => k.id === cid);
    const [x, y] = spots ? spots[i] : openingSpots[cid];
    st.units.push(mkUnit({ side:'ally', cls:c, x, y, name:c.name }));
  });
  if (encIdx === 0) { const s = st.units.find(u => u.cls.id === 'orchid'); if (s) s.hp = 8; }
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
  planIntents(st);
  const sim = simulateTilt(st);
  st.log.push('Round 1 — ' + enc.objective + '.');
  st.log.push('Lean WEST ' + sim.west + ' · EAST ' + sim.east + ': ' +
    (sim.level ? 'everyone slides ' + sim.level + (sim.level === 1 ? ' tile ' : ' tiles ') + sim.dirName.toLowerCase() + ' at round end.' : 'the garden holds level.'));
  return st;
}
export function freshStats() {
  return { battles:0, won:0, tips:0, slides:0, combos:0, foesDown:0,
           foesDropped:0, alliesDropped:0, alliesSaved:0, rounds:0 };
}
// Opening: WEST 3 (Chainkeeper 2 + Windrunner 1) vs EAST 12 (Stonewarden 3
// + Singer 2 + Brute 3 + Husk 2 + Husk 2). Diff 9 -> tips east 2, slide 2:
// Brute, east Husk and the Singer all go into the clouds. Retreat the
// Singer to the pivot and diff falls to 7 -> tips 1, Brute stops on the
// last tile, alive. Both choices hurt; anchoring her costs the Warden.
const openingSpots = { bellkeeper:[1,5], windrunner:[3,5], stonewarden:[6,2], orchid:[7,3] };

function mkUnit({ side, cls, foe, x, y, name, boss, diff }) {
  const base = cls || foe;
  const hpScale = side === 'enemy' && diff ? diff.enemyHp : 1;
  const hp = Math.round(base.hp * hpScale);
  return {
    id: uid++, side, cls: cls || null, foe: foe || null, boss: !!boss,
    name, x, y, hp, maxHp: hp, move: base.move, armor: base.armor || 0,
    weight: base.weight || 1, heave: 0, braced: false, fell: false,
    dmg: foe ? foe.dmg + (diff ? diff.enemyDmg : 0) : 0,
    range: foe ? foe.range : 1, shield: 0, root: 0, mark: 0, burn: 0,
    guardBy: null, acted: false, moved: 0,
    cds: cls ? cls.abilities.map(() => 0) : [0,0,0,0,0], intent: null,
  };
}

function buildOpening(st) {
  const put = (x, y, terrain) => { tileAt(st, x, y).terrain = terrain; };
  put(2,1,'cover'); put(6,1,'bloom'); put(8,1,'shrine'); put(1,5,'petal');
  put(5,5,'anchor'); put(3,6,'lantern'); put(8,5,'slick'); put(5,0,'cover');
  put(2,2,'petal'); put(7,6,'roots'); put(4,3,'winch'); put(0,3,'winch');
  put(8,3,'cracked'); put(0,6,'ballast'); put(5,2,'updraft'); put(2,4,'dew'); put(8,6,'thorns');
  st.fixedFoes = [[7,1],[7,4],[5,0]]; // Brute eastmost, Husk front, Husk north — same east weight, spread staging
}
function buildGeneric(st, enc, rand) {
  const terr = REGION_TERRAIN[st.region];
  tileAt(st, 0, 3).terrain = 'winch';
  tileAt(st, 8, 3).terrain = 'winch';
  tileAt(st, 4, 3).terrain = 'anchor';
  let placed = 0;
  for (const t of st.tiles) {
    if (t.terrain !== 'plain') continue;
    if (rand() < 0.15 && placed < 9) { t.terrain = terr[Math.floor(rand() * terr.length)]; placed++; }
  }
}
function enemySpots(st, enc, rand) {
  if (st.fixedFoes) return st.fixedFoes;
  const spots = [[6,3],[7,2],[8,4],[7,5],[8,1]];
  const used = new Set();
  return enc.foes.map((_, i) => {
    let s = spots[i % spots.length];
    while (used.has(key(s[0], s[1])) || unitAt(st, s[0], s[1])) s = [s[0], (s[1] + 1) % H];
    used.add(key(s[0], s[1])); return s;
  });
}
function bossSpot(st) { return [7, 3]; }

// ---- The tilt: pure simulation, forecast AND resolution.
// overrides: { moveUnit:{id,x,y}, braceIds:[id], leanAdd:number }
export function leanOf(st, overrides = {}) {
  let west = 0, east = 0;
  const westUnits = [], eastUnits = [];
  for (const u of st.units) {
    if (u.hp <= 0 || u.fell) continue;
    let x = u.x;
    if (overrides.moveUnit && overrides.moveUnit.id === u.id) x = overrides.moveUnit.x;
    let w = weightOf(u);
    const t = tileAt(st, x, u.y);
    if (t && t.terrain === 'winch') w += 2;
    if (t && t.terrain === 'ballast') w += 1;
    if (x < PIVOT) { west += w; westUnits.push({ unit:u, w }); }
    else if (x > PIVOT) { east += w; eastUnits.push({ unit:u, w }); }
  }
  const chain = (st.leanMod || 0) + (overrides.leanAdd || 0);
  if (chain > 0) east += chain; else west += -chain;
  return { west, east, chain, westUnits, eastUnits };
}

export function simulateTilt(st, overrides = {}) {
  const lean = leanOf(st, overrides);
  const diff = lean.east - lean.west;
  const level = tipLevel(Math.abs(diff));
  const dir = diff > 0 ? 1 : diff < 0 ? -1 : 0; // +1 east (right/downhill)
  const dirName = dir > 0 ? 'EAST' : dir < 0 ? 'WEST' : 'LEVEL';
  const slides = [], falls = [];
  if (level > 0 && dir !== 0) {
    // virtual positions so chains of units slide honestly, front first
    const pos = new Map();
    for (const u of st.units) {
      if (u.hp <= 0 || u.fell) continue;
      let x = u.x, y = u.y;
      if (overrides.moveUnit && overrides.moveUnit.id === u.id) { x = overrides.moveUnit.x; y = overrides.moveUnit.y; }
      pos.set(u.id, { x, y, unit:u });
    }
    const occupied = (x, y, selfId) => {
      for (const p of pos.values()) if (p.unit.id !== selfId && p.x === x && p.y === y) return p.unit;
      return null;
    };
    const order = [...pos.values()].sort((a, b) => dir > 0 ? b.x - a.x : a.x - b.x);
    for (const p of order) {
      const u = p.unit;
      const from = { x:p.x, y:p.y };
      const t = tileAt(st, p.x, p.y);
      let braced = u.braced || (overrides.braceIds || []).includes(u.id) ||
        (t && (t.terrain === 'anchor' || t.terrain === 'rootmat'));
      if (st.mirrorRound) braced = !braced;
      let want = level;
      if (u.cls && u.cls.id === 'mirrorsage') want = Math.max(0, want - 1);
      if (t && (t.terrain === 'slick' || t.terrain === 'cracked' || t.terrain === 'glass') &&
          !(u.cls && u.cls.id === 'glazier')) want += 1;
      if (t && t.terrain === 'updraft') want = Math.max(0, want - 1);
      let sdir = dir;
      if (t && t.terrain === 'mirror') sdir = -dir;
      let moved = 0, fell = false;
      if (!braced) {
        for (let i = 0; i < want; i++) {
          const nx = p.x + sdir;
          if (!inBoard(nx, p.y)) { fell = true; p.x = nx; moved++; break; }
          const nt = tileAt(st, nx, p.y);
          if (nt.terrain === 'shelf') break;
          if (occupied(nx, p.y, u.id)) break;
          p.x = nx; moved++;
          if (nt.terrain === 'moonwell') break; // water catches the slide
        }
      }
      const rec = { unit:u, from, to:{ x:p.x, y:p.y }, dist:moved, want, braced, fell };
      slides.push(rec);
      if (fell) { falls.push(rec); pos.delete(u.id); }
    }
  }
  const sim = { ...lean, diff, level, dir, dirName, slides, falls };
  sim.objectiveDone = objectiveMetByTilt(st, sim);
  return sim;
}

// Encounter 1's objective is checkable from the simulation itself: the
// Brute falls and the Singer is still on the terrace afterwards. Any
// battle also completes it when the tip drops the last foe.
export function objectiveMetByTilt(st, sim) {
  const foesLeft = st.units.filter(u => u.side === 'enemy' && u.hp > 0 && !u.fell);
  const foeFalls = sim.falls.filter(f => f.unit.side === 'enemy').length;
  if (foesLeft.length > 0 && foeFalls >= foesLeft.length) return true;
  if (st.encIdx !== 0) return false;
  const bruteFalls = sim.falls.some(f => f.unit.name === 'Moss Brute');
  const singerFalls = sim.falls.some(f => f.unit.cls && f.unit.cls.id === 'orchid');
  const singerAlive = st.units.some(u => u.cls && u.cls.id === 'orchid' && u.hp > 0 && !u.fell);
  return bruteFalls && !singerFalls && singerAlive;
}

// Resolution: apply exactly the slides simulateTilt() promised.
export function resolveTilt(st) {
  const sim = simulateTilt(st);
  const lines = [];
  if (sim.level > 0) {
    st.stats.tips++;
    for (const s of sim.slides) {
      const u = s.unit;
      if (s.fell) {
        u.fell = true; u.hp = 0;
        if (u.cls && u.cls.id === 'shepherd') {
          // Soft Landing: caught by the clouds at 1 HP, back on the edge.
          u.fell = false; u.hp = 1; u.x = s.from.x; u.y = s.from.y;
          lines.push(u.name + ' caught by the clouds (1 HP)');
          st.log.push(u.name + ' slides off — and the clouds catch them at 1 HP.');
          continue;
        }
        if (u.side === 'enemy') { st.stats.foesDropped++; st.stats.foesDown++; }
        else st.stats.alliesDropped++;
        lines.push(u.name + ' INTO THE CLOUDS');
        st.log.push(u.name + ' slides off the ' + sim.dirName.toLowerCase() + ' edge — INTO THE CLOUDS.');
      } else if (s.dist > 0) {
        u.x = s.to.x; u.y = s.to.y; st.stats.slides++;
        lines.push(u.name + ' slides ' + s.dist + (s.dist === 1 ? ' tile ' : ' tiles ') + sim.dirName.toLowerCase());
        const t = tileAt(st, u.x, u.y);
        if (t.terrain === 'glass') dealDamage(st, u, 2, 'the glass', { true:true });
        if (st.igniteRound && ((sim.dir > 0 && u.x >= 7) || (sim.dir < 0 && u.x <= 1)))
          u.burn = 2;
      } else if (s.braced && s.want > 0) {
        lines.push(u.name + ' holds (braced)');
        if (u.side === 'ally' && ((sim.dir > 0 && u.x >= 7) || (sim.dir < 0 && u.x <= 1))) {
          fireCombo(st, 'Braced on the Brink');
          if (u.cls && u.cls.id === 'orchid') fireCombo(st, 'Anchor the Singer');
        }
      }
    }
    const foeFalls = sim.falls.filter(f => f.unit.side === 'enemy' && f.unit.fell).length;
    const allyFalls = sim.falls.filter(f => f.unit.side === 'ally' && f.unit.fell).length;
    if (foeFalls >= 2) fireCombo(st, 'Double Drop');
    if (foeFalls >= 3) fireCombo(st, 'Triple Drop');
    if (foeFalls > 0 && allyFalls === 0) fireCombo(st, 'Clean Tip');
    if (foeFalls > 0 && allyFalls > 0) fireCombo(st, 'Costly Tip');
    if (sim.falls.some(f => f.unit.boss)) fireCombo(st, 'Boss Dropped');
    if (sim.slides.some(s => s.unit.side === 'enemy' && s.fell && s.want > sim.level))
      fireCombo(st, 'Slick Surprise');
    if (sim.slides.some(sl => sl.unit.side === 'enemy' && sl.fell && sl.unit.root > 0)) fireCombo(st, 'Rooted and Dropped');
    if (sim.slides.some(sl => sl.unit.side === 'enemy' && sl.fell && sl.unit.mark > 0)) fireCombo(st, 'Marked and Dropped');
    if (sim.slides.some(sl => sl.braced && sl.want > 0 && sl.unit.side === 'ally')) fireCombo(st, 'Braced Through the Tip');
    if (sim.slides.some(sl => { const t = tileAt(st, sl.from.x, sl.from.y); return t && t.terrain === 'winch'; })) fireCombo(st, 'Winch Tip');
    fireCombo(st, 'Perfect Forecast'); // forecast and resolution share one simulator
    st.log.push('THE GARDEN TIPS ' + sim.dirName + ' ' + sim.level +
      ' (WEST ' + sim.west + ' · EAST ' + sim.east + '): ' +
      (lines.join(', ') || 'no one slides') + '.');
  } else {
    st.log.push('The garden holds level (WEST ' + sim.west + ' · EAST ' + sim.east + ').');
  }
  if (!st.objectiveDone && sim.objectiveDone) {
    st.objectiveDone = true;
    st.log.push('OBJECTIVE DONE: ' + st.objective + '.');
    lines.push('OBJECTIVE DONE');
  }
  st.lastTip = { ...sim, lines, round: st.round };
  // one-tip modifiers expire
  st.leanMod = 0; st.mirrorRound = false; st.igniteRound = false;
  for (const u of st.units) { u.braced = false; u.heave = 0; }
  checkOver(st);
  return sim;
}

// ---- movement
export function moveCost(st, u, t) {
  if (u.cls && u.cls.id === 'windrunner' && (t.terrain === 'cracked' || t.terrain === 'cinder')) return 1;
  if (t.terrain === 'moonwell' || t.terrain === 'roots' || t.terrain === 'rootmat' || t.terrain === 'thorns') return 2;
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
  if (target.hp <= 0 || target.fell || raw <= 0) return 0;
  let dmg = raw;
  if (!opts.true) dmg = Math.max(1, dmg - (target.armor || 0));
  if (target.mark > 0 && !opts.true) { dmg += 2; fireCombo(st, 'Marked and Struck'); }
  const t = tileAt(st, target.x, target.y);
  if (opts.ranged && t && (t.terrain === 'cover' || t.terrain === 'cloud')) dmg = Math.max(1, dmg - 2);
  if (target.guardBy && !opts.guardHit) {
    const g = st.units.find(k => k.id === target.guardBy && k.hp > 0 && !k.fell);
    if (g && g !== target) {
      fireCombo(st, 'Stand Between');
      st.log.push(g.name + ' stands between: ' + target.name + ' is spared.');
      return dealDamage(st, g, Math.ceil(dmg / 2), source, { true:true, guardHit:true });
    }
  }
  const absorbed = Math.min(target.shield, dmg);
  target.shield -= absorbed; dmg -= absorbed;
  if (absorbed > 0 && dmg === 0) fireCombo(st, 'Shield Song');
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
  const allies = st.units.filter(u => u.side === 'ally' && u.hp > 0 && !u.fell);
  const foes = st.units.filter(u => u.side === 'enemy' && u.hp > 0 && !u.fell);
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
        if (v && v.side !== u.side) {
          if (v.x >= 7 || v.x <= 1) fireCombo(st, 'Blast on the Brink');
          dealDamage(st, v, ab.power, ab.name, {}); hit++; if (ab.tag === 'fire') v.burn = 2;
        }
      }
      return finish(hit + ' caught in the blast');
    }
    case 'heal': {
      if (!target || target.side !== u.side) return 'no ally there';
      if (target.x >= 7 || target.x <= 1) fireCombo(st, 'Healer on the Brink');
      return finish(target.name + ' +' + healUnit(st, target, ab.power) + ' HP');
    }
    case 'mend_all': {
      let n = 0;
      for (const a of st.units.filter(k => k.side === u.side && k.hp > 0 && !k.fell)) if (healUnit(st, a, ab.power) > 0) n++;
      if (n >= 3) fireCombo(st, 'Chorus Line');
      return finish(n + ' allies healed');
    }
    case 'shield': {
      const v = target && target.side === u.side ? target : u;
      if (v.x !== PIVOT) fireCombo(st, 'Shielded on the Slope');
      v.shield += ab.power;
      if (u.cls.id === 'stonewarden' && v === u) v.braced = true;
      return finish(v.name + ' shielded ' + ab.power + (v.braced ? ' and braced' : ''));
    }
    case 'guard': {
      if (!target || target.side !== u.side || target === u) return 'choose an ally';
      target.guardBy = u.id; target.braced = true; st.stats.alliesSaved++;
      const sim = simulateTilt(st);
      if (sim.falls.some(f => f.unit === target) === false &&
          sim.slides.some(s => s.unit === target && s.braced)) fireCombo(st, 'Anchor the Singer');
      return finish('anchoring ' + target.name + ' — guarded, and no slide');
    }
    case 'brace': {
      const v = target && target.side === u.side ? target : u;
      v.braced = true; st.stats.alliesSaved++;
      return finish(v.name + ' is braced against the slope');
    }
    case 'heave': {
      const v = target && target.side === u.side ? target : u;
      const before = simulateTilt(st).level;
      if (v.x >= 7 || v.x <= 1) fireCombo(st, 'Heaved to the Brink');
      v.heave += ab.power;
      const after = simulateTilt(st);
      if (v.x < PIVOT && after.diff < 0) fireCombo(st, 'Heave the Light Side');
      if (v.x > PIVOT && after.level > before) fireCombo(st, 'Heave the Heavy Side');
      return finish(v.name + ' +' + ab.power + ' WEIGHT until the tip (lean W ' +
        after.west + ' · E ' + after.east + ')');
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
      if (target.x >= 7 || target.x <= 1) fireCombo(st, 'Rooted at the Edge');
      else if (target.x !== PIVOT) fireCombo(st, 'Rooted on the Slope');
      return finish(target.name + ' rooted — the slope still takes it');
    }
    case 'mark': {
      if (!target || target.side === u.side) return 'no enemy there';
      target.mark = 2;
      if (ab.power > 0) { target.heave += ab.power; }
      return finish(target.name + ' marked (+2 taken' + (ab.power ? ', +' + ab.power + ' WEIGHT' : '') + ')');
    }
    case 'cleanse': {
      if (!target || target.side !== u.side) return 'no ally there';
      target.root = 0; target.mark = 0; target.burn = 0;
      if (u.cls.id === 'mirrorsage') target.shield += 3;
      return finish(target.name + ' cleansed');
    }
    case 'dash': {
      u.moved = Math.max(0, u.moved - ab.power);
      if (u.cls.id === 'lantern')
        for (const a of st.units) if (a.side === u.side && a !== u && dist(a, u) === 1) a.moved = Math.max(0, a.moved - 1);
      return finish('+' + ab.power + ' move');
    }
    case 'swap': {
      if (!target) return 'no unit there';
      if (target.side !== u.side) fireCombo(st, 'Swap with a Foe');
      const wasEdge = target.x >= 7 || target.x <= 1;
      [u.x, target.x] = [target.x, u.x]; [u.y, target.y] = [target.y, u.y];
      if (wasEdge && target.side === u.side) fireCombo(st, 'Swap the Edge');
      return finish('swapped with ' + target.name);
    }
  }
  return 'unknown ability';
}

// Forced movement can push a unit off the terrace: that is the point.
export function forcedMove(st, from, target, steps, kind) {
  if (target.cls && target.cls.id === 'stonewarden') { st.log.push(target.name + ' is rooted in the terrace and does not move.'); return 0; }
  if (target.boss) steps = Math.min(steps, 1);
  let moved = 0;
  for (let i = 0; i < steps; i++) {
    const dx = Math.sign(target.x - from.x), dy = Math.sign(target.y - from.y);
    const sx = Math.abs(target.x - from.x) >= Math.abs(target.y - from.y) ? dx : 0;
    const sy = sx === 0 ? dy : 0;
    const nx = target.x + (kind === 'push' ? sx : -sx), ny = target.y + (kind === 'push' ? sy : -sy);
    if (!inBoard(nx, ny)) {
      target.fell = true; target.hp = 0; moved++;
      if (target.side === 'enemy') { st.stats.foesDropped++; st.stats.foesDown++; }
      else st.stats.alliesDropped++;
      st.log.push(target.name + ' is pushed off the edge — INTO THE CLOUDS.');
      fireCombo(st, 'Off the Edge');
      if (kind === 'push') fireCombo(st, 'Crosswind + Slope');
      checkOver(st);
      break;
    }
    if (unitAt(st, nx, ny) || tileAt(st, nx, ny).terrain === 'shelf') break;
    target.x = nx; target.y = ny; moved++;
    const after = tileAt(st, nx, ny);
    if (after.terrain === 'cinder' || after.terrain === 'slag') target.burn = 2;
    if (after.terrain === 'moonwell') target.root = 1;
  }
  if (moved && kind === 'pull' && target.side === 'ally') fireCombo(st, 'Pulled to Safety');
  if (moved && kind === 'pull' && target.side === 'enemy') fireCombo(st, 'Pulled Into the Slope');
  if (moved && kind === 'push' && target.side === 'enemy' && (target.x >= 7 || target.x <= 1)) fireCombo(st, 'Shoved to the Brink');
  if (moved && kind === 'pull' && target.x === PIVOT) fireCombo(st, 'Pulled to the Pivot');
  return moved;
}

// ---- enemy AI: intents attack the twist itself. The stored intent is
// what enemyPhase() executes — drag a chain to add lean toward the side
// your gardeners crowd, shove a gardener toward the low edge, heave
// heavier, brace on the brink, or strike.
const DRAGGERS = ['Rust Husk','Glass Wasp','Chime Thief','Mirror Wraith','Bellwraith'];
const SHOVERS = ['Moss Brute','Kiln Golem','Rootbound Ox','Petal Mauler','Terrace Behemoth'];
export function planIntents(st) {
  const sim = simulateTilt(st);
  const allyEast = st.units.filter(u => u.side === 'ally' && u.hp > 0 && !u.fell && u.x > PIVOT)
    .reduce((n, u) => n + weightOf(u), 0);
  const allyWest = st.units.filter(u => u.side === 'ally' && u.hp > 0 && !u.fell && u.x < PIVOT)
    .reduce((n, u) => n + weightOf(u), 0);
  const leanDir = allyEast >= allyWest ? 1 : -1; // drag toward your crowd
  let draggerUsed = false;
  for (const e of st.units.filter(u => u.side === 'enemy' && u.hp > 0 && !u.fell)) {
    const allies = st.units.filter(u => u.side === 'ally' && u.hp > 0 && !u.fell)
      .sort((a, b) => dist(e, a) - dist(e, b));
    const target = allies[0];
    const edgeAlly = allies.filter(a => a.x >= 6 || a.x <= 2)
      .sort((a, b) => Math.min(a.x, W - 1 - a.x) - Math.min(b.x, W - 1 - b.x))[0];
    let intent;
    if (!draggerUsed && DRAGGERS.includes(e.name)) {
      intent = { kind:'drag', action:'Drag Chain', target:(leanDir > 0 ? 'East' : 'West'),
                 dmg:0, lean:3 * leanDir, note:'+3 lean' };
      draggerUsed = true;
    } else if (SHOVERS.includes(e.name) && edgeAlly) {
      intent = { kind:'shove', action:'Shove', target:edgeAlly.name, targetId:edgeAlly.id,
                 dmg:0, note:'→ ' + (edgeAlly.x >= PIVOT ? 'east' : 'west') + ' edge' };
    } else if (e.name === 'Foundry Herald' || e.boss) {
      intent = { kind:'heave', action:'Heave', target:'self', dmg:0, note:'+2 WEIGHT' };
    } else if ((e.x >= 8 || e.x <= 0) && sim.level >= 1) {
      intent = { kind:'brace', action:'Brace', target:'self', dmg:0, note:'no slide' };
    } else if (target && dist(e, target) <= e.move + e.range) {
      intent = { kind:'strike', action:'Strike', target:target.name, targetId:target.id,
                 dmg:e.dmg, note:'−' + e.dmg };
    } else {
      intent = { kind:'advance', action:'Advance', target:target ? target.name : '—',
                 targetId:target ? target.id : null, dmg:0, note:'' };
    }
    e.intent = intent;
  }
}
function moveToward(st, e, tx, ty) {
  if (e.root > 0) return;
  const reach = reachable(st, { ...e, moved:0 });
  const best = [...reach.keys()].map(k => k.split(',').map(Number))
    .sort((a, b) => (Math.abs(a[0]-tx)+Math.abs(a[1]-ty)) - (Math.abs(b[0]-tx)+Math.abs(b[1]-ty)))[0];
  if (best && Math.abs(best[0]-tx)+Math.abs(best[1]-ty) < Math.abs(e.x-tx)+Math.abs(e.y-ty)) {
    e.x = best[0]; e.y = best[1];
  }
}
function enemyPhase(st) {
  for (const e of st.units.filter(u => u.side === 'enemy' && u.hp > 0 && !u.fell)) {
    if (st.over) break;
    const it = e.intent || { kind:'advance' };
    const allies = st.units.filter(u => u.side === 'ally' && u.hp > 0 && !u.fell)
      .sort((a, b) => dist(e, a) - dist(e, b));
    if (!allies.length) break;
    const byId = (id) => st.units.find(u => u.id === id && u.hp > 0 && !u.fell);
    if (it.kind === 'drag') {
      st.leanMod += it.lean;
      const sim = simulateTilt(st);
      st.log.push(e.name + ' drags the chain: ' + it.note +
        ' (lean WEST ' + sim.west + ' · EAST ' + sim.east + ').');
      continue;
    }
    if (it.kind === 'heave') {
      e.heave += 2;
      st.log.push(e.name + ' heaves itself heavier: +2 WEIGHT until the tip.');
      continue;
    }
    if (it.kind === 'brace') {
      e.braced = true;
      st.log.push(e.name + ' braces against the slope.');
      continue;
    }
    if (it.kind === 'shove') {
      const target = byId(it.targetId) || allies[0];
      // step to the uphill side of the target, then shove downhill
      const uphillX = target.x >= PIVOT ? target.x - 1 : target.x + 1;
      if (dist(e, target) > 1) moveToward(st, e, uphillX, target.y);
      if (dist(e, target) <= 1 && e.x !== target.x) {
        const moved = forcedMove(st, e, target, 1, 'push');
        st.log.push(e.name + ' shoves ' + target.name + ' toward the ' +
          (target.x >= PIVOT ? 'east' : 'west') + ' edge (' + moved + ' tile).');
      } else if (dist(e, target) <= e.range) {
        const dealt = dealDamage(st, target, e.dmg, e.name, { ranged: e.range > 1 });
        st.log.push(e.name + ' strikes ' + target.name + ' for ' + dealt + '.');
      }
      continue;
    }
    // strike / advance
    const target = byId(it.targetId) || allies[0];
    if (dist(e, target) > e.range) moveToward(st, e, target.x, target.y);
    const now = st.units.filter(u => u.side === 'ally' && u.hp > 0 && !u.fell)
      .sort((a, b) => dist(e, a) - dist(e, b))[0];
    if (now && dist(e, now) <= e.range) {
      const dealt = dealDamage(st, now, e.dmg, e.name, { ranged: e.range > 1 });
      st.log.push(e.name + ' strikes ' + now.name + ' for ' + dealt + '.');
      if (e.name === 'Archive Moth') now.mark = 2;
      if (e.name === 'Lantern Eater') now.root = 1;
    }
  }
}
function bossRound(st) {
  const boss = st.units.find(u => u.boss && u.hp > 0 && !u.fell);
  if (!boss) return;
  switch (st.region) {
    case 0: st.leanMod += 3; st.log.push(boss.name + ' drags the east chain: +3 lean.'); break;
    case 1: { let n = 0; for (const t of st.tiles) if (t.y === 3 && t.terrain === 'plain') { t.terrain = 'slick'; n++; }
      st.log.push(boss.name + ' floods the middle row: ' + n + ' tiles turn slick.'); break; }
    case 2: st.mirrorRound = true; st.log.push(boss.name + ' mirrors the slope: braced slide, unbraced hold.'); break;
    case 3: st.igniteRound = true; st.log.push(boss.name + ' ignites the low edge: sliding there burns.'); break;
    case 4: { const a = st.units.filter(u => u.side === 'ally' && u.hp > 0 && !u.fell)
        .sort((p, q) => dist(boss, p) - dist(boss, q))[0];
      if (a) { forcedMove(st, boss, a, 2, 'pull'); st.log.push(boss.name + ' drags ' + a.name + ' toward the well.'); } break; }
    case 5: boss.heave += 1; boss.weight += 0; st.log.push(boss.name + ' heaves: +1 WEIGHT until the tip, every round.'); break;
  }
}
function tileEffects(st) {
  for (const u of st.units.filter(k => k.hp > 0 && !k.fell)) {
    const t = tileAt(st, u.x, u.y);
    if (u.burn > 0) { dealDamage(st, u, 2, 'burning', { true:true }); u.burn--; }
    switch (t.terrain) {
      case 'shrine': if (healUnit(st, u, 3) > 0 && u.side === 'ally') fireCombo(st, 'Shrine Recovery'); break;
      case 'dew': healUnit(st, u, 2); u.burn = 0; break;
      case 'thorns': u.root = Math.max(u.root, 1); dealDamage(st, u, 1, 'the thorns', { true:true }); break;
      case 'petal': healUnit(st, u, 1); break;
      case 'bloom': healUnit(st, u, u.cls && u.cls.id === 'bloomcaller' ? 2 : 1); break;
      case 'cinder': if (u.cls && u.cls.id === 'kilnmaster') healUnit(st, u, 1); else dealDamage(st, u, 2, 'the cinders', { true:true }); break;
      case 'slag': if (u.cls && u.cls.id === 'kilnmaster') healUnit(st, u, 1); else dealDamage(st, u, u.armor > 0 ? 1 : 3, 'the slag', { true:true }); break;
      case 'moonwell': u.root = 0; if (u.name === 'Rain Revenant') healUnit(st, u, 2); break;
      case 'vent': { const nx = u.x + 1; if (inBoard(nx, u.y) && !unitAt(st, nx, u.y)) { u.x = nx;
        if (u.side === 'enemy') fireCombo(st, 'Vent Drop');
        if (tileAt(st, nx, u.y).terrain === 'anchor') fireCombo(st, 'Vent Rider');
        st.log.push('A kiln vent shoves ' + u.name + ' east.'); } break; }
    }
    if (u.cls && u.cls.id === 'orchid')
      for (const a of st.units) if (a.side === 'ally' && a !== u && dist(a, u) === 1) healUnit(st, a, 1);
  }
}

// Round order: the garden tips under the weight you left on it, then the
// foes act on the new board — dragging chains and shoving gardeners so
// the NEXT tip hurts more. Intents shown are what they will do.
export function endRound(st) {
  if (st.over) return null;
  const sim = resolveTilt(st);
  if (!st.over) {
    tileEffects(st);
    enemyPhase(st);
    bossRound(st);
  }
  if (!st.allyHurtThisRound && !st.over) { /* silent round tracked in stats only */ }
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
  if (!st.over) {
    const next = simulateTilt(st);
    st.log.push('Round ' + st.round + ' — lean WEST ' + next.west + ' · EAST ' + next.east +
      (next.level ? ': tips ' + next.dirName + ' ' + next.level + ' at round end.' : ': level.'));
  }
  return sim;
}

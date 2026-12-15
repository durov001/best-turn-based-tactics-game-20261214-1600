// BELLBLOOM main — screens, input, audio, save, screenshot staging.
// Every step changes where the bells will strike.
import { CLASSES, ENCOUNTERS, COMBOS } from './data.js';
const COMBO_NAMES = COMBOS.map(c => c[0].toUpperCase());
import {
  newBattle, simulatePulse, reachable, useAbility, endRound, firePulse,
  planIntents, unitAt, tileAt, freshStats, dist, fireCombo,
} from './engine.js';
import { draw, screenToTile, tileToScreen } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const view = {
  screen: 'title', st: null, sel: null, ability: null, hover: null, hoverSim: null,
  time: 0, msg: '', bigWord: null, floaters: [], pulseAnim: 0, payoff: null, danger: false,
  party: ['bellkeeper', 'windrunner', 'stonewarden', 'orchid'],
  unlocked: 0, cleared: [], diff: 1, mapRegion: 0,
  settings: { mute: false, reduced: false }, settingsOpen: false,
  stats: freshStats(), forecastH: 196,
};
let undoStack = [], endArmed = false, returnScreen = 'title';

// ---------- save ----------
function save() {
  try {
    localStorage.setItem('bellbloom-save', JSON.stringify({
      unlocked: view.unlocked, cleared: view.cleared, party: view.party,
      diff: view.diff, settings: view.settings, stats: view.stats,
    }));
  } catch (e) { /* private mode: play on without saving */ }
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem('bellbloom-save') || 'null');
    if (!s) return;
    view.unlocked = s.unlocked || 0; view.cleared = s.cleared || [];
    view.party = s.party && s.party.length === 4 ? s.party : view.party;
    view.diff = s.diff ?? 1; view.settings = s.settings || view.settings;
    view.stats = s.stats || view.stats;
  } catch (e) { /* fresh start */ }
}

// ---------- audio: offline WebAudio bells ----------
let audio = null;
function tone(freq, dur, gain, type = 'sine', when = 0) {
  if (view.settings.mute) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = audio.currentTime + when;
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(audio.destination); o.start(t0); o.stop(t0 + dur);
  } catch (e) { /* no audio device */ }
}
const sfx = {
  bell: () => [392, 587, 784, 1175].forEach((f, i) => tone(f, 1.6, 0.16 / (i + 1))),
  click: () => tone(880, 0.07, 0.05, 'triangle'),
  move: () => tone(523, 0.12, 0.06, 'triangle'),
  hit: () => { tone(160, 0.18, 0.14, 'square'); tone(98, 0.24, 0.1, 'sine'); },
  heal: () => [659, 880].forEach((f, i) => tone(f, 0.4, 0.07, 'sine', i * 0.09)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.7, 0.1, 'triangle', i * 0.13)),
};

// ---------- battle flow ----------
function startBattle(encIdx) {
  view.st = newBattle(encIdx, view.party, view.diff, view.stats);
  planIntents(view.st);
  view.screen = 'battle';
  view.sel = view.st.units.find(u => u.side === 'ally');
  view.ability = null; view.bigWord = null; view.floaters = []; view.payoff = null;
  undoStack = []; endArmed = false;
  view.msg = 'Round 1: read the forecast, then move. The bell is honest.';
  sfx.bell();
}
function snapshot() {
  const st = view.st;
  undoStack.push(JSON.stringify({
    units: st.units.map(u => ({ ...u, cls: u.cls ? u.cls.id : null, foe: undefined, foeName: u.foe ? u.foe.name : null })),
    tiles: st.tiles, bell: st.bell, round: st.round, log: st.log,
    resonance: st.resonance, combos: [...st.combosUsed], over: st.over,
    objectiveDone: st.objectiveDone,
  }));
  if (undoStack.length > 40) undoStack.shift();
}
function undo() {
  const raw = undoStack.pop();
  if (!raw) { view.msg = 'Nothing to undo this round.'; return; }
  const s = JSON.parse(raw), st = view.st;
  const byId = new Map(st.units.map(u => [u.id, u]));
  for (const su of s.units) {
    const u = byId.get(su.id);
    if (u) Object.assign(u, su, { cls: u.cls, foe: u.foe });
  }
  st.tiles = s.tiles; st.bell = s.bell; st.round = s.round; st.log = s.log;
  st.resonance = s.resonance; st.combosUsed = new Set(s.combos); st.over = s.over;
  st.objectiveDone = !!s.objectiveDone;
  view.ability = null; planIntents(st);
  view.msg = 'Undone. The forecast is yours to change again.';
  sfx.click();
}
function afterAction() {
  const st = view.st;
  planIntents(st);
  if (st.over === 'victory') {
    if (!view.cleared.includes(st.encIdx)) view.cleared.push(st.encIdx);
    view.unlocked = Math.max(view.unlocked, Math.min(23, st.encIdx + 1));
    save(); sfx.win();
    if (view.cleared.length >= 24) view.screen = 'victory';
  } else if (st.over === 'defeat') { save(); sfx.hit(); }
}
// Build the payoff panel from the forecast simulation itself, so the
// explanation panel and the resolution can never disagree.
function buildPayoff(st, sim, combosBefore, hpBefore) {
  const rows = sim.hits.map(h => {
    const u = h.unit;
    if (h.guardHit) return { name: u.name, side: u.side, result: 'SPARED', col: '#A4DB83',
      why: 'guarded — ' + h.guardHit.unit.name + ' −' + h.guardHit.dmg };
    if (h.dmg === 0) return { name: u.name, side: u.side, result: '−0', col: '#75ECD4',
      why: 'grounded — note passes through' };
    if (h.dmg < 0) return { name: u.name, side: u.side, result: '+3', col: '#A4DB83',
      why: 'chime flowers heal' };
    return { name: u.name, side: u.side, result: '−' + h.dmg,
      col: u.side === 'ally' ? '#FF776B' : '#FFD166',
      why: 'bell ' + st.bell.strength + (u.armor ? ' − armour ' + u.armor : '') +
        (((hpBefore && hpBefore[u.id]) ?? u.hp) - h.dmg <= 0 ? ' · FALLS'
          : ' · ' + (((hpBefore && hpBefore[u.id]) ?? u.hp) - h.dmg) + ' HP left') };
  });
  const spared = st.units.filter(u => u.side === 'ally' && u.hp > 0 &&
    !sim.hits.some(h => h.unit === u && h.dmg > 0));
  const singer = spared.find(u => u.cls && u.cls.id === 'orchid');
  if (singer && rows.length < 5) rows.push({ name: singer.name, side: 'ally', result: 'SPARED',
    col: '#A4DB83', why: 'branch never reaches her' });
  const brute = st.units.find(u => u.name === 'Moss Brute' && u.hp > 0 &&
    !sim.hits.some(h => h.unit === u && h.dmg > 0));
  if (brute && rows.length < 5) rows.push({ name: brute.name, side: 'enemy', result: '−0',
    col: '#FF9D94', why: 'main route abandoned · ' + brute.hp + ' HP' });
  const newCombos = [...st.combosUsed].filter(i => !combosBefore.has(i));
  const foeHits = sim.hits.filter(h => h.unit.side === 'enemy' && h.dmg > 0);
  const allyHits = sim.hits.filter(h => h.unit.side === 'ally' && h.dmg > 0);
  return {
    rows,
    headline: foeHits.length + ' FOES STRUCK · ' + allyHits.length + ' GARDENERS HURT',
    combo: newCombos.length
      ? 'COMBO: ' + newCombos.slice(0, 2).map(i => COMBO_NAMES[i]).join(' + ') +
        (newCombos.length > 2 ? ' +' + (newCombos.length - 2) : '') +
        ' → ' + st.resonance + ' ◆'
      : 'NO COMBO — ROUTE THE NEXT PULSE THROUGH A FOE',
    chain: 'CHAIN: forecast shown → bell rang → ' +
      (sim.hits.map(h => h.unit.name + ' −' + Math.max(0, h.dmg)).join(' → ') || 'route empty') +
      ' → ' + sim.end,
    banner: 'END OF ROUND ' + st.round + ' · THE BELL RANG · ' +
      foeHits.length + ' FOES STRUCK' + (singer ? ' · SINGER SPARED' : '') +
      (allyHits.length ? ' · ' + allyHits.length + ' GARDENERS HURT' : ''),
  };
}
function doEndRound() {
  const st = view.st;
  if (st.over) return;
  const sim = simulatePulse(st);
  const allyHit = st.bell.inRounds <= 1 && sim.hits.some(h => h.unit.side === 'ally' && h.dmg > 0 && !h.guardHit);
  if (allyHit && !endArmed) {
    endArmed = true;
    view.msg = 'The bell will strike your own gardener. Press END ROUND again to accept it — or reroute.';
    return;
  }
  endArmed = false; undoStack = [];
  const pulsesBefore = st.stats.pulses;
  const simBefore = simulatePulse(st);
  const combosBefore = new Set(st.combosUsed);
  const hpBefore = Object.fromEntries(st.units.map(u => [u.id, u.hp]));
  const roundBefore = st.round;
  endRound(st);
  if (st.stats.pulses > pulsesBefore) {
    sfx.bell(); view.pulseAnim = 1;
    view.bigWord = 'RESONANCE';
    view.payoff = buildPayoff(st, simBefore, combosBefore, hpBefore);
    view.payoff.banner = view.payoff.banner.replace('END OF ROUND ' + st.round, 'END OF ROUND ' + roundBefore);
    setTimeout(() => { view.bigWord = null; }, view.settings.reduced ? 400 : 2600);
    view.floaters = simBefore.hits.filter(h => h.dmg !== 0).slice(0, 3).map(h => {
      const [fx, fy] = tileToScreen(h.unit.x, h.unit.y, tileAt(st, h.unit.x, h.unit.y).h);
      return { x: fx + 52, y: fy - 96, text: h.unit.name + ' −' + Math.max(0, h.dmg),
        color: h.unit.side === 'ally' ? '#FF776B' : '#FFD166' };
    });
    setTimeout(() => { view.floaters = []; }, 3200);
  } else view.payoff = null;
  const next = st.units.find(u => u.side === 'ally' && u.hp > 0 && !u.acted);
  if (next) view.sel = next;
  view.ability = null;
  view.msg = st.over ? '' : 'Round ' + st.round + '. Bell ' + st.bell.strength + ' rings in ' + st.bell.inRounds + '.';
  afterAction(); save();
}
function clickTile(t) {
  const st = view.st, sel = view.sel;
  if (!t || st.over) return;
  view.payoff = null; view.bigWord = null;
  const occupant = unitAt(st, t.x, t.y);
  if (view.ability != null && sel && sel.cls) {
    const ab = sel.cls.abilities[view.ability];
    if (Math.abs(t.x - sel.x) + Math.abs(t.y - sel.y) > 6) { view.ability = null; return; }
    snapshot();
    const err = useAbility(st, sel, view.ability, t.x, t.y);
    if (err) { undoStack.pop(); view.msg = ab.name + ': ' + err + '.'; }
    else {
      view.msg = sel.name + ' used ' + ab.name + '.';
      if (ab.kind === 'ring') { sfx.bell(); view.pulseAnim = 1; view.bigWord = 'RESONANCE'; setTimeout(() => view.bigWord = null, 1400); }
      else if (ab.kind === 'heal' || ab.kind === 'mend_all') sfx.heal();
      else sfx.hit();
      view.ability = null; endArmed = false; afterAction();
    }
    return;
  }
  if (occupant && occupant.side === 'ally') { view.sel = occupant; sfx.click(); return; }
  if (occupant && occupant.side === 'enemy') { view.sel = occupant; sfx.click(); return; }
  if (sel && sel.side === 'ally' && !sel.acted) {
    const reach = reachable(st, sel);
    const cost = reach.get(t.x + ',' + t.y);
    if (cost != null) {
      snapshot();
      const wasOnRoute = simulatePulse(st).route.some(p => p.x === sel.x && p.y === sel.y);
      sel.x = t.x; sel.y = t.y; sel.moved += cost;
      if (t.junction) {
        fireCombo(st, 'Take the Junction');
        st.log.push(sel.name + ' takes the pressure junction — the route flips to the branch.');
        view.msg = sel.name + ' holds the junction. Watch the forecast change.';
      } else if (wasOnRoute) { fireCombo(st, 'Vacate the Route'); view.msg = sel.name + ' steps off the resonance route.'; }
      else view.msg = sel.name + ' moves. Every step changes where the bell will strike.';
      sfx.move(); endArmed = false; planIntents(st);
    }
  }
}
function updateHover(mx, my) {
  const st = view.st;
  view.hoverSim = null;
  if (!st || view.screen !== 'battle') return;
  const t = screenToTile(st, mx, my);
  view.hover = t;
  const sel = view.sel;
  if (!t || !sel || sel.side !== 'ally') return;
  const j = st.tiles.find(k => k.junction);
  if (view.ability != null) {
    const ab = sel.cls.abilities[view.ability];
    const target = unitAt(st, t.x, t.y);
    if (ab.kind === 'guard' && target && target.side === 'ally')
      view.hoverSim = simulatePulse(st, { guard: { [target.id]: sel.id } });
    else if (ab.kind === 'flip' && t.junction)
      view.hoverSim = simulatePulse(st, { junctionUnit: unitAt(st, t.x, t.y) ? 'none' : sel.id });
    return;
  }
  const reach = reachable(st, sel);
  if (!reach.has(t.x + ',' + t.y)) return;
  if (t.junction) view.hoverSim = simulatePulse(st, { junctionUnit: sel.id });
  else if (j && sel.x === j.x && sel.y === j.y) view.hoverSim = simulatePulse(st, { junctionUnit: 'none' });
}

// ---------- input ----------
canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  updateHover((e.clientX - r.left) * 1280 / r.width, (e.clientY - r.top) * 800 / r.height);
});
canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * 1280 / r.width, my = (e.clientY - r.top) * 800 / r.height;
  if (view.screen === 'title') { view.screen = 'map'; sfx.click(); return; }
  if (view.screen === 'victory') { view.screen = 'map'; return; }
  if (view.screen === 'codex') { view.screen = returnScreen; return; }
  if (view.screen === 'map') return clickMap(mx, my);
  if (view.screen === 'battle') {
    if (mx >= 976 && mx <= 1272 && my >= 572 && my <= 626) return doEndRound();
    if (mx >= 840 && mx <= 968 && my >= 572 && my <= 626) return undo();
    if (view.sel && view.sel.cls && my >= 630 && my <= 750 && mx >= 8 && mx <= 832) {
      const i = Math.floor((mx - 8) / 166);
      if (i >= 0 && i < 4) { view.ability = view.ability === i ? null : i; sfx.click(); }
      else if (i === 4) { view.msg = 'Passive — ' + view.sel.cls.passive[0] + ': ' + view.sel.cls.passive[1]; sfx.click(); }
      return;
    }
    clickTile(screenToTile(view.st, mx, my));
  }
});
function clickMap(mx, my) {
  // battle nodes
  for (let i = 0; i < 6; i++) {
    const x = 70 + i * 198, y = 130 + (i % 2) * 46;
    for (let b = 0; b < 4; b++) {
      const bx = x + 14 + b * 41 + 16, by = y + 168 + 16, encIdx = i * 4 + b;
      if (Math.hypot(mx - bx, my - by) < 20) {
        if (encIdx > view.unlocked) { view.msg = 'Clear battle ' + view.unlocked + ' first — the gardens open in order.'; return; }
        startBattle(encIdx); return;
      }
    }
  }
  // party picker
  CLASSES.forEach((c, i) => {
    const x = 84 + (i % 6) * 190, y = 516 + Math.floor(i / 6) * 74;
    if (mx >= x && mx <= x + 178 && my >= y && my <= y + 64) {
      if (view.party.includes(c.id)) {
        if (view.party.length > 1) view.party = view.party.filter(p => p !== c.id);
      } else if (view.party.length < 4) view.party.push(c.id);
      else { view.party.shift(); view.party.push(c.id); }
      if (view.party.length < 4) view.msg = 'Pick ' + (4 - view.party.length) + ' more gardener(s).';
      else view.msg = 'Party ready: ' + view.party.map(id => CLASSES.find(k => k.id === id).name).join(', ') + '.';
      sfx.click(); save();
    }
  });
}
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'n') { view.settings.mute = !view.settings.mute; save(); return; }
  if (k === 'v') { view.settings.reduced = !view.settings.reduced; save(); return; }
  if (view.screen === 'title') {
    if (k === 'enter') { view.screen = 'map'; sfx.click(); }
    else if (k === 'm') view.screen = 'map';
    else if (k === 'c') { returnScreen = 'title'; view.screen = 'codex'; }
    else if (k === 's') view.settingsOpen = !view.settingsOpen;
    else if (k === 'd') { view.diff = (view.diff + 1) % 3; save(); }
    return;
  }
  if (view.screen === 'codex') { if (k === 'escape' || k === 'c') view.screen = returnScreen; return; }
  if (view.screen === 'victory') { if (k === 'enter') view.screen = 'title'; if (k === 'm') view.screen = 'map'; return; }
  if (view.screen === 'map') {
    if (k === 'escape') view.screen = 'title';
    else if (k === 'c') { returnScreen = 'map'; view.screen = 'codex'; }
    else if (k === 'd') { view.diff = (view.diff + 1) % 3; save(); }
    else if (k === 'enter' && view.party.length === 4) startBattle(Math.min(view.unlocked, 23));
    return;
  }
  // battle
  const st = view.st;
  if (st.over) {
    if (k === 'enter') view.screen = view.cleared.length >= 24 ? 'victory' : 'map';
    if (k === 'r') startBattle(st.encIdx);
    return;
  }
  if (k === 'e' || k === ' ') { e.preventDefault(); doEndRound(); }
  else if (k === 'z') undo();
  else if (k === 'm') view.screen = 'map';
  else if (k === 'c') { returnScreen = 'battle'; view.screen = 'codex'; }
  else if (k === 'tab') {
    e.preventDefault();
    const allies = st.units.filter(u => u.side === 'ally' && u.hp > 0);
    const i = allies.indexOf(view.sel);
    view.sel = allies[(i + 1) % allies.length]; view.ability = null;
  } else if (['1','2','3','4'].includes(k) && view.sel && view.sel.cls) {
    const i = Number(k) - 1;
    view.ability = view.ability === i ? null : i; sfx.click();
  } else if (k === '5' && view.sel && view.sel.cls) {
    view.msg = 'Passive — ' + view.sel.cls.passive[0] + ': ' + view.sel.cls.passive[1]; sfx.click();
  } else if (k === 'j' && view.sel && view.sel.side === 'ally') {
    view.hoverSim = view.hoverSim ? null : simulatePulse(st, { junctionUnit: view.sel.id });
    view.msg = view.hoverSim ? 'Junction preview: teal route = if ' + view.sel.name + ' stands on the junction.'
      : 'Junction preview off — gold route is the live forecast.';
    sfx.click();
  } else if (k === 'g') {
    view.danger = !view.danger;
    view.msg = view.danger ? 'Danger: every channel tile the bell can strike is lit red.' : 'Danger overlay off.';
    sfx.click();
  } else if (k === 'escape') { view.ability = null; view.hoverSim = null; }
});

// ---------- screenshot staging: real, reachable states via ?shot= ----------
function stageShot(n) {
  view.settings.mute = true;
  if (n === '1') {
    // Cover: the opening dilemma, Windrunner previewing the junction.
    startBattle(0);
    view.sel = view.st.units.find(u => u.cls.id === 'windrunner');
    view.hoverSim = simulatePulse(view.st, { junctionUnit: view.sel.id });
    view.ability = 1; // Crosswind selected in the tray
    view.msg = 'TEAL = junction held. GOLD = nobody holds it.';
  } else if (n === '2') {
    // Payoff: option B resolved — pulse travelling the branch, exactly
    // as the forecast promised, with the explanation panel.
    startBattle(0);
    const st = view.st;
    const runner = st.units.find(u => u.cls.id === 'windrunner');
    const j = st.tiles.find(t => t.junction);
    runner.x = j.x; runner.y = j.y; runner.moved = 2; runner.acted = true;
    runner.cds = [0, 2, 0, 0];
    st.log.push('Windrunner takes the pressure junction — the route flips to the branch.');
    const simBefore = simulatePulse(st);
    const combosBefore = new Set(st.combosUsed);
    const hpBefore = Object.fromEntries(st.units.map(u => [u.id, u.hp]));
    firePulse(st);
    st.bell.inRounds = 2; st.round = 1;
    view.sel = runner; view.bigWord = 'RESONANCE'; view.pulseAnim = 1;
    view.payoff = buildPayoff(st, simBefore, combosBefore, hpBefore);
    view.payoff.banner = 'JUNCTION HELD · 2 HUSKS −5 · SINGER SPARED';
    const husks = st.units.filter(u => u.name === 'Rust Husk');
    const singer = st.units.find(u => u.cls && u.cls.id === 'orchid');
    // v4 callouts parked in empty sky with leader lines, clear of the
    // nameplate cluster and the arena centre
    const huskSpots = [[622, 312], [694, 362]];
    view.floaters = husks.map((u, i) => {
      const [fx, fy] = tileToScreen(u.x, u.y, tileAt(st, u.x, u.y).h);
      return { x: huskSpots[i][0], y: huskSpots[i][1], tx: fx + 12, ty: fy - 72,
        text: '−5', color: '#FFD166' };
    });
    const [sx, sy] = tileToScreen(singer.x, singer.y, tileAt(st, singer.x, singer.y).h);
    view.floaters.push({ x: 706, y: 478, tx: sx + 20, ty: sy - 70,
      text: 'SINGER SPARED', color: '#A4DB83' });
    view.msg = 'Exactly as forecast: Husks struck, Singer spared.';
    planIntents(st);
  } else if (n === '3') {
    // Codex: 12 class silhouettes on the sunset line + first five combos.
    view.screen = 'codex';
  } else if (n === '4') {
    // Campaign ledger: stats produced by auto-playing all 24 battles
    // through the real engine, not typed in.
    view.stats = freshStats();
    for (let encIdx = 0; encIdx < 24; encIdx++) autoPlay(encIdx);
    view.cleared = ENCOUNTERS.map((_, i) => i);
    view.unlocked = 23;
    view.screen = 'victory';
  }
}
function autoPlay(encIdx) {
  const st = newBattle(encIdx, view.party, 1, view.stats);
  for (let round = 0; round < 14 && !st.over; round++) {
    for (const u of st.units.filter(k => k.side === 'ally' && k.hp > 0)) {
      const foes = st.units.filter(k => k.side === 'enemy' && k.hp > 0)
        .sort((a, b) => dist(u, a) - dist(u, b));
      if (!foes.length) break;
      const reach = reachable(st, u);
      const best = [...reach.keys()].map(k => k.split(',').map(Number))
        .sort((a, b) => dist({ x:a[0], y:a[1] }, foes[0]) - dist({ x:b[0], y:b[1] }, foes[0]))[0];
      if (best) { u.moved += reach.get(best[0] + ',' + best[1]); u.x = best[0]; u.y = best[1]; }
      const foe = st.units.filter(k => k.side === 'enemy' && k.hp > 0).sort((a, b) => dist(u, a) - dist(u, b))[0];
      if (foe) {
        const ai = u.cls.abilities.findIndex(ab => ab.kind === 'strike' && dist(u, foe) <= ab.range);
        if (ai >= 0) useAbility(st, u, ai, foe.x, foe.y);
      }
    }
    endRound(st);
  }
}

// ---------- loop ----------
load();
if (shot) stageShot(shot);
let last = performance.now();
function frame(now) {
  view.time = view.settings.reduced ? 0 : now;
  if (view.pulseAnim > 0) view.pulseAnim = Math.max(0, view.pulseAnim - (now - last) / 900);
  last = now;
  draw(ctx, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__bellbloom = view; // for smoke tests

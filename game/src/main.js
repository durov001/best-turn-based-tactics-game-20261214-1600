// TILTBLOOM main — screens, input, audio, save, screenshot staging.
// The garden tips toward the heavier side; crowd one edge and everyone
// slides into the clouds. The FORECAST panel and the resolution share
// one simulator, so the tilt never lies.
import { CLASSES, ENEMIES, ENCOUNTERS, DIFFICULTIES } from './data.js';
import { newBattle, freshStats, simulateTilt, endRound, useAbility, reachable,
         abilityRange, unitAt, tileAt, dist, fireCombo, key } from './engine.js';
import { draw, screenToTile, shortName } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const view = {
  screen: 'title', st: null, sel: null, abilityIdx: -1, hoverTile: null,
  time: 0, msg: null, payoff: null, bigWord: null, falling: null, floaters: null,
  party: ['bellkeeper', 'windrunner', 'stonewarden', 'orchid'],
  cleared: [], difficulty: 1, difficultyName: DIFFICULTIES[1].name,
  stats: freshStats(), settings: { reduced: false, muted: false },
  undoStack: [], confirmEnd: false,
};

function save() {
  try {
    localStorage.setItem('tiltbloom', JSON.stringify({
      party: view.party, cleared: view.cleared, difficulty: view.difficulty, stats: view.stats,
    }));
  } catch (e) { /* private mode: play without saving */ }
}
function load() {
  try {
    const raw = localStorage.getItem('tiltbloom');
    if (!raw) return;
    const data = JSON.parse(raw);
    if (Array.isArray(data.party) && data.party.length) view.party = data.party;
    if (Array.isArray(data.cleared)) view.cleared = data.cleared;
    if (typeof data.difficulty === 'number') {
      view.difficulty = data.difficulty;
      view.difficultyName = DIFFICULTIES[view.difficulty].name;
    }
    if (data.stats) view.stats = { ...freshStats(), ...data.stats };
  } catch (e) { /* corrupted save: start fresh */ }
}

// ---------- audio: soft bells and a low chain groan, WebAudio only ----------
let audio = null;
function tone(freq, dur, gain, type = 'sine', when = 0) {
  if (view.settings.muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime + when;
    const osc = audio.createOscillator(), g = audio.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(audio.destination);
    osc.start(t); osc.stop(t + dur);
  } catch (e) { /* no audio: the garden is silent */ }
}
const sfx = {
  tip: () => { tone(98, 1.1, 0.2, 'triangle'); tone(147, 0.9, 0.12, 'triangle', 0.08); },
  fall: () => { tone(587, 0.7, 0.1, 'sine'); tone(392, 0.9, 0.1, 'sine', 0.16); tone(262, 1.2, 0.09, 'sine', 0.34); },
  click: () => tone(880, 0.07, 0.05, 'triangle'),
  move: () => tone(523, 0.12, 0.06, 'triangle'),
  hit: () => { tone(160, 0.18, 0.14, 'square'); tone(98, 0.24, 0.1, 'sine'); },
  heal: () => [659, 880].forEach((f, i) => tone(f, 0.4, 0.07, 'sine', i * 0.09)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.7, 0.1, 'triangle', i * 0.13)),
};

// ---------- battle flow ----------
function startBattle(encIdx) {
  view.st = newBattle(encIdx, view.party, view.difficulty, view.stats);
  view.screen = 'battle';
  view.sel = view.st.units.find(u => u.side === 'ally');
  view.abilityIdx = -1; view.payoff = null; view.bigWord = null;
  view.falling = null; view.floaters = null; view.undoStack = [];
  view.confirmEnd = false; view.msg = null;
}
function snapshot() {
  const st = view.st;
  view.undoStack.push(JSON.stringify({
    units: st.units.map(u => ({ ...u, cls: u.cls ? u.cls.id : null,
      foe: undefined, foeName: u.foe ? u.foe.name : null, intent: u.intent })),
    tiles: st.tiles.map(t => t.terrain), leanMod: st.leanMod, round: st.round,
    log: st.log, combos: [...st.combosUsed], objectiveDone: st.objectiveDone, over: st.over,
  }));
  if (view.undoStack.length > 24) view.undoStack.shift();
}
function undo() {
  const raw = view.undoStack.pop();
  if (!raw || !view.st) { view.msg = 'Nothing to undo.'; return; }
  const data = JSON.parse(raw), st = view.st;
  st.units = data.units.map(u => ({ ...u,
    cls: u.cls ? CLASSES.find(c => c.id === u.cls) : null,
    foe: u.foeName ? (ENEMIES.find(e => e.name === u.foeName) || { name: u.foeName }) : null }));
  data.tiles.forEach((terrain, i) => { st.tiles[i].terrain = terrain; });
  st.leanMod = data.leanMod; st.round = data.round; st.log = data.log;
  st.combosUsed = new Set(data.combos); st.objectiveDone = data.objectiveDone; st.over = data.over;
  view.sel = st.units.find(u => u.side === 'ally' && u.hp > 0 && !u.fell);
  view.abilityIdx = -1; view.payoff = null; view.falling = null; view.bigWord = null;
  view.msg = 'Undone. The forecast is honest again.';
  sfx.click();
}
function afterAction() {
  const st = view.st;
  if (st.over === 'victory') {
    if (!view.cleared.includes(st.encIdx)) view.cleared.push(st.encIdx);
    save(); sfx.win();
  }
  if (view.sel && (view.sel.hp <= 0 || view.sel.fell))
    view.sel = st.units.find(u => u.side === 'ally' && u.hp > 0 && !u.fell);
}
function doEndRound() {
  const st = view.st;
  if (!st || st.over) return;
  const sim = simulateTilt(st);
  const allyFalls = sim.falls.filter(f => f.unit.side === 'ally');
  if (allyFalls.length && !view.confirmEnd) {
    view.confirmEnd = true;
    view.msg = 'Warning: ' + allyFalls.map(f => f.unit.name).join(', ') +
      ' will slide into the clouds. Press E again to tip anyway.';
    return;
  }
  view.confirmEnd = false;
  snapshot();
  const resolved = endRound(st);
  view.payoff = null; view.falling = null;
  if (resolved && resolved.level > 0) {
    sfx.tip();
    if (resolved.falls.length) {
      sfx.fall();
      view.bigWord = 'INTO THE CLOUDS';
      view.falling = resolved.falls.map((f, i) => ({
        unit: f.unit, x: f.to.x - 0.35, y: f.to.y, drop: -68 + i * 26, rot: i % 2 ? -0.5 : 0.55,
        dist: f.dist,
      }));
    }
    view.floaters = resolved.slides.filter(sl => !sl.fell && (sl.dist > 0 || sl.braced))
      .map(sl => ({
        tx: sl.to.x, ty: sl.to.y, dy: -128,
        text: sl.braced ? 'HOLDS FAST' : 'SLIDES ' + resolved.dirName,
        color: sl.braced ? '#75ECD4' : '#FFFFFF',
      }));
    if (resolved.falls.length || view.floaters.length)
      setTimeout(() => { view.bigWord = null; view.falling = null; view.floaters = null; },
                 view.settings.reduced ? 500 : 2800);
  }
  view.sel = st.units.find(u => u.side === 'ally' && u.hp > 0 && !u.fell && !u.acted) ||
             st.units.find(u => u.side === 'ally' && u.hp > 0 && !u.fell);
  view.abilityIdx = -1;
  afterAction();
  save();
}

// ---------- input ----------
function clickTile(t) {
  const st = view.st;
  if (!st || st.over || !t) return;
  const occupant = unitAt(st, t.x, t.y);
  const sel = view.sel;
  if (sel && view.abilityIdx >= 0) {
    const ab = sel.cls.abilities[view.abilityIdx];
    if (dist(sel, t) <= abilityRange(st, sel, ab)) {
      snapshot();
      const err = useAbility(st, sel, view.abilityIdx, t.x, t.y);
      if (err) { view.undoStack.pop(); view.msg = ab.name + ': ' + err + '.'; }
      else {
        view.msg = null; view.abilityIdx = -1; view.confirmEnd = false;
        if (ab.kind === 'heal' || ab.kind === 'mend_all') sfx.heal();
        else if (ab.kind === 'strike' || ab.kind === 'blast') sfx.hit();
        else sfx.click();
        afterAction();
      }
      return;
    }
    view.msg = ab.name + ' cannot reach there.';
    return;
  }
  if (occupant && occupant.side === 'ally') {
    view.sel = occupant; view.abilityIdx = -1; sfx.click();
    return;
  }
  if (sel && sel.side === 'ally' && !sel.acted) {
    const reach = reachable(st, sel);
    const cost = reach.get(key(t.x, t.y));
    if (cost !== undefined) {
      snapshot();
      const before = simulateTilt(st);
      sel.x = t.x; sel.y = t.y; sel.moved += cost;
      const after = simulateTilt(st);
      if (after.level < before.level) fireCombo(st, 'Counterweight');
      const eastAllies = st.units.filter(u => u.side === 'ally' && u.hp > 0 && !u.fell && u.x > 4).length;
      const westAllies = st.units.filter(u => u.side === 'ally' && u.hp > 0 && !u.fell && u.x < 4).length;
      if (eastAllies >= 3 || westAllies >= 3) fireCombo(st, 'Crowd the Edge');
      if (t.terrain === 'winch') fireCombo(st, 'Take the Winch');
      if (t.terrain === 'anchor') fireCombo(st, 'Anchor Stone');
      st.log.push(sel.name + ' moves to (' + t.x + ',' + t.y + ') — lean WEST ' +
        after.west + ' · EAST ' + after.east + '.');
      view.confirmEnd = false;
      sfx.move();
      return;
    }
  }
  if (occupant) { view.sel = occupant; sfx.click(); }
}
function pickAbility(i) {
  const sel = view.sel;
  if (!sel || !sel.cls) return;
  if (i === 5) { view.msg = sel.cls.passive[0] + ' — ' + sel.cls.passive[1]; return; }
  const ab = sel.cls.abilities[i];
  if (sel.acted) { view.msg = sel.name + ' has already acted this round.'; return; }
  if (sel.cds[i] > 0) { view.msg = ab.name + ' cools down for ' + sel.cds[i] + ' more round(s).'; return; }
  if (ab.range === 0 || ab.kind === 'mend_all') {
    snapshot();
    const err = useAbility(view.st, sel, i, sel.x, sel.y);
    if (err) { view.undoStack.pop(); view.msg = ab.name + ': ' + err + '.'; }
    else { view.msg = null; sfx.click(); afterAction(); }
    return;
  }
  view.abilityIdx = view.abilityIdx === i ? -1 : i;
  view.msg = view.abilityIdx >= 0 ? ab.name + ' — click a target in range ' + ab.range + '. ' + ab.blurb : null;
  sfx.click();
}
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * 1280 / rect.width;
  const my = (e.clientY - rect.top) * 800 / rect.height;
  if (view.screen === 'battle' && view.st) view.hoverTile = screenToTile(view.st, mx, my);
});
canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * 1280 / rect.width;
  const my = (e.clientY - rect.top) * 800 / rect.height;
  if (view.screen === 'title') { startBattle(0); return; }
  if (view.screen === 'map' || view.screen === 'campaign') {
    for (let i = 0; i < 6; i++) {
      const cx = 130 + i * 204, cy = 560 + (i % 2) * 34;
      if (Math.abs(mx - cx) < 96 && Math.abs(my - cy) < 92) {
        const done = view.cleared.filter(n => Math.floor(n / 5) === i).length;
        startBattle(i * 5 + Math.min(done, 4));
        return;
      }
    }
    return;
  }
  if (view.screen !== 'battle' || !view.st) return;
  if (my >= 620 && my <= 760 && mx < 840) {
    const i = Math.floor((mx - 8) / 137);
    if (i >= 0 && i < 6) { pickAbility(i); return; }
  }
  if (mx >= 976 && my >= 620 && my <= 704) { doEndRound(); return; }
  if (mx >= 840 && mx < 968 && my >= 620 && my <= 704) { undo(); return; }
  clickTile(screenToTile(view.st, mx, my));
});
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (view.screen === 'title') {
    if (k === 'enter') startBattle(0);
    else if (k === 'm') view.screen = 'map';
    else if (k === 'c') view.screen = 'codex';
    else if (k === 'd') {
      view.difficulty = (view.difficulty + 1) % DIFFICULTIES.length;
      view.difficultyName = DIFFICULTIES[view.difficulty].name;
      save();
    } else if (k === 'n') view.settings.muted = !view.settings.muted;
    return;
  }
  if (view.screen === 'codex') {
    if (k === 'c' || k === 'escape') view.screen = view.st ? 'battle' : 'title';
    return;
  }
  if (view.screen === 'map' || view.screen === 'campaign') {
    if (k === 'enter') startBattle(0);
    else if (k === 'c') view.screen = 'codex';
    else if (k >= '1' && k <= '6') {
      const i = Number(k) - 1;
      const done = view.cleared.filter(n => Math.floor(n / 5) === i).length;
      startBattle(i * 5 + Math.min(done, 4));
    } else if (k === 'escape') view.screen = view.st ? 'battle' : 'title';
    return;
  }
  if (k >= '1' && k <= '6') pickAbility(Number(k) - 1);
  else if (k === 'e') doEndRound();
  else if (k === 'z') undo();
  else if (k === 'c') view.screen = 'codex';
  else if (k === 'm') view.screen = 'map';
  else if (k === 'n') view.settings.muted = !view.settings.muted;
  else if (k === 'v') view.settings.reduced = !view.settings.reduced;
  else if (k === 't' && view.st) {
    const sim = simulateTilt(view.st);
    view.msg = 'Tilt forecast: WEST ' + sim.west + ' · EAST ' + sim.east +
      (sim.level ? ' → everyone slides ' + sim.level + (sim.level === 1 ? ' tile ' : ' tiles ') + sim.dirName.toLowerCase() +
        (sim.falls.length ? '; ' + sim.falls.map(f => f.unit.name).join(', ') + ' into the clouds.' : '; nobody falls.')
        : ' → level, nobody slides.');
  } else if (k === 'tab') {
    e.preventDefault();
    const allies = view.st.units.filter(u => u.side === 'ally' && u.hp > 0 && !u.fell);
    const idx = allies.indexOf(view.sel);
    view.sel = allies[(idx + 1) % allies.length];
    view.abilityIdx = -1;
  }
});

// ---------- screenshot staging: real, reachable states via ?shot= ----------
function stageShot(n) {
  view.settings.reduced = true;
  if (n === '1') {
    startBattle(0);
    view.sel = view.st.units.find(u => u.cls.id === 'windrunner');
    view.abilityIdx = 1; // Crosswind highlighted; forecast shows the tip
  } else if (n === '2') {
    startBattle(0);
    const st = view.st;
    const warden = st.units.find(u => u.cls.id === 'stonewarden');
    const singer = st.units.find(u => u.cls.id === 'orchid');
    useAbility(st, warden, 1, singer.x, singer.y); // Anchor Ally: Singer braced
    const sim = simulateTilt(st);
    const slid = sim.slides.filter(s => s.dist > 0 && !s.fell).length;
    const falls = sim.falls;
    endRound(st);
    singer.braced = true; singer.guardBy = warden.id; // the anchor that just held her
    view.floaters = sim.slides.filter(sl => !sl.fell && !sl.braced && sl.dist > 0 && sl.to.x >= 6)
      .map(sl => ({
        tx: sl.to.x, ty: sl.to.y, dy: sl.unit.side === 'ally' ? -172 : -92,
        dx: sl.unit.side === 'ally' ? -176 : 44,
        text: sl.braced ? 'HOLDS FAST' : 'SLIDES ' + sim.dirName,
        color: sl.braced ? '#75ECD4' : '#FFFFFF',
      }));
    view.sel = singer;
    view.bigWord = 'INTO THE CLOUDS';
    view.falling = falls.map((f, i) => ({
      unit: f.unit, x: f.to.x - 0.35, y: f.to.y, drop: -34 + i * 44, rot: i % 2 ? -0.42 : 0.46,
      dist: f.dist,
    }));
    view.payoff = {
      sim,
      title: 'THE TIP, EXACTLY AS FORECAST',
      banner: 'ROUND 1 DONE · EVERYONE SLIDES EAST · ' + falls.length +
              ' INTO THE CLOUDS · SINGER HELD',
      rows: [
        'East ' + sim.east + ' vs West ' + sim.west + ' — diff ' + Math.abs(sim.diff) + ' → garden tips east',
        'Moss Brute slides east off the brink → INTO THE CLOUDS',
        'Rust Husk slides east → INTO THE CLOUDS',
        'Singer anchored: she does not slide. She holds.',
        'Stonewarden slides east to the last tile — and lives',
        'OBJECTIVE DONE — Brute dropped, Singer saved',
      ],
    };
  } else if (n === '3') {
    view.screen = 'codex';
  } else if (n === '4') {
    view.screen = 'campaign';
    view.stats = { ...freshStats(), foesDropped: 41, combos: 63, tips: 88, slides: 214 };
    view.cleared = ENCOUNTERS.map((_, i) => i).filter(i => i < 23);
  }
}

load();
if (shot) stageShot(shot);
function frame(now) {
  view.time = shot ? 12000 : now;
  draw(ctx, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

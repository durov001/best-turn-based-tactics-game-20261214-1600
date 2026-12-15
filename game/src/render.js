// TILTBLOOM renderer — dark tactics UI, arena-dominant composition.
// A ceramic garden terrace hangs from four chains over a sea of clouds
// and visibly tips toward its heavier side: the heavy edge sinks, its
// chains go taut, the light chains sag, slide arrows point downhill.
// The right column carries the unit card (WEIGHT beside HP), the giant
// tilt FORECAST with modifier arithmetic, combo and chain to the
// objective, and enemy intents that attack the chains themselves.
// Few words, big type: nothing on the battle screen below 12px, every
// key number 15px or larger. Procedural canvas art only, fully offline.
import { PALETTE as P, REGIONS, CLASSES, ENEMIES, BOSSES, ENCOUNTERS, COMBOS, COUNTS } from './data.js';
import { W, H, PIVOT, tileAt, unitAt, simulateTilt, reachable, abilityRange, weightOf, dist } from './engine.js';

// Board fills the arena edge to edge (diamond spans x 17..807 of the
// 8..832 arena, y ~152..544 above the banner): no sky gutters left or
// right, and the tray below runs to the frame's bottom edge.
export const TW = 98, TH = 49, OX = 366, OY = 176;
const LIFT = 14;
// Current visual tilt, set from simulateTilt() each battle frame: the
// board itself skews so the heavy side sits lower on screen.
let TILT = { dir: 0, level: 0 };
export function tileToScreen(x, y, h = 0) {
  const sink = TILT.dir * TILT.level * (x - PIVOT) * 11.5;
  return [OX + (x - y) * TW / 2, OY + (x + y) * TH / 2 - h * LIFT + sink];
}
export function screenToTile(st, mx, my) {
  const sim = simulateTilt(st);
  TILT = { dir: sim.dir, level: sim.level };
  let best = null, bd = 1e9;
  for (const t of st.tiles) {
    const [cx, cy] = tileToScreen(t.x, t.y, t.h);
    const d = Math.abs(mx - cx) / (TW / 2) + Math.abs(my - cy) / (TH / 2);
    if (d < bd) { bd = d; best = t; }
  }
  TILT = { dir: 0, level: 0 };
  return bd < 1.15 ? best : null;
}

const SANS = 'Verdana, Geneva, sans-serif';
const F = { label: `700 13px ${SANS}`, body: `15px ${SANS}`, small: `13.5px ${SANS}`,
  tiny: `12.5px ${SANS}`, micro: `12px ${SANS}` };
const PANEL = 'rgba(23,15,38,0.93)';
const MUTED = '#C4B2DC';

export const THESIS = 'THE HANGING GARDEN TIPS TO THE HEAVIER SIDE — CROWD ONE EDGE AND ALL SLIDE INTO THE CLOUDS';
export const shortName = (n) => n.replace('The ', '').replace('Orchid Singer', 'Singer')
  .replace('Chainkeeper', 'Keeper').replace('Stonewarden', 'Warden')
  .replace('Moss Brute', 'Brute').replace('Rust Husk', 'Husk').toUpperCase();
export const weightDots = (w) => '●'.repeat(Math.min(3, w)) + '○'.repeat(Math.max(0, 3 - w));

function txt(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, lh, font, color, maxLines = 99) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const words = String(s).split(' '); let line = '', yy = y, lines = 0;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      ctx.fillText(line.trim(), x, yy); yy += lh; line = ''; lines++;
      if (lines >= maxLines) return yy;
    }
    line += w + ' ';
  }
  if (line.trim()) { ctx.fillText(line.trim(), x, yy); yy += lh; }
  return yy;
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function panel(ctx, x, y, w, h, fill = PANEL, border = 'rgba(166,106,53,0.85)') {
  ctx.fillStyle = fill; rr(ctx, x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = border; ctx.lineWidth = 1.6; ctx.stroke();
}
function line2(ctx, x1, y1, x2, y2, col, w) {
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
export function shade(hex, amt) {
  if (!hex.startsWith('#')) return hex;
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}
function hash2(x, y, k) {
  let n = (x * 374761393 + y * 668265263 + k * 974634211) >>> 0;
  n = (n ^ (n >> 13)) * 1274126177 >>> 0;
  return ((n ^ (n >> 16)) >>> 0) / 4294967296;
}

// ---------- sky: plum golden-hour, layered mountains, pagodas, cloud sea ----------
function sky(ctx, region, t, horizon = 318) {
  const r = REGIONS[region];
  const g = ctx.createLinearGradient(0, 0, 0, 800);
  g.addColorStop(0, '#180E2C');
  g.addColorStop(0.30, shade(r.sky[0], -6));
  g.addColorStop(0.52, r.sky[1]);
  g.addColorStop(0.66, r.sky[2]);
  g.addColorStop(0.72, '#3A2440');
  g.addColorStop(1, '#140C24');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 800);
  // stars in the plum upper sky
  for (let i = 0; i < 70; i++) {
    const sx2 = hash2(i, 3, 7) * 1280, sy2 = hash2(3, i, 11) * 190;
    ctx.fillStyle = `rgba(255,241,204,${0.25 + hash2(i, i, 13) * 0.6})`;
    ctx.beginPath(); ctx.arc(sx2, sy2, hash2(i, 5, 17) * 1.7 + 0.6, 0, 7); ctx.fill();
  }
  // distant hanging terraces on chains, silhouetted at the horizon
  for (const [dx, dy, ds] of [[196, horizon - 128, 0.55], [1052, horizon - 152, 0.7], [884, horizon - 96, 0.42]]) {
    ctx.strokeStyle = 'rgba(24,14,40,0.75)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(dx - 34 * ds, dy - 74 * ds); ctx.lineTo(dx - 40 * ds, dy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(dx + 34 * ds, dy - 74 * ds); ctx.lineTo(dx + 40 * ds, dy); ctx.stroke();
    ctx.fillStyle = 'rgba(24,14,40,0.88)';
    ctx.beginPath(); ctx.moveTo(dx, dy - 16 * ds); ctx.lineTo(dx + 46 * ds, dy);
    ctx.lineTo(dx, dy + 16 * ds); ctx.lineTo(dx - 46 * ds, dy); ctx.closePath(); ctx.fill();
    ctx.fillRect(dx - 46 * ds, dy, 92 * ds, 9 * ds);
    ctx.beginPath(); ctx.arc(dx - 14 * ds, dy - 26 * ds, 13 * ds, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,209,102,0.85)';
    ctx.fillRect(dx + 12 * ds, dy - 12 * ds, 4 * ds, 5 * ds);
  }
  // low sun + glow, east
  const sx = 712, sy = horizon - 118;
  const sg = ctx.createRadialGradient(sx, sy, 8, sx, sy, 330);
  sg.addColorStop(0, 'rgba(255,223,155,0.75)'); sg.addColorStop(0.35, 'rgba(247,167,110,0.30)');
  sg.addColorStop(1, 'rgba(247,167,110,0)');
  ctx.fillStyle = sg; ctx.fillRect(sx - 340, sy - 340, 680, 680);
  ctx.fillStyle = '#FFE9B0'; ctx.beginPath(); ctx.arc(sx, sy, 42, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,241,204,0.9)'; ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 7); ctx.fill();
  // cloud bands
  for (let i = 0; i < 7; i++) {
    const cy = 66 + i * 34 + Math.sin(i * 2.3) * 7;
    const cx = ((i * 263 + t / 90) % 1420) - 70;
    ctx.fillStyle = i % 2 ? 'rgba(85,64,111,0.55)' : 'rgba(185,104,128,0.42)';
    for (const [dx, dy, rx, ry] of [[0,0,86,13],[58,5,64,10],[-62,6,58,9]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, rx, ry, 0, 0, 7); ctx.fill();
    }
  }
  // far mountains
  const ridge = (base, amp, col, seed) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, horizon + 4);
    for (let x = 0; x <= 1280; x += 64) {
      const y = base - Math.abs(Math.sin(x / 190 + seed)) * amp - hash2(x, seed, 3) * 22;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(1280, horizon + 4); ctx.closePath(); ctx.fill();
  };
  ridge(horizon - 46, 74, 'rgba(58,36,82,0.78)', 1.7);
  ridge(horizon - 8, 52, 'rgba(39,27,59,0.92)', 4.2);
  drawPagoda(ctx, 92, horizon - 26, 0.85, 'rgba(24,14,40,0.95)');
  drawPagoda(ctx, 806, horizon - 12, 0.62, 'rgba(24,14,40,0.9)');
  drawPagoda(ctx, 1218, horizon - 40, 1.0, 'rgba(24,14,40,0.95)');
  // cloud sea below the horizon
  for (let i = 0; i < 26; i++) {
    const cx = (i * 173 + 40) % 1320 - 20;
    const cy = horizon + 26 + (i % 5) * 52 + hash2(i, 7, 1) * 26;
    ctx.fillStyle = i % 3 ? 'rgba(46,32,72,0.55)' : 'rgba(77,58,110,0.5)';
    ctx.beginPath(); ctx.ellipse(cx, cy, 104, 17, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(247,167,110,0.13)';
    ctx.beginPath(); ctx.ellipse(cx, cy - 8, 84, 10, 0, 0, 7); ctx.fill();
  }
  // drifting petals
  ctx.fillStyle = 'rgba(255,199,218,0.7)';
  for (let i = 0; i < 30; i++) {
    const px = (i * 197 + t / 26) % 1320 - 20, py = (i * 113 + Math.sin(t / 800 + i) * 12 + 800) % 800;
    ctx.save(); ctx.translate(px, py); ctx.rotate(i + t / 1100);
    ctx.beginPath(); ctx.ellipse(0, 0, 4.6, 2.4, 0, 0, 7); ctx.fill(); ctx.restore();
  }
}
function drawPagoda(ctx, x, y, s, col) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col;
  ctx.fillRect(-13, -58, 26, 58);
  for (let i = 0; i < 3; i++) {
    const w = 46 - i * 9, ty = -58 - i * 26;
    ctx.beginPath();
    ctx.moveTo(-w / 2 - 8, ty); ctx.quadraticCurveTo(0, ty - 17, w / 2 + 8, ty);
    ctx.lineTo(w / 2 - 4, ty + 7); ctx.lineTo(-w / 2 + 4, ty + 7); ctx.closePath(); ctx.fill();
    if (i < 2) ctx.fillRect(-10 + i * 2, ty - 24, 20 - i * 4, 18);
  }
  ctx.fillRect(-1.6, -152, 3.2, 24);
  ctx.beginPath(); ctx.arc(0, -156, 4.4, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,209,102,0.9)';
  for (const wy of [-46, -26]) ctx.fillRect(-3, wy, 6, 8);
  ctx.restore();
}

// ---------- figures: big, ~3 heads tall, one silhouette per class / foe ----------
// v4 poses: one readable stance per signature class / foe. lean is a
// whole-body tilt from the feet, head shifts the face, armL/armR are the
// hand targets, legs is the stance width.
const POSES = {
  bellkeeper:  { lean: -0.03, head: [0, 0],    armL: [-22, -24], armR: [25, -42], legs: 9 },
  windrunner:  { lean: 0.12,  head: [3, -1],   armL: [-25, -36], armR: [22, -34], legs: 13 },
  stonewarden: { lean: 0,     head: [0, 2],    armL: [-31, -28], armR: [29, -32], legs: 15 },
  orchid:      { lean: -0.06, head: [-1, -2],  armL: [-19, -40], armR: [22, -50], legs: 6 },
  'Moss Brute':{ lean: 0.10,  head: [6, 7],    armL: [-31, -8],  armR: [30, -12], legs: 16 },
  'Rust Husk': { lean: -0.14, head: [-4, 4],   armL: [-20, -12], armR: [21, -28], legs: 9 },
};
// Body plan per character: width, height, head size. The Warden is a
// wide square slab, the Singer tall and willow-slim, the Brute a hunched
// mound, the Husk small and lopsided — no two silhouettes share a body.
const SHAPES = {
  bellkeeper:{ w:1.08, h:1.00, head:1.06 }, glazier:{ w:0.80, h:1.08, head:0.94 },
  windrunner:{ w:0.82, h:1.06, head:0.95 }, stonewarden:{ w:1.24, h:0.95, head:0.92, square:true },
  orchid:{ w:0.74, h:1.09, head:1.00 }, threadbinder:{ w:0.84, h:1.05, head:0.96 },
  kilnmaster:{ w:1.14, h:0.98, head:1.00 }, mirrorsage:{ w:0.80, h:1.09, head:0.95 },
  lantern:{ w:0.86, h:0.94, head:1.10 }, shepherd:{ w:1.10, h:0.96, head:1.03 },
  archivist:{ w:0.90, h:1.03, head:0.98 }, bloomcaller:{ w:0.94, h:1.04, head:1.00 },
  'Moss Brute':{ w:1.20, h:0.93, head:0.94 }, 'Rust Husk':{ w:0.76, h:0.90, head:0.90 },
  boss:{ w:1.16, h:1.00, head:1.02 },
};
export function drawFigure(ctx, x, y, s, color, hat, weapon, foe, opts = {}) {
  const sil = !!opts.silhouette;
  const bulk = opts.bulk || 1;
  const look = opts.look || '';
  const shape = SHAPES[look] || { w: foe ? 1.02 : 0.95, h: 1, head: 1 };
  const mood = opts.mood || '';
  let pose = POSES[look] || { lean: foe ? 0.04 : -0.02, head: [0, 0], armL: [-21, -22], armR: [22, -32], legs: 8 };
  if (opts.armsUp) pose = { ...pose, armL: [-28, -76], armR: [28, -72], legs: 14 };
  else if (mood === 'relief') pose = { ...pose, armL: [-24, -52], armR: [24, -56] };
  const ink = sil ? '#160B26' : P.ink;
  const body = sil ? '#160B26' : color;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s * shape.h); ctx.rotate(pose.lean);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const bw = 15.5 * bulk * shape.w;
  // ---- signature back-gear, behind the body ----
  if (!sil && look === 'windrunner') {
    // three long ribbons streaming off the scarf, frozen mid-run
    const rib = [[P.select, 5.2, -52, -46, -34], ['#A4DB83', 4.4, -47, -40, -22], [P.sunlight, 3.2, -43, -34, -12]];
    for (const [col, w, y0, mx, ey] of rib) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(-5, y0);
      ctx.bezierCurveTo(-22, y0 - 6, mx, ey - 14, mx - 12, ey);
      ctx.stroke();
    }
  } else if (!sil && look === 'bellkeeper') {
    // the great hand-bell slung on his back, rim peeking past the shoulder
    const bg = ctx.createLinearGradient(-34, -66, -8, -30);
    bg.addColorStop(0, '#FFE9A8'); bg.addColorStop(0.6, P.resonance); bg.addColorStop(1, P.bronze);
    ctx.fillStyle = bg; ctx.strokeStyle = ink; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-24, -64);
    ctx.bezierCurveTo(-36, -58, -38, -42, -40, -32);
    ctx.lineTo(-9, -32);
    ctx.bezierCurveTo(-11, -44, -13, -58, -18, -64);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.bronze; ctx.fillRect(-42, -34, 35, 6); ctx.strokeRect(-42, -34, 35, 6);
    ctx.beginPath(); ctx.arc(-24, -24, 4.6, 0, 7); ctx.fill(); ctx.stroke();
  } else if (!sil && look === 'orchid') {
    // petal cape: layered blossom petals falling behind the dress
    for (const [dx, dy, r, a] of [[-17, -34, 13, 0.7], [-21, -18, 11, 0.4], [16, -30, 10, -0.7]]) {
      ctx.fillStyle = 'rgba(242,167,195,0.9)'; ctx.strokeStyle = ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(dx, dy, r, r * 0.55, a, 0, 7); ctx.fill(); ctx.stroke();
    }
  } else if (!sil && look === 'Moss Brute') {
    // moss mantle over the shoulders + toadstools
    ctx.fillStyle = '#5D7A4A'; ctx.strokeStyle = ink; ctx.lineWidth = 2.4;
    for (const [dx, dy, r] of [[-19, -50, 11], [0, -56, 13], [19, -50, 11], [-24, -38, 9], [24, -38, 9]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#A4DB83';
    for (const [dx, dy, r] of [[-12, -58, 5], [9, -62, 6], [20, -46, 4]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill();
    }
    for (const [dx, dy] of [[-17, -60], [14, -56]]) {
      ctx.fillStyle = '#F2E3C9'; ctx.fillRect(dx - 2, dy, 4, 6);
      ctx.fillStyle = '#C44A3E'; ctx.strokeStyle = ink; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(dx, dy, 6, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF1CC'; ctx.beginPath(); ctx.arc(dx - 2, dy - 3, 1.4, 0, 7); ctx.fill();
    }
  } else if (!sil) {
    ctx.strokeStyle = shade(color, 26); ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.moveTo(-6, -50); ctx.quadraticCurveTo(-24, -40, -27, -20); ctx.stroke();
    ctx.strokeStyle = P.sunlight; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-4, -48); ctx.quadraticCurveTo(-19, -36, -20, -18); ctx.stroke();
  }
  // ---- legs + boots, stance width per pose ----
  ctx.fillStyle = sil ? ink : shade(color, -58);
  ctx.strokeStyle = ink; ctx.lineWidth = 2.4;
  const spread = pose.legs;
  for (const lx of [-spread, spread - 7.5]) {
    ctx.beginPath(); ctx.roundRect(lx, -17, 7.5, 15, 3); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = sil ? ink : '#33231C';
  for (const lx of [-spread - 2, spread - 5.5]) {
    ctx.beginPath(); ctx.roundRect(lx, -4.5, 11, 5, 2.4); ctx.fill(); ctx.stroke();
  }
  // ---- robe / tunic body ----
  const g = ctx.createLinearGradient(-bw, -56, bw, -8);
  g.addColorStop(0, sil ? ink : shade(color, 30));
  g.addColorStop(0.5, body);
  g.addColorStop(1, sil ? ink : shade(color, -52));
  ctx.fillStyle = g; ctx.strokeStyle = ink; ctx.lineWidth = 3.7;
  ctx.beginPath();
  if (shape.square) { // the Warden: a walking slab, corners barely rounded
    ctx.moveTo(-bw, -8); ctx.lineTo(-bw, -46);
    ctx.quadraticCurveTo(-bw, -55, -bw + 9, -55); ctx.lineTo(bw - 9, -55);
    ctx.quadraticCurveTo(bw, -55, bw, -46); ctx.lineTo(bw, -8);
    ctx.quadraticCurveTo(0, -3, -bw, -8);
  } else {
    ctx.moveTo(-bw, -10);
    ctx.bezierCurveTo(-bw - 2, -30, -bw + 3, -46, -8, -54);
    ctx.lineTo(8, -54);
    ctx.bezierCurveTo(bw - 3, -46, bw + 2, -30, bw, -10);
    ctx.bezierCurveTo(bw * 0.5, -5, -bw * 0.5, -5, -bw, -10);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  if (sil) { // locked silhouettes still catch the sunset rim
    ctx.strokeStyle = 'rgba(255,183,120,0.95)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(8, -53);
    ctx.bezierCurveTo(bw - 2, -45, bw + 1, -29, bw - 1, -12); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -64, 11.5 * shape.head, -1.15, 0.55); ctx.stroke();
  }
  if (!sil) {
    // rim light down the sun side
    ctx.strokeStyle = 'rgba(255,223,155,0.75)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(8, -53);
    ctx.bezierCurveTo(bw - 2, -45, bw + 1, -29, bw - 1, -12); ctx.stroke();
    ctx.fillStyle = 'rgba(255,241,204,0.20)';
    ctx.beginPath();
    ctx.moveTo(-8, -52); ctx.lineTo(8, -52); ctx.lineTo(10, -30); ctx.lineTo(-10, -30);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = P.sunlight; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-11, -44); ctx.lineTo(11, -33); ctx.stroke();
    ctx.fillStyle = '#3A281E'; ctx.fillRect(-bw + 1, -25, bw * 2 - 2, 5.4);
    ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.strokeRect(-bw + 1, -25, bw * 2 - 2, 5.4);
    ctx.fillStyle = P.resonance; ctx.beginPath(); ctx.arc(0, -22.3, 3.2, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,223,155,0.85)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-bw + 2, -13); ctx.quadraticCurveTo(0, -8, bw - 2, -13); ctx.stroke();
  }
  // ---- class / foe body detail ----
  if (!sil && look === 'stonewarden') {
    // slab pauldrons + segmented stone cuirass with cracks
    ctx.fillStyle = '#9A8F7D'; ctx.strokeStyle = ink; ctx.lineWidth = 2.6;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sgn * 9, -56); ctx.lineTo(sgn * 27, -50); ctx.lineTo(sgn * 25, -38); ctx.lineTo(sgn * 10, -40);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#B8AC94';
      ctx.beginPath(); ctx.moveTo(sgn * 11, -54); ctx.lineTo(sgn * 24, -49); ctx.lineTo(sgn * 23, -44); ctx.lineTo(sgn * 11, -45);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#9A8F7D';
    }
    ctx.fillStyle = '#A99B83';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.roundRect(-11, -50 + i * 8, 22, 7, 2); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(36,24,40,0.65)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-6, -49); ctx.lineTo(-2, -42); ctx.lineTo(-5, -35); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7, -44); ctx.lineTo(4, -37); ctx.lineTo(8, -31); ctx.stroke();
    ctx.fillStyle = P.resonance; ctx.beginPath(); ctx.arc(0, -40, 3.4, 0, 7); ctx.fill(); ctx.stroke();
  } else if (!sil && look === 'orchid') {
    // petal skirt layers + chime bells at the waist
    for (let i = 0; i < 5; i++) {
      const px = -14 + i * 7;
      ctx.fillStyle = i % 2 ? '#F2A7C3' : '#FFC7DA'; ctx.strokeStyle = ink; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(px, -13, 6.4, 9, (i - 2) * 0.22, 0, 7); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = P.resonance; ctx.strokeStyle = ink; ctx.lineWidth = 1.5;
    for (const px of [-9, 0, 9]) { ctx.beginPath(); ctx.arc(px, -27, 3.1, 0, 7); ctx.fill(); ctx.stroke(); }
  } else if (!sil && look === 'bellkeeper') {
    // apron with a painted bell emblem
    ctx.fillStyle = 'rgba(255,241,204,0.92)'; ctx.strokeStyle = ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-9, -46); ctx.lineTo(9, -46); ctx.lineTo(11, -16); ctx.lineTo(-11, -16);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.bronze;
    ctx.beginPath(); ctx.moveTo(-3, -40);
    ctx.bezierCurveTo(-8, -37, -9, -30, -10, -26); ctx.lineTo(10, -26);
    ctx.bezierCurveTo(9, -30, 8, -37, 3, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -22.5, 2.8, 0, 7); ctx.fill();
  } else if (!sil && look === 'windrunner') {
    // chest strap + wind swirl emblem
    ctx.strokeStyle = '#2E5A3A'; ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.moveTo(-11, -50); ctx.lineTo(11, -36); ctx.stroke();
    ctx.strokeStyle = P.select; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(2, -40, 5.4, 0.6, 5.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(2, -40, 2.6, 5.4, 2.2, true); ctx.stroke();
  } else if (!sil && look === 'Rust Husk') {
    // rust blotches + riveted tin plates + tattered hem
    ctx.fillStyle = 'rgba(196,106,58,0.95)';
    for (const [dx, dy, r] of [[-8, -44, 5], [7, -36, 6], [-4, -28, 4.4], [10, -48, 3.6], [-11, -20, 4]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(122,62,34,0.95)';
    for (const [dx, dy, r] of [[-7, -43, 2.4], [8, -35, 2.8], [-3, -27, 2]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(36,24,40,0.7)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-bw + 2, -34); ctx.lineTo(bw - 2, -34); ctx.stroke();
    ctx.fillStyle = P.ink;
    for (const px of [-12, 0, 12]) { ctx.beginPath(); ctx.arc(px, -34, 1.7, 0, 7); ctx.fill(); }
    ctx.fillStyle = shade(color, -30); ctx.strokeStyle = ink; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-bw, -12);
    for (let i = 0; i < 5; i++) ctx.lineTo(-bw + (i + 0.5) * bw * 0.4, -4 - (i % 2) * 5), ctx.lineTo(-bw + (i + 1) * bw * 0.4, -12);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (!sil && look === 'Moss Brute') {
    // round belly + moss patches + stone-tile pauldron
    ctx.fillStyle = 'rgba(255,241,204,0.28)';
    ctx.beginPath(); ctx.ellipse(0, -30, 11, 13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#6E8F52';
    for (const [dx, dy, r] of [[-10, -20, 5], [9, -24, 4.4], [-13, -36, 4]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#8F8574'; ctx.strokeStyle = ink; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(10, -56); ctx.lineTo(28, -50); ctx.lineTo(26, -39); ctx.lineTo(11, -41);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // ---- arms to pose hand targets ----
  const arm = (sx, sy, hx, hy) => {
    const mx = (sx + hx) / 2 + (hx < 0 ? -5 : 5), my = (sy + hy) / 2 + 3;
    ctx.strokeStyle = ink; ctx.lineWidth = 9.6;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, hx, hy); ctx.stroke();
    ctx.strokeStyle = sil ? ink : shade(color, -20); ctx.lineWidth = 6.4;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, hx, hy); ctx.stroke();
    ctx.fillStyle = sil ? ink : (foe ? shade(color, 34) : '#F2C9A0');
    ctx.strokeStyle = ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(hx, hy, foe && look === 'Moss Brute' ? 5.6 : 4.4, 0, 7); ctx.fill(); ctx.stroke();
  };
  arm(-bw + 3, -48, pose.armL[0], pose.armL[1]);
  arm(bw - 3, -48, pose.armR[0], pose.armR[1]);
  // ---- head + expressive face ----
  const [hdx, hdy] = pose.head;
  ctx.save(); ctx.translate(hdx, hdy);
  const hr = 11.5 * shape.head;
  ctx.fillStyle = sil ? ink : (foe ? shade(color, 38) : '#F4CDA4');
  ctx.strokeStyle = ink; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(0, -64, hr, 0, 7); ctx.fill(); ctx.stroke();
  if (!sil) {
    ctx.fillStyle = foe ? shade(color, -34) : '#4A3226';
    ctx.beginPath(); ctx.arc(0, -66.5, hr - 0.4, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ctx.fill();
    // brows: foes glare, gardeners focus
    ctx.strokeStyle = ink; ctx.lineWidth = 2.3;
    if (mood === 'panic') { // brows shot up, slanting out
      ctx.beginPath(); ctx.moveTo(-7.6, -71.5); ctx.lineTo(-1.6, -68.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(7.6, -71.5); ctx.lineTo(1.6, -68.8); ctx.stroke();
    } else if (mood === 'resolve') { // brows slammed down toward the nose
      ctx.beginPath(); ctx.moveTo(-7.6, -69.5); ctx.lineTo(-1.4, -66.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(7.6, -69.5); ctx.lineTo(1.4, -66.2); ctx.stroke();
    } else if (mood === 'relief') { // soft raised arcs
      ctx.beginPath(); ctx.moveTo(-7, -69.5); ctx.quadraticCurveTo(-4, -71, -1.4, -69.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1.4, -69.5); ctx.quadraticCurveTo(4, -71, 7, -69.5); ctx.stroke();
    } else if (foe) {
      ctx.beginPath(); ctx.moveTo(-7.4, -68.6); ctx.lineTo(-1.6, -66.4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(7.4, -68.6); ctx.lineTo(1.6, -66.4); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-7, -67.8); ctx.quadraticCurveTo(-4, -69.2, -1.4, -67.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1.4, -67.8); ctx.quadraticCurveTo(4, -69.2, 7, -67.8); ctx.stroke();
    }
    // eyes: white + pupil + glint (husk eyes are hollow lamps)
    for (const ex of [-4.1, 4.1]) {
      if (mood === 'relief') { // closed happy arcs
        ctx.strokeStyle = ink; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(ex, -61.5, 2.9, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      } else if (look === 'Rust Husk') {
        ctx.fillStyle = '#FFD166'; ctx.beginPath(); ctx.arc(ex, -63, 3.3, 0, 7); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(ex, -63, 1.1, 0, 7); ctx.fill();
      } else {
        const wide = mood === 'panic' ? 1.45 : 1;
        ctx.fillStyle = '#FFF8EC'; ctx.beginPath(); ctx.ellipse(ex, -63, 2.7 * wide, 3.1 * wide, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = foe ? '#C44A3E' : ink;
        ctx.beginPath(); ctx.arc(ex + (foe ? 0.5 : 0), -62.6 - (mood === 'panic' ? 1.2 : 0),
          mood === 'panic' ? 1.1 : 1.6, 0, 7); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(ex - 0.6, -63.8, 0.65, 0, 7); ctx.fill();
      }
    }
    // nose + cheeks
    ctx.strokeStyle = 'rgba(120,72,44,0.85)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0.6, -61); ctx.lineTo(-0.4, -58.6); ctx.stroke();
    if (!foe) {
      ctx.fillStyle = 'rgba(242,140,160,0.55)';
      ctx.beginPath(); ctx.ellipse(-7.6, -58.6, 2.7, 1.7, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(7.6, -58.6, 2.7, 1.7, 0, 0, 7); ctx.fill();
    }
    // mouth per character
    ctx.strokeStyle = ink; ctx.lineWidth = 1.9;
    if (mood === 'panic') { // open O of terror
      ctx.fillStyle = '#5A1E28'; ctx.beginPath(); ctx.ellipse(0, -56.2, 3.4, 4.4, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#C46A7A'; ctx.beginPath(); ctx.ellipse(0, -53.6, 2.2, 1.5, 0, 0, 7); ctx.fill();
    } else if (mood === 'resolve') { // gritted teeth
      ctx.fillStyle = '#FFF8EC'; ctx.beginPath(); ctx.roundRect(-4.4, -58.2, 8.8, 4.4, 1.6); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-4.4, -56); ctx.lineTo(4.4, -56); ctx.stroke();
      for (const fx of [-2.2, 0, 2.2]) { ctx.beginPath(); ctx.moveTo(fx, -58.2); ctx.lineTo(fx, -53.8); ctx.stroke(); }
    } else if (mood === 'relief') { // wide relieved smile
      ctx.fillStyle = '#7A3A2E'; ctx.beginPath();
      ctx.moveTo(-5.2, -58.4); ctx.quadraticCurveTo(0, -51.6, 5.2, -58.4);
      ctx.quadraticCurveTo(0, -55.6, -5.2, -58.4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF8EC'; ctx.fillRect(-4.2, -58.2, 8.4, 2);
    } else if (look === 'orchid') { // mid-note, open singing mouth + floating notes
      ctx.fillStyle = '#7A2E44'; ctx.beginPath(); ctx.ellipse(0, -56.8, 2.9, 3.6, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = P.sunlight;
      for (const [nx, ny, nr] of [[17, -72, 3.4], [25, -60, 2.7]]) {
        ctx.save(); ctx.translate(nx, ny); ctx.rotate(-0.3);
        ctx.beginPath(); ctx.ellipse(0, 0, nr, nr * 0.72, 0, 0, 7); ctx.fill();
        ctx.fillRect(nr * 0.8, -nr * 3.1, 1.7, nr * 3.1);
        ctx.beginPath(); ctx.moveTo(nr * 0.8, -nr * 3.1);
        ctx.quadraticCurveTo(nr * 2.4, -nr * 2.6, nr * 1.9, -nr * 1.2);
        ctx.lineTo(nr * 0.8, -nr * 1.9); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    } else if (look === 'Moss Brute') { // underbite grin, two fangs
      ctx.fillStyle = '#4A2A20'; ctx.beginPath();
      ctx.moveTo(-6, -57.5); ctx.quadraticCurveTo(0, -52.5, 6, -57.5);
      ctx.quadraticCurveTo(0, -55, -6, -57.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF1CC';
      for (const fx of [-4.4, 4.4]) {
        ctx.beginPath(); ctx.moveTo(fx - 1.6, -54.6); ctx.lineTo(fx, -59.4); ctx.lineTo(fx + 1.6, -54.6);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if (look === 'Rust Husk') { // stitched tin mouth
      ctx.beginPath(); ctx.moveTo(-5, -56.5); ctx.lineTo(5, -56.5); ctx.stroke();
      ctx.lineWidth = 1.5;
      for (const fx of [-3.4, 0, 3.4]) { ctx.beginPath(); ctx.moveTo(fx, -58.6); ctx.lineTo(fx, -54.4); ctx.stroke(); }
    } else if (look === 'stonewarden') { // stern flat mouth + stone-grey beard
      ctx.fillStyle = '#8F8574';
      ctx.beginPath(); ctx.moveTo(-6.5, -59); ctx.quadraticCurveTo(0, -47, 6.5, -59);
      ctx.quadraticCurveTo(0, -53.5, -6.5, -59); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-3.4, -56.8); ctx.lineTo(3.4, -56.8); ctx.stroke();
    } else if (foe) {
      ctx.beginPath(); ctx.moveTo(-4.4, -56.5); ctx.quadraticCurveTo(0, -54, 4.4, -56.5); ctx.stroke();
      ctx.fillStyle = '#FFF1CC';
      ctx.beginPath(); ctx.moveTo(-3.6, -56.2); ctx.lineTo(-2.4, -53.2); ctx.lineTo(-1.2, -56.2); ctx.closePath(); ctx.fill();
    } else { // open grin
      ctx.fillStyle = '#7A3A2E'; ctx.beginPath();
      ctx.moveTo(-4.2, -57.8); ctx.quadraticCurveTo(0, -52.8, 4.2, -57.8);
      ctx.quadraticCurveTo(0, -56, -4.2, -57.8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF8EC'; ctx.fillRect(-3.4, -57.6, 6.8, 1.9);
    }
  }
  drawHat(ctx, hat, body, sil);
  ctx.restore();
  drawWeapon(ctx, weapon, sil, look);
  ctx.restore();
}
function drawHat(ctx, hat, color, sil) {
  const ink = sil ? '#160B26' : P.ink;
  ctx.fillStyle = sil ? ink : shade(color, -16);
  ctx.strokeStyle = ink; ctx.lineWidth = 2.3;
  const P2 = (pts, fill) => {
    ctx.fillStyle = fill || (sil ? ink : shade(color, -16));
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath(); ctx.fill(); ctx.stroke();
  };
  switch (hat) {
    case 'bell': {
      const bg2 = ctx.createLinearGradient(-15, -84, 15, -58);
      bg2.addColorStop(0, sil ? ink : '#FFE9A8'); bg2.addColorStop(0.6, sil ? ink : P.resonance);
      bg2.addColorStop(1, sil ? ink : P.bronze);
      ctx.fillStyle = bg2;
      ctx.beginPath(); ctx.moveTo(-4, -83);
      ctx.bezierCurveTo(-14, -79, -16, -68, -17.5, -60); ctx.lineTo(17.5, -60);
      ctx.bezierCurveTo(16, -68, 14, -79, 4, -83); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = sil ? ink : P.bronze; ctx.fillRect(-18.5, -62, 37, 5); ctx.strokeRect(-18.5, -62, 37, 5);
      ctx.beginPath(); ctx.arc(0, -53.5, 4.2, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = sil ? ink : '#B96880';
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 5, -71 + Math.sin(a) * 3.6, 3.2, 0, 7); ctx.fill(); }
      break; }
    case 'visor': P2([[-13,-68],[13,-68],[9,-78],[-7,-80]]); break;
    case 'scarf': P2([[-11,-72],[12,-75],[20,-56],[10,-59],[5,-68],[-10,-66]]); break;
    case 'helm':
      ctx.fillStyle = sil ? ink : '#9A8F7D';
      ctx.beginPath(); ctx.arc(0, -67, 13.5, Math.PI, 0); ctx.lineTo(13.5, -57); ctx.lineTo(-13.5, -57); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = sil ? ink : '#B8AC94'; ctx.fillRect(-13.5, -67, 27, 4.2); ctx.strokeRect(-13.5, -67, 27, 4.2);
      ctx.fillStyle = sil ? ink : P.bronze; ctx.fillRect(-2.6, -88, 5.2, 13); ctx.strokeRect(-2.6, -88, 5.2, 13);
      if (!sil) { ctx.fillStyle = '#6E8F52';
        for (const [dx, dy, r] of [[-9, -76, 4.4], [8, -78, 3.8]]) {
          ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill(); } }
      break;
    case 'orchid':
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 - 1.2;
        ctx.fillStyle = sil ? ink : (i % 2 ? '#F2A7C3' : '#FFC7DA');
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 10, -79 + Math.sin(a) * 6.4, 8.4, 5, a, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = sil ? ink : '#B96880';
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 - 0.6;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 5.4, -78 + Math.sin(a) * 3.8, 4.6, 2.8, a, 0, 7); ctx.fill(); }
      ctx.fillStyle = sil ? ink : P.resonance; ctx.beginPath(); ctx.arc(0, -78, 4.4, 0, 7); ctx.fill(); ctx.stroke();
      if (!sil) { // chime bells dangling from the bloom
        ctx.strokeStyle = P.bronze; ctx.lineWidth = 1.7;
        for (const dx of [-13, 13]) {
          ctx.beginPath(); ctx.moveTo(dx, -72); ctx.lineTo(dx, -62); ctx.stroke();
          ctx.fillStyle = P.resonance; ctx.beginPath(); ctx.arc(dx, -58.5, 3.6, 0, 7); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.5; ctx.stroke(); ctx.strokeStyle = P.bronze;
        }
      }
      break;
    case 'spool':
      ctx.fillRect(-8.5, -88, 17, 15); ctx.strokeRect(-8.5, -88, 17, 15);
      ctx.strokeStyle = sil ? ink : P.unstable; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-8.5, -80.5); ctx.lineTo(8.5, -80.5); ctx.stroke(); break;
    case 'kiln': P2([[-10,-70],[10,-70],[6,-90],[-6,-90]]);
      ctx.fillStyle = sil ? ink : '#FF9A5C'; ctx.beginPath(); ctx.arc(0, -93, 4.8, 0, 7); ctx.fill(); ctx.stroke(); break;
    case 'mirror':
      ctx.fillStyle = sil ? ink : '#EAF6F2'; ctx.beginPath(); ctx.arc(0, -80, 10.5, 0, 7); ctx.fill();
      ctx.strokeStyle = sil ? ink : P.bronze; ctx.lineWidth = 3; ctx.stroke();
      if (!sil) line2(ctx, -5, -87, 4, -74, '#9AD8CC', 2.6); break;
    case 'lantern':
      line2(ctx, 12, -54, 24, -68, ink, 3);
      ctx.fillStyle = sil ? ink : P.sunlight; ctx.fillRect(18, -70, 12, 16); ctx.strokeRect(18, -70, 12, 16); break;
    case 'cloud':
      ctx.fillStyle = sil ? ink : '#F4F1FA';
      for (const [cx, cy, r] of [[-8,-74,8.4],[2,-80,10.6],[12,-73,7.2]]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.stroke(); } break;
    case 'scroll':
      ctx.fillStyle = sil ? ink : P.ivory; ctx.fillRect(-16, -81, 32, 9.5); ctx.strokeRect(-16, -81, 32, 9.5);
      if (!sil) { ctx.strokeStyle = P.rose; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -81); ctx.lineTo(0, -71.5); ctx.stroke(); } break;
    case 'bloom':
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28;
        ctx.fillStyle = sil ? ink : '#FFC7DA';
        ctx.beginPath(); ctx.arc(Math.cos(a) * 10.5, -77 + Math.sin(a) * 7, 6.4, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = sil ? ink : P.resonance; ctx.beginPath(); ctx.arc(0, -77, 3.6, 0, 7); ctx.fill(); break;
    case 'horns': P2([[-9,-71],[-21,-88],[-4,-77]]); P2([[9,-71],[21,-88],[4,-77]]); break;
    case 'crown': P2([[-12,-71],[-12,-88],[-5,-77],[0,-92],[6,-77],[12,-88],[12,-71]],
      sil ? ink : P.resonance); break;
    case 'hood':
      ctx.beginPath(); ctx.arc(0, -66, 15, Math.PI * 0.92, Math.PI * 2.08);
      ctx.lineTo(12, -48); ctx.lineTo(-12, -48); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
    case 'ears': P2([[-10,-71],[-16,-90],[-3,-76]]); P2([[10,-71],[16,-90],[3,-76]]); break;
    case 'wings':
      ctx.fillStyle = sil ? ink : 'rgba(191,232,220,0.85)';
      for (const sgn of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(sgn * 20, -52, 15, 6.4, sgn * -0.55, 0, 7); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(sgn * 18, -40, 11, 5, sgn * 0.4, 0, 7); ctx.fill(); ctx.stroke();
      }
      P2([[-10,-71],[-14,-86],[-3,-76]]); P2([[10,-71],[14,-86],[3,-76]]); break;
    case 'moss':
      ctx.fillStyle = sil ? ink : '#6E8F52';
      for (const [cx, cy, r] of [[-11,-72,8],[0,-79,10],[11,-72,8],[-16,-58,7],[16,-58,7]]) {
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.stroke();
      }
      if (!sil) { ctx.fillStyle = '#F2A7C3'; for (const [cx, cy] of [[-8,-80],[6,-84],[13,-66]]) { ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, 7); ctx.fill(); } }
      break;
    default: P2([[-13,-70],[13,-70],[0,-85]]);
  }
}
function drawWeapon(ctx, weapon, sil, look = '') {
  const ink = sil ? '#160B26' : P.ink;
  ctx.strokeStyle = ink; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  const line = (x1, y1, x2, y2, col, w) => {
    ctx.strokeStyle = sil ? ink : (col || ink); ctx.lineWidth = w || 2.6;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  };
  const fill = (col) => { ctx.fillStyle = sil ? ink : col; };
  switch (weapon) {
    case 'mallet': line(16, -38, 33, -58, P.bronze, 4.4);
      fill(P.resonance); ctx.beginPath(); ctx.roundRect(23, -73, 21, 17, 5); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2.6; ctx.stroke();
      if (!sil) { ctx.fillStyle = '#FFF0B8'; ctx.fillRect(26, -70, 5, 11);
        ctx.fillStyle = P.bronze; ctx.beginPath(); ctx.arc(33.5, -64.5, 3.4, 0, 7); ctx.fill(); } break;
    case 'shard': fill(P.select); ctx.beginPath(); ctx.moveTo(15, -34); ctx.lineTo(36, -54); ctx.lineTo(20, -22); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.stroke(); break;
    case 'spear': line(16, -8, 32, -74, '#8A6A42', 3.6);
      fill('#E8E4F5'); ctx.beginPath(); ctx.moveTo(32, -74); ctx.lineTo(38, -88); ctx.lineTo(26, -79); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.stroke();
      if (!sil) { ctx.fillStyle = P.select; ctx.strokeStyle = ink; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(31, -68); ctx.quadraticCurveTo(16, -64, 8, -52);
        ctx.quadraticCurveTo(20, -54, 29, -58); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = P.heal; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(30, -66); ctx.quadraticCurveTo(20, -58, 22, -46); ctx.stroke(); } break;
    case 'shield': fill(look === 'stonewarden' && !sil ? '#A99B83' : P.limestone);
      ctx.beginPath(); ctx.moveTo(-34, -56); ctx.lineTo(-11, -61); ctx.lineTo(-11, -15);
      ctx.quadraticCurveTo(-22, -4, -34, -15); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2.8; ctx.stroke();
      if (!sil) { // tower emblem + stone courses
        ctx.strokeStyle = 'rgba(36,24,40,0.5)'; ctx.lineWidth = 1.7;
        for (const yy of [-46, -34, -22]) { ctx.beginPath(); ctx.moveTo(-32, yy); ctx.lineTo(-13, yy - 2); ctx.stroke(); }
        ctx.fillStyle = P.bronze; ctx.strokeStyle = ink; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(-27, -30); ctx.lineTo(-18, -30); ctx.lineTo(-18, -44);
        ctx.lineTo(-21, -44); ctx.lineTo(-21, -48); ctx.lineTo(-24, -48); ctx.lineTo(-24, -44);
        ctx.lineTo(-27, -44); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = P.sunlight; ctx.beginPath(); ctx.arc(-22.5, -37, 2.2, 0, 7); ctx.fill();
      }
      fill(P.bronze); ctx.beginPath(); ctx.arc(-22.5, -53, 4, 0, 7); ctx.fill(); ctx.stroke(); break;
    case 'fan': fill('#F2A7C3');
      ctx.beginPath(); ctx.moveTo(18, -36); ctx.arc(18, -36, 31, -2.1, -0.25); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2.8; ctx.stroke();
      if (!sil) {
        for (const a of [-1.85, -1.45, -1.05, -0.65]) line(18, -36, 18 + Math.cos(a) * 30, -36 + Math.sin(a) * 30, P.rose, 1.9);
        ctx.fillStyle = '#FFC7DA';
        for (const a of [-1.65, -1.25, -0.85]) {
          ctx.beginPath(); ctx.arc(18 + Math.cos(a) * 22, -36 + Math.sin(a) * 22, 4.2, 0, 7); ctx.fill(); }
        // chime bells swinging from the fan edge
        ctx.strokeStyle = P.bronze; ctx.lineWidth = 1.6;
        for (const a of [-1.9, -0.45]) {
          const ex = 18 + Math.cos(a) * 31, ey = -36 + Math.sin(a) * 31;
          ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex, ey + 8); ctx.stroke();
          ctx.fillStyle = P.resonance; ctx.beginPath(); ctx.arc(ex, ey + 11.5, 3.8, 0, 7); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.4; ctx.stroke(); ctx.strokeStyle = P.bronze;
        }
      } break;
    case 'needle': line(13, -36, 38, -54, '#E8E4F5', 2.4);
      if (!sil) { ctx.strokeStyle = P.unstable; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(36, -52); ctx.quadraticCurveTo(46, -36, 32, -20); ctx.stroke(); } break;
    case 'tongs': line(13, -37, 33, -52, ink, 3.6); line(13, -32, 34, -42, ink, 3.6);
      fill('#FF9A5C'); ctx.beginPath(); ctx.arc(34, -47, 5.4, 0, 7); ctx.fill(); ctx.strokeStyle = ink; ctx.stroke(); break;
    case 'disc': fill(P.bronze); ctx.beginPath(); ctx.arc(26, -44, 12.5, 0, 7); ctx.fill(); ctx.strokeStyle = ink; ctx.stroke();
      fill(P.sunlight); ctx.beginPath(); ctx.arc(26, -44, 5, 0, 7); ctx.fill(); ctx.stroke(); break;
    case 'bow': ctx.strokeStyle = sil ? ink : '#8A6A42'; ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.arc(17, -42, 24, -1.28, 1.28); ctx.stroke();
      line(24.5, -64, 24.5, -20, P.ivory, 1.6);
      line(10, -42, 30, -42, P.bronze, 2.2); break;
    case 'crook': line(18, -4, 22, -64, '#8A6A42', 4);
      ctx.strokeStyle = sil ? ink : '#8A6A42'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(29, -66, 7.5, Math.PI, 0.35); ctx.stroke(); break;
    case 'brush': line(13, -34, 30, -58, '#8A6A42', 3.8);
      fill(P.ink); ctx.beginPath(); ctx.moveTo(30, -58); ctx.lineTo(38, -71); ctx.lineTo(24, -63); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.stroke();
      if (!sil) { ctx.strokeStyle = P.celadon; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(36, -68); ctx.quadraticCurveTo(44, -58, 38, -48); ctx.stroke(); } break;
    case 'staff': line(18, -2, 20, -70, '#5D7A4A', 4);
      fill('#F2A7C3'); ctx.beginPath(); ctx.arc(20, -76, 8.6, 0, 7); ctx.fill(); ctx.strokeStyle = ink; ctx.stroke();
      fill(P.resonance); ctx.beginPath(); ctx.arc(20, -76, 3.4, 0, 7); ctx.fill(); break;
    case 'claw': {
      const cx0 = look === 'Rust Husk' ? 16 : 13, cy0 = look === 'Rust Husk' ? -26 : -35;
      const cl = look === 'Rust Husk' ? '#C98A5A' : P.ivory;
      line(cx0, cy0, cx0 + 19, cy0 - 13, cl, 3.4);
      line(cx0 + 1, cy0 + 5, cx0 + 21, cy0 - 4, cl, 3.4);
      line(cx0 + 1, cy0 + 10, cx0 + 18, cy0 + 5, cl, 3.4);
      break; }
    case 'axe': line(17, -14, 31, -64, '#8A6A42', 4.6);
      fill(look === 'Moss Brute' && !sil ? '#8F8574' : '#B8BDC9');
      ctx.beginPath(); ctx.moveTo(31, -68); ctx.quadraticCurveTo(52, -62, 50, -44);
      ctx.quadraticCurveTo(40, -50, 32, -46); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2.6; ctx.stroke();
      if (!sil && look === 'Moss Brute') { ctx.fillStyle = '#6E8F52';
        ctx.beginPath(); ctx.arc(38, -60, 4.6, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(45, -52, 3.6, 0, 7); ctx.fill(); } break;
    case 'chimes': line(13, -36, 30, -52, P.bronze, 3.4);
      for (let i = 0; i < 3; i++) {
        fill(P.resonance);
        ctx.beginPath(); ctx.roundRect(24 + i * 7, -52 + (i % 2) * 5, 5.4, 13, 2.4); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.8; ctx.stroke();
      } break;
    default: line(13, -35, 30, -52, P.bronze, 3.6);
  }
}
// foe look: [colour, hat, weapon, bulk]
const FOE_LOOK = [
  ['#B46A42','hood','claw',1.12], ['#C44A3E','horns','claw',0.92], ['#7FB8A8','wings','needle',0.85],
  ['#4E6B3C','moss','axe',1.38], ['#9A6BC4','ears','chimes',0.95], ['#9A4A66','horns','claw',1.18],
  ['#C9BFA8','ears','fan',0.9], ['#5D4433','ears','claw',1.1], ['#3E4E7A','hood','staff',1.0],
  ['#8A5A2E','helm','shield',1.3], ['#3E7A6E','hood','staff',1.0], ['#65854A','hood','bow',0.95],
  ['#7A4E38','kiln','axe',1.42], ['#A8B8D4','mirror','disc',0.95], ['#CFC8E8','cloud','claw',1.12],
  ['#6B5A44','horns','axe',1.34], ['#46325E','hood','claw',0.98], ['#9A4A66','crown','mallet',1.12],
  ['#8E7CC4','hood','chimes',0.9], ['#5E6B46','moss','axe',1.46],
];
export function unitLook(u) {
  if (u.cls) return [u.cls.color, u.cls.hat, u.cls.weapon, u.cls.id === 'stonewarden' ? 1.3 : 1, u.cls.id];
  if (u.boss) return ['#C98A3A', 'crown', 'mallet', 1.34, 'boss'];
  const i = ENEMIES.indexOf(u.foe);
  return [...FOE_LOOK[Math.max(0, i) % FOE_LOOK.length], u.name];
}

// ---------- board: a ceramic terrace on four chains over the clouds ----------
function drawChains(ctx, st, sim) {
  const corners = [[0, 0], [8, 0], [0, 6], [8, 6]];
  const anchors = [[150, -30], [690, -30], [60, 120], [800, 150]];
  corners.forEach(([tx, ty], i) => {
    const [cx, cy] = tileToScreen(tx, ty, tileAt(st, tx, ty).h);
    const [ax, ay] = anchors[i];
    const heavy = sim.level > 0 && ((sim.dir > 0 && tx > PIVOT) || (sim.dir < 0 && tx < PIVOT));
    const light = sim.level > 0 && !heavy;
    const sagX = (ax + cx) / 2 + (cx < 420 ? -52 : 52) * sim.level * 0.55;
    const sagY = (ay + cy) / 2 + 16 + sim.level * 30;
    if (heavy) { // tension glow under the taut chain
      ctx.strokeStyle = 'rgba(255,209,102,0.22)'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(cx, cy - 6); ctx.stroke();
    }
    ctx.strokeStyle = heavy ? '#FFE1A0' : light ? 'rgba(205,182,150,0.7)' : 'rgba(210,186,145,0.75)';
    ctx.lineWidth = heavy ? 5.5 : light ? 2.6 : 3.4;
    ctx.beginPath(); ctx.moveTo(ax, ay);
    if (light) ctx.quadraticCurveTo(sagX, sagY, cx, cy - 6);
    else ctx.lineTo(cx, cy - 6);
    ctx.stroke();
    // chain links
    ctx.fillStyle = heavy ? '#FFDF9B' : 'rgba(210,186,145,0.8)';
    for (let f = 0.12; f < 0.96; f += 0.11) {
      let px, py;
      if (light) {
        const qx = sagX, qy = sagY;
        px = (1-f)*(1-f)*ax + 2*(1-f)*f*qx + f*f*cx;
        py = (1-f)*(1-f)*ay + 2*(1-f)*f*qy + f*f*(cy - 6);
      } else { px = ax + (cx - ax) * f; py = ay + (cy - 6 - ay) * f; }
      ctx.beginPath(); ctx.arc(px, py, heavy ? 5 : light ? 2.8 : 3.6, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(33,27,43,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
    // corner post + ring
    ctx.fillStyle = '#4A2C3E'; ctx.fillRect(cx - 5, cy - 34, 10, 34);
    ctx.strokeStyle = P.resonance; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(cx, cy - 38, 8, 0, 7); ctx.stroke();
  });
}
function drawClouds(ctx, sim, t) {
  const puff = (cx, cy, s, a) => {
    ctx.fillStyle = `rgba(255,241,230,${a})`;
    for (const [dx, dy, rx, ry] of [[0,0,62,20],[44,6,46,16],[-46,7,42,15],[12,-12,40,16]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * s, cy + dy * s, rx * s, ry * s, 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = `rgba(247,167,110,${a * 0.5})`;
    ctx.beginPath(); ctx.ellipse(cx, cy - 13 * s, 52 * s, 11 * s, 0, 0, 7); ctx.fill();
  };
  // cloud sea swallowing the low edge first
  if (sim.dir > 0) {
    puff(752, 522, 1.15, 0.92); puff(648, 560, 1.0, 0.85); puff(814, 452, 0.8, 0.8);
    puff(806, 548, 1.0, 0.88); puff(700, 486, 0.85, 0.72); puff(828, 392, 0.7, 0.66);
    puff(596, 586, 1.05, 0.8);
  }
  else if (sim.dir < 0) { puff(108, 522, 1.15, 0.92); puff(212, 560, 1.0, 0.85); puff(46, 452, 0.8, 0.8); }
  puff(300, 572, 1.0, 0.4); puff(540, 584, 1.15, 0.38); puff(96, 420, 0.8, 0.4);
  puff(790, 584, 0.95, 0.42);
}
function drawTree(ctx, x, y, s, blossom) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = '#3A2438'; ctx.lineCap = 'round';
  ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-7, -34, 3, -62); ctx.stroke();
  ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(0, -40); ctx.quadraticCurveTo(-26, -56, -38, -78); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -50); ctx.quadraticCurveTo(24, -62, 34, -84); ctx.stroke();
  for (const [dx, dy, r] of [[-38,-86,26],[34,-92,28],[0,-104,32],[-14,-76,22],[18,-72,20]]) {
    const g = ctx.createRadialGradient(dx - 6, dy - 8, 3, dx, dy, r);
    g.addColorStop(0, '#FFE3EE'); g.addColorStop(0.55, blossom); g.addColorStop(1, shade(blossom, -46));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,241,204,0.85)';
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-34 + i * 9, -96 + (i % 3) * 13, 2.6, 0, 7); ctx.fill(); }
  ctx.restore();
}
function drawTile(ctx, st, t, view) {
  const r = REGIONS[st.region];
  const [cx, cy] = tileToScreen(t.x, t.y, t.h);
  const hw = TW / 2, hh = TH / 2;
  const dip = TILT.level * Math.max(0, TILT.dir > 0 ? t.x - PIVOT : PIVOT - t.x);
  const depth = 30 + t.h * LIFT + dip * 3;
  const face = (pts, col) => {
    ctx.fillStyle = col; ctx.beginPath();
    pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,12,30,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
  };
  const lg = ctx.createLinearGradient(cx - hw, cy, cx - hw, cy + depth + hh);
  lg.addColorStop(0, shade(r.edge, 36)); lg.addColorStop(1, shade(r.edge, -10));
  face([[cx - hw, cy], [cx, cy + hh], [cx, cy + hh + depth], [cx - hw, cy + depth]], lg);
  const rg = ctx.createLinearGradient(cx + hw, cy, cx + hw, cy + depth + hh);
  rg.addColorStop(0, shade(r.edge, 6)); rg.addColorStop(1, shade(r.edge, -36));
  face([[cx + hw, cy], [cx, cy + hh], [cx, cy + hh + depth], [cx + hw, cy + depth]], rg);
  for (const f of [0.32, 0.62]) {
    ctx.strokeStyle = 'rgba(255,241,204,0.16)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx - hw, cy + depth * f);
    ctx.lineTo(cx, cy + hh + depth * f); ctx.lineTo(cx + hw, cy + depth * f); ctx.stroke();
  }
  // carved slab face: vertical joints + a chiselled diamond per front tile
  if (t.y === H - 1 || t.x === W - 1) {
    ctx.strokeStyle = 'rgba(20,12,30,0.45)'; ctx.lineWidth = 1.6;
    for (const f of [0.25, 0.5, 0.75]) {
      ctx.beginPath(); ctx.moveTo(cx - hw + hw * f, cy + hh * f);
      ctx.lineTo(cx - hw + hw * f, cy + hh * f + depth); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + hw - hw * f, cy + hh * f);
      ctx.lineTo(cx + hw - hw * f, cy + hh * f + depth); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,209,102,0.4)'; ctx.lineWidth = 1.7;
    const gx = cx, gy = cy + hh + depth * 0.48;
    ctx.beginPath(); ctx.moveTo(gx, gy - 9); ctx.lineTo(gx + 8, gy);
    ctx.lineTo(gx, gy + 9); ctx.lineTo(gx - 8, gy); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,209,102,0.5)';
    ctx.beginPath(); ctx.arc(gx, gy, 2.2, 0, 7); ctx.fill();
  }
  if ((t.y === H - 1 || t.x === W - 1) && hash2(t.x, t.y, 9) > 0.45) {
    const vx = cx + (hash2(t.x, t.y, 4) - 0.5) * 44, vy = cy + hh * 0.55;
    ctx.strokeStyle = 'rgba(77,147,136,0.95)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(vx, vy);
    ctx.quadraticCurveTo(vx + 6, vy + depth * 0.5, vx - 2, vy + depth * 0.85); ctx.stroke();
    ctx.fillStyle = 'rgba(164,219,131,0.95)';
    for (const f of [0.3, 0.55, 0.78]) { ctx.beginPath(); ctx.ellipse(vx + 5, vy + depth * f, 5.2, 2.7, 0.6, 0, 7); ctx.fill(); }
  }
  const vary = Math.round((hash2(t.x, t.y, 77) - 0.5) * 30);
  const base = shade((t.x + t.y) % 2 ? r.tile : shade(r.tileAlt, 10), vary);
  const g = ctx.createLinearGradient(cx - hw, cy - hh, cx + hw, cy + hh);
  g.addColorStop(0, shade(base, 42)); g.addColorStop(0.5, shade(base, 10)); g.addColorStop(1, shade(base, -24));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(cx, cy - hh); ctx.lineTo(cx + hw, cy);
  ctx.lineTo(cx, cy + hh); ctx.lineTo(cx - hw, cy); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(24,14,40,0.8)'; ctx.lineWidth = 1.9; ctx.stroke();
  ctx.strokeStyle = 'rgba(210,186,145,0.5)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(cx, cy - hh + 4.5); ctx.lineTo(cx + hw - 8, cy);
  ctx.lineTo(cx, cy + hh - 4.5); ctx.lineTo(cx - hw + 8, cy); ctx.closePath(); ctx.stroke();
  // per-tile glaze / crack / moss / flower so the terrace reads as a place
  const tex = Math.floor(hash2(t.x, t.y, 53) * 4);
  if (tex === 0) { // kiln-glaze rings
    ctx.strokeStyle = 'rgba(255,241,204,0.15)'; ctx.lineWidth = 1.6;
    for (const rr2 of [10, 18, 26]) {
      ctx.beginPath(); ctx.ellipse(cx, cy, rr2, rr2 * 0.5, 0, 0, 7); ctx.stroke();
    }
  } else if (tex === 1) { // hairline cracks
    ctx.strokeStyle = 'rgba(20,12,30,0.55)'; ctx.lineWidth = 1.7;
    const ox = (hash2(t.x, t.y, 57) - 0.5) * 30, oy = (hash2(t.y, t.x, 59) - 0.5) * 14;
    ctx.beginPath(); ctx.moveTo(cx - 26 + ox, cy - 4 + oy);
    ctx.lineTo(cx - 8 + ox, cy + 3 + oy); ctx.lineTo(cx + 6 + ox, cy - 5 + oy);
    ctx.lineTo(cx + 24 + ox, cy + 4 + oy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 8 + ox, cy + 3 + oy);
    ctx.lineTo(cx - 13 + ox, cy + 11 + oy); ctx.stroke();
  } else if (tex === 2) { // moss creeping from a corner
    ctx.fillStyle = 'rgba(94,140,84,0.75)';
    const mx = cx + (hash2(t.x, t.y, 61) > 0.5 ? 26 : -26), my = cy + 6;
    for (const [dx, dy, r] of [[0,0,11],[-10,4,8],[10,4,8],[2,-6,7]]) {
      ctx.beginPath(); ctx.ellipse(mx + dx, my + dy, r, r * 0.55, 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(164,219,131,0.9)';
    for (const [dx, dy] of [[-6,0],[5,-4],[12,3]]) {
      ctx.beginPath(); ctx.arc(mx + dx, my + dy, 2.4, 0, 7); ctx.fill();
    }
  } else { // tiny planted flowers in a row
    for (let i = 0; i < 4; i++) {
      const fx = cx - 24 + i * 16, fy = cy + (i % 2 ? 5 : -4);
      ctx.strokeStyle = 'rgba(94,140,84,0.95)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(fx, fy + 6); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.fillStyle = i % 2 ? '#FFC7DA' : '#FFDF9B';
      for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28;
        ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 3.4, fy - 2 + Math.sin(a) * 2.4, 2.6, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#FFF1CC'; ctx.beginPath(); ctx.arc(fx, fy - 2, 1.8, 0, 7); ctx.fill();
    }
  }
  // gold rivets at the tile corners
  ctx.fillStyle = 'rgba(255,209,102,0.55)';
  for (const [dx, dy] of [[0,-hh+7],[hw-11,0],[0,hh-7],[-hw+11,0]]) {
    ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 2.1, 0, 7); ctx.fill();
  }
  if (hash2(t.x, t.y, 31) > 0.5) {
    ctx.fillStyle = 'rgba(255,199,218,0.9)';
    for (let i = 0; i < 3; i++) {
      const px = cx + (hash2(t.x, t.y, 33 + i) - 0.5) * 54;
      const py = cy + (hash2(t.y, t.x, 37 + i) - 0.5) * 24;
      ctx.save(); ctx.translate(px, py); ctx.rotate(hash2(t.x, t.y, 41 + i) * 3.1);
      ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.6, 0, 0, 7); ctx.fill(); ctx.restore();
    }
  }
  drawTerrain(ctx, st, t, cx, cy, view);
}
function drawTerrain(ctx, st, t, cx, cy, view) {
  const r = REGIONS[st.region];
  ctx.save(); ctx.translate(cx, cy);
  switch (t.terrain) {
    case 'anchor': {
      ctx.fillStyle = '#6B5A72'; rr(ctx, -17, -16, 34, 24, 4); ctx.fill();
      ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = P.resonance; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(0, -20, 8, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,241,204,0.5)'; ctx.fillRect(-13, -13, 26, 4);
      break; }
    case 'winch': {
      ctx.strokeStyle = P.bronze; ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.arc(0, -12, 15, 0, 7); ctx.stroke();
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4;
        line2(ctx, 0, -12, Math.cos(a) * 19, -12 + Math.sin(a) * 19, P.bronze, 3.6); }
      ctx.fillStyle = P.resonance; ctx.beginPath(); ctx.arc(0, -12, 5, 0, 7); ctx.fill();
      ctx.fillStyle = '#4A2C3E'; ctx.fillRect(-4, -2, 8, 10);
      break; }
    case 'slick': case 'glass': {
      ctx.fillStyle = t.terrain === 'slick' ? 'rgba(110,180,110,0.5)' : 'rgba(190,240,235,0.55)';
      ctx.beginPath(); ctx.ellipse(0, 0, 30, 13, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-20, 3); ctx.quadraticCurveTo(0, -5, 22, 2); ctx.stroke();
      break; }
    case 'cracked': {
      ctx.strokeStyle = 'rgba(20,12,30,0.85)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-26, -4); ctx.lineTo(-9, 2); ctx.lineTo(2, -4); ctx.lineTo(24, 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-9, 2); ctx.lineTo(-14, 10); ctx.moveTo(2, -4); ctx.lineTo(7, -12); ctx.stroke();
      break; }
    case 'rootmat': case 'roots': {
      ctx.strokeStyle = '#5D4038'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
      for (const dy of [-7, 0, 7]) { ctx.beginPath(); ctx.moveTo(-26, dy);
        ctx.quadraticCurveTo(0, dy - 9, 26, dy); ctx.stroke(); }
      ctx.fillStyle = '#7FB069';
      for (const dx of [-16, 2, 17]) { ctx.beginPath(); ctx.ellipse(dx, -8, 6, 3, 0.5, 0, 7); ctx.fill(); }
      break; }
    case 'shrine': {
      ctx.fillStyle = '#8A3B4E'; ctx.fillRect(-19, -30, 6, 32); ctx.fillRect(13, -30, 6, 32);
      ctx.fillRect(-26, -38, 52, 7); ctx.fillRect(-20, -26, 40, 5);
      ctx.fillStyle = P.resonance; ctx.beginPath(); ctx.arc(0, -13, 5.4, 0, 7); ctx.fill();
      break; }
    case 'cover': case 'bloom': case 'petal': {
      for (const [dx, dy, rad] of [[-14,2,13],[12,4,15],[0,-8,16]]) {
        const gg = ctx.createRadialGradient(dx - 4, dy - 6, 2, dx, dy, rad);
        gg.addColorStop(0, '#FFE3EE'); gg.addColorStop(1, shade(r.tree, -40));
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(dx, dy, rad, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#FFF1CC';
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-16 + i * 7, -6 + (i % 2) * 9, 2.4, 0, 7); ctx.fill(); }
      break; }
    case 'moonwell': {
      const gg = ctx.createRadialGradient(-6, -4, 2, 0, 0, 30);
      gg.addColorStop(0, '#B8C8FF'); gg.addColorStop(1, '#2E3A6B');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(0, 0, 31, 14, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, 18, 7.5, 0, 0, 7); ctx.stroke();
      break; }
    case 'cinder': case 'slag': {
      ctx.fillStyle = 'rgba(40,20,24,0.75)';
      ctx.beginPath(); ctx.ellipse(0, 1, 29, 12.5, 0, 0, 7); ctx.fill();
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? '#FF9A5C' : '#FF776B';
        ctx.beginPath(); ctx.arc(-20 + hash2(t.x, t.y, i) * 40, -4 + hash2(t.y, t.x, i) * 10, 3.1, 0, 7); ctx.fill();
      }
      break; }
    case 'lantern': {
      ctx.fillStyle = '#3A2438'; ctx.fillRect(-2.4, -34, 4.8, 36);
      const gg = ctx.createRadialGradient(0, -40, 2, 0, -40, 22);
      gg.addColorStop(0, 'rgba(255,223,155,0.95)'); gg.addColorStop(1, 'rgba(255,223,155,0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, -40, 22, 0, 7); ctx.fill();
      ctx.fillStyle = '#FFDF9B'; rr(ctx, -7, -48, 14, 16, 4); ctx.fill();
      ctx.strokeStyle = P.bronze; ctx.lineWidth = 2; ctx.stroke();
      break; }
    case 'cloud': {
      ctx.fillStyle = 'rgba(255,241,230,0.88)';
      for (const [dx, dy, rx] of [[0,-4,30],[-20,3,20],[20,3,21]]) {
        ctx.beginPath(); ctx.ellipse(dx, dy, rx, rx * 0.42, 0, 0, 7); ctx.fill();
      }
      break; }
    case 'vent': {
      ctx.fillStyle = '#4A2C3E'; rr(ctx, -20, -8, 40, 15, 4); ctx.fill();
      ctx.strokeStyle = '#FF9A5C'; ctx.lineWidth = 2.6;
      for (const dx of [-13, -4, 5, 14]) line2(ctx, dx, -5, dx, 4, '#FF9A5C', 2.6);
      break; }
    case 'shelf': {
      ctx.fillStyle = '#5D4038'; rr(ctx, -19, -40, 38, 42, 3); ctx.fill();
      ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.stroke();
      const cols = ['#B96880','#4D9388','#FFD166','#D294F5','#A4DB83'];
      for (let row = 0; row < 2; row++) for (let i = 0; i < 5; i++) {
        ctx.fillStyle = cols[(i + row) % 5]; ctx.fillRect(-15 + i * 6.4, -36 + row * 18, 5, 14);
      }
      break; }
    case 'ballast': {
      for (const [dx, dy, rx, ry] of [[-14,4,15,9],[12,5,16,10],[0,-4,17,11],[-4,-13,12,8]]) {
        ctx.fillStyle = '#7A6E84'; ctx.strokeStyle = P.ink; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.ellipse(dx, dy, rx, ry, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,241,204,0.35)';
        ctx.beginPath(); ctx.ellipse(dx - 4, dy - 3, rx * 0.45, ry * 0.4, 0, 0, 7); ctx.fill();
      }
      txt(ctx, '+1', 0, -22, `800 13px ${SANS}`, P.resonance, 'center');
      break; }
    case 'updraft': {
      ctx.strokeStyle = 'rgba(191,232,220,0.95)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (const dx of [-16, 0, 16]) {
        ctx.beginPath(); ctx.moveTo(dx, 10);
        ctx.bezierCurveTo(dx - 8, -2, dx + 8, -12, dx, -26); ctx.stroke();
        ctx.fillStyle = 'rgba(191,232,220,0.95)';
        ctx.beginPath(); ctx.moveTo(dx - 5, -24); ctx.lineTo(dx + 5, -24); ctx.lineTo(dx, -33);
        ctx.closePath(); ctx.fill();
      }
      break; }
    case 'thorns': {
      ctx.strokeStyle = '#3E4A2E'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      for (const dy of [-6, 2, 9]) { ctx.beginPath(); ctx.moveTo(-27, dy);
        ctx.quadraticCurveTo(0, dy - 10, 27, dy); ctx.stroke(); }
      ctx.fillStyle = '#E8E4F5';
      for (let i = 0; i < 7; i++) { const dx = -22 + i * 7.5;
        ctx.beginPath(); ctx.moveTo(dx, -2); ctx.lineTo(dx + 3, -13); ctx.lineTo(dx + 6, -2);
        ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = '#C44A3E';
      for (const dx of [-15, 4, 19]) { ctx.beginPath(); ctx.arc(dx, 4, 3, 0, 7); ctx.fill(); }
      break; }
    case 'dew': {
      const gg = ctx.createRadialGradient(-6, -4, 2, 0, 0, 30);
      gg.addColorStop(0, '#D8F4EC'); gg.addColorStop(1, '#4D9388');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(0, 1, 30, 13.5, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 1, 17, 7, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      for (const dx of [-12, 9]) { ctx.beginPath(); ctx.arc(dx, -3, 2.2, 0, 7); ctx.fill(); }
      break; }
    case 'mirror': {
      const gg = ctx.createLinearGradient(-14, -34, 14, -4);
      gg.addColorStop(0, '#FFFFFF'); gg.addColorStop(0.5, '#BFE8DC'); gg.addColorStop(1, '#75ECD4');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(0, -19, 15, 19, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = P.bronze; ctx.lineWidth = 3.4; ctx.stroke();
      ctx.fillStyle = '#4A2C3E'; ctx.fillRect(-2.4, -2, 4.8, 8);
      break; }
  }
  ctx.restore();
}
// Slide direction, said once per unit that will actually move: a thick
// glowing double chevron at their feet pointing downhill (gold = slides,
// red = slides off the edge). Anchored/braced units get none — that
// absence is the point. No arrows on empty tiles, no board-wide lines.
function drawSlideArrows(ctx, st, sim) {
  if (!sim.level) return;
  const ang = Math.atan2(24.5, 49) * (sim.dir > 0 ? 1 : -1) + (sim.dir > 0 ? 0 : Math.PI);
  for (const sl of sim.slides) {
    if (sl.dist <= 0 || sl.braced) continue;
    const u = st.units.find(k => k.id === sl.unit.id);
    if (!u || u.fell || u.hp <= 0) continue; // fallers already trail petals
    const t = tileAt(st, u.x, u.y);
    const [cx, cy] = tileToScreen(u.x, u.y, t ? t.h : 0);
    const col = sl.fell ? '#FF5A4E' : '#FFD166';
    ctx.save();
    ctx.translate(cx + sim.dir * 38, cy + 21);
    ctx.rotate(ang);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const off of [-17, 2]) {
      ctx.beginPath();
      ctx.moveTo(off - 10, -14); ctx.lineTo(off + 9, 0); ctx.lineTo(off - 10, 14);
      ctx.strokeStyle = 'rgba(24,12,34,0.92)'; ctx.lineWidth = 13; ctx.stroke();
      ctx.shadowColor = col; ctx.shadowBlur = 10;
      ctx.strokeStyle = col; ctx.lineWidth = 7.5; ctx.stroke();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }
}
function drawUnit(ctx, st, u, view, sim) {
  const t = tileAt(st, u.x, u.y);
  const [cx, cy] = tileToScreen(u.x, u.y, t ? t.h : 0);
  const [color, hat, weapon, bulk, look] = unitLook(u);
  const bob = view.settings && view.settings.reduced ? 0 : Math.sin(view.time / 620 + u.id * 1.7) * 1.6;
  // ground ring: teal ally, red foe, gold selected
  ctx.strokeStyle = view.sel === u ? P.resonance : u.side === 'ally' ? 'rgba(117,236,212,0.85)' : 'rgba(255,119,107,0.85)';
  ctx.lineWidth = view.sel === u ? 4 : 2.6;
  ctx.beginPath(); ctx.ellipse(cx, cy + 5, 34, 15, 0, 0, 7); ctx.stroke();
  const falling = sim && sim.falls.some(f => f.unit === u);
  if (falling) {
    ctx.strokeStyle = '#FF3B30'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(cx, cy + 5, 41, 18, 0, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(20,12,30,0.32)';
  ctx.beginPath(); ctx.ellipse(cx + 6, cy + 8, 36, 13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(20,12,30,0.38)';
  ctx.beginPath(); ctx.ellipse(cx + 3, cy + 6, 26, 10, 0, 0, 7); ctx.fill();
  // lean with the slope; scale + face tell the story: panic on the
  // falling edge, resolve on the anchor, relief once the tip has passed.
  const scale = look === 'Moss Brute' ? 1.16 : look === 'Rust Husk' ? 0.92
    : look === 'stonewarden' ? 1.07 : 1.05;
  const mood = falling ? 'panic'
    : (u.guardBy || u.braced) ? 'resolve'
    : (view.payoff && u.cls && u.cls.id === 'orchid') ? 'relief' : '';
  ctx.save(); ctx.translate(cx, cy + 4); ctx.rotate(TILT.dir * TILT.level * 0.07);
  drawFigure(ctx, 0, bob, scale, color, hat, weapon, u.side === 'enemy', { bulk, look, mood });
  ctx.restore();
  // No nameplate on the board (TIPWATER rule): HP bar + weight dots only.
  // Names live in the intent panel, the selected-unit card and the codex.
  const w = 84, px = cx - w / 2;
  const py = cy - Math.round(116 * scale) - 4 + bob + ((view._barDy && view._barDy.get(u.id)) || 0);
  panel(ctx, px, py, w, 18, 'rgba(14,10,26,0.88)',
        falling ? '#FF3B30' : view.sel === u ? P.resonance
        : u.side === 'ally' ? 'rgba(117,236,212,0.65)' : 'rgba(255,119,107,0.65)');
  ctx.fillStyle = 'rgba(0,0,0,0.7)'; rr(ctx, px + 5, py + 5, 46, 8, 4); ctx.fill();
  ctx.fillStyle = u.side === 'ally' ? '#5FD68B' : '#FF5A4E';
  rr(ctx, px + 5, py + 5, Math.max(3, 46 * u.hp / u.maxHp), 8, 4); ctx.fill();
  txt(ctx, weightDots(weightOf(u)), px + w - 5, py + 13.5, `700 11.5px ${SANS}`, P.resonance, 'right');
  // small status label at the feet, only when it matters
  const status = u.guardBy ? ['ANCHORED', P.select, 'rgba(14,58,54,0.95)']
    : u.braced ? ['BRACED', P.select, 'rgba(14,58,54,0.95)']
    : u.root > 0 ? ['ROOTED', '#D294F5', 'rgba(46,26,72,0.95)']
    : u.shield > 0 ? ['SHIELD ' + u.shield, '#B8C8FF', 'rgba(34,50,80,0.95)'] : null;
  if (status) {
    ctx.font = `800 12.5px ${SANS}`;
    const sw = ctx.measureText(status[0]).width + 18;
    ctx.fillStyle = status[2]; rr(ctx, cx - sw / 2, py - 24, sw, 20, 5); ctx.fill();
    ctx.strokeStyle = status[1]; ctx.lineWidth = 1.6; ctx.stroke();
    txt(ctx, status[0], cx, py - 9.5, `800 12.5px ${SANS}`, status[1], 'center');
  }
}

// ---------- panels ----------
function drawHeader(ctx, view, sim) {
  const st = view.st;
  panel(ctx, 8, 8, 332, 68);
  txt(ctx, REGIONS[st.region].name.toUpperCase() + ' · BATTLE ' + (st.encIdx + 1) + ' OF ' + COUNTS.battles,
      20, 30, `700 14px ${SANS}`, P.apricot);
  wrap(ctx, st.objective, 20, 52, 312, 19, `700 15.5px ${SANS}`, '#FFFFFF', 2);
  panel(ctx, 348, 8, 484, 68);
  txt(ctx, 'ROUND ' + st.round + '/' + st.roundLimit, 364, 52, `800 30px ${SANS}`, P.ivory);
  const order = st.units.filter(u => u.hp > 0 && !u.fell);
  order.forEach((u, i) => {
    const cx = 562 + i * 38, cy = 42;
    const [color, hat, weapon, bulk, look] = unitLook(u);
    ctx.fillStyle = 'rgba(20,12,30,0.9)';
    ctx.beginPath(); ctx.arc(cx, cy, 17.5, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 16.5, 0, 7); ctx.clip();
    drawFigure(ctx, cx, cy + 18, 0.36, color, hat, weapon, u.side === 'enemy', { bulk, look });
    ctx.restore();
    ctx.strokeStyle = view.sel === u ? P.resonance : u.side === 'ally' ? P.select : P.intent;
    ctx.lineWidth = view.sel === u ? 3.4 : 2.2;
    ctx.beginPath(); ctx.arc(cx, cy, 17.5, 0, 7); ctx.stroke();
    if (u.acted) { ctx.fillStyle = 'rgba(10,6,18,0.55)'; ctx.beginPath(); ctx.arc(cx, cy, 17.5, 0, 7); ctx.fill(); }
    if (view.sel === u) { // active marker above the portrait
      ctx.fillStyle = P.resonance;
      ctx.beginPath(); ctx.moveTo(cx - 7, cy - 27); ctx.lineTo(cx + 7, cy - 27); ctx.lineTo(cx, cy - 19);
      ctx.closePath(); ctx.fill();
    }
  });
  // thesis strip, verbatim from the title
  ctx.fillStyle = P.resonance; rr(ctx, 8, 82, 824, 30, 6); ctx.fill();
  txt(ctx, THESIS, 420, 102, `800 12px ${SANS}`, '#2A1A08', 'center');
}
function drawUnitCard(ctx, view) {
  const u = view.sel || view.st.units.find(k => k.side === 'ally' && k.hp > 0 && !k.fell);
  if (!u) return;
  const x = 840, y = 8, w = 432, h = 102;
  panel(ctx, x, y, w, h, 'rgba(20,32,44,0.95)', 'rgba(117,236,212,0.75)');
  const [color, hat, weapon, bulk, look] = unitLook(u);
  ctx.fillStyle = 'rgba(14,24,36,0.95)';
  ctx.beginPath(); ctx.arc(x + 52, y + 51, 42, 0, 7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(x + 52, y + 51, 41, 0, 7); ctx.clip();
  drawFigure(ctx, x + 52, y + 96, 0.72, color, hat, weapon, u.side === 'enemy', { bulk, look });
  ctx.restore();
  ctx.strokeStyle = P.select; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x + 52, y + 51, 42, 0, 7); ctx.stroke();
  txt(ctx, u.name.toUpperCase(), x + 108, y + 36, `800 27px ${SANS}`, '#FFFFFF');
  txt(ctx, (u.cls ? u.cls.passive[0].toUpperCase() : 'FOE') + (u.acted ? ' · ACTED' : ' · READY'),
      x + 108, y + 56, `700 13px ${SANS}`, P.apricot);
  const range = u.cls ? Math.max(...u.cls.abilities.map(a => a.range)) : u.range;
  const stats = [['HP', u.hp + '/' + u.maxHp], ['MOVE', (u.move - u.moved) + '/' + u.move],
                 ['RANGE', String(range)], ['WEIGHT', weightOf(u) + ' ' + weightDots(weightOf(u))]];
  stats.forEach(([label, val], i) => {
    const sx = x + 108 + i * 82;
    txt(ctx, label, sx, y + 76, `700 12px ${SANS}`, MUTED);
    txt(ctx, val, sx, y + 97, `800 20px ${SANS}`, label === 'WEIGHT' ? P.resonance : '#FFFFFF');
  });
}
function leanArithmetic(sim, side) {
  const list = side === 'east' ? sim.eastUnits : sim.westUnits;
  const parts = list.map(({ unit, w }) => shortName(unit.name).toLowerCase().replace(/^./, c => c.toUpperCase()) + ' ' + w);
  if (side === 'east' && sim.chain > 0) parts.push('chains ' + sim.chain);
  if (side === 'west' && sim.chain < 0) parts.push('chains ' + (-sim.chain));
  return parts.join(' + ') || 'nobody';
}
function forecastCombo(st, sim) {
  const allyFalls = sim.falls.filter(f => f.unit.side === 'ally');
  const foeFalls = sim.falls.filter(f => f.unit.side === 'enemy');
  if (allyFalls.length && foeFalls.length)
    return 'COMBO: ANCHOR + SLOPE → ' + shortName(allyFalls[0].unit.name) + ' HOLDS';
  if (foeFalls.length) return 'COMBO: SHOVE + SLOPE → OFF THE EDGE';
  if (sim.level > 0) return 'COMBO: COUNTERWEIGHT → LEVEL THE GARDEN';
  return 'COMBO: CROWD ONE EDGE → MAKE IT TIP';
}
function forecastChain(st, sim) {
  if (!sim.level) return 'CHAIN: LEVEL → NOBODY SLIDES → CROWD AN EDGE TO TIP IT';
  const steps = ['SLIDES ' + sim.dirName];
  for (const f of sim.falls) steps.push(shortName(f.unit.name) + ' OFF');
  const held = sim.slides.filter(s => s.braced && s.want > 0);
  for (const s of held) steps.push(shortName(s.unit.name) + ' HOLDS');
  if (sim.objectiveDone) steps.push('OBJECTIVE DONE');
  else if (sim.falls.some(f => f.unit.side === 'ally') && sim.falls.some(f => f.unit.side === 'enemy'))
    steps.push('OBJECTIVE AT A PRICE');
  else if (sim.falls.length === 0) steps.push('NOBODY FALLS — YET');
  return 'CHAIN: ' + steps.join(' → ');
}
function drawForecast(ctx, view, sim) {
  const st = view.st, x = 840, y = 118, w = 432, h = 282;
  panel(ctx, x, y, w, h, 'rgba(38,26,16,0.96)', P.resonance);
  txt(ctx, 'FORECAST · END OF ROUND', x + 16, y + 28, `800 16px ${SANS}`, P.resonance);
  const allyFalls = sim.falls.filter(f => f.unit.side === 'ally').length;
  const foeFalls = sim.falls.filter(f => f.unit.side === 'enemy').length;
  const giant = [
    [sim.level ? String(sim.level) : '0', sim.level ? 'TILES ' + sim.dirName : 'LEVEL', '#FFFFFF'],
    [String(foeFalls), 'INTO CLOUDS', foeFalls ? '#7BE495' : MUTED],
    [String(allyFalls), 'ALLY FALLS', allyFalls ? '#FF5A4E' : MUTED],
  ];
  giant.forEach(([num, label, col], i) => {
    const gx = x + 22 + i * 142;
    txt(ctx, num, gx, y + 92, `800 58px ${SANS}`, col);
    txt(ctx, label, gx + 2, y + 114, `800 14px ${SANS}`, col);
  });
  let yy = y + 134;
  yy = wrap(ctx, 'EAST ' + sim.east + ' = ' + leanArithmetic(sim, 'east'), x + 16, yy, w - 32, 19, `700 14px ${SANS}`, '#FFE9B0', 2);
  yy = wrap(ctx, 'WEST ' + sim.west + ' = ' + leanArithmetic(sim, 'west'), x + 16, yy + 1, w - 32, 19, `700 14px ${SANS}`, '#BFE8DC', 1);
  txt(ctx, 'Diff ' + Math.abs(sim.diff) + (sim.level
      ? ' → everyone slides ' + sim.level + (sim.level === 1 ? ' tile ' : ' tiles ') + sim.dirName.toLowerCase()
      : ' → level · nobody slides'),
      x + 16, yy + 16, `800 16px ${SANS}`, '#FFFFFF');
  // combo + chain boxes
  const by = y + h - 78;
  ctx.fillStyle = 'rgba(84,52,10,0.9)'; rr(ctx, x + 12, by, w - 24, 32, 6); ctx.fill();
  ctx.strokeStyle = P.resonance; ctx.lineWidth = 1.6; ctx.stroke();
  txt(ctx, forecastCombo(st, sim), x + 22, by + 21.5, `800 14.5px ${SANS}`, '#FFDF9B');
  ctx.fillStyle = 'rgba(20,14,34,0.92)'; rr(ctx, x + 12, by + 36, w - 24, 36, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(210,186,145,0.7)'; ctx.stroke();
  wrap(ctx, forecastChain(st, sim), x + 22, by + 51, w - 44, 17, `800 13.5px ${SANS}`, '#FFFFFF', 2);
}
function drawPayoffPanel(ctx, view) {
  const p = view.payoff, x = 840, y = 118, w = 432, h = 282;
  panel(ctx, x, y, w, h, 'rgba(24,16,40,0.97)', P.resonance);
  txt(ctx, p.title, x + 16, y + 32, `800 18px ${SANS}`, P.resonance);
  let yy = y + 70;
  for (const row of p.rows) {
    yy = wrap(ctx, row, x + 16, yy, w - 32, 24, `700 16.5px ${SANS}`, '#FFFFFF', 2) + 8;
    if (yy > y + h - 16) break;
  }
}
function drawIntents(ctx, view) {
  const st = view.st, x = 840, y = 406, w = 432, h = 104;
  panel(ctx, x, y, w, h, 'rgba(30,16,34,0.95)', 'rgba(255,119,107,0.7)');
  txt(ctx, 'ENEMY INTENTS · NEXT', x + 16, y + 25, `800 15px ${SANS}`, '#FF9A8A');
  const foes = st.units.filter(u => u.side === 'enemy' && u.hp > 0 && !u.fell);
  foes.slice(0, 5).forEach((e, i) => {
    const ry = y + 54 + i * 22;
    const it = e.intent || { action:'Advance', target:'—', note:'' };
    const [color, hat, weapon, bulk, look] = unitLook(e);
    ctx.fillStyle = 'rgba(20,12,30,0.9)';
    ctx.beginPath(); ctx.arc(x + 30, ry - 6, 14, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x + 30, ry - 6, 13, 0, 7); ctx.clip();
    drawFigure(ctx, x + 30, ry + 8, 0.3, color, hat, weapon, true, { bulk, look });
    ctx.restore();
    ctx.strokeStyle = P.intent; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(x + 30, ry - 6, 14, 0, 7); ctx.stroke();
    txt(ctx, e.name.toUpperCase(), x + 52, ry, `800 14px ${SANS}`, '#FF776B');
    txt(ctx, it.action + ' → ' + it.target, x + 186, ry, `700 13px ${SANS}`, '#FFFFFF');
    txt(ctx, it.note || '', x + w - 16, ry, `800 14px ${SANS}`,
        it.kind === 'drag' || it.kind === 'shove' ? P.resonance : '#FF9A8A', 'right');
  });
  if (!foes.length) txt(ctx, 'No foes remain on the terrace.', x + 16, y + 56, F.body, MUTED);
  else if (foes.length < 3)
    txt(ctx, foes.length + (foes.length === 1 ? ' FOE' : ' FOES') + ' LEFT · DROP ' +
        (foes.length === 1 ? 'IT' : 'THEM') + ' INTO THE CLOUDS',
        x + 16, y + h - 14, `800 14px ${SANS}`, P.resonance);
}
function drawLog(ctx, view, sim) {
  const st = view.st, x = 840, y = 516, w = 432, h = 96;
  panel(ctx, x, y, w, h);
  txt(ctx, st.objectiveDone ? 'OBJECTIVE DONE ✓' : 'BATTLE LOG', x + 16, y + 24,
      `800 14px ${SANS}`, st.objectiveDone ? '#7BE495' : MUTED);
  const lines = st.log.slice(-3);
  let yy = y + 45;
  for (const line of lines) {
    if (yy > y + h - 10) break;
    yy = wrap(ctx, line, x + 16, yy, w - 32, 16.5, `13px ${SANS}`, '#E8DFF5', 2);
  }
  // pinned lean line so a short early log never leaves a hollow panel
  if (sim && yy < y + h - 26)
    txt(ctx, 'LEAN WEST ' + sim.west + ' · EAST ' + sim.east +
        (sim.level ? ' → EVERYONE SLIDES ' + sim.dirName : ' → LEVEL'),
        x + 16, y + h - 13, `800 13.5px ${SANS}`, P.resonance);
}
function drawMeter(ctx, view, sim) {
  const payoff = !!view.payoff;
  const x = 8, y = 440, w = 252, h = 110;
  panel(ctx, x, y, w, h, 'rgba(16,24,36,0.94)', 'rgba(117,236,212,0.7)');
  const cx = x + w / 2;
  // beam first, low in the panel, so it can never cross the labels
  const cy = y + 54, ang = sim.dir * sim.level * 0.11;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
  line2(ctx, -58, 0, 58, 0, P.resonance, 4);
  for (const sgn of [-1, 1]) {
    line2(ctx, sgn * 58, 0, sgn * 49, 8, P.resonance, 2);
    line2(ctx, sgn * 58, 0, sgn * 67, 8, P.resonance, 2);
    ctx.strokeStyle = P.resonance; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(sgn * 58, 10, 9.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = P.resonance;
  ctx.beginPath(); ctx.moveTo(cx, cy - 3); ctx.lineTo(cx - 9, cy + 15); ctx.lineTo(cx + 9, cy + 15);
  ctx.closePath(); ctx.fill();
  // labels last, on their own dark pills in the panel's top row:
  // WEST/EAST + numbers are fully clear of beam, pans and fulcrum
  for (const [label, val, col, lx, align] of [
      ['WEST', sim.west, '#BFE8DC', x + 10, 'left'],
      ['EAST', sim.east, '#FFE9B0', x + w - 10, 'right']]) {
    const text = label + ' ' + val;
    ctx.font = `800 24px ${SANS}`;
    const tw = ctx.measureText(text).width;
    const px = align === 'left' ? lx - 4 : lx - tw - 4;
    ctx.fillStyle = 'rgba(8,12,22,0.92)'; rr(ctx, px, y + 7, tw + 12, 32, 7); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke();
    txt(ctx, text, align === 'left' ? lx + 2 : lx - 2, y + 31, `800 24px ${SANS}`, col, align);
  }
  ctx.fillStyle = 'rgba(8,12,22,0.92)'; rr(ctx, x + 6, y + h - 27, w - 12, 21, 6); ctx.fill();
  txt(ctx, payoff && sim.level ? 'SLID ' + sim.dirName + ' · SINGER HELD'
      : sim.level ? 'EVERYONE SLIDES ' + sim.dirName : 'LEVEL — NOBODY SLIDES',
      cx, y + h - 10, `800 15px ${SANS}`, sim.level ? P.resonance : MUTED, 'center');
}
// The payoff word as a place, not a label: letters lean with the tipped
// terrace, a snapped chain dangles over them, petals blow east, and a
// cloud bank swallows the bottom of the type — INTO THE CLOUDS, literally.
function drawBigWord(ctx, view) {
  const word = view.bigWord;
  let fs = 72;
  ctx.font = `800 ${fs}px ${SANS}`;
  while (ctx.measureText(word).width > 736 && fs > 40) { fs -= 2; ctx.font = `800 ${fs}px ${SANS}`; }
  const tw = ctx.measureText(word).width;
  ctx.save();
  ctx.translate(420, 298);
  ctx.rotate(0.045); // right side down, same slope as the terrace
  ctx.transform(1, 0, -0.13, 1, 0, 0); // letters themselves lean east
  // warm glow behind the type
  const glow = ctx.createRadialGradient(0, -fs * 0.35, 40, 0, -fs * 0.35, tw * 0.62);
  glow.addColorStop(0, 'rgba(255,209,102,0.34)');
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.ellipse(0, -fs * 0.35, tw * 0.62, fs * 1.15, 0, 0, 7); ctx.fill();
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  // deep shadow, then sky-gradient face with a heavy ink outline
  ctx.fillStyle = 'rgba(24,12,34,0.55)';
  ctx.fillText(word, 7, 10);
  ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(33,27,43,0.96)';
  ctx.strokeText(word, 0, 0);
  const grad = ctx.createLinearGradient(0, -fs, 0, 8);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.4, '#FFE9B0');
  grad.addColorStop(0.75, '#FFB37E');
  grad.addColorStop(1, '#F28BB4');
  ctx.fillStyle = grad;
  ctx.fillText(word, 0, 0);
  ctx.lineWidth = 2.2; ctx.strokeStyle = 'rgba(255,209,102,0.85)';
  ctx.strokeText(word, 0, 0);
  // snapped chain: two link runs with a gap, dangling over the letters
  const chainRun = (x0, y0, x1, y1, n) => {
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? 0 : i / (n - 1);
      const lx = x0 + (x1 - x0) * f, ly = y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * 10;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(0.5 + (i % 2) * 1.1);
      ctx.strokeStyle = 'rgba(33,27,43,0.9)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(0, 0, 10, 6.4, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#FFDF9B'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.ellipse(0, 0, 10, 6.4, 0, 0, 7); ctx.stroke();
      ctx.restore();
    }
  };
  chainRun(-tw / 2 - 10, -fs - 46, -tw * 0.08, -fs - 18, 9);
  chainRun(tw * 0.14, -fs - 14, tw / 2 + 30, -fs + 18, 8); // the broken end swings low
  // spark where the chain gave way
  ctx.strokeStyle = '#FFE9B0'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const [dx, dy] of [[-14, -8], [0, -16], [13, -6], [-8, 9], [10, 10]])
    line2(ctx, tw * 0.03, -fs - 16, tw * 0.03 + dx, -fs - 16 + dy, '#FFE9B0', 3);
  // petals blowing east past the letters
  for (let i = 0; i < 26; i++) {
    const px = (hash2(i, 7, 31) - 0.5) * (tw + 150);
    const py = -fs - 26 + hash2(7, i, 37) * (fs + 66);
    ctx.save(); ctx.translate(px, py); ctx.rotate(hash2(i, i, 41) * 3.1 + 0.6);
    ctx.fillStyle = i % 3 ? 'rgba(255,199,218,0.95)' : 'rgba(255,241,204,0.95)';
    ctx.beginPath(); ctx.ellipse(0, 0, 8, 4.2, 0, 0, 7); ctx.fill(); ctx.restore();
  }
  // cloud bank swallowing the bottom of the letters
  for (let i = 0; i < 12; i++) {
    const px = -tw * 0.46 + (i / 11) * tw * 0.92 + (hash2(i, 3, 43) - 0.5) * 26;
    const py = 19 + (hash2(3, i, 47) - 0.5) * 10;
    const rx = 27 + hash2(i, 5, 53) * 20, ry = 10 + hash2(5, i, 59) * 6;
    ctx.fillStyle = 'rgba(247,167,110,0.4)';
    ctx.beginPath(); ctx.ellipse(px, py + 7, rx, ry, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,235,0.96)';
    ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawBalloon(ctx, view, sim) {
  if (!sim.level || view.payoff) return;
  const falls = sim.falls;
  const x = 266, y = 484, w = 342, h = 62;
  const allyFall = falls.find(f => f.unit.side === 'ally');
  if (falls.length) { // leader line from the balloon to the unit who falls
    const f0 = allyFall || falls[0];
    const t0 = tileAt(view.st, f0.unit.x, f0.unit.y);
    const [lx, ly] = tileToScreen(f0.unit.x, f0.unit.y, t0 ? t0.h : 0);
    ctx.strokeStyle = 'rgba(255,90,78,0.9)'; ctx.lineWidth = 2.6; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(x + w - 18, y + 4); ctx.lineTo(lx - 8, ly - 34); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#FF5A4E'; ctx.beginPath(); ctx.arc(lx - 8, ly - 34, 4.6, 0, 7); ctx.fill();
  }
  panel(ctx, x, y, w, h, 'rgba(74,14,18,0.96)', '#FF5A4E');
  const head = 'EVERYONE SLIDES ' + sim.level + (sim.level === 1 ? ' TILE ' : ' TILES ') + sim.dirName;
  ctx.fillStyle = '#FF5A4E'; rr(ctx, x, y, 8, h, 4); ctx.fill();
  txt(ctx, head, x + w / 2 + 4, y + 27, `800 18px ${SANS}`, '#FFFFFF', 'center');
  const sub = falls.length
    ? falls.map(f => shortName(f.unit.name)).join(' + ') + ' fall into the clouds!'
    : 'nobody falls — crowd the edge to drop them';
  txt(ctx, sub, x + w / 2 + 4, y + 49, `700 13.5px ${SANS}`, '#FFC9C2', 'center');
}
function consequenceText(st, sim) {
  if (!sim.level) return 'garden holds level · nobody slides';
  const falls = sim.falls.map(f => shortName(f.unit.name)).join(' + ');
  return 'everyone slides ' + sim.level + (sim.level === 1 ? ' tile ' : ' tiles ') +
    sim.dirName.toLowerCase() + (falls ? ' · ' + falls + ' fall' : ' · nobody falls');
}
// One big drawn glyph per ability kind — the card's middle is a disc
// with this icon plus the ability's real number at 34px, so the tray
// reads at thumbnail size instead of leaving a hollow middle.
function drawAbilityIcon(ctx, kind, cx, cy, col) {
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  const L = (x1, y1, x2, y2) => line2(ctx, cx + x1, cy + y1, cx + x2, cy + y2, col, 3.4);
  if (kind === 'strike') { L(-11, 11, 9, -11); L(9, -11, 12, -4); L(9, -11, 2, -12); L(-5, 5, -1, 9); }
  else if (kind === 'blast') { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4;
    L(Math.cos(a) * 5, Math.sin(a) * 5, Math.cos(a) * 13, Math.sin(a) * 13); } }
  else if (kind === 'heal' || kind === 'mend_all') { L(0, -12, 0, 12); L(-12, 0, 12, 0); }
  else if (kind === 'push' || kind === 'pull') { const s = kind === 'push' ? 1 : -1;
    for (const dx of [-9, 0]) { L(s * dx, -10, s * (dx + 9), 0); L(s * (dx + 9), 0, s * dx, 10); } }
  else if (kind === 'brace' || kind === 'guard') { // anchor
    ctx.beginPath(); ctx.arc(cx, cy - 9, 4.5, 0, 7); ctx.stroke();
    L(0, -5, 0, 11); L(-8, -1, 8, -1);
    ctx.beginPath(); ctx.arc(cx, cy + 2, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    L(-10, 5, -13, 1); L(10, 5, 13, 1); }
  else if (kind === 'heave' || kind === 'mark') { // kettlebell weight
    ctx.beginPath(); ctx.arc(cx, cy + 4, 9, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy - 6, 6, Math.PI, 0); ctx.stroke(); }
  else if (kind === 'shield') {
    ctx.beginPath(); ctx.moveTo(cx, cy - 13); ctx.lineTo(cx + 11, cy - 8);
    ctx.lineTo(cx + 11, cy + 2); ctx.quadraticCurveTo(cx + 11, cy + 10, cx, cy + 14);
    ctx.quadraticCurveTo(cx - 11, cy + 10, cx - 11, cy + 2);
    ctx.lineTo(cx - 11, cy - 8); ctx.closePath(); ctx.stroke(); }
  else if (kind === 'dash') { for (const dy of [-8, 0, 8]) L(-13, dy, 6, dy);
    L(6, -8, 13, 0); L(13, 0, 6, 8); }
  else if (kind === 'swap') {
    ctx.beginPath(); ctx.arc(cx, cy, 10, -0.4, Math.PI - 0.7); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 10, Math.PI - 0.4, 2 * Math.PI - 0.7); ctx.stroke();
    L(9, -5, 13, -11); L(-9, 5, -13, 11); }
  else if (kind === 'root') { L(0, -13, 0, -2); L(0, -2, -9, 11); L(0, -2, 0, 13); L(0, -2, 9, 11); }
  else if (kind === 'cleanse') { // four-point sparkle
    ctx.beginPath(); ctx.moveTo(cx, cy - 14); ctx.quadraticCurveTo(cx + 3, cy - 3, cx + 14, cy);
    ctx.quadraticCurveTo(cx + 3, cy + 3, cx, cy + 14);
    ctx.quadraticCurveTo(cx - 3, cy + 3, cx - 14, cy);
    ctx.quadraticCurveTo(cx - 3, cy - 3, cx, cy - 14); ctx.fill(); }
  else { ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-8, -8, 16, 16); ctx.restore(); } // passive diamond
}
// [big value, unit label, icon colour] from the ability's real numbers.
function abilityStat(a) {
  switch (a.kind) {
    case 'strike': return [String(a.power), 'DMG', '#FF9A8A'];
    case 'blast': return [String(a.power), 'DMG · AREA', '#FF9A8A'];
    case 'heal': return ['+' + a.power, 'HP HEAL', '#A4DB83'];
    case 'mend_all': return ['+' + a.power, 'HP · ALL', '#A4DB83'];
    case 'push': return [String(a.power), 'TILE PUSH', P.resonance];
    case 'pull': return [String(a.power), 'TILE PULL', P.resonance];
    case 'dash': return ['+' + a.power, 'MOVE', P.select];
    case 'heave': return ['+' + a.power, 'WEIGHT', P.resonance];
    case 'mark': return ['+' + a.power, 'WT · MARK', '#D294F5'];
    case 'shield': return [String(a.power), 'SHIELD', '#B8C8FF'];
    case 'brace': return ['0', 'NO SLIDE', P.select];
    case 'guard': return ['0', 'HELD FAST', P.select];
    case 'root': return [String(a.power), 'ROUND ROOT', '#D294F5'];
    case 'swap': return ['SWAP', 'PLACES', P.select];
    case 'cleanse': return ['CLEAN', 'CLEANSE', '#A4DB83'];
    default: return [String(a.power || ''), a.kind.toUpperCase(), '#FFFFFF'];
  }
}
function drawBannerAndTray(ctx, view, sim) {
  const st = view.st;
  const banner = view.payoff ? view.payoff.banner
    : sim.level
      ? sim.dirName + ' IS HEAVY ' + Math.max(sim.east, sim.west) + '–' + Math.min(sim.east, sim.west) +
        ' — EVERYONE SLIDES ' + sim.level + (sim.level === 1 ? ' TILE ' : ' TILES ') + sim.dirName +
        (sim.falls.length ? ': ' + sim.falls.map(f => shortName(f.unit.name)).join(' + ') + ' FALL' : '')
      : 'LEVEL ' + sim.west + '–' + sim.east + ' — CROWD ONE EDGE AND MAKE IT TIP';
  ctx.fillStyle = P.resonance; rr(ctx, 8, 556, 824, 38, 7); ctx.fill();
  let bfs = 17.5;
  ctx.font = `800 ${bfs}px ${SANS}`;
  while (ctx.measureText(banner).width > 796 && bfs > 13) { bfs -= 0.5; ctx.font = `800 ${bfs}px ${SANS}`; }
  txt(ctx, banner, 420, 581, `800 ${bfs}px ${SANS}`, '#2A1A08', 'center');
  ctx.fillStyle = 'rgba(16,10,28,0.62)'; rr(ctx, 8, 596, 824, 22, 6); ctx.fill();
  txt(ctx, COUNTS.battles + ' BATTLES · ' + COUNTS.regions + ' TERRACES · ' + COUNTS.classes +
      ' CLASSES · ' + COUNTS.abilities + ' ABILITIES · ' + COUNTS.foes + ' FOES · ' + COUNTS.bosses +
      ' BOSSES · ' + COUNTS.terrain + ' TERRAIN · ' + COUNTS.combos + ' COMBOS',
      420, 612, `800 14.5px ${SANS}`, '#E8DFF5', 'center');
  // ability cards for the selected gardener: name, icon disc + giant
  // real number, status pill — filled top to bottom, 620..760.
  const u = view.sel;
  if (u && u.cls) {
    const cards = [...u.cls.abilities.map((a, i) => ({ a, i })), { passive: u.cls.passive }];
    cards.forEach((card, i) => {
      const x = 8 + i * 137, y = 620, w = 131, h = 140;
      const selected = view.abilityIdx === i;
      panel(ctx, x, y, w, h, selected ? 'rgba(84,52,10,0.97)' : 'rgba(23,15,38,0.94)',
            selected ? P.resonance : 'rgba(166,106,53,0.8)');
      // key badge, top right
      ctx.fillStyle = selected ? P.resonance : 'rgba(255,241,204,0.14)';
      ctx.beginPath(); ctx.arc(x + w - 17, y + 18, 11.5, 0, 7); ctx.fill();
      txt(ctx, String(i + 1), x + w - 17, y + 24, `800 14px ${SANS}`,
          selected ? '#2A1A08' : '#FFE9B0', 'center');
      let big, label, col, pill, pillCol;
      if (card.passive) {
        wrap(ctx, card.passive[0].toUpperCase(), x + 10, y + 26, w - 42, 17, `800 13.5px ${SANS}`, '#FFFFFF', 2);
        big = 'ON'; label = 'PASSIVE'; col = P.resonance;
        pill = '◆ ALWAYS ON'; pillCol = P.resonance;
        drawAbilityIcon(ctx, 'passive', x + 29, y + 82, col);
      } else {
        const a = card.a, cd = u.cds[card.i];
        wrap(ctx, a.name.toUpperCase(), x + 10, y + 26, w - 42, 17, `800 13.5px ${SANS}`, '#FFFFFF', 2);
        [big, label, col] = abilityStat(a);
        pill = '[' + (i + 1) + '] ' + (a.range === 0 ? 'SELF' : 'RNG ' + a.range) + ' · ' +
               (u.acted ? 'ACTED' : cd > 0 ? 'COOLDOWN ' + cd : 'READY');
        pillCol = !u.acted && cd === 0 ? P.select : MUTED;
        drawAbilityIcon(ctx, a.kind, x + 29, y + 82, col);
      }
      // icon disc behind the glyph
      ctx.strokeStyle = col; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(x + 29, y + 82, 22, 0, 7); ctx.stroke();
      txt(ctx, big, x + 56, y + 91, `800 ${big.length > 2 ? 21 : 31}px ${SANS}`, '#FFFFFF');
      txt(ctx, label, x + 57, y + 109, `800 11px ${SANS}`, col);
      // status pill along the card's bottom edge
      ctx.fillStyle = 'rgba(10,6,18,0.72)'; rr(ctx, x + 8, y + h - 27, w - 16, 20, 6); ctx.fill();
      txt(ctx, pill, x + w / 2, y + h - 12.5, `800 11.5px ${SANS}`, pillCol, 'center');
    });
  }
  // undo + end round, aligned with the card row (620..760)
  panel(ctx, 840, 620, 128, 84, 'rgba(34,22,54,0.95)');
  txt(ctx, 'UNDO', 904, 658, `800 19px ${SANS}`, '#E8DFF5', 'center');
  txt(ctx, '[Z]', 904, 684, `700 14px ${SANS}`, MUTED, 'center');
  ctx.fillStyle = P.resonance; rr(ctx, 976, 620, 296, 84, 9); ctx.fill();
  ctx.strokeStyle = '#8A5A10'; ctx.lineWidth = 2; ctx.stroke();
  txt(ctx, 'END ROUND  [E]', 1124, 672, `800 26px ${SANS}`, '#2A1A08', 'center');
  // consequence panel under the buttons, same bottom edge as the cards
  panel(ctx, 840, 712, 432, 48, 'rgba(38,26,16,0.95)', 'rgba(255,209,102,0.65)');
  wrap(ctx, 'END ROUND · ' + consequenceText(st, sim), 856, 732, 402, 18, `800 14px ${SANS}`, '#FFE9B0', 2);
  // help strip pinned to the frame's bottom edge, full width
  ctx.fillStyle = 'rgba(16,10,28,0.88)'; rr(ctx, 8, 768, 1264, 24, 6); ctx.fill();
  txt(ctx, view.msg || 'Click a gardener · click a teal tile to move · 1–5 ability · 6 passive · T tilt forecast · Z undo · E end round · C codex · M map · N mute',
      640, 784.5, `13px ${SANS}`, MUTED, 'center');
}
export function drawBattle(ctx, view) {
  const st = view.st;
  const sim = view.payoff && view.payoff.sim ? view.payoff.sim : simulateTilt(st);
  TILT = { dir: sim.dir, level: Math.max(sim.level, view.payoff ? 2 : 0) };
  sky(ctx, st.region, view.time);
  // the terrace's shadow on the clouds, dragged toward the heavy side
  for (const [rx, ry, a, dy] of [[392, 52, 0.16, 10], [352, 44, 0.22, 4], [308, 36, 0.28, 0]]) {
    ctx.fillStyle = `rgba(18,8,32,${a})`;
    ctx.beginPath();
    ctx.ellipse(420 + sim.dir * sim.level * 34, 556 + dy, rx, ry, sim.dir * sim.level * 0.035, 0, 7);
    ctx.fill();
  }
  drawChains(ctx, st, sim);
  const tiles = [...st.tiles].sort((a, b) => (a.x + a.y) - (b.x + b.y));
  for (const t of tiles) drawTile(ctx, st, t, view);
  drawTree(ctx, 84, 252, 0.9, REGIONS[st.region].tree);
  drawTree(ctx, 798, 540, 0.62, REGIONS[st.region].tree);
  // reachable + hover highlights
  if (view.sel && !view.payoff && !st.over) {
    for (const k of reachable(st, view.sel).keys()) {
      const [x, y] = k.split(',').map(Number);
      const t = tileAt(st, x, y);
      const [cx, cy] = tileToScreen(x, y, t.h);
      ctx.fillStyle = 'rgba(117,236,212,0.20)';
      ctx.beginPath(); ctx.moveTo(cx, cy - TH / 2); ctx.lineTo(cx + TW / 2, cy);
      ctx.lineTo(cx, cy + TH / 2); ctx.lineTo(cx - TW / 2, cy); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(117,236,212,0.75)'; ctx.lineWidth = 1.8; ctx.stroke();
    }
  }
  if (view.hoverTile && !view.payoff) {
    const t = view.hoverTile;
    const [cx, cy] = tileToScreen(t.x, t.y, t.h);
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(cx, cy - TH / 2); ctx.lineTo(cx + TW / 2, cy);
    ctx.lineTo(cx, cy + TH / 2); ctx.lineTo(cx - TW / 2, cy); ctx.closePath(); ctx.stroke();
  }
  // red rings on the tiles whose units fall this tip
  if (!view.payoff) for (const f of sim.falls) {
    const t = tileAt(st, f.unit.x, f.unit.y);
    const [cx, cy] = tileToScreen(f.unit.x, f.unit.y, t ? t.h : 0);
    ctx.fillStyle = 'rgba(255,59,48,0.20)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 5, 45, 20, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#FF3B30'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.ellipse(cx, cy + 5, 45, 20, 0, 0, 7); ctx.stroke();
  }
  const units = st.units.filter(u => u.hp > 0 && !u.fell)
    .sort((a, b) => (a.x + a.y) - (b.x + b.y));
  // HP bars never stack: shift a bar up until its rect is clear
  view._barDy = new Map();
  const placedBars = [];
  for (const u of units) {
    const t = tileAt(st, u.x, u.y);
    const [cx, cy] = tileToScreen(u.x, u.y, t ? t.h : 0);
    let py = cy - 126;
    for (let guard = 0; guard < 6; guard++) {
      const hit = placedBars.find(b => Math.abs(b.x - cx) < 88 && Math.abs(b.y - py) < 21);
      if (!hit) break;
      py = hit.y - 21;
    }
    placedBars.push({ x: cx, y: py });
    view._barDy.set(u.id, py - (cy - 126));
  }
  for (const u of units) drawUnit(ctx, st, u, view, sim);
  drawSlideArrows(ctx, st, sim);
  drawClouds(ctx, sim, view.time);
  // falling figures, caught mid-drop into the clouds (payoff shot)
  if (view.falling) {
    // snapped east chain swinging free over the clouds
    ctx.strokeStyle = 'rgba(255,225,160,0.9)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(812, 168); ctx.quadraticCurveTo(838, 268, 792, 352); ctx.stroke();
    ctx.fillStyle = '#FFDF9B';
    for (let i = 0; i <= 7; i++) {
      const f = i / 7, px = (1-f)*(1-f)*812 + 2*(1-f)*f*838 + f*f*792;
      const py = (1-f)*(1-f)*168 + 2*(1-f)*f*268 + f*f*352;
      ctx.beginPath(); ctx.arc(px, py, 4.4, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(33,27,43,0.8)'; ctx.lineWidth = 1.3; ctx.stroke();
    }
    ctx.strokeStyle = P.resonance; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.arc(790, 364, 9, 0, 7); ctx.stroke();
    const fallingSorted = [...view.falling].sort((a, b) =>
      (a.unit.name === 'Moss Brute' ? 1 : 0) - (b.unit.name === 'Moss Brute' ? 1 : 0));
    for (const f of fallingSorted) {
      const t = tileAt(st, Math.min(8, Math.max(0, f.x)), f.y);
      const [tx, ty] = tileToScreen(f.x, f.y, t ? t.h : 0);
      const cx = tx + (f.unit.name === 'Moss Brute' ? -12 : 56);
      const cy = Math.min(ty + (f.drop || 70), 456); // foreground, clear of the banner
      const [color, hat, weapon, bulk, look] = unitLook(f.unit);
      const fscale = look === 'Moss Brute' ? 1.6 : 1.34;
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      for (const dx of [-40, -14, 14, 40]) line2(ctx, cx + dx, cy - 150, cx + dx, cy - 66, 'rgba(255,255,255,0.5)', 3.4);
      // petal burst trailing the fall
      for (let i = 0; i < 16; i++) {
        const px = cx + (hash2(i, f.y, 5) - 0.5) * 150;
        const py = cy - 130 + hash2(f.y, i, 9) * 150;
        ctx.save(); ctx.translate(px, py); ctx.rotate(hash2(i, i, 3) * 3.1);
        ctx.fillStyle = i % 3 ? 'rgba(255,199,218,0.95)' : 'rgba(255,241,204,0.95)';
        ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.8, 0, 0, 7); ctx.fill(); ctx.restore();
      }
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(f.rot || 0.5);
      drawFigure(ctx, 0, 0, fscale, color, hat, weapon, f.unit.side === 'enemy',
                 { bulk, look, mood: 'panic', armsUp: true });
      ctx.restore();
      // cloud splash swallowing their feet
      ctx.fillStyle = 'rgba(255,241,230,0.92)';
      for (const [dx, dy, rx, ry] of [[0,20,66,19],[48,27,46,15],[-50,28,42,14],[6,10,44,15]]) {
        ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, rx, ry, 0, 0, 7); ctx.fill();
      }
      ctx.fillStyle = 'rgba(247,167,110,0.35)';
      ctx.beginPath(); ctx.ellipse(cx, cy + 6, 54, 11, 0, 0, 7); ctx.fill();
    }
  }
  drawBalloon(ctx, view, sim);
  drawMeter(ctx, view, sim);
  drawHeader(ctx, view, sim);
  drawUnitCard(ctx, view);
  if (view.payoff) drawPayoffPanel(ctx, view); else drawForecast(ctx, view, sim);
  drawIntents(ctx, view);
  drawLog(ctx, view, sim);
  drawBannerAndTray(ctx, view, view.payoff ? simulateTilt(st) : sim);
  if (view.bigWord) drawBigWord(ctx, view);
  if (view.floaters) {
    for (const f of view.floaters) {
      let fx = f.x, fy = f.y;
      if (f.tx !== undefined) {
        const t = tileAt(st, Math.min(8, Math.max(0, f.tx)), f.ty);
        const [gx, gy] = tileToScreen(f.tx, f.ty, t ? t.h : 0);
        fx = gx + (f.dx || 0); fy = gy + (f.dy || -126);
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.2; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(fx, fy + 7); ctx.lineTo(gx, gy - 58); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath(); ctx.arc(gx, gy - 58, 3.6, 0, 7); ctx.fill();
      }
      ctx.font = `800 ${f.text.length > 8 ? 18 : 21}px ${SANS}`; ctx.textAlign = 'center';
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(24,12,34,0.92)';
      ctx.strokeText(f.text, fx, fy);
      ctx.fillStyle = f.color || '#FFFFFF'; ctx.fillText(f.text, fx, fy);
      ctx.textAlign = 'left';
    }
  }
  if (st.over) {
    ctx.fillStyle = 'rgba(16,10,28,0.72)'; ctx.fillRect(0, 0, 1280, 800);
    txt(ctx, st.over === 'victory' ? 'THE TERRACE HOLDS' : 'INTO THE CLOUDS',
        640, 360, `800 58px ${SANS}`, st.over === 'victory' ? '#7BE495' : '#FF776B', 'center');
    txt(ctx, st.over === 'victory' ? 'Every foe is down or dropped. Press M for the terraces.'
                                   : 'The garden tipped the wrong way. Press M to try again.',
        640, 404, `700 18px ${SANS}`, '#FFFFFF', 'center');
  }
  TILT = { dir: 0, level: 0 };
}

// ---------- title / codex / campaign ----------
export function drawTitle(ctx, view) {
  TILT = { dir: 1, level: 2 };
  sky(ctx, 0, view.time, 430);
  drawTree(ctx, 170, 690, 1.9, '#F2A7C3');
  drawTree(ctx, 1120, 700, 2.1, '#F2A7C3');
  txt(ctx, 'TILTBLOOM', 640, 238, `800 104px ${SANS}`, '#FFFFFF', 'center');
  ctx.fillStyle = P.resonance; rr(ctx, 190, 268, 900, 38, 8); ctx.fill();
  txt(ctx, THESIS, 640, 292, `800 13.5px ${SANS}`, '#2A1A08', 'center');
  txt(ctx, COUNTS.battles + ' battles · ' + COUNTS.classes + ' classes · ' + COUNTS.abilities +
      ' abilities · ' + COUNTS.foes + ' foes · ' + COUNTS.bosses + ' bosses',
      640, 348, `800 22px ${SANS}`, '#FFE9B0', 'center');
  const party = ['bellkeeper','windrunner','stonewarden','orchid']
    .map(id => CLASSES.find(c => c.id === id));
  party.forEach((c, i) => {
    drawFigure(ctx, 470 + i * 116, 560, 1.15, c.color, c.hat, c.weapon, false, { look: c.id });
    txt(ctx, c.name.toUpperCase(), 470 + i * 116, 592, `800 14px ${SANS}`, '#FFFFFF', 'center');
    txt(ctx, 'WEIGHT ' + c.weight + ' ' + weightDots(c.weight), 470 + i * 116, 612, `700 13px ${SANS}`, P.resonance, 'center');
  });
  txt(ctx, 'Press Enter — a new campaign from the first terrace', 640, 676, `700 18px ${SANS}`, '#E8DFF5', 'center');
  txt(ctx, 'M terraces · C codex · D difficulty: ' + (view.difficultyName || 'Tilting') + ' · N mute',
      640, 706, `14px ${SANS}`, MUTED, 'center');
  TILT = { dir: 0, level: 0 };
}
export function drawCodex(ctx, view) {
  sky(ctx, 4, view.time, 360);
  txt(ctx, 'CODEX · ' + COUNTS.classes + ' CLASSES · ' + COUNTS.abilities + ' ABILITIES', 640, 58, `800 34px ${SANS}`, '#FFFFFF', 'center');
  txt(ctx, COUNTS.foes + ' FOES · ' + COUNTS.combos + ' COMBOS · ' + COUNTS.terrain + ' TERRAIN RULES · WEIGHT IS THE TWIST STAT',
      640, 90, `800 17px ${SANS}`, P.resonance, 'center');
  const band = ctx.createLinearGradient(0, 170, 0, 380);
  band.addColorStop(0, 'rgba(247,167,110,0)'); band.addColorStop(0.62, 'rgba(247,167,110,0.5)');
  band.addColorStop(1, 'rgba(185,104,128,0.55)');
  ctx.fillStyle = band; ctx.fillRect(0, 170, 1280, 210);
  CLASSES.forEach((c, i) => {
    const cx = 76 + i * 103, cy = 316;
    drawFigure(ctx, cx, cy, 1.17, c.color, c.hat, c.weapon, false,
               { silhouette: i >= 8, look: c.id, bulk: c.id === 'stonewarden' ? 1.3 : 1 });
    if (i >= 8) txt(ctx, '?', cx, cy - 112, `800 30px ${SANS}`, 'rgba(255,223,155,0.9)', 'center');
    txt(ctx, c.name.replace('Orchid Singer', 'Singer').replace('Chainkeeper', 'Keeper')
        .replace('Stonewarden', 'Warden').replace('Cloud Shepherd', 'Shepherd')
        .replace('Bloomcaller', 'Bloom').replace('Threadbinder', 'Thread')
        .replace('Mirror Sage', 'Mirror').replace('Lantern Scout', 'Lantern').toUpperCase(),
        cx, cy + 38, `800 13px ${SANS}`, '#FFFFFF', 'center');
    txt(ctx, weightDots(c.weight) + '  HP ' + c.hp, cx, cy + 60, `700 13px ${SANS}`, P.resonance, 'center');
  });
  txt(ctx, 'Dots = WEIGHT. Heavy gardeners hold a side down — and take it with them.', 640, 404, `700 15.5px ${SANS}`, MUTED, 'center');
  // tilt formula panel
  panel(ctx, 70, 420, 1140, 108, 'rgba(38,26,16,0.95)', P.resonance);
  txt(ctx, 'THE TILT FORMULA', 96, 454, `800 19px ${SANS}`, P.resonance);
  txt(ctx, 'WEST weight vs EAST weight (pivot column counts 0) · diff 3–7 tips 1 · 8–11 tips 2 · 12+ tips 3',
      96, 484, `700 17px ${SANS}`, '#FFFFFF');
  txt(ctx, 'Everyone slides downhill as many tiles as the tip · anchored = no slide · off the edge = INTO THE CLOUDS',
      96, 512, `700 17px ${SANS}`, '#FFE9B0');
  panel(ctx, 70, 538, 1140, 196);
  txt(ctx, 'COMBOS · ' + COUNTS.combos + ' THAT CHAIN — THE FIRST TEN', 96, 574, `800 18px ${SANS}`, P.select);
  const formulas = [
    'CROSSWIND + SLOPE → OFF THE EDGE',
    'ANCHOR + SLOPE → SINGER HOLDS, FOES FALL',
    'COUNTERWEIGHT + HEAVE → LEVEL THE GARDEN',
    'DRAG CHAIN + CROWD → TIPS SOONER',
    'SHOVE + SLICK MOSS → SLIDES 3 TILES, INTO THE CLOUDS',
    'PETAL GUST + SLOPE → OFF THE EDGE',
    'HEAVE + CROWD → TIPS SOONER',
    'ROOTED + SLOPE → STILL SLIDES DOWNHILL, STILL FALLS',
    'SWAP + EDGE → TRADE THE BRINK FOR SAFETY',
    'BALLAST + WINCH → +3 WEIGHT ON ONE TILE',
  ];
  formulas.forEach((f, i) => txt(ctx, f, i < 5 ? 96 : 664, 604 + (i % 5) * 29,
                                 `800 16.5px ${SANS}`, '#FFFFFF'));
  ctx.strokeStyle = 'rgba(210,186,145,0.35)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(640, 590); ctx.lineTo(640, 718); ctx.stroke();
  txt(ctx, 'C or Esc — back', 640, 766, `14px ${SANS}`, MUTED, 'center');
}
export function drawCampaign(ctx, view) {
  const stats = view.stats || { foesDropped: 0, combos: 0, tips: 0, slides: 0 };
  sky(ctx, 0, view.time, 400);
  txt(ctx, 'THE HANGING TERRACES · ' + COUNTS.battles + ' BATTLES · ' + COUNTS.bosses + ' BOSSES',
      640, 62, `800 36px ${SANS}`, '#FFFFFF', 'center');
  const boxes = [
    [stats.foesDropped, 'FOES INTO THE CLOUDS'],
    [stats.combos, 'COMBOS CHAINED'],
    [stats.tips, 'TIMES THE GARDEN TIPPED'],
    [stats.slides, 'SLIDES SURVIVED'],
  ];
  boxes.forEach(([num, label], i) => {
    const x = 70 + i * 292;
    panel(ctx, x, 92, 272, 126, 'rgba(23,15,38,0.94)', 'rgba(166,106,53,0.9)');
    txt(ctx, String(num), x + 136, 176, `800 60px ${SANS}`, P.resonance, 'center');
    txt(ctx, label, x + 136, 204, `800 14px ${SANS}`, '#FFFFFF', 'center');
  });
  // party row
  const partyIds = view.party && view.party.length ? view.party : ['bellkeeper','windrunner','stonewarden','orchid'];
  partyIds.forEach((id, i) => {
    const c = CLASSES.find(k => k.id === id);
    const cx = 440 + i * 136;
    drawFigure(ctx, cx, 356, 1.12, c.color, c.hat, c.weapon, false,
               { look: c.id, bulk: c.id === 'stonewarden' ? 1.3 : 1 });
    txt(ctx, c.name.toUpperCase(), cx, 388, `800 13.5px ${SANS}`, '#FFFFFF', 'center');
    txt(ctx, 'WEIGHT ' + c.weight + ' ' + weightDots(c.weight), cx, 410, `700 12.5px ${SANS}`, P.resonance, 'center');
  });
  // six terraces on chains, dropped to fill the frame's lower half
  REGIONS.forEach((r, i) => {
    const cx = 130 + i * 204, cy = 560 + (i % 2) * 34;
    const cleared = (view.cleared || []).filter(n => Math.floor(n / 5) === i).length;
    ctx.strokeStyle = 'rgba(210,186,145,0.85)'; ctx.lineWidth = 3;
    const sagSide = i % 2 ? -1 : 1;
    for (const sgn of [-1, 1]) {
      ctx.strokeStyle = sgn === sagSide ? 'rgba(190,168,140,0.6)' : 'rgba(232,200,138,0.95)';
      ctx.lineWidth = sgn === sagSide ? 2.4 : 3.4;
      ctx.beginPath(); ctx.moveTo(cx + sgn * 74, cy - 96);
      if (sgn === sagSide) ctx.quadraticCurveTo(cx + sgn * 84, cy - 44, cx + sgn * 62, cy - 8);
      else ctx.lineTo(cx + sgn * 62, cy - 8);
      ctx.stroke();
    }
    ctx.save(); ctx.translate(cx, cy); ctx.rotate((i % 2 ? 1 : -1) * 0.07);
    ctx.fillStyle = shade(r.edge, 10);
    ctx.beginPath(); ctx.moveTo(-94, 0); ctx.lineTo(0, 33); ctx.lineTo(94, 0);
    ctx.lineTo(94, 22); ctx.lineTo(0, 55); ctx.lineTo(-94, 22); ctx.closePath(); ctx.fill();
    const g = ctx.createLinearGradient(-94, -22, 94, 22);
    g.addColorStop(0, shade(r.tile, 36)); g.addColorStop(1, shade(r.tileAlt, -10));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(0, -33); ctx.lineTo(94, 0); ctx.lineTo(0, 33); ctx.lineTo(-94, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(24,14,40,0.8)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    // each terrace carries its own landmark, each boss its own silhouette
    if (i === 0) drawTree(ctx, cx - 37, cy - 6, 0.58, r.tree);
    else if (i === 1) { // archive shelf of glowing ledgers
      ctx.fillStyle = '#3E2E4A'; rr(ctx, cx - 58, cy - 64, 42, 60, 3); ctx.fill();
      ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.stroke();
      const cols = ['#75ECD4','#FFD166','#B96880','#A4DB83','#D294F5'];
      for (let row = 0; row < 3; row++) for (let k = 0; k < 4; k++) {
        ctx.fillStyle = cols[(k + row) % 5];
        ctx.fillRect(cx - 53 + k * 9.5, cy - 58 + row * 19, 7, 15);
      }
    } else if (i === 2) { // glass panes catching the light
      for (const [dx, hh] of [[-52, 58], [-34, 74], [-16, 50]]) {
        const gg = ctx.createLinearGradient(cx + dx, cy - hh, cx + dx + 15, cy);
        gg.addColorStop(0, 'rgba(234,246,242,0.95)'); gg.addColorStop(1, 'rgba(117,236,212,0.55)');
        ctx.fillStyle = gg; ctx.strokeStyle = P.bronze; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx + dx, cy - 4); ctx.lineTo(cx + dx + 7, cy - hh);
        ctx.lineTo(cx + dx + 15, cy - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if (i === 3) { // kiln chimney with embers
      ctx.fillStyle = '#5D3428'; rr(ctx, cx - 52, cy - 66, 30, 62, 4); ctx.fill();
      ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#FF9A5C'; ctx.beginPath(); ctx.arc(cx - 37, cy - 72, 9, 0, 7); ctx.fill();
      ctx.fillStyle = '#FFD166'; ctx.beginPath(); ctx.arc(cx - 37, cy - 74, 5, 0, 7); ctx.fill();
      ctx.fillStyle = '#2B1420'; rr(ctx, cx - 46, cy - 30, 18, 24, 6); ctx.fill();
      ctx.fillStyle = '#FF776B'; ctx.beginPath(); ctx.arc(cx - 37, cy - 18, 5.5, 0, 7); ctx.fill();
    } else if (i === 4) { // moonwell pool under a crescent
      const gg = ctx.createRadialGradient(cx - 40, cy - 8, 2, cx - 37, cy - 4, 30);
      gg.addColorStop(0, '#D8E4FF'); gg.addColorStop(1, '#2E3A6B');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(cx - 37, cy - 4, 30, 13, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#FFE9B0'; ctx.beginPath(); ctx.arc(cx - 37, cy - 58, 14, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(46,36,82,0.92)'; ctx.beginPath(); ctx.arc(cx - 30, cy - 62, 12, 0, 7); ctx.fill();
    } else { // foundry gear + anvil glow
      ctx.strokeStyle = '#C98A3A'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(cx - 37, cy - 38, 21, 0, 7); ctx.stroke();
      for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28;
        line2(ctx, cx - 37 + Math.cos(a) * 21, cy - 38 + Math.sin(a) * 21,
              cx - 37 + Math.cos(a) * 29, cy - 38 + Math.sin(a) * 29, '#C98A3A', 6); }
      ctx.fillStyle = '#FFD166'; ctx.beginPath(); ctx.arc(cx - 37, cy - 38, 6.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#4A2C3E'; rr(ctx, cx - 56, cy - 12, 38, 9, 3); ctx.fill();
    }
    const bossLook = [['#C98A3A','crown','mallet'], ['#3E5A7A','hood','staff'],
      ['#BFE8DC','mirror','disc'], ['#C44A3E','kiln','axe'],
      ['#5A6BC4','cloud','claw'], ['#9A4A66','crown','chimes']][i];
    drawFigure(ctx, cx + 33, cy + 9, 0.62, bossLook[0], bossLook[1], bossLook[2], true,
               { look: 'boss', bulk: 1.3 });
    txt(ctx, r.name.toUpperCase(), cx, cy + 82, `800 14.5px ${SANS}`, '#FFFFFF', 'center');
    txt(ctx, BOSSES[i].name, cx, cy + 104, `700 13px ${SANS}`, P.apricot, 'center');
    txt(ctx, '●'.repeat(cleared) + '○'.repeat(5 - cleared) + '  ' + cleared + '/5 battles',
        cx, cy + 126, `700 13px ${SANS}`, cleared ? '#7BE495' : MUTED, 'center');
  });
  txt(ctx, view.screen === 'map'
      ? 'Click a terrace battle to play · 1–6 region · Enter battle 1 · C codex'
      : 'Enter — a new campaign from the first terrace',
      640, 766, `700 15px ${SANS}`, MUTED, 'center');
}
export function draw(ctx, view) {
  if (view.screen === 'title') return drawTitle(ctx, view);
  if (view.screen === 'codex') return drawCodex(ctx, view);
  if (view.screen === 'map' || view.screen === 'campaign') return drawCampaign(ctx, view);
  return drawBattle(ctx, view);
}

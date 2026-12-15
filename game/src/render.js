// BELLBLOOM renderer v2 — dark tactics UI, arena-dominant composition.
// A huge isometric ceramic garden fills the left of the frame; a dark
// navy-plum panel column on the right carries the unit card, the giant
// resonance forecast with combo + chain, enemy intents and the battle
// log. Below the arena: event banner, counts strip, five ability cards.
// Procedural canvas art only — no assets, no network.
import { PALETTE as P, REGIONS, CLASSES, ENEMIES, BOSSES, ENCOUNTERS, COMBOS, COUNTS } from './data.js';
import { W, H, tileAt, unitAt, simulatePulse, openingOptions, reachable, abilityRange, objectiveMetByPulse, seizePath } from './engine.js';

export const TW = 92, TH = 46, OX = 370, OY = 178;
const LIFT = 13;
export function tileToScreen(x, y, h = 0) {
  return [OX + (x - y) * TW / 2, OY + (x + y) * TH / 2 - h * LIFT];
}
export function screenToTile(st, mx, my) {
  let best = null, bd = 1e9;
  for (const t of st.tiles) {
    const [cx, cy] = tileToScreen(t.x, t.y, t.h);
    const d = Math.abs(mx - cx) / (TW / 2) + Math.abs(my - cy) / (TH / 2);
    if (d < bd) { bd = d; best = t; }
  }
  return bd < 1.15 ? best : null;
}

const SANS = 'Verdana, Geneva, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
// v3 typography: few words, big type. Nothing on the battle screen is
// set below 11px, and every key number is 15px or larger.
const F = {
  label: `700 13px ${SANS}`, body: `15px ${SANS}`, small: `13.5px ${SANS}`,
  tiny: `12.5px ${SANS}`, micro: `12px ${SANS}`,
};
const PANEL = 'rgba(23,15,38,0.93)';
const PANEL2 = 'rgba(34,22,54,0.92)';
const MUTED = '#C4B2DC';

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
  bellkeeper:  { lean: -0.03, head: [0, 0],    armL: [-21, -26], armR: [24, -40], legs: 8 },
  windrunner:  { lean: 0.10,  head: [2, -1],   armL: [-24, -34], armR: [22, -36], legs: 12 },
  stonewarden: { lean: 0,     head: [0, 1],    armL: [-26, -30], armR: [24, -34], legs: 13 },
  orchid:      { lean: -0.05, head: [-1, -1],  armL: [-20, -38], armR: [23, -46], legs: 7 },
  'Moss Brute':{ lean: 0.07,  head: [3, 4],    armL: [-27, -14], armR: [27, -18], legs: 14 },
  'Rust Husk': { lean: -0.09, head: [-3, 3],   armL: [-22, -16], armR: [24, -24], legs: 10 },
};
export function drawFigure(ctx, x, y, s, color, hat, weapon, foe, opts = {}) {
  const sil = !!opts.silhouette;
  const bulk = opts.bulk || 1;
  const look = opts.look || '';
  const pose = POSES[look] || { lean: foe ? 0.04 : -0.02, head: [0, 0], armL: [-21, -22], armR: [22, -32], legs: 8 };
  const ink = sil ? '#160B26' : P.ink;
  const body = sil ? '#160B26' : color;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(pose.lean);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const bw = 15.5 * bulk;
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
  ctx.fillStyle = g; ctx.strokeStyle = ink; ctx.lineWidth = 2.9;
  ctx.beginPath();
  ctx.moveTo(-bw, -10);
  ctx.bezierCurveTo(-bw - 2, -30, -bw + 3, -46, -8, -54);
  ctx.lineTo(8, -54);
  ctx.bezierCurveTo(bw - 3, -46, bw + 2, -30, bw, -10);
  ctx.bezierCurveTo(bw * 0.5, -5, -bw * 0.5, -5, -bw, -10);
  ctx.closePath(); ctx.fill(); ctx.stroke();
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
    ctx.strokeStyle = ink; ctx.lineWidth = 8.2;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, hx, hy); ctx.stroke();
    ctx.strokeStyle = sil ? ink : shade(color, -20); ctx.lineWidth = 5.6;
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
  ctx.fillStyle = sil ? ink : (foe ? shade(color, 38) : '#F4CDA4');
  ctx.strokeStyle = ink; ctx.lineWidth = 2.7;
  ctx.beginPath(); ctx.arc(0, -64, 11.5, 0, 7); ctx.fill(); ctx.stroke();
  if (!sil) {
    ctx.fillStyle = foe ? shade(color, -34) : '#4A3226';
    ctx.beginPath(); ctx.arc(0, -66.5, 11.1, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ctx.fill();
    // brows: foes glare, gardeners focus
    ctx.strokeStyle = ink; ctx.lineWidth = 2.1;
    if (foe) {
      ctx.beginPath(); ctx.moveTo(-7.4, -68.6); ctx.lineTo(-1.6, -66.4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(7.4, -68.6); ctx.lineTo(1.6, -66.4); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-7, -67.8); ctx.quadraticCurveTo(-4, -69.2, -1.4, -67.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1.4, -67.8); ctx.quadraticCurveTo(4, -69.2, 7, -67.8); ctx.stroke();
    }
    // eyes: white + pupil + glint (husk eyes are hollow lamps)
    for (const ex of [-4.1, 4.1]) {
      if (look === 'Rust Husk') {
        ctx.fillStyle = '#FFD166'; ctx.beginPath(); ctx.arc(ex, -63, 3.3, 0, 7); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(ex, -63, 1.1, 0, 7); ctx.fill();
      } else {
        ctx.fillStyle = '#FFF8EC'; ctx.beginPath(); ctx.ellipse(ex, -63, 2.7, 3.1, 0, 0, 7); ctx.fill();
        ctx.fillStyle = foe ? '#C44A3E' : ink;
        ctx.beginPath(); ctx.arc(ex + (foe ? 0.5 : 0), -62.6, 1.6, 0, 7); ctx.fill();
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
    if (look === 'orchid') { // mid-note, open singing mouth + floating notes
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
      ctx.beginPath(); ctx.moveTo(19, -38); ctx.arc(19, -38, 23, -2.05, -0.3); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2.4; ctx.stroke();
      if (!sil) {
        for (const a of [-1.8, -1.42, -1.04, -0.66]) line(19, -38, 19 + Math.cos(a) * 22, -38 + Math.sin(a) * 22, P.rose, 1.7);
        ctx.fillStyle = '#FFC7DA';
        for (const a of [-1.62, -1.23, -0.85]) {
          ctx.beginPath(); ctx.arc(19 + Math.cos(a) * 16, -38 + Math.sin(a) * 16, 3.4, 0, 7); ctx.fill(); }
        // chime bells swinging from the fan edge
        ctx.strokeStyle = P.bronze; ctx.lineWidth = 1.6;
        for (const a of [-1.9, -0.45]) {
          const ex = 19 + Math.cos(a) * 23, ey = -38 + Math.sin(a) * 23;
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
];
export function unitLook(u) {
  if (u.cls) return [u.cls.color, u.cls.hat, u.cls.weapon, u.cls.id === 'stonewarden' ? 1.3 : 1, u.cls.id];
  if (u.boss) return ['#C98A3A', 'crown', 'mallet', 1.34, 'boss'];
  const i = ENEMIES.indexOf(u.foe);
  return [...FOE_LOOK[Math.max(0, i) % FOE_LOOK.length], u.name];
}
function classResonanceDots(c) {
  const bell = c.abilities.filter(a => a.tag === 'bell').length;
  return Math.max(1, Math.min(3, 1 + bell));
}

// ---------- board: thick ceramic terraces, inlaid golden channels ----------
function drawTile(ctx, st, t, view) {
  const r = REGIONS[st.region];
  const [cx, cy] = tileToScreen(t.x, t.y, t.h);
  const hw = TW / 2, hh = TH / 2, depth = 27 + t.h * LIFT;
  // side faces: sun face left, shadow face right, both with strata
  const face = (pts, col) => {
    ctx.fillStyle = col; ctx.beginPath();
    pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,12,30,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
  };
  const lg = ctx.createLinearGradient(cx - hw, cy, cx - hw, cy + depth + hh);
  lg.addColorStop(0, shade(r.edge, 34)); lg.addColorStop(1, shade(r.edge, -8));
  face([[cx - hw, cy], [cx, cy + hh], [cx, cy + hh + depth], [cx - hw, cy + depth]], lg);
  const rg = ctx.createLinearGradient(cx + hw, cy, cx + hw, cy + depth + hh);
  rg.addColorStop(0, shade(r.edge, 4)); rg.addColorStop(1, shade(r.edge, -34));
  face([[cx + hw, cy], [cx, cy + hh], [cx, cy + hh + depth], [cx + hw, cy + depth]], rg);
  // strata bands + vertical seams on the terrace walls
  for (const f of [0.3, 0.55, 0.8]) {
    ctx.strokeStyle = 'rgba(255,241,204,0.15)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - hw, cy + depth * f); ctx.lineTo(cx, cy + hh + depth * f); ctx.lineTo(cx + hw, cy + depth * f);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(20,12,30,0.35)';
    ctx.beginPath();
    ctx.moveTo(cx - hw, cy + depth * f + 2.4); ctx.lineTo(cx, cy + hh + depth * f + 2.4); ctx.lineTo(cx + hw, cy + depth * f + 2.4);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(20,12,30,0.4)'; ctx.lineWidth = 1.4;
  for (const f of [0.33, 0.66]) {
    ctx.beginPath(); ctx.moveTo(cx - hw + hw * f, cy + hh * f + 3); ctx.lineTo(cx - hw + hw * f, cy + hh * f + depth - 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + hw - hw * f, cy + hh * f + 3); ctx.lineTo(cx + hw - hw * f, cy + hh * f + depth - 3); ctx.stroke();
  }
  // hanging vines + tiny bells on the front faces
  if ((t.y === H - 1 || t.x === W - 1) && hash2(t.x, t.y, 9) > 0.4) {
    const vx = cx + (hash2(t.x, t.y, 4) - 0.5) * 48, vy = cy + hh * 0.55;
    ctx.strokeStyle = 'rgba(77,147,136,0.95)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(vx, vy); ctx.quadraticCurveTo(vx + 6, vy + depth * 0.5, vx - 2, vy + depth * 0.84); ctx.stroke();
    ctx.fillStyle = P.resonance;
    ctx.beginPath(); ctx.arc(vx - 2, vy + depth * 0.9, 3.8, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(164,219,131,0.95)';
    for (const f of [0.28, 0.52, 0.72]) { ctx.beginPath(); ctx.ellipse(vx + 5, vy + depth * f, 5.2, 2.7, 0.6, 0, 7); ctx.fill(); }
  }
  // glazed top — every tile fired a little differently
  const vary = Math.round((hash2(t.x, t.y, 77) - 0.5) * 34);
  const base = shade((t.x + t.y) % 2 ? r.tile : shade(r.tileAlt, 10), vary);
  const g = ctx.createLinearGradient(cx - hw, cy - hh, cx + hw, cy + hh);
  g.addColorStop(0, shade(base, 40)); g.addColorStop(0.5, shade(base, 10)); g.addColorStop(1, shade(base, -22));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(cx, cy - hh); ctx.lineTo(cx + hw, cy); ctx.lineTo(cx, cy + hh); ctx.lineTo(cx - hw, cy); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(24,14,40,0.78)'; ctx.lineWidth = 1.9; ctx.stroke();
  // glaze pool: a soft lighter puddle where the firing ran thick
  ctx.save();
  ctx.beginPath(); ctx.moveTo(cx, cy - hh); ctx.lineTo(cx + hw, cy); ctx.lineTo(cx, cy + hh); ctx.lineTo(cx - hw, cy); ctx.closePath(); ctx.clip();
  const poolX = cx + (hash2(t.x, t.y, 55) - 0.5) * 44, poolY = cy + (hash2(t.y, t.x, 56) - 0.5) * 20;
  const pg = ctx.createRadialGradient(poolX, poolY, 2, poolX, poolY, 34);
  pg.addColorStop(0, 'rgba(255,241,204,0.30)'); pg.addColorStop(1, 'rgba(255,241,204,0)');
  ctx.fillStyle = pg; ctx.fillRect(cx - hw, cy - hh, TW, TH);
  // kiln speckle, two tones
  ctx.fillStyle = 'rgba(255,241,204,0.32)';
  for (let i = 0; i < 7; i++) {
    const px = cx + (hash2(t.x, t.y, i) - 0.5) * 64;
    const py = cy + (hash2(t.y, t.x, i + 6) - 0.5) * 30;
    ctx.beginPath(); ctx.arc(px, py, 1.35, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(24,14,40,0.28)';
  for (let i = 0; i < 5; i++) {
    const px = cx + (hash2(t.x, t.y, i + 12) - 0.5) * 60;
    const py = cy + (hash2(t.y, t.x, i + 18) - 0.5) * 28;
    ctx.beginPath(); ctx.arc(px, py, 1.2, 0, 7); ctx.fill();
  }
  // moss creeping in from a corner
  ctx.fillStyle = 'rgba(110,143,82,0.4)';
  for (let i = 0; i < 3; i++) {
    const px = cx + (hash2(t.x, t.y, i + 30) - 0.5) * 66;
    const py = cy + (hash2(t.y, t.x, i + 40) - 0.5) * 30;
    ctx.beginPath(); ctx.ellipse(px, py, 6, 2.8, 0.4, 0, 7); ctx.fill();
  }
  ctx.restore();
  // limestone rim inset, double rule
  ctx.strokeStyle = 'rgba(210,186,145,0.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(cx, cy - hh + 4.5); ctx.lineTo(cx + hw - 8, cy); ctx.lineTo(cx, cy + hh - 4.5); ctx.lineTo(cx - hw + 8, cy); ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = 'rgba(24,14,40,0.3)'; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(cx, cy - hh + 8); ctx.lineTo(cx + hw - 14, cy); ctx.lineTo(cx, cy + hh - 8); ctx.lineTo(cx - hw + 14, cy); ctx.closePath(); ctx.stroke();
  // hairline crackle in the glaze, branching
  if (hash2(t.x, t.y, 21) > 0.5) {
    const ox = (hash2(t.x, t.y, 22) - 0.5) * 30, oy = (hash2(t.y, t.x, 23) - 0.5) * 12;
    ctx.strokeStyle = 'rgba(24,14,40,0.45)'; ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(cx + ox - 19, cy + oy - 4); ctx.lineTo(cx + ox - 7, cy + oy + 2);
    ctx.lineTo(cx + ox + 3, cy + oy - 3); ctx.lineTo(cx + ox + 17, cy + oy + 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + ox - 7, cy + oy + 2); ctx.lineTo(cx + ox - 11, cy + oy + 9);
    ctx.moveTo(cx + ox + 3, cy + oy - 3); ctx.lineTo(cx + ox + 8, cy + oy - 9);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,241,204,0.35)';
    ctx.beginPath(); ctx.moveTo(cx + ox - 19, cy + oy - 2.6); ctx.lineTo(cx + ox + 17, cy + oy + 5.4); ctx.stroke();
  }
  // fallen petals resting on the ceramic
  if (hash2(t.x, t.y, 31) > 0.42) {
    const n = 2 + Math.floor(hash2(t.x, t.y, 32) * 3);
    for (let i = 0; i < n; i++) {
      const px = cx + (hash2(t.x, t.y, 33 + i) - 0.5) * 58;
      const py = cy + (hash2(t.y, t.x, 37 + i) - 0.5) * 26;
      ctx.fillStyle = i % 2 ? 'rgba(255,199,218,0.92)' : 'rgba(242,167,195,0.92)';
      ctx.save(); ctx.translate(px, py); ctx.rotate(hash2(t.x, t.y, 41 + i) * 3.1);
      ctx.beginPath(); ctx.ellipse(0, 0, 5.2, 2.7, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(185,104,128,0.8)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-4.4, 0); ctx.lineTo(4.4, 0); ctx.stroke();
      ctx.restore();
    }
  }
  drawTerrain(ctx, st, t, cx, cy, view);
}
function chanPoint(cx, cy, dir) {
  return { N:[cx + TW / 4, cy - TH / 4], S:[cx - TW / 4, cy + TH / 4], E:[cx + TW / 4, cy + TH / 4], W:[cx - TW / 4, cy - TH / 4] }[dir];
}
function drawTerrain(ctx, st, t, cx, cy, view) {
  const r = REGIONS[st.region];
  if (t.chan) {
    ctx.lineCap = 'round';
    for (const d of Object.keys(t.chan)) {
      const [px, py] = chanPoint(cx, cy, d);
      // halo so the route reads as lit gold, not paint
      ctx.strokeStyle = 'rgba(255,209,102,0.34)'; ctx.lineWidth = 19;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
      ctx.strokeStyle = 'rgba(122,74,34,0.98)'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
      const cg = ctx.createLinearGradient(cx, cy, px, py);
      cg.addColorStop(0, '#FFE9A8'); cg.addColorStop(1, P.resonance);
      ctx.strokeStyle = cg; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
      ctx.strokeStyle = '#FFF6D8'; ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 9]); ctx.lineDashOffset = -(view.time / 46) % 16;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
      ctx.setLineDash([]);
      // bronze rivets pinning the inlay to the tile
      ctx.fillStyle = P.bronze;
      for (const f of [0.42, 0.82]) {
        ctx.beginPath(); ctx.arc(cx + (px - cx) * f, cy + (py - cy) * f, 2.1, 0, 7); ctx.fill();
      }
    }
    const ng = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 9);
    ng.addColorStop(0, '#FFF6D8'); ng.addColorStop(0.6, P.resonance); ng.addColorStop(1, P.bronze);
    ctx.fillStyle = ng; ctx.beginPath(); ctx.arc(cx, cy, 7.2, 0, 7); ctx.fill();
    ctx.strokeStyle = P.bronze; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = '#FFF6D8'; ctx.beginPath(); ctx.arc(cx, cy, 2.7, 0, 7); ctx.fill();
  }
  if (t.junction) {
    const pulse = 0.5 + 0.5 * Math.sin(view.time / 420);
    ctx.strokeStyle = `rgba(117,236,212,${0.35 + pulse * 0.3})`; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.ellipse(cx, cy, 27, 14.5, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = P.select; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.ellipse(cx, cy, 27, 14.5, 0, 0, 7); ctx.stroke();
    // pressure plate teeth
    ctx.fillStyle = P.select;
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.283;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 27, cy + Math.sin(a) * 14.5, 2.6, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(14,58,54,0.92)'; rr(ctx, cx - 42, cy + 20, 84, 19, 5); ctx.fill();
    txt(ctx, 'JUNCTION', cx, cy + 34, `700 12px ${SANS}`, P.select, 'center');
  }
  switch (t.terrain) {
    case 'broken':
      ctx.strokeStyle = P.ink; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - 19, cy - 7); ctx.lineTo(cx - 5, cy + 3); ctx.lineTo(cx + 7, cy - 6); ctx.lineTo(cx + 20, cy + 5); ctx.stroke();
      ctx.fillStyle = '#5D5468';
      ctx.beginPath(); ctx.moveTo(cx + 8, cy + 2); ctx.lineTo(cx + 20, cy - 8); ctx.lineTo(cx + 26, cy + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case 'blocked':
      ctx.fillStyle = '#6B6575'; ctx.strokeStyle = P.ink; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(cx - 20, cy + 7); ctx.lineTo(cx - 9, cy - 17); ctx.lineTo(cx + 12, cy - 19); ctx.lineTo(cx + 21, cy + 7); ctx.closePath(); ctx.fill(); ctx.stroke();
      line2(ctx, cx - 9, cy - 17, cx + 2, cy + 6, 'rgba(255,241,204,0.35)', 2); break;
    case 'reflective': case 'mirror':
      ctx.fillStyle = 'rgba(234,246,242,0.92)'; ctx.strokeStyle = P.bronze; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.ellipse(cx, cy - 15, 13, 18, 0, 0, 7); ctx.fill(); ctx.stroke();
      line2(ctx, cx - 6, cy - 24, cx + 5, cy - 7, '#9AD8CC', 2.8);
      line2(ctx, cx, cy + 3, cx, cy + 10, P.bronze, 3.4); break;
    case 'shrine': drawShrine(ctx, cx, cy, r); break;
    case 'cover': case 'petal': case 'chime': case 'roots': {
      const col = t.terrain === 'chime' ? P.resonance : t.terrain === 'roots' ? '#5D7A4A' : r.tree;
      ctx.strokeStyle = '#4A3226'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy + 8); ctx.quadraticCurveTo(cx - 3, cy - 8, cx - 9, cy - 18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, cy + 4); ctx.quadraticCurveTo(cx + 7, cy - 8, cx + 13, cy - 16); ctx.stroke();
      for (const [dx, dy, rr2] of [[-19,-16,10],[0,-26,13],[19,-15,9],[-4,-12,9]]) {
        const gg = ctx.createRadialGradient(cx + dx - 4, cy + dy - 5, 3, cx + dx, cy + dy, rr2);
        gg.addColorStop(0, shade(col.startsWith('#') ? col : '#B96880', 36)); gg.addColorStop(1, shade(col.startsWith('#') ? col : '#B96880', -24));
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(cx + dx, cy + dy, rr2, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(24,14,40,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
      }
      if (t.terrain === 'chime') {
        ctx.fillStyle = P.resonance;
        for (const dx of [-14, 0, 14]) { ctx.beginPath(); ctx.arc(cx + dx, cy - 4, 3, 0, 7); ctx.fill(); }
      }
      break; }
    case 'moonwell':
      ctx.fillStyle = 'rgba(90,140,220,0.88)';
      ctx.beginPath(); ctx.ellipse(cx, cy, 34, 16, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#B8C8FF'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(cx, cy, 22, 10, 0, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, cy, 11, 5, 0, 0, 7); ctx.stroke(); break;
    case 'cinder': case 'slag':
      for (const [dx, dy] of [[-16,2],[0,-5],[16,3],[-7,8],[10,-9]]) {
        ctx.fillStyle = '#FF9A5C'; ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 5.2, 0, 7); ctx.fill();
        ctx.fillStyle = P.resonance; ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 2.4, 0, 7); ctx.fill();
      }
      break;
    case 'glass':
      ctx.strokeStyle = 'rgba(191,232,220,0.95)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(cx, cy - 17); ctx.lineTo(cx + 31, cy); ctx.lineTo(cx, cy + 17); ctx.lineTo(cx - 31, cy); ctx.closePath(); ctx.stroke();
      line2(ctx, cx - 20, cy - 7, cx + 14, cy + 9, 'rgba(255,255,255,0.85)', 1.8); break;
    case 'lantern': {
      const lg = ctx.createRadialGradient(cx, cy - 36, 2, cx, cy - 36, 42);
      lg.addColorStop(0, 'rgba(255,223,155,0.6)'); lg.addColorStop(1, 'rgba(255,223,155,0)');
      ctx.fillStyle = lg; ctx.fillRect(cx - 44, cy - 80, 88, 88);
      line2(ctx, cx, cy + 8, cx, cy - 30, P.ink, 4);
      ctx.fillStyle = P.sunlight; ctx.strokeStyle = P.bronze; ctx.lineWidth = 2.4;
      ctx.fillRect(cx - 8.5, cy - 47, 17, 19); ctx.strokeRect(cx - 8.5, cy - 47, 17, 19);
      ctx.fillStyle = P.rose;
      ctx.beginPath(); ctx.moveTo(cx - 12, cy - 47); ctx.lineTo(cx, cy - 58); ctx.lineTo(cx + 12, cy - 47); ctx.closePath(); ctx.fill(); ctx.stroke();
      break; }
    case 'cloud':
      ctx.fillStyle = 'rgba(244,241,250,0.9)';
      for (const [dx, dy, rr2] of [[-18,0,15],[2,-8,19],[20,1,14]]) { ctx.beginPath(); ctx.arc(cx + dx, cy + dy, rr2, 0, 7); ctx.fill(); }
      break;
    case 'vent':
      ctx.fillStyle = '#4A3A34'; ctx.beginPath(); ctx.ellipse(cx, cy, 20, 9.5, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#FF9A5C'; ctx.lineWidth = 2.8; ctx.beginPath(); ctx.ellipse(cx, cy, 13, 6, 0, 0, 7); ctx.stroke();
      break;
    case 'shelf':
      ctx.fillStyle = '#5D4A34'; ctx.strokeStyle = P.ink; ctx.lineWidth = 2;
      ctx.fillRect(cx - 21, cy - 40, 42, 44); ctx.strokeRect(cx - 21, cy - 40, 42, 44);
      for (let i = 0; i < 5; i++) { ctx.fillStyle = [P.rose, P.celadon, P.apricot, P.violet, P.sunlight][i]; ctx.fillRect(cx - 17 + i * 7.4, cy - 35, 5.8, 16); }
      for (let i = 0; i < 4; i++) { ctx.fillStyle = [P.celadon, P.sunlight, P.rose, P.apricot][i]; ctx.fillRect(cx - 15 + i * 8.6, cy - 15, 6.4, 14); }
      break;
    case 'high': break;
  }
  if (t.terrain === 'plain' && t.decor === 0 && (t.x + t.y) % 4 === 0 &&
      !st.units.some(u => u.hp > 0 && Math.abs(u.x - t.x) + Math.abs(u.y - t.y) <= 1))
    drawTree(ctx, cx + 27, cy + 8, 0.56, r.tree);
}
function drawShrine(ctx, cx, cy, r) {
  ctx.fillStyle = 'rgba(255,223,155,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 4, 34, 13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = P.limestone; ctx.strokeStyle = P.ink; ctx.lineWidth = 2;
  ctx.fillRect(cx - 17, cy - 10, 34, 15); ctx.strokeRect(cx - 17, cy - 10, 34, 15);
  ctx.fillRect(cx - 13, cy - 26, 5, 17); ctx.strokeRect(cx - 13, cy - 26, 5, 17);
  ctx.fillRect(cx + 8, cy - 26, 5, 17); ctx.strokeRect(cx + 8, cy - 26, 5, 17);
  ctx.fillStyle = P.rose;
  ctx.beginPath(); ctx.moveTo(cx - 23, cy - 25); ctx.quadraticCurveTo(cx, cy - 42, cx + 23, cy - 25);
  ctx.lineTo(cx + 16, cy - 19); ctx.lineTo(cx - 16, cy - 19); ctx.closePath(); ctx.fill(); ctx.stroke();
  // tiny bell inside
  const g = ctx.createLinearGradient(cx - 8, cy - 24, cx + 8, cy - 8);
  g.addColorStop(0, '#FFE9A8'); g.addColorStop(1, P.bronze);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(cx - 3, cy - 23); ctx.bezierCurveTo(cx - 9, cy - 20, cx - 10, cy - 12, cx - 11, cy - 9);
  ctx.lineTo(cx + 11, cy - 9); ctx.bezierCurveTo(cx + 10, cy - 12, cx + 9, cy - 20, cx + 3, cy - 23);
  ctx.closePath(); ctx.fill(); ctx.stroke();
}
export function drawTree(ctx, x, y, s, blossom) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(20,12,30,0.4)';
  ctx.beginPath(); ctx.ellipse(0, 3, 30, 8, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#3E2A20'; ctx.lineWidth = 7.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-5, -30, -15, -47); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.quadraticCurveTo(10, -33, 22, -45); ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-6, -28); ctx.quadraticCurveTo(-22, -38, -30, -52); ctx.stroke();
  for (const [dx, dy, rr2] of [[-22,-62,26],[5,-77,32],[29,-60,23],[-2,-52,24],[18,-82,18]]) {
    const g = ctx.createRadialGradient(dx - 7, dy - 9, 4, dx, dy, rr2);
    g.addColorStop(0, shade(blossom, 40)); g.addColorStop(0.6, blossom); g.addColorStop(1, shade(blossom, -30));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(dx, dy, rr2, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(24,14,40,0.5)'; ctx.lineWidth = 2.2; ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (const [dx, dy] of [[-17,-69],[10,-84],[27,-55],[-5,-57],[20,-72]]) { ctx.beginPath(); ctx.arc(dx, dy, 3, 0, 7); ctx.fill(); }
  // hanging chime bells
  ctx.strokeStyle = P.bronze; ctx.lineWidth = 1.8;
  for (const dx of [-26, 2, 30]) {
    ctx.beginPath(); ctx.moveTo(dx, -44); ctx.lineTo(dx, -32); ctx.stroke();
    ctx.fillStyle = P.resonance; ctx.beginPath(); ctx.arc(dx, -28, 4.2, 0, 7); ctx.fill();
  }
  ctx.restore();
}
function drawBell(ctx, st, view, hideLabel) {
  const t = tileAt(st, st.bell.x, st.bell.y);
  const [bx0, cy] = tileToScreen(t.x, t.y, t.h);
  const cx = bx0 + 22;
  const swing = view.pulseAnim > 0 ? Math.sin(view.pulseAnim * 16) * 0.07 : Math.sin(view.time / 2400) * 0.015;
  // stone plinth + steps
  ctx.fillStyle = P.limestone; ctx.strokeStyle = P.ink; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(cx, cy + 8, 44, 15, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = shade(P.limestone, -26);
  ctx.beginPath(); ctx.ellipse(cx, cy + 4, 36, 12, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(cx, cy + 6);
  // shrine arch — thick bronze, tiled roof
  ctx.strokeStyle = P.bronze; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-38, 2); ctx.lineTo(-38, -92); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(38, 2); ctx.lineTo(38, -92); ctx.stroke();
  ctx.strokeStyle = P.ink; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-42.5, 2); ctx.lineTo(-42.5, -92); ctx.moveTo(42.5, 2); ctx.lineTo(42.5, -92); ctx.stroke();
  ctx.fillStyle = P.rose; ctx.strokeStyle = P.ink; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-56, -88); ctx.quadraticCurveTo(0, -122, 56, -88);
  ctx.lineTo(44, -78); ctx.quadraticCurveTo(0, -102, -44, -78); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(24,14,40,0.45)'; ctx.lineWidth = 1.6;
  for (const dx of [-34, -17, 0, 17, 34]) {
    ctx.beginPath(); ctx.moveTo(dx, -96 + Math.abs(dx) * 0.28); ctx.lineTo(dx * 0.86, -82 + Math.abs(dx) * 0.2); ctx.stroke();
  }
  ctx.fillStyle = P.resonance; ctx.beginPath(); ctx.arc(0, -114, 5.4, 0, 7); ctx.fill(); ctx.stroke();
  // the great bell, swinging from the beam
  ctx.save(); ctx.translate(0, -92); ctx.rotate(swing);
  line2(ctx, 0, 0, 0, 10, P.ink, 4);
  const g = ctx.createLinearGradient(-34, 8, 34, 74);
  g.addColorStop(0, '#FFF0B8'); g.addColorStop(0.42, P.resonance); g.addColorStop(0.78, '#D98E3A'); g.addColorStop(1, P.bronze);
  ctx.fillStyle = g; ctx.strokeStyle = P.ink; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-10, 10);
  ctx.bezierCurveTo(-30, 18, -34, 46, -39, 66);
  ctx.lineTo(39, 66);
  ctx.bezierCurveTo(34, 46, 30, 18, 10, 10);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = P.bronze; ctx.fillRect(-42, 64, 84, 10); ctx.strokeRect(-42, 64, 84, 10);
  ctx.fillStyle = '#7A4A22'; ctx.beginPath(); ctx.arc(0, 82, 8.6, 0, 7); ctx.fill(); ctx.stroke();
  // engraved bloom + bands
  ctx.strokeStyle = 'rgba(122,74,34,0.75)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-33, 34); ctx.quadraticCurveTo(0, 42, 33, 34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-37, 56); ctx.quadraticCurveTo(0, 64, 37, 56); ctx.stroke();
  ctx.fillStyle = 'rgba(185,104,128,0.95)';
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; ctx.beginPath(); ctx.arc(Math.cos(a) * 9.5, 46 + Math.sin(a) * 7, 6, 0, 7); ctx.fill(); }
  ctx.fillStyle = P.sunlight; ctx.beginPath(); ctx.arc(0, 46, 4, 0, 7); ctx.fill();
  ctx.restore();
  ctx.restore();
  // bell plate
  if (hideLabel) return;
  const label = 'BELL ' + st.bell.strength + (st.bell.inRounds <= 1 ? ' · RINGS THIS ROUND' : ' · RINGS IN ' + st.bell.inRounds);
  ctx.font = `700 13.5px ${SANS}`;
  const w = ctx.measureText(label).width + 26;
  panel(ctx, cx - w / 2, cy - 134, w, 28, 'rgba(23,15,38,0.92)', P.resonance);
  txt(ctx, label, cx, cy - 115, `700 13.5px ${SANS}`, st.bell.inRounds <= 1 ? P.resonance : P.ivory, 'center');
}
function routePoints(st, sim) {
  return sim.route.map(p => {
    const t = tileAt(st, p.x, p.y);
    return tileToScreen(p.x, p.y, t ? t.h : 0);
  });
}
function drawRoute(ctx, st, sim, color, width, dashed, view, orbs) {
  if (!sim || sim.route.length < 2) return;
  const pts = routePoints(st, sim);
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = color; ctx.globalAlpha = 0.34; ctx.lineWidth = width + 9;
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  ctx.globalAlpha = 1; ctx.lineWidth = width;
  if (dashed) { ctx.setLineDash([11, 9]); ctx.lineDashOffset = -(view.time / 40) % 20; }
  ctx.shadowColor = color; ctx.shadowBlur = 13;
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  ctx.shadowBlur = 0; ctx.setLineDash([]);
  if (!dashed) {
    ctx.strokeStyle = '#FFF6D8'; ctx.lineWidth = 2.4;
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  }
  ctx.restore();
  // arrowheads showing pulse direction
  ctx.fillStyle = color;
  for (let i = 1; i < pts.length; i += 2) {
    const [x1, y1] = pts[i - 1], [x2, y2] = pts[i];
    const a = Math.atan2(y2 - y1, x2 - x1);
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    ctx.save(); ctx.translate(mx, my); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, -6.4); ctx.lineTo(-6, 6.4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = P.ink; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  }
  if (orbs) {
    // pulse orbs travelling the channel (payoff moment)
    const total = pts.length - 1;
    for (let k = 0; k < 7; k++) {
      const f = ((view.time / 620 + k / 7) % 1) * total;
      const i = Math.min(total - 1, Math.floor(f)), fr = f - i;
      const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * fr;
      const y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * fr;
      const og = ctx.createRadialGradient(x, y, 1, x, y, 17);
      og.addColorStop(0, 'rgba(255,246,216,1)'); og.addColorStop(0.4, 'rgba(255,209,102,0.9)');
      og.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = og; ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.fill();
      ctx.fillStyle = '#FFF6D8'; ctx.beginPath(); ctx.arc(x, y, 4.6, 0, 7); ctx.fill();
    }
  }
}
// v4 label layout: plates and hit badges are laid out together with a
// small deterministic repulsion pass, so no two labels ever overlap —
// crowded units get their plate shifted sideways/up with a leader line
// back to the head instead of a stack of unreadable nameplates.
function resolveRects(items, fixed, bounds) {
  const rects = items.map(it => ({ ...it }));
  const overlap = (a, b, pad) => {
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + pad;
    const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + pad;
    return ox > 0 && oy > 0 ? [ox, oy] : null;
  };
  for (let iter = 0; iter < 90; iter++) {
    let moved = false;
    const push = (a, b, aShare) => {
      const ov = overlap(a, b, 5);
      if (!ov) return;
      const [ox, oy] = ov;
      const acx = a.x + a.w / 2, bcx = b.x + b.w / 2;
      const acy = a.y + a.h / 2, bcy = b.y + b.h / 2;
      if (Math.abs(acy - bcy) < 9 && Math.abs(acx - bcx) > 34) {
        // same row, side by side: spread horizontally, stagger a touch
        const dir = acx <= bcx ? -1 : 1;
        a.x += dir * ox * aShare; b.x -= dir * ox * (1 - aShare);
        if (dir < 0) { a.y -= 3; b.y += 1.5; } else { a.y += 1.5; b.y -= 3; }
      } else if (ox < oy) {
        const dir = acx <= bcx ? -1 : 1;
        a.x += dir * ox * aShare; b.x -= dir * ox * (1 - aShare);
      } else {
        const dir = acy <= bcy ? -1 : 1;
        a.y += dir * oy * aShare; b.y -= dir * oy * (1 - aShare);
      }
      moved = true;
    };
    for (let i = 0; i < rects.length; i++)
      for (let j = i + 1; j < rects.length; j++) push(rects[i], rects[j], 0.5);
    for (const r of rects) for (const f of fixed) push(r, f, 1);
    for (const r of rects) {
      const b = bounds(r);
      r.x = Math.max(b.x0, Math.min(b.x1 - r.w, r.x));
      r.y = Math.max(b.y0, Math.min(b.y1 - r.h, r.y));
    }
    if (!moved) break;
  }
  return rects;
}
function layoutPlates(ctx, st, view) {
  const units = st.units.filter(u => u.hp > 0);
  ctx.font = `700 13px ${SANS}`;
  const items = units.map(u => {
    const t = tileAt(st, u.x, u.y);
    const [cx, cy] = tileToScreen(u.x, u.y, t.h);
    const w = Math.max(78, ctx.measureText(plateName(u.name)).width + 46);
    return { u, cx, cy, x: cx - w / 2, y: cy - 172, w, h: 31 };
  });
  const fixed = [];
  // the bell's own plate is an obstacle
  const bt = tileAt(st, st.bell.x, st.bell.y);
  const [bbx, bby] = tileToScreen(bt.x, bt.y, bt.h);
  fixed.push({ x: bbx + 22 - 105, y: bby - 136, w: 210, h: 32 });
  // other units' heads: a plate may cover its own hat, never a neighbour's face
  for (const it of items)
    fixed.push({ x: it.cx - 17, y: it.cy - 114, w: 34, h: 40, owner: it.u });
  const plates = new Map();
  const solved = resolveRects(items, fixed, r => ({
    x0: 6, x1: 826, y0: 116, y1: r.cy - 96,
  }));
  for (const r of solved) plates.set(r.u, r);
  return plates;
}
function collectBadges(st, sim, proposed, out) {
  if (!sim) return;
  for (const hit of sim.hits) {
    const u = hit.unit, t = tileAt(st, u.x, u.y);
    const [cx, cy] = tileToScreen(u.x, u.y, t.h);
    const label = hit.guardHit ? 'SPARED' : hit.dmg < 0 ? '+3' : hit.dmg === 0 ? '−0' : '−' + hit.dmg;
    const w = label.length > 3 ? 80 : 54;
    out.push({ hit, u, cx, cy, label, proposed,
      x: cx + 62 - w / 2, y: (proposed ? cy - 96 : cy - 72), w, h: 32 });
  }
}
function drawBadges(ctx, st, badges, plates) {
  if (!badges.length) return;
  const heads = st.units.filter(u => u.hp > 0).map(u => {
    const t = tileAt(st, u.x, u.y);
    const [hx, hy] = tileToScreen(u.x, u.y, t.h);
    return { x: hx - 19, y: hy - 118, w: 38, h: 46 };
  });
  const fixed = [...(plates ? [...plates.values()] : []), ...heads];
  const solved = resolveRects(badges, fixed, () => ({ x0: 6, x1: 826, y0: 116, y1: 560 }));
  for (const b of solved) {
    const { hit, u } = b;
    ctx.fillStyle = b.proposed ? 'rgba(14,58,54,0.96)' :
      hit.dmg < 0 ? P.heal : u.side === 'ally' ? P.intent : P.resonance;
    rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    ctx.strokeStyle = b.proposed ? P.select : P.ink; ctx.lineWidth = 2.4; ctx.stroke();
    txt(ctx, b.label, b.x + b.w / 2, b.y + 24, `700 19px ${SANS}`,
      b.proposed ? P.select : P.ink, 'center');
    line2(ctx, b.x + 8, b.y + b.h, b.cx + 15, b.cy - 34, b.proposed ? P.select : 'rgba(20,12,34,0.75)', 2);
  }
}
function shortName(n) { return n.replace('The ', '').toUpperCase(); }
function plateName(n) {
  if (n === 'Stonewarden') return 'WARDEN';
  const parts = n.replace('The ', '').split(' ');
  return parts[parts.length - 1].toUpperCase();
}
function tinyName(n) {
  return n.replace('Moss Brute', 'Brute').replace('Orchid Singer', 'Singer')
    .replace('Stonewarden', 'Warden').replace('Windrunner', 'Runner')
    .replace('Rust Husk', 'Husk').replace('Bellkeeper', 'Keeper');
}
function tinyHits(sim) { return tinyName(shortHits(sim)); }
function drawUnit(ctx, st, u, view, plate) {
  const t = tileAt(st, u.x, u.y);
  const [cx, cy] = tileToScreen(u.x, u.y, t.h);
  const s = u.boss ? 1.54 : u.name === 'Moss Brute' ? 1.44 : u.name === 'Rust Husk' ? 1.34 : 1.27;
  // contact shadow + side ring
  ctx.fillStyle = 'rgba(16,8,26,0.5)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 5, 29 * s, 10.5 * s, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = u.side === 'ally' ? P.select : P.intent; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(cx, cy + 4, 30 * s, 11 * s, 0, 0, 7); ctx.stroke();
  if (view.sel === u) {
    ctx.strokeStyle = P.resonance; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(cx, cy + 4, 37 * s, 13.5 * s, 0, 0, 7); ctx.stroke();
  }
  const [color, hat, weapon, bulk, look] = unitLook(u);
  const bob = view.settings && view.settings.reduced ? 0 : Math.sin(view.time / 620 + u.id * 1.7) * 1.6;
  drawFigure(ctx, cx, cy + 3 + bob, s, color, hat, weapon, u.side === 'enemy', { bulk, look });
  // name plate + HP bar, positioned by the layout pass (never overlaps)
  const name = plateName(u.name);
  const px = plate ? plate.x + plate.w / 2 : cx;
  const pw = plate ? plate.w : 96;
  const ptop = plate ? plate.y : cy - 172;
  const shifted = Math.abs(px - cx) > 22 || ptop < cy - 190;
  if (shifted) {
    // leader line from the plate back to this unit's head
    const lx = Math.max(plate.x + 10, Math.min(plate.x + pw - 10, cx));
    ctx.strokeStyle = u.side === 'ally' ? 'rgba(117,236,212,0.85)' : 'rgba(255,119,107,0.9)';
    ctx.lineWidth = 1.9; ctx.setLineDash([4, 3.4]);
    ctx.beginPath(); ctx.moveTo(lx, ptop + 31); ctx.lineTo(cx, cy - 108); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = u.side === 'ally' ? P.select : P.intent;
    ctx.beginPath(); ctx.arc(cx, cy - 108, 3.2, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(20,12,34,0.92)';
  rr(ctx, px - pw / 2, ptop, pw, 22, 5); ctx.fill();
  ctx.strokeStyle = u.side === 'ally' ? 'rgba(117,236,212,0.75)' : 'rgba(255,119,107,0.9)';
  ctx.lineWidth = 1.5; ctx.stroke();
  txt(ctx, name, px - 11, ptop + 16, `700 13px ${SANS}`, u.side === 'ally' ? P.ivory : '#FFC9C2', 'center');
  txt(ctx, '' + u.hp, px + pw / 2 - 15, ptop + 16, `700 13px ${SANS}`, u.side === 'ally' ? P.heal : P.intent, 'center');
  ctx.fillStyle = 'rgba(20,12,34,0.92)'; ctx.fillRect(px - pw / 2, ptop + 23, pw, 8.5);
  ctx.fillStyle = u.side === 'ally' ? P.heal : P.intent;
  ctx.fillRect(px - pw / 2 + 1, ptop + 24, (pw - 2) * Math.max(0, u.hp / u.maxHp), 6.5);
  ctx.strokeStyle = 'rgba(255,241,204,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(px - pw / 2, ptop + 23, pw, 8.5);
  if (u.shield > 0) { ctx.fillStyle = P.select; ctx.fillRect(px - pw / 2 + 1, ptop + 20.5, Math.min(pw - 2, u.shield * 6), 3.2); }
  if (view.sel === u && !u.acted) {
    ctx.fillStyle = P.resonance;
    ctx.beginPath(); ctx.moveTo(px, ptop - 3); ctx.lineTo(px - 9, ptop - 17); ctx.lineTo(px + 9, ptop - 17); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = P.ink; ctx.lineWidth = 1.6; ctx.stroke();
  }
  const tags = [];
  if (u.root > 0) tags.push('ROOTED');
  if (u.mark > 0) tags.push('MARKED +2');
  if (u.burn > 0) tags.push('BURNING');
  if (u.guardBy) tags.push('GUARDED');
  if (u.armor > 0) tags.push('ARMOUR ' + u.armor);
  if (tags.length) {
    const label = tags.join(' · ');
    ctx.font = `700 11.5px ${SANS}`;
    const tw = ctx.measureText(label).width + 16;
    ctx.fillStyle = 'rgba(20,12,34,0.88)';
    rr(ctx, cx - tw / 2, cy + 17, tw, 19, 4); ctx.fill();
    txt(ctx, label, cx, cy + 31, `700 11.5px ${SANS}`, P.unstable, 'center');
  }
  if (u.side === 'ally' && u.acted)
    txt(ctx, 'DONE', px, ptop - 8, `700 12.5px ${SANS}`, P.select, 'center');
}

// ---------- battle screen ----------
function simTotals(sim) {
  const enemy = sim.hits.filter(h => h.unit.side === 'enemy').reduce((n, h) => n + Math.max(0, h.dmg), 0);
  const ally = sim.hits.filter(h => h.unit.side === 'ally').reduce((n, h) => n + Math.max(0, h.dmg), 0);
  const kills = sim.hits.filter(h => h.unit.side === 'enemy' && h.dmg >= h.unit.hp).length;
  return { enemy, ally, kills };
}
function hitsSummary(sim) {
  return sim.hits.map(h => h.guardHit
    ? h.unit.name + ' spared, ' + h.guardHit.unit.name + ' −' + h.guardHit.dmg
    : h.dmg === 0 ? h.unit.name + ' grounded −0'
    : h.unit.name + ' −' + h.dmg).join(' · ') || 'route empty';
}
// Compact consequence line: identical hits grouped, e.g.
// "Windrunner −0 · Rust Husk −5 ×2" — one big line, no paragraph.
function shortHits(sim) {
  const groups = new Map();
  for (const h of sim.hits) {
    const key = h.guardHit ? h.guardHit.unit.name + '|' + h.guardHit.dmg
      : h.unit.name + '|' + h.dmg;
    const label = h.guardHit ? h.unit.name + ' spared, ' + h.guardHit.unit.name + ' −' + h.guardHit.dmg
      : h.dmg < 0 ? h.unit.name + ' +3'
      : h.unit.name + ' −' + h.dmg;
    const g = groups.get(key) || { label, n: 0 };
    g.n++; groups.set(key, g);
  }
  return [...groups.values()].map(g => g.label + (g.n > 1 ? ' ×' + g.n : '')).join(' · ') || 'route empty';
}
function fitFont(ctx, s, maxW, px, weight = 700) {
  let size = px;
  ctx.font = `${weight} ${size}px ${SANS}`;
  while (ctx.measureText(s).width > maxW && size > 9) {
    size -= 0.5; ctx.font = `${weight} ${size}px ${SANS}`;
  }
  return ctx.font;
}
export function drawBattle(ctx, view) {
  const st = view.st, t = view.time;
  sky(ctx, st.region, t);
  const sim = simulatePulse(st);
  const hoverSim = view.hoverSim;
  const tiles = [...st.tiles].sort((a, b) => (a.x + a.y) - (b.x + b.y));
  const reach = view.sel && view.sel.side === 'ally' && view.ability == null && !view.payoff
    ? reachable(st, view.sel) : null;
  // the garden's shadow on the cloud sea below
  for (const [rx, ry, a] of [[392, 78, 0.30], [340, 62, 0.30], [282, 48, 0.32]]) {
    ctx.fillStyle = `rgba(16,8,26,${a})`;
    ctx.beginPath(); ctx.ellipse(420, 512, rx, ry, 0, 0, 7); ctx.fill();
  }
  for (const tile of tiles) {
    drawTile(ctx, st, tile, view);
    const [cx, cy] = tileToScreen(tile.x, tile.y, tile.h);
    if (reach && reach.has(tile.x + ',' + tile.y)) {
      ctx.fillStyle = tile.junction ? 'rgba(117,236,212,0.55)' : 'rgba(117,236,212,0.16)';
      ctx.beginPath(); ctx.moveTo(cx, cy - TH / 2 + 3); ctx.lineTo(cx + TW / 2 - 6, cy);
      ctx.lineTo(cx, cy + TH / 2 - 3); ctx.lineTo(cx - TW / 2 + 6, cy); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = P.select; ctx.lineWidth = tile.junction ? 2.6 : 1.5; ctx.stroke();
      if (tile.junction) txt(ctx, 'STAND HERE', cx, cy - 32, `700 13px ${SANS}`, P.select, 'center');
    }
    if (view.ability != null && view.sel && view.sel.cls && !view.payoff) {
      const ab = view.sel.cls.abilities[view.ability];
      const d = Math.abs(tile.x - view.sel.x) + Math.abs(tile.y - view.sel.y);
      if (d <= abilityRange(st, view.sel, ab) && d > 0) {
        ctx.strokeStyle = 'rgba(255,119,107,0.8)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx, cy - TH / 2 + 4); ctx.lineTo(cx + TW / 2 - 8, cy);
        ctx.lineTo(cx, cy + TH / 2 - 4); ctx.lineTo(cx - TW / 2 + 8, cy); ctx.closePath(); ctx.stroke();
      }
    }
    if (view.danger && tile.chan) {
      ctx.fillStyle = 'rgba(255,119,107,0.20)';
      ctx.beginPath(); ctx.moveTo(cx, cy - TH / 2 + 3); ctx.lineTo(cx + TW / 2 - 6, cy);
      ctx.lineTo(cx, cy + TH / 2 - 3); ctx.lineTo(cx - TW / 2 + 6, cy); ctx.closePath(); ctx.fill();
    }
  }
  // routes: current gold, proposed teal dashed; payoff route with orbs
  const payoffRoute = view.payoff && st.lastPulse ? { route: st.lastPulse.route, hits: [] } : null;
  drawRoute(ctx, st, payoffRoute || sim, payoffRoute ? '#FFF3C4' : P.resonance,
    payoffRoute ? 8 : 6, false, view, !!payoffRoute || view.pulseAnim > 0);
  if (hoverSim && !view.payoff) drawRoute(ctx, st, hoverSim, P.select, 5, true, view, false);
  drawBell(ctx, st, view);
  if (!view.payoff) drawSeizePath(ctx, st);
  const plates = layoutPlates(ctx, st, view);
  const units = st.units.filter(u => u.hp > 0).sort((a, b) => (a.x + a.y) - (b.x + b.y));
  for (const u of units) drawUnit(ctx, st, u, view, plates.get(u));
  if (!view.payoff) {
    const badges = [];
    collectBadges(st, sim, false, badges);
    if (hoverSim) collectBadges(st, hoverSim, true, badges);
    drawBadges(ctx, st, badges, plates);
  }
  drawBalloon(ctx, view, sim, hoverSim);
  if (!view.payoff) drawSeizeLabel(ctx, st, plates);
  if (view.floaters) for (const f of view.floaters) {
    const fs = f.text.length > 8 ? 23 : 27;
    ctx.font = `700 ${fs}px ${SANS}`;
    const w = ctx.measureText(f.text).width + 30;
    if (f.tx != null) {
      ctx.strokeStyle = f.color; ctx.lineWidth = 2.2; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(f.x, f.y + 12); ctx.lineTo(f.tx, f.ty); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = f.color; ctx.beginPath(); ctx.arc(f.tx, f.ty, 3.6, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(20,12,34,0.94)'; rr(ctx, f.x - w / 2, f.y - 30, w, 42, 9); ctx.fill();
    ctx.strokeStyle = f.color; ctx.lineWidth = 2.4; ctx.stroke();
    txt(ctx, f.text, f.x, f.y, `700 ${fs}px ${SANS}`, f.color, 'center');
  }
  drawMeter(ctx, view, sim);
  drawHeader(ctx, view);
  drawSidePanel(ctx, view, sim);
  drawBannerAndTray(ctx, view, sim, hoverSim);
  if (view.bigWord) {
    ctx.save();
    ctx.font = `700 86px ${SANS}`; ctx.textAlign = 'center';
    ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(20,12,34,0.94)'; ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(255,209,102,0.55)'; ctx.shadowBlur = 22;
    ctx.strokeText(view.bigWord, 548, 562);
    ctx.shadowBlur = 0;
    const wg = ctx.createLinearGradient(0, 486, 0, 562);
    wg.addColorStop(0, '#FFF6D8'); wg.addColorStop(1, P.resonance);
    ctx.fillStyle = wg; ctx.fillText(view.bigWord, 548, 562);
    ctx.restore();
  }
  if (st.over) drawOverBanner(ctx, view);
}
// The seizer's real walk to the junction, drawn as a dashed red path
// along the tiles it will cross, arrowhead on the junction itself.
function seizeUnit(st) {
  return st.units.find(u => u.side === 'enemy' && u.hp > 0 &&
    u.intent && u.intent.action === 'Seizes the junction') || null;
}
function drawSeizePath(ctx, st) {
  const e = seizeUnit(st); if (!e) return;
  const path = seizePath(st, e); if (!path || path.length < 2) return;
  const pts = path.map(([x, y]) => {
    const [cx, cy] = tileToScreen(x, y, tileAt(st, x, y).h);
    return [cx, cy - 4];
  });
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const [col, lw] of [['rgba(20,12,34,0.75)', 7.5], [P.intent, 4]]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.setLineDash([9, 6]);
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const [ax, ay] = pts[pts.length - 1], [bx, by] = pts[pts.length - 2];
  const ang = Math.atan2(ay - by, ax - bx);
  ctx.fillStyle = P.intent;
  ctx.beginPath();
  ctx.moveTo(ax + Math.cos(ang) * 16, ay + Math.sin(ang) * 16);
  ctx.lineTo(ax + Math.cos(ang + 2.5) * 15, ay + Math.sin(ang + 2.5) * 15);
  ctx.lineTo(ax + Math.cos(ang - 2.5) * 15, ay + Math.sin(ang - 2.5) * 15);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = P.intent; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(ax, ay + 4, 34, 13, 0, 0, 7); ctx.stroke();
}
function drawSeizeLabel(ctx, st, plates) {
  const e = seizeUnit(st); if (!e) return;
  const t = tileAt(st, e.x, e.y);
  const [cx, cy] = tileToScreen(e.x, e.y, t.h);
  const label = '\u2190 SEIZES THE JUNCTION';
  ctx.font = `700 14px ${SANS}`;
  const w = ctx.measureText(label).width + 30, h = 32;
  const item = { x: cx + 58, y: 118, w, h, cx, cy };
  const fixed = [...(plates ? [...plates.values()] : [])];
  for (const u of st.units.filter(k => k.hp > 0)) {
    const [hx, hy] = tileToScreen(u.x, u.y, tileAt(st, u.x, u.y).h);
    fixed.push({ x: hx - 19, y: hy - 118, w: 38, h: 46 });
  }
  const [r] = resolveRects([item], fixed, () => ({ x0: 6, x1: 826, y0: 114, y1: 320 }));
  // leader line from the pill to the seizer's own nameplate, so it is
  // unambiguous WHICH husk will walk (fallback: its head)
  const plate = plates && plates.get(e);
  const tx = plate ? plate.x + plate.w : cx, ty = plate ? plate.y + 15 : cy - 112;
  ctx.strokeStyle = P.intent; ctx.lineWidth = 2.4; ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.moveTo(r.x, r.y + r.h / 2); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = P.intent; ctx.beginPath(); ctx.arc(tx, ty, 4, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(94,18,32,0.96)';
  rr(ctx, r.x, r.y, r.w, r.h, 9); ctx.fill();
  ctx.strokeStyle = P.intent; ctx.lineWidth = 2.6; ctx.stroke();
  txt(ctx, label, r.x + r.w / 2, r.y + 22, `700 14px ${SANS}`, P.ivory, 'center');
}
function drawBalloon(ctx, view, sim, hoverSim) {
  const st = view.st;
  if (view.payoff) return;
  let lines = null, col = P.intent, tx = 0, ty = 0;
  if (hoverSim) {
    const foeHits = hoverSim.hits.filter(h => h.unit.side === 'enemy' && h.dmg > 0);
    const allyHits = hoverSim.hits.filter(h => h.unit.side === 'ally' && h.dmg > 0);
    if (foeHits.length) {
      const dmg = foeHits[0].dmg;
      const same = foeHits.every(h => h.dmg === dmg);
      lines = [
        same && foeHits.length > 1 ? '−' + dmg + ' ×' + foeHits.length + ' ' + shortName(foeHits[0].unit.name) + 'S'
          : '−' + dmg + ' ' + shortName(foeHits[0].unit.name),
        allyHits.length ? 'but ' + shortName(allyHits[0].unit.name) + ' −' + allyHits[0].dmg : 'Singer spared',
      ];
      col = P.select;
      const singer = st.units.find(u => u.cls && u.cls.id === 'orchid' && u.hp > 0);
      const focus = allyHits.length ? allyHits[0].unit : (singer || foeHits[0].unit);
      const ft = tileAt(st, focus.x, focus.y);
      [tx, ty] = tileToScreen(focus.x, focus.y, ft.h);
      ty -= 58;
    }
  } else if (sim.hits.length) {
    const first = sim.hits.find(h => h.dmg > 0);
    if (first) {
      const rest = sim.hits.filter(h => h !== first && h.dmg > 0);
      lines = ['−' + first.dmg + ' ' + shortName(first.unit.name),
        rest.length ? 'then ' + shortName(rest[0].unit.name) + ' −' + rest[0].dmg : 'route ends'];
      const t = tileAt(st, first.unit.x, first.unit.y);
      [tx, ty] = tileToScreen(first.unit.x, first.unit.y, t.h);
      ty -= 58;
      col = first.unit.side === 'ally' ? P.intent : P.resonance;
    }
  }
  if (!lines) return;
  ctx.font = `700 23px ${SANS}`;
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 40;
  const h = 74;
  // park it in the empty sky: bottom-right when the subject is on the
  // right half of the board, top-left otherwise — never over the arena
  let bx, by;
  if (tx > 430) { bx = Math.min(826 - w, 826 - w); by = 446; }
  else { bx = 18; by = 122; }
  // leader line from the balloon to its subject
  const lx = Math.max(bx + 18, Math.min(bx + w - 18, tx));
  const ly = ty < by ? by : by + h;
  ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(tx, ty, 4, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(94,18,32,0.95)';
  if (col === P.select) ctx.fillStyle = 'rgba(12,52,48,0.96)';
  if (col === P.resonance) ctx.fillStyle = 'rgba(84,52,10,0.96)';
  rr(ctx, bx, by, w, h, 11); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.stroke();
  txt(ctx, lines[0], bx + w / 2, by + 33, `700 23px ${SANS}`, P.ivory, 'center');
  txt(ctx, lines[1], bx + w / 2, by + 60, `700 17px ${SANS}`, col === P.select ? P.select : '#FFC9C2', 'center');
}
function drawMeter(ctx, view, sim) {
  const st = view.st;
  const ally = (view.sel && view.sel.side === 'ally') ? view.sel : st.units.find(u => u.side === 'ally' && u.hp > 0);
  const main = simulatePulse(st, { junctionUnit: 'none' });
  const branch = simulatePulse(st, { junctionUnit: ally ? ally.id : 'x' });
  const mt = simTotals(main), bt = simTotals(branch);
  const x = 10, y = 414, w = 256, h = 148;
  panel(ctx, x, y, w, h, 'rgba(20,12,34,0.94)', 'rgba(255,209,102,0.85)');
  txt(ctx, 'RESONANCE BALANCE', x + 14, y + 24, `700 13px ${SANS}`, P.resonance);
  txt(ctx, 'MAIN', x + 16, y + 46, `700 13.5px ${SANS}`, MUTED);
  txt(ctx, mt.enemy + '→' + mt.ally, x + 16, y + 80, `700 33px ${SANS}`, mt.ally > mt.enemy ? P.intent : P.heal);
  txt(ctx, 'BRANCH', x + w - 16, y + 46, `700 13.5px ${SANS}`, MUTED, 'right');
  txt(ctx, bt.enemy + '→' + bt.ally, x + w - 16, y + 80, `700 33px ${SANS}`, bt.ally > bt.enemy ? P.intent : P.heal, 'right');
  // balance beam tilts toward the better route
  const tilt = Math.max(-0.16, Math.min(0.16, ((bt.enemy - bt.ally) - (mt.enemy - mt.ally)) * 0.016));
  const cx = x + w / 2, cy = y + 86;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt);
  line2(ctx, -62, 0, 62, 0, P.resonance, 3.4);
  for (const sgn of [-1, 1]) {
    line2(ctx, sgn * 62, 0, sgn * 50, 16, P.resonance, 1.8);
    line2(ctx, sgn * 62, 0, sgn * 74, 16, P.resonance, 1.8);
    ctx.strokeStyle = P.resonance; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(sgn * 62, 13, 13, 0.15, Math.PI - 0.15); ctx.stroke();
    ctx.fillStyle = P.resonance; ctx.beginPath(); ctx.arc(sgn * 62, 4, 4, 0, 7); ctx.fill();
  }
  ctx.restore();
  line2(ctx, cx, cy, cx, cy + 24, P.bronze, 4);
  ctx.fillStyle = P.bronze;
  ctx.beginPath(); ctx.moveTo(cx - 13, cy + 27); ctx.lineTo(cx + 13, cy + 27); ctx.lineTo(cx, cy + 16); ctx.closePath(); ctx.fill();
  const j = st.tiles.find(k => k.junction);
  const occ = j && unitAt(st, j.x, j.y);
  const routeName = occ ? 'BRANCH' : 'MAIN';
  const when = st.bell.inRounds <= 1 ? 'BELL RINGS → ' + routeName : 'BELL IN ' + st.bell.inRounds + ' → ' + routeName;
  wrap(ctx, when + ': ' + tinyHits(sim).replace('Runner −0 · ', ''),
    x + 14, y + 128, w - 28, 17, `700 13.5px ${SANS}`, P.sunlight, 2);
}
function drawHeader(ctx, view) {
  const st = view.st;
  panel(ctx, 8, 8, 338, 66);
  txt(ctx, REGIONS[st.region].name.toUpperCase() + ' · BATTLE ' + (st.encIdx + 1) + ' OF 24', 20, 30, `700 13px ${SANS}`, P.apricot);
  wrap(ctx, 'OBJECTIVE: ' + st.objective, 20, 53, 318, 17, `700 14px ${SANS}`, P.ivory, 2);
  panel(ctx, 354, 8, 478, 66);
  txt(ctx, 'ROUND ' + st.round + '/' + st.roundLimit, 368, 52, `700 25px ${SANS}`, P.sunlight);
  const order = [...st.units.filter(u => u.hp > 0)]
    .sort((a, b) => (a.side === b.side ? a.id - b.id : a.side === 'ally' ? -1 : 1));
  let ix = 512;
  for (const u of order.slice(0, 9)) {
    const [color, hat, weapon, bulk, look] = unitLook(u);
    ctx.fillStyle = 'rgba(255,241,204,0.08)';
    ctx.beginPath(); ctx.arc(ix + 17, 39, 17, 0, 7); ctx.fill();
    ctx.strokeStyle = view.sel === u ? P.resonance : u.side === 'ally' ? P.select : P.intent;
    ctx.lineWidth = view.sel === u ? 3.4 : 2; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.arc(ix + 17, 39, 16, 0, 7); ctx.clip();
    if (u.acted) ctx.globalAlpha = 0.45;
    drawFigure(ctx, ix + 17, 66, 0.5, color, hat, weapon, u.side === 'enemy', { bulk, look });
    ctx.restore();
    ix += 38;
  }
  // thesis strip: the twist in one short, huge line above the arena
  ctx.fillStyle = P.resonance; rr(ctx, 8, 80, 824, 30, 6); ctx.fill();
  const thesis = 'EVERY STEP CHANGES WHERE THE BELLS STRIKE — STAND ON A JUNCTION, THE PULSE TURNS';
  txt(ctx, thesis, 420, 101, fitFont(ctx, thesis, 806, 15.5), P.ink, 'center');
}
function drawSidePanel(ctx, view, sim) {
  const st = view.st, x = 840, w = 432;
  const sel = view.sel;
  panel(ctx, x, 8, w, 84);
  if (sel) {
    const [color, hat, weapon, bulk, look] = unitLook(sel);
    ctx.fillStyle = 'rgba(255,241,204,0.10)';
    ctx.beginPath(); ctx.arc(x + 42, 48, 33, 0, 7); ctx.fill();
    ctx.strokeStyle = sel.side === 'ally' ? P.select : P.intent; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.arc(x + 42, 48, 32, 0, 7); ctx.clip();
    drawFigure(ctx, x + 42, 94, 0.92, color, hat, weapon, sel.side === 'enemy', { bulk, look });
    ctx.restore();
    txt(ctx, sel.name.toUpperCase(), x + 88, 34, `700 24px ${SANS}`, P.ivory);
    const sub = sel.cls
      ? sel.cls.passive[0].toUpperCase() + ' · ' + (sel.acted ? 'ACTED' : 'READY')
      : (sel.boss ? 'BOSS' : 'FOE');
    txt(ctx, sub, x + 88, 54, `700 13px ${SANS}`, P.apricot);
    const range = sel.cls ? Math.max(...sel.cls.abilities.map(a => a.range)) : sel.range;
    const stats = [
      ['HP', sel.hp + '/' + sel.maxHp, P.ivory],
      ['MOVE', (sel.move - sel.moved) + '/' + sel.move, P.ivory],
      ['RANGE', '' + range, P.ivory],
      ['RESONANCE', st.resonance + ' ◆', P.resonance],
    ];
    stats.forEach(([k, v, col], i) => {
      const sx = x + 88 + i * 84;
      txt(ctx, k, sx, 70, `700 11px ${SANS}`, MUTED);
      txt(ctx, v, sx, 90, `700 21px ${SANS}`, col);
    });
  }
  let y = 100;
  if (view.payoff) y = drawPayoffPanel(ctx, view, x, y, w);
  else y = drawForecastPanel(ctx, view, sim, x, y, w);
  const dilemma = st.encIdx === 0 && st.round === 1 && !st.over && !view.payoff;
  if (dilemma) {
    y += 8;
    panel(ctx, x, y, w, 148, PANEL, 'rgba(117,236,212,0.55)');
    txt(ctx, 'THE OPENING DILEMMA — CHOOSE', x + 16, y + 24, `700 15px ${SANS}`, P.select);
    let ry = y + 32;
    for (const opt of openingOptions(st)) {
      const active = (opt.key === 'B' && !!view.hoverSim) || (opt.key === 'A' && !view.hoverSim);
      ctx.fillStyle = active ? 'rgba(117,236,212,0.20)' : 'rgba(117,236,212,0.06)';
      rr(ctx, x + 10, ry, w - 20, 32, 7); ctx.fill();
      ctx.strokeStyle = active ? P.select : 'rgba(117,236,212,0.4)'; ctx.lineWidth = active ? 2.4 : 1.2; ctx.stroke();
      txt(ctx, opt.key, x + 24, ry + 24, `700 24px ${SANS}`, P.select);
      txt(ctx, opt.label, x + 58, ry + 15, `700 15.5px ${SANS}`, P.ivory);
      const short = tinyHits(opt.sim);
      txt(ctx, short, x + 58, ry + 29, fitFont(ctx, short, w - 78, 14.5), '#E4D8F2');
      ry += 35;
    }
    y += 148;
  } else if (!view.payoff) {
    y += 6;
    const boss = st.units.find(u => u.boss && u.hp > 0);
    panel(ctx, x, y, w, 66, PANEL2, boss ? P.intent : 'rgba(255,209,102,0.7)');
    if (boss) {
      txt(ctx, 'BOSS · ' + boss.name.toUpperCase() + ' · HP ' + boss.hp + '/' + boss.maxHp, x + 14, y + 24, `700 14px ${SANS}`, '#FFC9C2');
      wrap(ctx, BOSSES[st.region].mechanic, x + 14, y + 46, w - 28, 17, F.small, P.ivory, 1);
    } else {
      txt(ctx, 'COMBOS CHAINED ' + st.combosUsed.size + '/36', x + 14, y + 24, `700 14px ${SANS}`, P.resonance);
      const names = [...st.combosUsed].slice(-4).map(i => COMBOS[i][0]);
      wrap(ctx, names.length ? names.join(' · ') : 'Redirect a pulse · push a foe in · guard the Singer',
        x + 14, y + 46, w - 28, 17, F.small, '#E4D8F2', 1);
    }
    y += 72;
  }
  // enemy intents: few rows, big type, room to breathe (no battle log)
  y += 8;
  const ih = 566 - y;
  panel(ctx, x, y, w, ih, PANEL, 'rgba(255,119,107,0.55)');
  txt(ctx, 'ENEMY INTENTS · NEXT', x + 16, y + 26, `700 14px ${SANS}`, P.intent);
  const foes = st.units.filter(u => u.side === 'enemy' && u.hp > 0).slice(0, 5);
  const step = Math.min(31, (ih - 38) / Math.max(1, foes.length));
  let iy = y + 38;
  for (const e of foes) {
    const it = e.intent || { action: 'Advance', target: '—', dmg: e.dmg };
    let verb = it.action, target = it.target, num = '−' + it.dmg;
    if (it.action.startsWith('Strike ')) { verb = 'Strike'; target = it.action.slice(7); }
    else if (it.action.includes('Delay')) num = '+1 rnd';
    else if (it.action.includes('Flip')) num = 'route ⇄';
    else if (it.action.includes('Ring')) num = 'bell now';
    else if (it.action.includes('Step off')) num = '−0';
    else if (it.action.includes('Push')) num = 'push 1';
    else if (it.action === 'Advance') num = '→';
    txt(ctx, shortName(e.name), x + 16, iy + step - 9, `700 14px ${SANS}`, '#FF9D94');
    if (it.action === 'Seizes the junction') {
      const vt = 'SEIZES THE JUNCTION → ROUTE FLIPS';
      txt(ctx, vt, x + 118, iy + step - 9, fitFont(ctx, vt, w - 176, 14), '#FFC9C2');
      txt(ctx, '⇄', x + w - 16, iy + step - 9, `700 18px ${SANS}`, P.intent, 'right');
      iy += step; continue;
    }
    const vt = verb + ' → ' + tinyName(target);
    txt(ctx, vt, x + 164, iy + step - 9, fitFont(ctx, vt, w - 224, 14.5), P.ivory);
    txt(ctx, num, x + w - 16, iy + step - 9, `700 18px ${SANS}`, P.intent, 'right');
    iy += step;
  }
}
// One big arithmetic line under the giant numbers, computed from the
// same simulatePulse() the bell resolves with: the shown route first,
// then the road not taken. E.g. "BRANCH 5+5=10 · MAIN 5-2 ARMOUR=3
// TO BRUTE" — why the 10 is 10, and what armour does on the main route.
function forecastArithmetic(st, view, proposed) {
  const ally = (view.sel && view.sel.side === 'ally') ? view.sel
    : st.units.find(u => u.side === 'ally' && u.hp > 0);
  const main = simulatePulse(st, { junctionUnit: 'none' });
  const branch = simulatePulse(st, { junctionUnit: ally ? ally.id : 'x' });
  const describe = (label, sim) => {
    const foeHits = sim.hits.filter(h => h.unit.side === 'enemy' && h.dmg > 0);
    const armoured = foeHits.find(h => h.unit.armor > 0 &&
      h.dmg === st.bell.strength - h.unit.armor && !h.note);
    if (armoured) return label + ' ' + st.bell.strength + '\u2212' + armoured.unit.armor +
      ' ARMOUR=' + armoured.dmg + ' TO ' + plateName(armoured.unit.name);
    if (!foeHits.length) return label + ' 0 TO FOES';
    const dmgs = foeHits.map(h => h.dmg);
    return label + ' ' + dmgs.join('+') + (dmgs.length > 1 ? '=' + dmgs.reduce((a, b) => a + b, 0) : ' TO FOES');
  };
  const j = st.tiles.find(t => t.junction);
  const shownBranch = proposed || !!(j && unitAt(st, j.x, j.y));
  return shownBranch
    ? describe('BRANCH', branch) + ' \u00b7 ' + describe('MAIN', main)
    : describe('MAIN', main) + ' \u00b7 ' + describe('BRANCH', branch);
}
function drawForecastPanel(ctx, view, sim, x, y, w) {
  const st = view.st;
  const shown = view.hoverSim || sim;
  const tot = simTotals(shown);
  const h = 190;
  panel(ctx, x, y, w, h, 'rgba(38,26,16,0.95)', P.resonance);
  const head = view.hoverSim
    ? 'FORECAST \u00b7 IF ' + shortName(view.sel.name) + ' HOLDS THE JUNCTION'
    : 'FORECAST \u00b7 BELL ' + st.bell.strength + (st.bell.inRounds <= 1 ? ' RINGS AT ROUND END' : ' RINGS IN ' + st.bell.inRounds);
  txt(ctx, head, x + 18, y + 26, fitFont(ctx, head, w - 36, 15), P.resonance);
  txt(ctx, '' + tot.enemy, x + 18, y + 84, `700 62px ${SANS}`, P.heal);
  txt(ctx, 'DMG TO FOES', x + 18, y + 103, `700 12.5px ${SANS}`, MUTED);
  txt(ctx, '' + tot.ally, x + 164, y + 84, `700 62px ${SANS}`, tot.ally ? P.intent : P.heal);
  txt(ctx, 'DMG TO US', x + 164, y + 103, `700 12.5px ${SANS}`, MUTED);
  if (tot.kills) {
    txt(ctx, '' + tot.kills, x + w - 18, y + 84, `700 62px ${SANS}`, P.sunlight, 'right');
    txt(ctx, tot.kills > 1 ? 'FOES FALL' : 'FOE FALLS', x + w - 18, y + 103, `700 12.5px ${SANS}`, MUTED, 'right');
  } else {
    txt(ctx, '100%', x + w - 18, y + 80, `700 44px ${SANS}`, P.ivory, 'right');
    txt(ctx, 'CERTAIN \u00b7 NO DICE', x + w - 18, y + 103, `700 12.5px ${SANS}`, MUTED, 'right');
  }
  // modifier arithmetic: one line, set large — never small stacked text
  const arith = forecastArithmetic(st, view, !!view.hoverSim);
  txt(ctx, arith, x + 18, y + 128, fitFont(ctx, arith, w - 36, 16.5), P.ivory);
  const combo = view.hoverSim && tot.enemy > 0 && tot.ally === 0
    ? 'COMBO: JUNCTION MERCY + DOUBLE TOLL \u2192 +2 \u25c6'
    : tot.ally > 0
      ? 'COMBO AT RISK: OUR GARDENER IS ON THE ROUTE'
      : 'COMBO: PUSH A FOE INTO THE NOTE \u2192 +1 \u25c6';
  ctx.fillStyle = 'rgba(255,209,102,0.16)'; rr(ctx, x + 14, y + 136, w - 28, 29, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.75)'; ctx.lineWidth = 1.5; ctx.stroke();
  txt(ctx, combo, x + 26, y + 156, fitFont(ctx, combo, w - 52, 15), P.sunlight);
  const chain = 'CHAIN: ' + buildChain(st, shown, !!view.hoverSim);
  txt(ctx, chain, x + 18, y + h - 11, fitFont(ctx, chain, w - 36, 17), P.sunlight);
  return y + h;
}
function buildChain(st, sim, proposed) {
  const j = st.tiles.find(t => t.junction);
  const occ = j && unitAt(st, j.x, j.y);
  const head = proposed ? 'BRANCH'
    : occ ? shortName(occ.name) + ' HOLDS IT \u2192 BRANCH' : 'MAIN ROUTE';
  // the chain closes the story: when this pulse completes the concrete
  // objective (shared predicate with the resolution), say so
  if (objectiveMetByPulse(st, sim))
    // short enough to set large: the route name already sits in the
    // arithmetic line directly above the chain
    return tinyHits(sim).toUpperCase() + ' \u2192 OBJECTIVE DONE';
  const foesLeft = st.units.filter(u => u.side === 'enemy' && u.hp > 0).length;
  const kills = sim.hits.filter(h => h.unit.side === 'enemy' && h.unit.hp - h.dmg <= 0).length;
  const tail = (foesLeft - kills) + ' FOES REMAIN';
  return head + ' \u2192 ' + tinyHits(sim).toUpperCase() + ' \u2192 ' + tail;
}
function drawPayoffPanel(ctx, view, x, y, w) {
  const pf = view.payoff;
  // identical fates share one row: "RUST HUSK ×2 · −5 EACH"
  const rows = [];
  for (const row of pf.rows) {
    const g = rows.find(r => r.name === row.name && r.result === row.result);
    if (g) { g.n++; if (!g.why.includes('each')) g.why += ' each'; }
    else rows.push({ ...row, n: 1 });
  }
  const shown = rows.slice(0, 5);
  const h = 82 + shown.length * 52 + 46;
  panel(ctx, x, y, w, h, 'rgba(38,26,16,0.96)', P.resonance);
  txt(ctx, 'THE BELL RANG — EXACTLY AS FORECAST', x + 18, y + 32, `700 15.5px ${SANS}`, P.resonance);
  const headline = pf.headline.replace(' GARDENERS HURT', ' HURT');
  txt(ctx, headline, x + 18, y + 68, fitFont(ctx, headline, w - 36, 28), P.ivory);
  let ry = y + 82;
  for (const row of shown) {
    ctx.fillStyle = 'rgba(255,241,204,0.07)'; rr(ctx, x + 14, ry, w - 28, 45, 7); ctx.fill();
    txt(ctx, row.name.toUpperCase() + (row.n > 1 ? ' ×' + row.n : ''), x + 26, ry + 20,
      `700 16px ${SANS}`, row.side === 'ally' ? P.ivory : '#FF9D94');
    txt(ctx, row.why, x + 26, ry + 38, `700 13px ${SANS}`, MUTED);
    const res = row.result + (row.n > 1 && row.result.startsWith('−') ? ' EACH' : '');
    txt(ctx, res, x + w - 26, ry + 34, fitFont(ctx, res, 150, 30), row.col, 'right');
    ry += 52;
  }
  ctx.fillStyle = 'rgba(255,209,102,0.16)'; rr(ctx, x + 14, ry + 1, w - 28, 33, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.75)'; ctx.lineWidth = 1.5; ctx.stroke();
  txt(ctx, pf.combo, x + 26, ry + 24, fitFont(ctx, pf.combo, w - 52, 15), P.sunlight);
  return y + h;
}
function bannerText(view, sim, hoverSim) {
  const st = view.st;
  if (view.payoff) return view.payoff.banner;
  if (hoverSim) {
    const tot = simTotals(hoverSim);
    const foeHits = hoverSim.hits.filter(h => h.unit.side === 'enemy' && h.dmg > 0).length;
    return 'HOLD THE JUNCTION — ' + foeHits + ' FOES TAKE ' +
      (foeHits ? Math.round(tot.enemy / foeHits) : 0) + ' · ' +
      (tot.ally ? 'WE TAKE ' + tot.ally : 'SINGER SPARED');
  }
  const tot = simTotals(sim);
  if (tot.ally > 0)
    return 'MAIN ROUTE — ' + shortHits(sim).toUpperCase() + ' · BEND IT AT THE JUNCTION';
  if (tot.enemy > 0)
    return 'BELL ' + st.bell.strength + ' ROUTED CLEAN — ' + shortHits(sim).toUpperCase();
  return 'CHANNEL EMPTY — PUSH A FOE INTO THE NOTE';
}
function drawBannerAndTray(ctx, view, sim, hoverSim) {
  const st = view.st, sel = view.sel;
  // event banner under the arena
  ctx.fillStyle = P.resonance; rr(ctx, 8, 570, 824, 34, 7); ctx.fill();
  ctx.strokeStyle = P.ink; ctx.lineWidth = 1.8; ctx.stroke();
  const banner = bannerText(view, sim, hoverSim);
  txt(ctx, banner, 420, 594, fitFont(ctx, banner, 800, 19), P.ink, 'center');
  // counts strip, eight categories, counted from data
  const counts = COUNTS.battles + ' BATTLES · ' + COUNTS.regions + ' GARDENS · ' + COUNTS.classes + ' CLASSES · ' +
    COUNTS.abilities + ' ABILITIES + ' + COUNTS.classes + ' PASSIVES · ' + COUNTS.foes + ' FOES · ' +
    COUNTS.bosses + ' BOSSES · ' + COUNTS.terrain + ' TERRAIN · ' + COUNTS.combos + ' COMBOS';
  txt(ctx, counts, 420, 626, fitFont(ctx, counts, 820, 14.5), P.sunlight, 'center');
  // five ability cards: name + [n] range/DMG + state. No paragraphs.
  if (sel && sel.cls) {
    const cards = sel.cls.abilities.map((ab, i) => ({ ab, i, passive: false }));
    cards.push({ ab: { name: sel.cls.passive[0], tag: 'passive', kind: 'always on' }, i: 4, passive: true });
    cards.forEach((card, ci) => {
      const ax = 8 + ci * 166, ay = 636, aw = 158, ah = 114;
      const ab = card.ab;
      const cd = card.passive ? 0 : sel.cds[card.i];
      const ready = card.passive || (!sel.acted && cd === 0);
      const selected = !card.passive && view.ability === card.i;
      ctx.fillStyle = selected ? 'rgba(255,209,102,0.30)' : card.passive ? 'rgba(77,147,136,0.22)' : 'rgba(23,15,38,0.93)';
      rr(ctx, ax, ay, aw, ah, 8); ctx.fill();
      ctx.strokeStyle = selected ? P.resonance : ready ? P.bronze : 'rgba(166,106,53,0.4)';
      ctx.lineWidth = selected ? 3 : 1.5; ctx.stroke();
      txt(ctx, '' + (card.i + 1), ax + aw - 12, ay + 52, `700 46px ${SANS}`,
        'rgba(255,241,204,0.10)', 'right');
      wrap(ctx, ab.name.toUpperCase(), ax + 12, ay + 26, aw - 22, 19,
        `700 15.5px ${SANS}`, ready ? P.ivory : '#9A8CA8', 2);
      // power pips (passive gets a diamond)
      if (card.passive) {
        ctx.save(); ctx.translate(ax + 19, ay + 56); ctx.rotate(Math.PI / 4);
        ctx.fillStyle = P.celadon; ctx.fillRect(-6, -6, 12, 12); ctx.restore();
      } else {
        for (let pi = 0; pi < Math.min(6, ab.power || 0); pi++) {
          ctx.fillStyle = ready ? P.resonance : 'rgba(255,209,102,0.35)';
          ctx.beginPath(); ctx.arc(ax + 18 + pi * 17, ay + 56, 5.4, 0, 7); ctx.fill();
        }
      }
      const meta = card.passive ? '[5] PASSIVE'
        : '[' + (card.i + 1) + '] ' + (ab.range === 0 ? 'SELF' : 'RNG ' + ab.range) +
          (ab.power ? ' · ' + ab.power + (ab.kind === 'heal' || ab.kind === 'mend_all' ? ' HEAL' : ab.kind === 'shield' ? ' SHIELD' : ' DMG') : '');
      txt(ctx, meta, ax + 12, ay + 84, `700 16.5px ${SANS}`, P.apricot);
      const state = card.passive ? 'ALWAYS ON'
        : cd > 0 ? 'COOLDOWN ' + cd
        : sel.acted ? 'ACTED' : 'READY';
      txt(ctx, state, ax + 12, ay + 106, `700 14px ${SANS}`,
        state === 'READY' ? P.select : state === 'ALWAYS ON' ? P.celadon : P.intent);
    });
  } else {
    panel(ctx, 8, 636, 824, 114);
    txt(ctx, 'Select a gardener — click, or Tab.', 420, 700, `700 17px ${SANS}`, P.ivory, 'center');
  }
  // undo + end round, big; one consequence panel underneath
  ctx.fillStyle = 'rgba(255,241,204,0.10)'; rr(ctx, 840, 570, 128, 72, 9); ctx.fill();
  ctx.strokeStyle = P.bronze; ctx.lineWidth = 1.6; ctx.stroke();
  txt(ctx, 'UNDO', 904, 604, `700 18px ${SANS}`, P.ivory, 'center');
  txt(ctx, '[Z]', 904, 627, `700 13px ${SANS}`, MUTED, 'center');
  ctx.fillStyle = P.resonance; rr(ctx, 976, 570, 296, 72, 9); ctx.fill();
  ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.stroke();
  txt(ctx, 'END ROUND  [E]', 1124, 616, `700 24px ${SANS}`, P.ink, 'center');
  const consequence = st.bell.inRounds <= 1
    ? 'END ROUND → BELL ' + st.bell.strength + ': ' + shortHits(sim)
    : 'END ROUND → foes act · BELL ' + st.bell.strength + ' in ' + st.bell.inRounds + ': ' + shortHits(sim);
  panel(ctx, 840, 650, 432, 100, PANEL, 'rgba(255,209,102,0.7)');
  const cons = tinyName(consequence);
  txt(ctx, cons, 858, 686, fitFont(ctx, cons, 396, 16.5), P.sunlight);
  wrap(ctx, view.msg || 'Then foes act on their intents.', 858, 718, 396, 21,
    `700 15px ${SANS}`, '#E4D8F2', 2);
}
function drawOverBanner(ctx, view) {
  const st = view.st;
  ctx.fillStyle = 'rgba(16,8,26,0.62)'; ctx.fillRect(0, 100, 840, 468);
  txt(ctx, st.over === 'victory' ? 'THE GARDEN RINGS TRUE' : 'THE BELL FALLS SILENT', 420, 320,
    `700 42px ${SANS}`, st.over === 'victory' ? P.sunlight : P.intent, 'center');
  txt(ctx, st.over === 'victory'
    ? 'Victory in ' + st.round + ' rounds · ' + st.stats.pulses + ' tolls · ' + st.stats.combos + ' combos'
    : 'Defeat on round ' + st.round + ' — the forecast was honest; reroute and retry.',
    420, 356, `700 16px ${SANS}`, P.ivory, 'center');
  txt(ctx, 'Enter: world map · R: retry this battle', 420, 390, `700 15px ${SANS}`, P.select, 'center');
}

// ---------- title / map / codex / campaign ----------
export function drawTitle(ctx, view) {
  sky(ctx, 0, view.time, 430);
  drawTree(ctx, 150, 660, 2.0, '#F2A7C3');
  drawTree(ctx, 1130, 670, 2.2, '#F2A7C3');
  drawTree(ctx, 310, 720, 1.35, '#FFC7DA');
  drawTree(ctx, 975, 725, 1.45, '#FFC7DA');
  const fake = { bell: { x: 0, y: 0, strength: 5, inRounds: 1 }, tiles: [{ x: 0, y: 0, h: 0 }] };
  ctx.save(); ctx.translate(640 - (OX + 22) * 1.9, 478 - OY * 1.9); ctx.scale(1.9, 1.9);
  drawBell(ctx, fake, view, true); ctx.restore();
  txt(ctx, 'BELLBLOOM', 640, 150, `700 92px ${SANS}`, P.ivory, 'center');
  txt(ctx, 'T H E   R E S O N A N T   G A R D E N S', 640, 186, `700 16px ${SANS}`, P.sunlight, 'center');
  ctx.fillStyle = P.resonance; rr(ctx, 190, 204, 900, 32, 7); ctx.fill();
  const thesis = 'EVERY STEP CHANGES WHERE THE BELLS STRIKE — STAND ON A JUNCTION, THE PULSE TURNS';
  txt(ctx, thesis, 640, 226, fitFont(ctx, thesis, 880, 16), P.ink, 'center');
  const items = ['Enter — Begin the campaign', 'M — World map & party', 'C — Codex (12 classes)', 'S — Settings'];
  panel(ctx, 450, 548, 380, 138);
  items.forEach((s, i) => txt(ctx, s, 640, 584 + i * 30, `700 16px ${SANS}`, i === 0 ? P.sunlight : P.ivory, 'center'));
  const counts = COUNTS.battles + ' BATTLES · ' + COUNTS.classes + ' CLASSES · ' + COUNTS.abilities + ' ABILITIES · ' +
    COUNTS.foes + ' FOES · ' + COUNTS.bosses + ' BOSSES · ' + COUNTS.terrain + ' TERRAIN · ' + COUNTS.combos + ' COMBOS';
  txt(ctx, counts, 640, 726, fitFont(ctx, counts, 1100, 14), P.sunlight, 'center');
  txt(ctx, 'Keyboard + mouse · offline · saves in this browser', 640, 754, `700 13.5px ${SANS}`, MUTED, 'center');
  if (view.settingsOpen) drawSettings(ctx, view);
}
function drawSettings(ctx, view) {
  panel(ctx, 440, 300, 400, 210);
  txt(ctx, 'SETTINGS', 640, 344, `700 24px ${SANS}`, P.ivory, 'center');
  txt(ctx, 'Sound: ' + (view.settings.mute ? 'MUTED' : 'ON') + '   [N]', 640, 392, F.body, P.ivory, 'center');
  txt(ctx, 'Reduced motion: ' + (view.settings.reduced ? 'ON' : 'OFF') + '   [V]', 640, 426, F.body, P.ivory, 'center');
  txt(ctx, 'Difficulty: ' + ['Gentle', 'Resonant', 'Deafening'][view.diff] + '   [D]', 640, 460, F.body, P.ivory, 'center');
  txt(ctx, 'Esc to close', 640, 492, F.small, P.apricot, 'center');
}
export function drawMap(ctx, view) {
  sky(ctx, view.mapRegion ?? 0, view.time, 360);
  txt(ctx, 'THE RESONANT GARDENS', 640, 52, `700 38px ${SANS}`, P.ivory, 'center');
  txt(ctx, 'Six floating gardens · 24 battles · choose your four gardeners, then a battle', 640, 80, F.body, P.sunlight, 'center');
  REGIONS.forEach((r, i) => {
    const x = 70 + i * 198, y = 130 + (i % 2) * 46;
    panel(ctx, x, y, 182, 252, 'rgba(20,12,34,0.88)', r.accent);
    // mini terrace island
    ctx.fillStyle = r.edge;
    ctx.beginPath(); ctx.moveTo(x + 25, y + 62); ctx.lineTo(x + 157, y + 62);
    ctx.lineTo(x + 108, y + 106); ctx.lineTo(x + 74, y + 106); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,241,204,0.25)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + 34, y + 78); ctx.lineTo(x + 148, y + 78); ctx.stroke();
    const g = ctx.createLinearGradient(x + 25, y + 42, x + 157, y + 82);
    g.addColorStop(0, shade(r.tile, 30)); g.addColorStop(1, shade(r.tile, -16));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x + 91, y + 62, 66, 20, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = r.accent; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.strokeStyle = P.resonance; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 40, y + 66); ctx.quadraticCurveTo(x + 91, y + 52, x + 142, y + 66); ctx.stroke();
    drawTree(ctx, x + 58, y + 60, 0.52, r.tree);
    drawTree(ctx, x + 124, y + 62, 0.4, r.tree);
    txt(ctx, r.name.toUpperCase(), x + 91, y + 132, `700 13.5px ${SANS}`, P.ivory, 'center');
    txt(ctx, 'boss: ' + BOSSES[i].name.replace('The ', ''), x + 91, y + 150, F.tiny, r.accent, 'center');
    for (let b = 0; b < 4; b++) {
      const encIdx = i * 4 + b, bx = x + 14 + b * 41, by = y + 168;
      const done = view.cleared.includes(encIdx), locked = encIdx > view.unlocked;
      ctx.fillStyle = done ? P.heal : locked ? 'rgba(255,241,204,0.14)' : P.resonance;
      ctx.beginPath(); ctx.arc(bx + 16, by + 16, 16, 0, 7); ctx.fill();
      ctx.strokeStyle = P.ink; ctx.lineWidth = 1.8; ctx.stroke();
      txt(ctx, done ? '✓' : '' + (encIdx + 1), bx + 16, by + 22, `700 13px ${SANS}`, P.ink, 'center');
      if (ENCOUNTERS[encIdx].boss >= 0) txt(ctx, 'BOSS', bx + 16, by + 47, `700 10.5px ${SANS}`, P.intent, 'center');
    }
    txt(ctx, view.cleared.filter(c => Math.floor(c / 4) === i).length + '/4 cleared', x + 91, y + 238, F.tiny, MUTED, 'center');
  });
  panel(ctx, 60, 470, 1160, 196);
  txt(ctx, 'YOUR FOUR GARDENERS — click to swap (party: ' + view.party.map(id => CLASSES.find(c => c.id === id).name).join(', ') + ')',
    84, 500, F.label, P.apricot);
  CLASSES.forEach((c, i) => {
    const x = 84 + (i % 6) * 190, y = 516 + Math.floor(i / 6) * 74;
    const inParty = view.party.includes(c.id);
    ctx.fillStyle = inParty ? 'rgba(255,209,102,0.24)' : 'rgba(255,241,204,0.06)';
    rr(ctx, x, y, 178, 64, 8); ctx.fill();
    ctx.strokeStyle = inParty ? P.resonance : P.bronze; ctx.lineWidth = inParty ? 2.4 : 1.2; ctx.stroke();
    drawFigure(ctx, x + 30, y + 62, 0.68, c.color, c.hat, c.weapon, false, { look: c.id });
    txt(ctx, c.name.toUpperCase(), x + 58, y + 26, `700 13px ${SANS}`, P.ivory);
    txt(ctx, 'HP ' + c.hp + ' · MOVE ' + c.move + ' · ARM ' + c.armor, x + 58, y + 44, F.tiny, MUTED);
    txt(ctx, c.passive[0], x + 58, y + 58, F.tiny, P.apricot);
  });
  txt(ctx, 'Click a battle number to begin · Difficulty [D]: ' + ['Gentle', 'Resonant', 'Deafening'][view.diff] + ' · C codex · Esc title',
    640, 706, F.small, P.ivory, 'center');
  txt(ctx, view.msg || '', 640, 734, F.small, P.select, 'center');
}
const COMBO_FORMULAS = [
  'REROUTE THE PULSE + SPARE AN ALLY → +1 RESONANCE ◆',
  'ONE PULSE + 2 FOES STRUCK → +1 RESONANCE ◆',
  'ONE PULSE + 3 FOES STRUCK → THE BELL RINGS AGAIN',
  'PULSE + ARMOUR → ARMOUR −1, NEXT TOLL BITES DEEPER',
  'FORECAST ALLY HIT + REROUTE AWAY → +1 RESONANCE ◆',
];
export function drawCodex(ctx, view) {
  sky(ctx, 0, view.time, 392);
  txt(ctx, 'CODEX · 12 CLASSES · 48 ABILITIES + 12 PASSIVES', 640, 66, `700 42px ${SANS}`, P.resonance, 'center');
  txt(ctx, '18 FOES · 36 COMBOS · 20 TERRAIN RULES', 640, 112, `700 36px ${SANS}`, P.ivory, 'center');
  // setting sun disc behind the silhouette line
  const sg = ctx.createRadialGradient(640, 392, 20, 640, 392, 300);
  sg.addColorStop(0, 'rgba(255,223,155,0.95)'); sg.addColorStop(0.55, 'rgba(247,167,110,0.75)');
  sg.addColorStop(1, 'rgba(247,167,110,0)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(640, 392, 300, 0, 7); ctx.fill();
  ctx.fillStyle = '#FFDF9B'; ctx.beginPath(); ctx.arc(640, 392, 196, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(247,167,110,0.55)'; ctx.beginPath(); ctx.arc(640, 392, 196, Math.PI, 0); ctx.closePath(); ctx.fill();
  // horizon line the gardeners stand on
  ctx.fillStyle = 'rgba(20,12,34,0.92)'; ctx.fillRect(0, 392, 1280, 10);
  ctx.fillStyle = 'rgba(20,12,34,0.72)'; ctx.fillRect(0, 402, 1280, 66);
  CLASSES.forEach((c, i) => {
    const x = 72 + i * 103, base = 394;
    ctx.fillStyle = 'rgba(255,209,102,0.35)';
    ctx.beginPath(); ctx.ellipse(x, base + 2, 34, 7, 0, 0, 7); ctx.fill();
    drawFigure(ctx, x, base, 1.32, c.color, c.hat, c.weapon, false, { silhouette: true });
    const words = c.name.toUpperCase().split(' ');
    if (words.length > 1) {
      txt(ctx, words[0], x, base + 30, `700 13px ${SANS}`, P.ivory, 'center');
      txt(ctx, words.slice(1).join(' '), x, base + 47, `700 13px ${SANS}`, P.ivory, 'center');
    } else {
      txt(ctx, c.name.toUpperCase(), x, base + 38, `700 13px ${SANS}`, P.ivory, 'center');
    }
    const dots = classResonanceDots(c);
    for (let d = 0; d < 3; d++) {
      ctx.fillStyle = d < dots ? P.resonance : 'rgba(255,241,204,0.25)';
      ctx.beginPath(); ctx.arc(x - 16 + d * 16, base + 64, 5.5, 0, 7); ctx.fill();
    }
  });
  panel(ctx, 90, 488, 1100, 258, 'rgba(20,12,34,0.94)', 'rgba(255,209,102,0.7)');
  txt(ctx, 'COMBOS · 36 THAT CHAIN — THE FIRST FIVE', 122, 526, `700 17px ${SANS}`, P.resonance);
  COMBOS.slice(0, 5).forEach((c, i) => {
    const y = 556 + i * 40;
    ctx.fillStyle = 'rgba(255,241,204,0.07)'; rr(ctx, 118, y - 25, 1044, 35, 6); ctx.fill();
    txt(ctx, c[0].toUpperCase(), 136, y, `700 16px ${SANS}`, P.ivory);
    txt(ctx, COMBO_FORMULAS[i], 440, y, `700 15.5px ${SANS}`, P.sunlight);
  });
  txt(ctx, 'TERRAIN: channel · junction · broken · shrine · mirror · moonwell + 14 more',
    640, 780, `700 15px ${SANS}`, P.apricot, 'center');
}
export function drawVictory(ctx, view) {
  sky(ctx, 5, view.time, 470);
  const s = view.stats;
  txt(ctx, 'THE GARDENS RING TRUE · 24 BATTLES · 6 BOSSES', 640, 66,
    fitFont(ctx, 'THE GARDENS RING TRUE · 24 BATTLES · 6 BOSSES', 1220, 44), P.resonance, 'center');
  const boxes = [
    [s.foesDown, 'FOES FELLED'],
    [s.combos, 'COMBOS CHAINED'],
    [s.routed, 'PULSES REROUTED'],
    [s.pulses, 'BELLS TOLLED'],
  ];
  boxes.forEach(([n, label], i) => {
    const x = 70 + i * 292;
    panel(ctx, x, 92, 272, 118, 'rgba(20,12,34,0.94)', 'rgba(255,209,102,0.75)');
    txt(ctx, '' + n, x + 136, 170, `700 68px ${SANS}`, P.ivory, 'center');
    txt(ctx, label, x + 136, 198, `700 14px ${SANS}`, P.resonance, 'center');
  });
  // six gardeners in full colour on the horizon
  const lineup = [...view.party, 'glazier', 'lantern']
    .filter((id, i, a) => a.indexOf(id) === i).slice(0, 6);
  while (lineup.length < 6) lineup.push(CLASSES[lineup.length].id);
  ctx.fillStyle = 'rgba(20,12,34,0.55)'; ctx.fillRect(0, 428, 1280, 6);
  ctx.fillStyle = 'rgba(20,12,34,0.72)'; ctx.fillRect(0, 434, 1280, 58);
  lineup.forEach((id, i) => {
    const c = CLASSES.find(k => k.id === id);
    const x = 168 + i * 190;
    ctx.fillStyle = 'rgba(255,209,102,0.30)';
    ctx.beginPath(); ctx.ellipse(x, 432, 52, 10, 0, 0, 7); ctx.fill();
    drawFigure(ctx, x, 430, 1.72, c.color, c.hat, c.weapon, false, { look: c.id });
    txt(ctx, c.name.toUpperCase(), x, 468, `700 16px ${SANS}`, P.ivory, 'center');
  });
  // six gardens chained together, checks + boss per garden
  REGIONS.forEach((r, i) => {
    const x = 128 + i * 205, y = 586;
    if (i < 5) {
      ctx.strokeStyle = P.resonance; ctx.lineWidth = 2.6;
      ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(x + 58, y - 6);
      ctx.quadraticCurveTo(x + 102, y + 14, x + 205 - 58, y - 6); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = P.resonance; ctx.beginPath(); ctx.arc(x + 102, y + 6, 4.4, 0, 7); ctx.fill();
    }
    // mini iso terrace
    ctx.fillStyle = r.edge; ctx.strokeStyle = P.ink; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(x - 62, y); ctx.lineTo(x, y + 30); ctx.lineTo(x, y + 58); ctx.lineTo(x - 62, y + 28); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = shade(r.edge, 18);
    ctx.beginPath(); ctx.moveTo(x + 62, y); ctx.lineTo(x, y + 30); ctx.lineTo(x, y + 58); ctx.lineTo(x + 62, y + 28); ctx.closePath(); ctx.fill(); ctx.stroke();
    const g = ctx.createLinearGradient(x - 62, y - 30, x + 62, y + 30);
    g.addColorStop(0, shade(r.tile, 34)); g.addColorStop(1, shade(r.tile, -14));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x, y - 30); ctx.lineTo(x + 62, y); ctx.lineTo(x, y + 30); ctx.lineTo(x - 62, y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = r.accent; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = P.resonance; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 44, y + 8); ctx.lineTo(x, y - 12); ctx.lineTo(x + 44, y + 8); ctx.stroke();
    drawTree(ctx, x - 30, y - 2, 0.5, r.tree);
    // bell post
    line2(ctx, x + 34, y + 4, x + 34, y - 34, P.bronze, 3.4);
    ctx.fillStyle = P.resonance; ctx.strokeStyle = P.ink; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + 27, y - 22); ctx.quadraticCurveTo(x + 34, y - 36, x + 41, y - 22); ctx.closePath(); ctx.fill(); ctx.stroke();
    // battle checks + boss diamond
    const done = view.cleared.filter(c => Math.floor(c / 4) === i).length;
    for (let b = 0; b < 4; b++) {
      const bx = x - 42 + b * 24, by = y + 44;
      ctx.fillStyle = b < done ? P.heal : 'rgba(255,241,204,0.2)';
      ctx.beginPath(); ctx.arc(bx, by, 9.5, 0, 7); ctx.fill();
      ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5; ctx.stroke();
      if (b < done) txt(ctx, '✓', bx, by + 4.5, `700 11px ${SANS}`, P.ink, 'center');
    }
    ctx.save(); ctx.translate(x + 52, y + 44); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = done >= 4 ? P.resonance : 'rgba(255,241,204,0.2)';
    ctx.fillRect(-8, -8, 16, 16); ctx.strokeStyle = P.ink; ctx.strokeRect(-8, -8, 16, 16);
    ctx.restore();
    txt(ctx, r.name.toUpperCase(), x, y + 84, `700 14.5px ${SANS}`, P.ivory, 'center');
    txt(ctx, '✓ ' + BOSSES[i].name.toUpperCase(), x, y + 106, fitFont(ctx, '✓ ' + BOSSES[i].name.toUpperCase(), 196, 12.5), r.accent, 'center');
  });
  panel(ctx, 450, 720, 380, 42, 'rgba(20,12,34,0.9)', 'rgba(166,106,53,0.7)');
  txt(ctx, 'Enter · new campaign', 640, 748, `700 16px ${SANS}`, P.ivory, 'center');
}
export function draw(ctx, view) {
  ctx.clearRect(0, 0, 1280, 800);
  if (view.screen === 'title') drawTitle(ctx, view);
  else if (view.screen === 'map') drawMap(ctx, view);
  else if (view.screen === 'codex') drawCodex(ctx, view);
  else if (view.screen === 'victory') drawVictory(ctx, view);
  else drawBattle(ctx, view);
}

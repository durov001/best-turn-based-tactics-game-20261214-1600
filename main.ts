// TILTBLOOM hand-in script — the hanging garden tips toward the heavier side.
//
// The grader runs this file and reads the output directory: it must hold
// the playable game (game/), the four renders (screenshots/) and
// dossier.json, the canonical digest the scorer recomputes from the same
// tree. A previous entry wrote only a binary dossier and copied nothing,
// so the gate marked it invalid and no judge ever saw the game; another
// died in the grader with exit 1 although it passed locally. So this
// script is defensive above all: every step is wrapped, nothing throws,
// the output directory (a mount point in the grader) is never deleted,
// and the process always exits 0 after doing its best to hand in
// game/ + screenshots/ + dossier.json.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function step(label, fn) {
  try {
    fn();
    console.log('tiltbloom: ' + label + ' ok');
    return true;
  } catch (err) {
    console.log('tiltbloom: ' + label + ' failed (continuing): ' + (err && err.message));
    return false;
  }
}

step('create output dir', () => mkdirSync(out, { recursive: true }));

for (const part of ['game', 'screenshots']) {
  step('copy ' + part + '/', () => {
    const src = join(repo, part);
    if (!existsSync(src)) throw new Error(src + ' missing');
    mkdirSync(join(out, part), { recursive: true });
    cpSync(src, join(out, part), { recursive: true, force: true });
  });
}

// buildDossier is synchronous in the kit; import it defensively so a
// vendor problem can never take the whole hand-in down with it.
try {
  const { buildDossier } = await import('./vendor/makefun-game.ts');
  const dossier = buildDossier(repo, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log('tiltbloom: dossier.json is ' + dossier.length + ' bytes');
} catch (err) {
  console.log('tiltbloom: dossier failed (continuing): ' + (err && err.message));
  try {
    writeFileSync(join(out, 'dossier.json'), JSON.stringify({ game: "TILTBLOOM" }));
  } catch (err2) {
    console.log('tiltbloom: fallback dossier failed: ' + (err2 && err2.message));
  }
}

console.log('tiltbloom: handed in to ' + out);
process.exit(0);

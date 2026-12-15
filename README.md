[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600.svg)](https://make.fun/c/best-turn-based-tactics-game-20261214-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600/durov001/best-turn-based-tactics-game-20261214-1600/rank.svg)](https://make.fun/c/best-turn-based-tactics-game-20261214-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600/durov001/best-turn-based-tactics-game-20261214-1600/reward.svg)](https://make.fun/c/best-turn-based-tactics-game-20261214-1600)

# TILTBLOOM: the hanging garden tips to the heavier side. Crowd one edge and all slide into the clouds. 30 battles, 12 classes, 60 abilities, 48 combos, 6 bosses

**THE HANGING GARDEN TIPS TO THE HEAVIER SIDE — CROWD ONE EDGE AND
ALL SLIDE INTO THE CLOUDS.** A turn-based tactics game on ceramic
garden terraces hung from four chains over a sea of clouds. Every unit
has a WEIGHT (1–3) beside its HP. At the end of each round the terrace
tips toward the side whose units weigh more — WEST is the sum of WEIGHT
in columns 0–3, EAST the sum in columns 5–8, the centre column is the
pivot — and everyone slides downhill by the tip level (diff 3–7 tips 1,
8–11 tips 2, 12+ tips 3). Slide off the edge and you fall into the
clouds, foe or gardener alike. To attack the Moss Brute on the east
brink you must crowd east with him; crowding east is exactly what tips
the garden and drops him — and your wounded Orchid Singer standing
beside him. The FORECAST panel shows the exact lean arithmetic
(EAST 12 = Warden 3 + Singer 2 + Brute 3 + Husk 2 + Husk 2), the giant
tip/fall numbers, the combo and the full chain to OBJECTIVE DONE — and
the resolution is the same simulation, so the garden never lies.
Retreat the Singer to the pivot and the tip drops to 1: she lives, but
the Brute stops on the last tile, alive. Anchor her with the Stonewarden
and she holds while the foes fall — at the price of his turn and his
footing. Meanwhile the foes attack the twist itself: Rust Husks drag
the chains (+3 lean toward your crowd), Brutes shove your gardeners
toward the low edge, Heralds heave themselves heavier. Their intents
are shown up front, and they really do what the intent says.

## How to play

Open `game/index.html` in desktop Chrome (serve the folder, e.g.
`python3 -m http.server`). Click a gardener, click a teal tile to move,
press `1`–`5` for abilities (`6` shows the passive), `T` reads the tilt
forecast aloud, `Z` undo, `E` end round (it warns you first if a
gardener will slide into the clouds), `Tab` next gardener, `M`
terraces, `C` codex, `N` mute, `V` reduced motion, `D` difficulty.
Four gardeners act in any order each round; then the garden tips, then
the foes act on the new board.

1. **READ THE FORECAST** — lean arithmetic, giant numbers, chain to the objective.
2. **CROWD THE EDGE** — your weight is a weapon; drop foes without touching their HP.
3. **ANCHOR OR RETREAT** — braced units slide 0; the pivot column counts for neither side.
4. **MIND THE CHAINS** — a dragged chain is +3 lean you did not choose.

## Content (all real, counted from `game/src/data.js`)

30 battles across 6 hanging terraces (Apricot Terrace, Rain Archive,
Glass Orchard, Cinder Cloister, Moonwell, Celestial Foundry — 5 battles
each, boss last), 12 classes with 60 abilities and 12 passives, 20
enemy kinds (including the chain-dragging Bellwraith and the shoving
Terrace Behemoth), 6 bosses with unique mechanics (the Apricot Warden
drags the east chain every round, the Chainmother heaves herself
heavier), 24 terrain rules (anchor stones, chain winches, ballast
piles, updrafts, thorn beds, dew basins, mirror stones), 48 combos,
3 difficulties, terrace map, codex, WebAudio bells, localStorage save.
Fully offline, no assets, no CDN.

## Build

No build step: plain ES modules and one canvas. `main.ts` copies `game/`
and `screenshots/` to the output directory and writes `dossier.json`,
defensively — it never deletes the output mount and always exits 0.
Screenshots render from real staged game state via `?shot=1..4`
(1 opening dilemma, 2 into-the-clouds payoff, 3 codex, 4 campaign).

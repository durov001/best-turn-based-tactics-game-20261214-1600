[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600.svg)](https://make.fun/c/best-turn-based-tactics-game-20261214-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600/durov001/best-turn-based-tactics-game-20261214-1600/rank.svg)](https://make.fun/c/best-turn-based-tactics-game-20261214-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600/durov001/best-turn-based-tactics-game-20261214-1600/reward.svg)](https://make.fun/c/best-turn-based-tactics-game-20261214-1600)

# BELLBLOOM: every step changes where the bells will strike. Hold the junction, choose who the pulse hits. 24 battles, 12 classes, 48 abilities, 18 foes, 6 bosses

**EVERY STEP CHANGES WHERE THE BELLS WILL STRIKE.** A turn-based tactics
game in floating ceramic gardens. Ancient bells pulse at round end along
golden resonance channels inlaid in the terraces — straight, bent,
branched, broken, reflective, blocked. A unit standing on a pressure
junction flips the branch: the same pulse that would crack the armoured
Moss Brute and then wound your Orchid Singer can instead be bent north
through two Rust Husks, if your Windrunner dares to stand in the channel
and be grounded. The RESONANCE FORECAST panel shows the exact route,
every predicted hit and the full chain of consequences before you commit
— and the resolution is the same simulation, so the bell never lies.
The first battle's objective is concrete — bend the pulse through both
Rust Husks and spare the Singer — and the forecast chain runs all the
way to OBJECTIVE DONE when the shown route completes it, with the
modifier arithmetic spelled out under the giant numbers
(BRANCH 5+5=10 · MAIN 5−2 ARMOUR=3 TO BRUTE). Leave the junction
empty and a Rust Husk seizes it on the enemy turn to flip the route
against you; its intent, dashed path and arrow are shown up front.

## How to play

Open `game/index.html` in desktop Chrome (serve the folder, e.g.
`python3 -m http.server`). Click a gardener, click a teal tile to move,
press `1`–`4` for abilities (`5` shows the passive), hover a junction
(or press `J`) to preview the rerouted pulse, `G` lights every channel
tile, `Z` undo, `E` end round (it warns you first if the bell will
strike your own), `Tab` next gardener, `M` world map, `C` codex,
`N` mute, `V` reduced motion, `D` difficulty. Four gardeners act in any
order each round; enemies show their intents, step off doomed routes and
seize junctions against you.

1. **READ THE FORECAST** — gold route, damage badges, chain to the objective.
2. **TAKE THE JUNCTION** — standing there bends the pulse down the branch.
3. **PUSH FOES INTO THE NOTE** — forced movement onto a channel is a combo.
4. **GUARD THE SINGER** — or reroute, or accept the toll. Your call, shown first.

## Content (all real, counted from `game/src/data.js`)

24 battles across 6 gardens (Apricot Court, Rain Archive, Glass Orchard,
Cinder Cloister, Moonwell, Celestial Foundry), 12 classes with 48
abilities and 12 passives, 18 enemy kinds, 6 bosses with unique
mechanics (the Apricot Warden flips its junction, the First Bell rings
itself stronger every round), 20 terrain rules, 36 combos, 3
difficulties, party picker, world map, field guide, WebAudio bells,
localStorage save. Fully offline, no assets, no CDN.

## Build

No build step: plain ES modules and one canvas. `main.ts` copies `game/`
and `screenshots/` to the output directory and writes `dossier.json`,
defensively — it never deletes the output mount and always exits 0.
Screenshots render from real staged game state via `?shot=1..4`
(1 opening dilemma, 2 resonance payoff, 3 codex, 4 campaign ledger).

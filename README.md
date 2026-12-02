# VOID HARVEST

![VOID HARVEST — best arcade game](https://make.fun/badge/best-arcade-game-20261201-2000.svg)
![VOID HARVEST rank](https://make.fun/badge/best-arcade-game-20261201-2000/0xtaaaa/arcade-game/rank.svg)
![VOID HARVEST reward](https://make.fun/badge/best-arcade-game-20261201-2000/0xtaaaa/arcade-game/reward.svg)

An original arcade game for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

You pilot a small harvester ship in a dark neon arena. Green spores drift
across the void — collect them. Red shards drift with them — dodge them.
Every spore in a row without taking a hit raises your combo multiplier, and
a shard that whizzes past your hull without touching pays a near-miss bonus:
risk pays. One spore in ten is golden and pays 5x. From wave 3, purple
seekers hunt your ship; from wave 4, huge orange brutes block the way. A
cyan shield pickup drifts in each wave — grab it and it eats the next hit.
Each wave adds more and faster shards, and new spawn patterns
(shard bursts, spore spirals). Three lives. One rule to learn in ten seconds,
a hundred rounds to master.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server, e.g. `node serve.ts` then http://localhost:8080/).

- **WASD / arrow keys** — fly (answers the same frame)
- **R** — instant restart, from anywhere
- **P** — pause
- **Enter / click** — start

The HUD shows the score at the top, the wave number at the top-left, and
your lives as hearts at the top-right. Every death flashes its reason
("SHARD HIT!"), and the game-over screen shows your final score, best combo
and waves cleared.

## Build

No build step, no libraries, no network requests: plain Canvas 2D and
synthesized WebAudio bleeps, all under `game/`. The source is split into one
file per job under `game/src/`: `config.js`, `input.js`, `audio.js`,
`entities.js`, `powerups.js`, `world.js`, `render.js`, `shots.js`, `main.js`.

`main.ts` (Node 22 standard library only) copies `game/` and `screenshots/`
to `$MAKEFUN_OUTPUT_DIR` and writes `dossier.json` with the kit's
`buildDossier` from `vendor/makefun-game.ts`.

## Screenshots

`shots.json` lists the four screenshots in `screenshots/`, each a real render
of the game's own code staged through `?shot=start|play|wave|end&seed=N`.

# Paw League

[![make.fun competition](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/gehu55222-alt/paw-league-soccer/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/gehu55222-alt/paw-league-soccer/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

Five-a-side cat football in the browser: **Lanlan Rovers** (golden tabbies in
crimson) against **Nao Nao Athletic** (orange-white bicolours in royal blue),
under floodlights, in front of a terrace of cats.

A complete match: two halves with ends swapped at half time, a running clock,
kickoffs, throw-ins, corners, goal kicks, free kicks for fouls from behind,
goalkeepers who dive and parry, and a full-time panel with shots, passes,
tackles, saves and possession.

## How it plays

- **Move** WASD / arrows · **Sprint** SHIFT, limited by stamina · **Switch** Q
- **Pass** J or left click, aimed by movement or mouse · **Through ball** L
- **Shoot** hold K or right click to charge; the ball rises and dips, and a
  full-power strike wobbles
- **Defending** J presses and tackles, K slides in — tackle from behind and
  the referee gives a free kick
- Teammates make runs and stretch the pitch; opponents press in pairs, so
  shaping a move beats chasing the ball
- Three difficulties (Amateur / Pro / Legend) and 1, 2 or 3 minute matches
- Synthesised sound: whistle, kick, post ping, and a crowd that swells as an
  attack builds and erupts at a goal (M mutes, P pauses, R restarts)
- Touch screens get a virtual stick and PASS / SHOOT / SPRINT buttons

## Run it

Static files, no build step, no network requests. Serve `game/` with any
static server, or:

```sh
node serve.ts   # then open http://localhost:8080/
```

Hand-in program (copies `game/` and `screenshots/` out and writes the
dossier with the vendored make.fun library):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` + `game/src/` — the game, split by job: `config`,
  `input`, `players`, `ball`, `ai`, `match`, `render`, `renderActors`,
  `hud`, `audio`, `shots`, `main`
- `main.ts` — the Node 22 hand-in program
- `vendor/makefun-game.ts` — the kit library, unchanged
- `screenshots/` — real renders of the game

MIT licensed. Original clubs, names, art and sounds.

# Apex Circuit GP

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/amjoice/apex-circuit-gp/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/amjoice/apex-circuit-gp/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A top-down grand prix on the Crescent Bay Circuit: three laps, eight cars, and you start last. Pick one of three cars that drive differently, brake early for the two hairpins, drift the esses with the handbrake, ride the blue boost pads for nitro, and hunt the field down before the chequered flag. The whole circuit — main straight, sweeper, hairpins, esses, chicane and the lake in the middle — is on screen at once, with the lap counter, speed readout, position and live standings in the corners.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

WASD or arrow keys to drive · Shift (or Space) to drift · hold the mouse to steer toward the pointer · 1–3 choose a car · Enter to race · P pauses · R restarts.

- **Three cars, three ways to win**: the balanced Falcon GT, the fast but nervous open-wheel Viper Open, and the hard-launching Bruiser V8 muscle car.
- **Corners reward braking early**: the hairpins and chicane punish a late brake; grass slows you, the tyre wall stops you.
- **A field that stays close**: seven rivals with their own pace and temperament, rubber-banded gently so the race is alive for all three laps.
- **Boost pads**: three blue pads on the straights fire a nitro burst — hit them on the racing line.

## Files

- `game/index.html` — the page; `game/src/` holds one job per file: `config.js` (tuning, cars, rivals), `track.js` (Crescent Bay geometry), `car.js` (driving physics and drift), `ai.js` (rival drivers), `world.js` (grid, laps, timing, finish), `input.js` (keyboard and mouse), `render.js` (track, cars, HUD), `audio.js` (synthesized sound), `shots.js` (the screenshot scenes), `main.js` (boot and the game loop).
- `screenshots/` — four real renders of the game in a desktop browser: the grid launch, a hairpin drift, a lap-2 battle, and the finish.
- `main.ts` — the make.fun entry program (Node 22, standard library only): copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=wab5mbny&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>

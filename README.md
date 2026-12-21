# Skyward — Ring Runner

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/chip31041/skyward-ring-runner/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/chip31041/skyward-ring-runner/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

A complete original flight game in static files — no network
requests, no external assets. Thread the golden rings over a river
valley, patchwork fields and pine hills at golden hour, beat the
clock, mind the stall, fuel and crosswind, then grease the landing
back home.

![Chase view over the valley](screenshots/01-chase-rings.jpg)
![Cockpit with lit instruments](screenshots/02-cockpit.jpg)
![Runway approach](screenshots/03-runway-approach.jpg)
![High vista over fields and river](screenshots/04-vista.jpg)

## Run it

```sh
node main.ts        # copies game/ + screenshots/ to out/, writes out/dossier.json
```

Then open `out/game/index.html` (or `game/index.html` directly) in a
desktop browser. Everything runs offline from static files.

## Controls

| Input | Action |
|---|---|
| ← / → or A / D | Bank |
| ↑ / ↓ or W / S | Pitch |
| Shift / Ctrl, mouse wheel | Throttle |
| Mouse move | Steer |
| C | Chase / cockpit camera |
| P | Pause |
| R | Restart |
| M | Mute |

## What's inside

- Perfect/Combo ring scoring, fuel burn coupled to throttle,
  living crosswind drift, particles (wingtip trails, ring bursts,
  landing dust, speed lines)

- Golden-hour low-poly world: triangle-lit procedural terrain, river
  with sun glitter, furrowed fields, pine forest, hazy mountain
  layers, sprite cumulus + cirrus, drifting cloud shadows, a full
  airfield with runway markings and an animated windsock,
  edge lights, hangars and a tower.
- An 8-ring course: gold target ring with distance tag, centre
  bonuses, +9s per ring, miss detection.
- Chase camera with a detailed low-wing aircraft (bank, prop blur,
  canopy reflections, blinking nav lights, ground shadow) and a
  cockpit camera with attitude ball, airspeed, altimeter, vertical
  speed, heading, throttle quadrant, warning lamps and yoke.
- HUD: compass tape, speed/altitude readouts, score, clock,
  throttle bar, north-up minimap with river/runway/rings.
- Flight model with throttle, drag, climb penalty and stall;
  terrain collision and gentle-landing detection.
- Generated WebAudio engine hum, ring chimes and touchdown thud.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>

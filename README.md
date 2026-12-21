# Skyward — Ring Runner

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/chip31041/skyward-ring-runner/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/chip31041/skyward-ring-runner/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

A complete original flight game in static files — no network
requests, no external assets. Race five rival pilots through the
rings as a rain cell breaks over the sunset bay: lighthouse,
rainbow, waterfall canyon and festival fireworks. Boost through
the magenta rings, beat the clock, mind the stall, fuel and
crosswind, then grease the landing back home.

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
| Space (hold) | Boost — magenta boost rings refill the meter |
| Mouse move | Steer |
| C | Chase / cockpit camera |
| P | Pause |
| R | Restart |
| M | Mute |
| Q | Render quality — auto / high / off (DPR + supersampling AA) |

## What's inside

- A 6-plane race: five named rivals (VIPER, AZURE, SOL, MINT,
  VIOLET) fly the course laying coloured smoke, with a live
  POS 1/6–6/6 readout, minimap dots and name tags. SPACE boost
  with flame, FOV kick and speed lines; magenta boost rings
  refill the meter. Dynamic weather: a drifting rain cell with
  rain shaft, lightning, gusts, windshield droplets and a HUD
  WX readout, breaking into a double rainbow over the bay.
- Perfect/Combo ring scoring with a visible score multiplier,
  fuel burn coupled to throttle, living crosswind drift,
  particles (wingtip condensation in hard turns, exhaust puffs,
  ring bursts, landing dust, speed lines), and a dusk clock that
  deepens from 18:38 as you fly.

- Golden-hour low-poly world: vertex-colour (Gouraud) procedural
  terrain where field parcels cross-fade at noise-wobbled hedgerow
  borders and forest, altitude bands and the river bank all melt
  into each other, river with a molten sun-glitter path, pine forest mixed
  with autumn canopies, snow-dusted hazy ridges, first stars, lens
  flare and light shafts, sprite cumulus + cirrus, drifting cloud
  shadows, riverside villages with lit windows, chimney smoke and a
  church spire, drifting hot-air balloons with burner flames, a
  skein of geese, and a full airfield with runway markings and an
  animated windsock, edge lights, hangars and a tower. The valley
  opens east into a sunset bay with a molten sun-glitter lane,
  foam shoreline, sailboats and a red-striped lighthouse sweeping
  its beam; west, a three-tier waterfall drapes over a sloped
  rock massif — upper plunge, ledge pool, lower plunge, rapids —
  into a plunge pool whose outflow river winds away east, mist
  rainbow overhead. Rolling fbm hills undulate under the whole
  course (runway meadow kept flat); fireworks and paper
  lanterns rise over the festival village by the runway.
- An 8-ring course: numbered gold target ring with distance tag,
  centre bonuses, +9s per ring, miss detection.
- Chase camera with a detailed low-wing aircraft (bank, prop blur,
  canopy reflections, wheel spats, antenna wire, blinking nav
  lights, ground shadow) and a cockpit camera with attitude ball,
  airspeed, altimeter, vertical speed, heading, throttle quadrant,
  radio stack with lit COM/NAV/GPS readouts, switch row, circuit
  breakers, warning lamps, golden dust motes and yoke.
- HUD: compass tape, speed/altitude/vertical-speed readouts, score
  with multiplier, race position, boost meter, next-ring distance,
  clock with dusk time, wind and weather, throttle/fuel bars,
  north-up minimap with river, coast, storm cell, rivals and rings.
- Flight model with throttle, drag, climb penalty and stall;
  terrain collision and gentle-landing detection.
- Generated WebAudio engine hum, ring chimes and touchdown thud.
- Crisp rendering: devicePixelRatio (cap 2) plus adaptive
  supersampling anti-aliasing (Q cycles auto/high/off; frame-time
  EMA steps the supersample factor 1–2x), finer terrain mesh and
  2x cloud sprites at high quality, and gradient dithering so the
  dusk sky and water never band.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>

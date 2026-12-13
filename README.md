# Rawa Fajar — 14 Indonesian Species, Weather-Driven Bites, Tension Reel

![best-fishing-game](https://make.fun/badge/best-fishing-game-20261213-1200.svg)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/andrean9/rawa-fajar-fishing/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/andrean9/rawa-fajar-fishing/reward.svg)

Entry for [make.fun best-fishing-game](https://make.fun/c/best-fishing-game-20261213-1200):
a pure-canvas dawn fishing game on an Indonesian swamp (*rawa* = swamp, *fajar* = dawn).
No libraries, no image or audio assets, no network — every pixel and sound is generated in code.

## How to play

- **SPACE / tap** — start the cast: lock **power** (reeds / open / deep zones), then lock **accuracy** on the centre.
- Wait for the bobber to dip — **BITE!** — and press SPACE inside the window to hook.
- **Hold SPACE to reel, release to ease off.** Keep line tension in the green sweet spot:
  pin it in the red and the line snaps; let it go slack too long and the fish shakes free.
  Surging fish spike the tension — release!
- **L** — logbook. **B** — jetty shop (keys **1–5** buy). **M** — sound on/off.

## What makes it different

- **14 real Indonesian species** — gabus, toman, lele, nila, sepat, betok, mujair, patin,
  baung, belida, gurame, haruan, silver arwana and the legendary tapah — each with its own
  habitat (cast distance), active hours, size range, market price, body pattern and fight strength.
- **A living day**: dawn → midday → dusk → night in ~3 minutes, sky/sun/moon/mist following the clock.
  Snakeheads bite at dawn; catfish and tapah only come out after dark.
- **Weather-driven bites**: clear, cloudy, drizzle and rain roll each phase; rain greys the sky,
  stipples the water, patters in the audio — and wakes the fish up (up to 1.5× bite rate).
- **Tension reel fight**: stamina, distance, surges, slack escapes and line snaps, all readable
  on one meter with slack / sweet-spot / snap zones.
- **Progression**: daily quests, a 14-species logbook with silhouettes and records, and a shop
  (rod / reel / line / bait, 3 tiers each) where every upgrade changes a real mechanic number.
- **Synthesized audio**: cast whoosh, bobber plip, reel clicks, splashes, dawn birds, rain —
  pure WebAudio, zero files. Progress saves to `localStorage`.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the entry output + dossier.json
```

Screenshot scenes are deterministic renders of the game itself:
`?shot=cast|fight|catch|logshop&seed=1` (see `shots.json`).

## Layout

`game/src/` — `config` (palette/layout/seeded RNG), `species` (14 fish + drawing),
`weather`, `world` (day clock/sky), `fishing` (cast/bite/fight), `shop`, `logbook`,
`quests`, `audio` (WebAudio synth), `save`, `render`, `input`, `main` (state machine).

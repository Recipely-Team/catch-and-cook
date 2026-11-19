---
name: add-content
description: Adding or changing Catch & Cook content — orders, ingredients, the grumpy sprouts, power-ups (magnet, slow-mo, heart) and the difficulty curve in src/game/orders.ts, with the tests that must pass. Use for any gameplay content or balance change.
---

# Adding orders, foods and power-ups

- **Data and rules**: `src/game/orders.ts` — orders (what the bowl needs), spawn weights, speeds, the `Power` kinds and `POWER_SECONDS`; feel constants (`Feel.maxHearts`, …) beside them.
- **Art**: sprites in `src/art/` (`sprite-art.ts` for power-ups); keep everything in the atlas (see `phaser-performance`).
- **Play scene**: `src/scenes/play-scene.ts` spawns, catches and scores; HUD hearts/score respect `HOST_CLOSE_ROOM` when hosted.
- **Balance**: an order should be finishable at the current speed with one miss; power-ups appear rarely enough to feel like a treat.
- **Tests**: `npx vitest run` — orders complete, power-up durations, difficulty ramps.
- **Check it plays** in a landscape phone viewport (drag and tilt), then deploy with the `recipely-host` skill.

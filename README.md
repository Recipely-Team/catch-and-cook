# Catch & Cook

An endless catching game starring Recipely's chef. Orders come in (Caprese Salad, Mushroom
Omelette, Margherita, Berry Pancakes, Garden Frittata); the chef holds a bowl over their head and
catches what the order needs while dodging grumpy sprouts. Every finished dish speeds things up.

Second game of the Recipely game platform (PR #688, `docs/games-architecture-research.md`), and the
test of its sensor decision: **tilt steering uses the WebView's standard `deviceorientation`
event, not a native bridge** (`src/systems/tilt.ts`).

## Run

```bash
npm install
npm run dev      # keyboard ← → / A D, or drag; on a phone turn "Tilt" on in the menu
npm test         # order rules, pacing and drop mix (vitest)
npm run build
```

## Controls

| Input | How |
|---|---|
| Tilt | Title → "Tilt: on" (iOS asks once, inside that tap). The angle at "Play" counts as level; 2.5° dead zone, full speed at 22° |
| Drag | Touch anywhere below the HUD; the chef eases under the finger |
| Keys | ← → or A D |

## Shared with Kitchen Dash

`src/art/*`, `src/chef/*` (the app's chef rig), `src/systems/sfx.ts`, `src/systems/game-kit.ts`,
`src/scenes/ui.ts` are copies from `recipely-game-kitchen`. When a third game arrives they should
move into one shared package (e.g. `@recipely/game-kit`).

## Measured (desktop Chrome, 2026-11-18)

- 60 fps with drops falling, WebGL.
- Auto-player (steers to needed food, away from sprouts): 3 dishes, 1665 points in 30 s, no hearts lost.
- Sprout-catching run ends the game on the third sprout; "New best" and the result card show.
- Synthetic orientation events: 3° → 0 (dead zone), 14° → 0.44, 25° → 1.0, −12° → −0.64; the chef
  moved right then left with the tilt.

Not yet measured: a real phone's sensor latency and feel (the plan's Phase 1 device test).

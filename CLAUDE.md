# CLAUDE.md — Catch & Cook

An endless catching game (Phaser 4, TypeScript, Vite) starring the Recipely chef: fill the orders, dodge
the grumpy sprouts. An independent system on Cloudflare Pages (`recipely-catch-cook.pages.dev`), opened
inside the Recipely app in landscape.

## Layout
- `src/game/orders.ts` — orders, foods, power-ups, difficulty (pure, unit-tested).
- `src/scenes/` — menus and the play scene (drag, keys, or tilt via `deviceorientation`).
- `src/systems/` — `game-kit.ts` (Recipely host bridge, `HOST_CLOSE_ROOM`), `view.ts` (render scale), sfx, tilt.
- `src/chef/` — the Recipely chef rig (`npm run chef`), repainted in place with the player's look.
- `docs/research/` — performance research with sources.

## Commands
`npm run dev` · `npm run check` (typecheck + lint + tests) · `npm run build` · deploy: see the `recipely-host` skill.
CI runs `check`, `build` and `check:size` (JS gzip budget 440 KB — raise it only as a stated decision) on every PR and push to `main`.
Lint (`eslint.config.js`) is the games' shared readability block; files over 300 lines are listed there and the list only shrinks.

## Rules
- **Deploying is going live**: a Pages deploy reaches every installed Recipely app on its next open.
- **Keep the top-left free when hosted** (the app's close button).
- **Outside services** (GitHub, Cloudflare, Firebase, stores…): never poll, never create repos or accounts, few and batched writes — the owner's GitHub account was suspended twice in Nov 2026 for automated activity. Limits and rules: `~/.claude/docs/third-party-limits.md`, enforced by the `github-guard` / `services-guard` hooks. A Pages deploy counts too: batch changes into one deploy.
- English only in code, comments and docs.

## Skills (`.claude/skills/`)
| Skill | Use when |
|---|---|
| `phaser-performance` | rendering, textures, HUD text, scenes, stutter |
| `add-content` | orders, foods, power-ups, balance |
| `recipely-host` | Game Kit, launch token, close-button room, deploy, catalogue row |

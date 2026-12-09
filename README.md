<div align="center">

# 🥣 Catch & Cook

### Fill the orders. Dodge the grumpy sprouts.

The Recipely chef holds a bowl over their head while ingredients rain into the kitchen.<br/>
Catch what the order needs, skip the sprouts, and keep up as every dish speeds things up.

[![Play now](https://img.shields.io/badge/play-recipely--catch--cook.pages.dev-E0663A?style=for-the-badge&labelColor=5A3424)](https://recipely-catch-cook.pages.dev)
&nbsp;
![Phaser 4](https://img.shields.io/badge/Phaser-4.2-5A3424?style=for-the-badge)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-5A3424?style=for-the-badge&logo=typescript&logoColor=FFC93C)
![Tilt](https://img.shields.io/badge/steer-tilt%20·%20drag%20·%20keys-5A3424?style=for-the-badge)
[![License AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-5A3424?style=for-the-badge)](#license)

<br/>

<img src="docs/screenshots/play.jpg" alt="The chef with a bowl over their head under falling cheese, with a Margherita order card at the top" width="860" />

</div>

<br/>

## The game

<table>
<tr>
<td width="33%" valign="top">

**🧾 Follow the order**<br/>
The card at the top names a dish and counts what it still needs. Catch those and the dish is done.

</td>
<td width="33%" valign="top">

**😠 Mind the sprouts**<br/>
A grumpy sprout in the bowl costs a heart. Three, and the kitchen closes.

</td>
<td width="33%" valign="top">

**🔥 Keep the combo**<br/>
Needed ingredients in a row raise the multiplier up to ×5. Stars are a bonus. Each dish makes the rain faster.

</td>
</tr>
</table>

<div align="center">
<img src="docs/screenshots/title.jpg" alt="The title screen: the chef holding a bowl, ingredients floating, Tilt and Play buttons" width="70%" />
</div>

### Power-ups

After the first dish, glowing power-ups start to fall now and then:

| | Power-up | Effect |
|---|---|---|
| 🧲 | Magnet | For 6 s, the ingredients your order still needs drift towards the bowl |
| ⏱ | Slow-mo | For 5 s, everything falls at half speed |
| ❤️ | Heart | Gives back one heart |

### The menu

Caprese Salad · Mushroom Omelette · Margherita · Berry Pancakes · Garden Frittata

### Steering

| | How |
|---|---|
| **Tilt** | On a phone, turn *Tilt* on in the menu (iOS asks once). However you hold the phone when you press *Play* counts as level; a small tilt does nothing, about 22° is full speed |
| **Drag** | Touch anywhere below the order card; the chef glides under your finger |
| **Keys** | ← → or A D |

Tilt reads the browser's standard `deviceorientation` event (`src/systems/tilt.ts`). There is no
native code: the same build steers by tilt inside the Recipely app and in a phone's browser.

<br/>

## Made for Recipely

Catch & Cook runs inside the [Recipely](https://github.com/Recipely-Team/recipely) app and on the
open web. It shares its foundations with [Kitchen Dash](https://github.com/Recipely-Team/kitchen-dash):

- **Your chef**, drawn by the app's own rig and redrawn when the app sends your outfit.
- **Game Kit v1** messages to talk to the app (`ready`, `score.submit`, `haptic`, `exit` out;
  `launch`, `pause`, `chefChanged` in), with browser fallbacks outside it.
- **Sharp rendering** on high-density screens (`src/systems/view.ts`), vector art rasterised at 2×,
  synthesised sound and a bundled rounded font. No image or audio files.

### Inside the app

The Recipely app lists the game from its server catalogue and opens it full screen in landscape.
A deploy here reaches every installed app on its next open — no app release. Inside the app the
hearts and score move right to leave room for the app's close button.

## Languages

All 14 Recipely app languages. The game uses the app's language from the launch message, or the browser's outside the app. Every string is a row in `src/i18n.ts` (shared with Kitchen Dash); `tests/i18n.test.ts` checks each row has all 14 languages and the same placeholders.

## Run it

```bash
npm install
npm run dev        # local server, reachable from a phone on the same network
npm test           # order rules, pacing and the drop mix
npm run build      # dist/: one page, one script, the font
```

| Area | Where |
|---|---|
| Orders, pacing, drops | `src/game/orders.ts` (pure, unit-tested) |
| The round | `src/scenes/play-scene.ts` |
| Tilt | `src/systems/tilt.ts` |
| Hosting | `public/_headers`: Cloudflare Pages with a strict Content-Security-Policy |

**Measured** on desktop Chrome: 60 fps with drops falling; 392 KB gzipped, engine included.
A scripted player finished 3 dishes in 30 seconds without losing a heart.

<br/>

## License

The code is [AGPL-3.0](LICENSE). The Recipely name, logo and chef character are trademarks of
Recipely and are not covered by the code licence.

<div align="center">
<br/>
<sub>Part of the <a href="https://github.com/Recipely-Team">Recipely Team</a> games · Report a vulnerability privately to <b>recep@recipely.net</b></sub>
</div>

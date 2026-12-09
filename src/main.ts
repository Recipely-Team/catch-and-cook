import { K } from './systems/view';
import * as Phaser from 'phaser';
import '@fontsource/baloo-2/800.css';
import { VIEW_HEIGHT, VIEW_WIDTH } from './config';
import { BootScene, OverScene, TitleScene } from './scenes/menus';
import { PauseScene, PlayScene } from './scenes/play-scene';
import { Tilt } from './systems/tilt';

/** Catch & Cook — an endless catching game for Recipely's chef. Height fixed at 720, width fills the screen. */
// The rounded game font ships with the game; text drawn before it loads would keep the fallback.
// Sample text pulls in the Latin-ext and Devanagari subsets too, so canvas text never draws a fallback glyph.
await document.fonts.load('800 32px "Baloo 2"', 'Aşğıçöüé अ').catch(() => undefined);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#2b1d17',
  scale: { mode: Phaser.Scale.EXPAND, autoCenter: Phaser.Scale.CENTER_BOTH, width: VIEW_WIDTH * K, height: VIEW_HEIGHT * K },
  input: { activePointers: 3 },
  render: { antialias: true, powerPreference: 'high-performance' },
  fps: { target: 60, smoothStep: true },
  scene: [BootScene, TitleScene, PlayScene, PauseScene, OverScene],
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) game.events.emit('kit-pause', true);
});

// Test hooks for an automated browser.
Object.assign(window as object, { __game: game, __tilt: Tilt });

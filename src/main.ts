import * as Phaser from 'phaser';
import { VIEW_HEIGHT, VIEW_WIDTH } from './config';
import { BootScene, OverScene, TitleScene } from './scenes/menus';
import { PauseScene, PlayScene } from './scenes/play-scene';
import { Tilt } from './systems/tilt';

/** Catch & Cook — an endless catching game for Recipely's chef. Height fixed at 720, width fills the screen. */
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#2b1d17',
  scale: { mode: Phaser.Scale.EXPAND, autoCenter: Phaser.Scale.CENTER_BOTH, width: VIEW_WIDTH, height: VIEW_HEIGHT },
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

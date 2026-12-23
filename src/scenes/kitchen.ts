import { fit } from '../systems/view';
import type * as Phaser from 'phaser';
import { Feel } from '../config';
import { SS } from '../systems/textures';

/** The shared kitchen backdrop: tiled wall, a sunset window, utensils, and the counter the chef walks on. */
export const drawKitchen = (scene: Phaser.Scene, withUtensils = true): void => {
  const { W, H } = fit(scene);
  scene.add.tileSprite(0, 0, W * SS, H * SS, 'wall').setOrigin(0).setScale(1 / SS);
  const shade = scene.add.graphics();
  shade.fillGradientStyle(0xffffff, 0xffffff, 0x7a4a2a, 0x7a4a2a, 0, 0, 0.2, 0.2).fillRect(0, 0, W, H);
  scene.add.image(W * 0.16, 150, 'window').setOrigin(0.5, 0).setScale(1 / SS).setAlpha(0.9);
  if (withUtensils) scene.add.image(W * 0.84, 130, 'utensils').setOrigin(0.5, 0).setScale(1 / SS).setAlpha(0.55);
  const top = H - Feel.counterHeight;
  const c = scene.add.graphics();
  c.fillStyle(0x9c5b2c).fillRect(0, top - 2, W, 30);
  c.fillGradientStyle(0xe9a866, 0xe9a866, 0xc77b3e, 0xc77b3e, 1).fillRect(0, top, W, 26);
  c.fillStyle(0xffe2bc, 0.85).fillRect(0, top + 4, W, 4);
  c.fillStyle(0x7a4a2a, 0.3).fillRect(0, top + 26, W, 8);
  c.fillStyle(0xfff6ea).fillRect(0, top + 34, W, H - top);
  for (let x = 16; x < W; x += 168) {
    c.fillStyle(0xfff9f1).fillRoundedRect(x, top + 46, 150, H - top - 56, 12);
    c.lineStyle(3, 0xead3b6).strokeRoundedRect(x, top + 46, 150, H - top - 56, 12);
    c.fillStyle(0xd9a877).fillRoundedRect(x + 59, top + 60, 32, 8, 4);
  }
};

import { setLocale, t } from '../i18n';
import { fit, viewSize } from '../systems/view';
import * as Phaser from 'phaser';
import { SS, buildChefTextures, buildTextures } from '../systems/textures';
import { Sfx } from '../systems/sfx';
import { Tilt } from '../systems/tilt';
import { GameKit } from '../systems/game-kit';
import { drawKitchen } from './kitchen';
import { button, card, label } from './ui';

const S = 1 / SS;
const BEST = 'catch-cook-best';
const readBest = (): number => {
  try {
    return Number(localStorage.getItem(BEST) ?? 0) || 0;
  } catch {
    return 0;
  }
};

/** Rasterises the art, wires Game Kit, opens the title. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    const v = fit(this);
    const msg = label(this, v.W / 2, v.H / 2, t('cc.loading'), 30);
    void buildTextures(this).then(() => {
      msg.destroy();
      GameKit.on((m) => {
        if (m.type === 'launch') {
          if (m.payload.settings?.sound === false) Sfx.setMuted(true);
          if (m.payload.chef !== undefined) void buildChefTextures(this, m.payload.chef);
          // The app's language: redraw the title screen in it if that is what is showing.
          if (setLocale(m.payload.locale) && this.scene.isActive('title')) this.scene.get('title').scene.restart();
        } else if (m.type === 'chefChanged') void buildChefTextures(this, m.payload.chef);
        else if (m.type === 'pause') this.game.events.emit('kit-pause', true);
      });
      GameKit.ready();
      this.scene.start('title');
    });
  }
}

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('title');
  }

  create(): void {
    const { W, H } = viewSize(this);
    drawKitchen(this, false);
    const chef = this.add.image(W * 0.26, H - 146, 'chef-hello').setOrigin(0.5, 0.985).setScale(S * 2.1);
    this.add.image(W * 0.26, H - 146 - 262, 'bowl').setScale(S * 1.5);
    this.tweens.add({ targets: chef, scaleY: S * 2.16, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.InOut' });
    ['tomato', 'egg', 'basil', 'berry', 'cheese'].forEach((k, i) => {
      const it = this.add.image(W * 0.12 + i * W * 0.07, 40 + (i % 2) * 90, k).setScale(S * 1.1);
      this.tweens.add({ targets: it, y: it.y + 30, angle: 20, yoyo: true, repeat: -1, duration: 1100 + i * 170, ease: 'Sine.InOut' });
    });

    const cx = W * 0.64;
    label(this, cx, 120, 'Catch & Cook', 88, '#FFFFFF', '#E0663A');
    label(this, cx, 190, t('cc.tagline'), 26, '#5A3424', '#FFF4E6');
    card(this, cx, 320, 520, 150);
    label(this, cx, 280, t('cc.steer'), 24, '#5A3424', '#FFF4E6');
    const best = readBest();
    label(this, cx, 330, best > 0 ? t('cc.best', { n: best }) : t('cc.hint'), 28, '#B0703E', '#FFF4E6');

    const tiltText = (): string => (Tilt.isOn() ? t('cc.tiltOn') : t('cc.tiltOff'));
    const tiltBtn = button(
      this,
      cx - 150,
      H - 220,
      tiltText(),
      async () => {
        if (Tilt.isOn()) Tilt.disable();
        else await Tilt.enable();
        (tiltBtn.list[1] as Phaser.GameObjects.Text).setText(tiltText());
      },
      { w: 240, color: 0x8edb6a, size: 30 },
    );
    if (!Tilt.isSupported()) tiltBtn.setVisible(false);
    button(this, Tilt.isSupported() ? cx + 150 : cx, H - 220, t('play'), () => {
      Sfx.unlock();
      Tilt.recenter();
      this.cameras.main.fadeOut(200, 43, 29, 23);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('play'));
    }, { w: 240, size: 38 });
  }
}

export class OverScene extends Phaser.Scene {
  constructor() {
    super('over');
  }

  create(data: { score: number; orders: number; seconds: number }): void {
    const { W, H } = viewSize(this);
    drawKitchen(this);
    const best = readBest();
    const isBest = data.score > best;
    if (isBest) {
      try {
        localStorage.setItem(BEST, String(data.score));
      } catch {
        /* not remembered */
      }
    }
    card(this, W / 2, H / 2 - 20, 600, 470);
    this.add.image(W / 2, H / 2 - 210, data.orders > 0 ? 'chef-success' : 'chef-sorry').setScale(S * 1.05);
    label(this, W / 2, H / 2 - 120, isBest ? t('cc.newBest') : t('cc.closed'), 50, '#FFFFFF', '#E0663A');
    label(this, W / 2, H / 2 - 40, `${data.score}`, 72, '#FFC93C', '#7A4A2A');
    label(this, W / 2, H / 2 + 30, t('cc.summary', { n: data.orders, s: data.seconds }), 28, '#5A3424', '#FFF4E6');
    button(this, W / 2 - 130, H / 2 + 130, t('again'), () => {
      Tilt.recenter();
      this.scene.start('play');
    }, { w: 220, color: 0x8edb6a });
    button(this, W / 2 + 130, H / 2 + 130, t('menu'), () => this.scene.start('title'), { w: 220, color: 0x8fb8d9 });
  }
}

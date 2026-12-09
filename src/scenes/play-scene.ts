import { t, tl } from '../i18n';
import { fit, pointerView, viewSize } from '../systems/view';
import * as Phaser from 'phaser';
import { Feel } from '../config';
import { CHEF_WALK_FRAMES, SS } from '../systems/textures';
import { Sfx } from '../systems/sfx';
import { Tilt } from '../systems/tilt';
import { GameKit, HOST_CLOSE_ROOM } from '../systems/game-kit';
import { POWER_SECONDS, catchInto, missing, newOrder, nextDrop, pace, type Ingredient, type Order, type Power } from '../game/orders';
import { drawKitchen } from './kitchen';
import { button, card, label } from './ui';

const S = 1 / SS;

interface Falling {
  readonly img: Phaser.GameObjects.Image;
  readonly kind: 'food' | 'sprout' | 'star' | 'power';
  readonly item?: Ingredient;
  readonly power?: Power;
  readonly spin: number;
  vy: number;
}

/**
 * The game: the chef carries a bowl along the counter and catches what falls.
 *
 * - **Steering:** tilt (if turned on), else drag anywhere, else arrow keys / A-D. Drag puts the
 *   chef under the finger, eased so it never teleports.
 * - **Rules:** needed food fills the order (combo +1), other food is fine but resets the combo,
 *   a sprout in the bowl costs a heart, a star is a bonus. Every finished dish speeds things up.
 */
export class PlayScene extends Phaser.Scene {
  private chef!: Phaser.GameObjects.Image;
  private bowl!: Phaser.GameObjects.Image;
  private x = 0;
  private vx = 0;
  /** Walk-cycle phase: advances with the distance walked, so faster steps look faster. */
  private walkPhase = 0;
  private dragX: number | null = null;
  private falling: Falling[] = [];
  private order!: Order;
  private ordersDone = 0;
  private score = 0;
  private combo = 0;
  private hearts: number = Feel.maxHearts;
  private untilDrop = 600;
  private moodHold = 0;
  private isOver = false;
  private startedAt = 0;
  private magnetT = 0;
  private slowT = 0;
  private powerHud!: { icon: Phaser.GameObjects.Image; text: Phaser.GameObjects.Text };
  private keys?: Record<'left' | 'right' | 'a' | 'd', Phaser.Input.Keyboard.Key>;
  private hud!: {
    hearts: Phaser.GameObjects.Image[];
    score: Phaser.GameObjects.Text;
    combo: Phaser.GameObjects.Text;
    orderLayer: Phaser.GameObjects.Container;
  };
  private sparkles!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor() {
    super('play');
  }

  init(): void {
    this.falling = [];
    this.ordersDone = 0;
    this.score = 0;
    this.combo = 0;
    this.hearts = Feel.maxHearts;
    this.isOver = false;
    this.dragX = null;
    this.vx = 0;
    this.magnetT = 0;
    this.slowT = 0;
  }

  create(): void {
    const { W, H } = viewSize(this);
    drawKitchen(this);
    this.x = W / 2;
    const floor = H - Feel.counterHeight + 4;
    this.chef = this.add.image(this.x, floor, 'chef-idle').setOrigin(0.5, 0.985).setScale(S * 1.25).setDepth(10);
    this.bowl = this.add.image(this.x, floor - 160, 'bowl').setScale(S).setDepth(12);
    this.sparkles = this.add.particles(0, 0, 'sparkle', { lifespan: 500, speed: { min: 90, max: 240 }, scale: { start: 1, end: 0 }, emitting: false }).setDepth(20);

    const kb = this.input.keyboard;
    if (kb !== null) {
      const K = Phaser.Input.Keyboard.KeyCodes;
      this.keys = kb.addKeys({ left: K.LEFT, right: K.RIGHT, a: K.A, d: K.D }) as PlayScene['keys'];
    }
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      Sfx.unlock();
      const v = pointerView(p);
      if (v.y > 120) this.dragX = v.x;
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const v = pointerView(p);
      if (p.isDown && v.y > 120) this.dragX = v.x;
    });
    this.input.on('pointerup', () => (this.dragX = null));

    // Inside the Recipely app its close button sits top-left: the hearts and score start after it.
    const L = GameKit.isHosted() ? HOST_CLOSE_ROOM : 0;
    this.hud = {
      hearts: Array.from({ length: Feel.maxHearts }, (_, i) => this.add.image(L + 46 + i * 46, 44, 'heart').setScale(S * 1.15).setDepth(30)),
      score: label(this, L + 40, 100, '0', 34).setOrigin(0, 0.5).setDepth(30),
      combo: label(this, L + 40, 146, '', 26, '#FFC93C', '#7A4A2A').setOrigin(0, 0.5).setDepth(30),
      orderLayer: this.add.container(0, 0).setDepth(30),
    };
    button(this, W - 56, 50, 'II', () => this.togglePause(), { w: 72, h: 68, color: 0x8fb8d9, size: 30 }).setDepth(31);
    if (Tilt.isOn()) label(this, W - 150, 50, t('cc.tilt'), 22, '#5A3424', '#FFF4E6').setDepth(31);
    this.powerHud = {
      icon: this.add.image(W - 56, 128, 'magnet').setScale(S * 1.05).setDepth(31).setVisible(false),
      text: label(this, W - 56, 168, '', 22, '#FFFFFF', '#5A3424').setDepth(31),
    };

    this.order = newOrder(0);
    this.drawOrder(true);
    this.startedAt = this.time.now;
    this.cameras.main.fadeIn(300, 43, 29, 23);
    this.game.events.on('kit-pause', this.onKitPause, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off('kit-pause', this.onKitPause, this));
  }

  private onKitPause(on: boolean): void {
    if (on && !this.isOver && !this.scene.isPaused()) this.togglePause();
  }

  private togglePause(): void {
    if (this.isOver) return;
    this.scene.launch('pause');
    this.scene.pause();
  }

  override update(_t: number, delta: number): void {
    if (this.isOver) return;
    const dt = Math.min(delta, 34) / 1000;
    this.magnetT = Math.max(0, this.magnetT - dt);
    this.slowT = Math.max(0, this.slowT - dt);
    const slow = this.slowT > 0 ? 0.45 : 1;
    const active = this.magnetT > 0 ? 'magnet' : this.slowT > 0 ? 'slowmo' : null;
    this.powerHud.icon.setVisible(active !== null);
    if (active !== null) this.powerHud.icon.setTexture(active);
    this.powerHud.text.setText(active === null ? '' : `${Math.ceil(active === 'magnet' ? this.magnetT : this.slowT)}s`);
    const { W } = viewSize(this);
    const margin = 70;

    // Steering: tilt, then finger, then keys.
    let target = 0;
    const tilt = Tilt.value();
    if (Tilt.isOn() && Tilt.hasReading() && this.dragX === null) target = tilt * Feel.chefSpeed;
    else if (this.dragX !== null) target = Phaser.Math.Clamp((this.dragX - this.x) * 9, -Feel.chefSpeed * 1.3, Feel.chefSpeed * 1.3);
    else if (this.keys !== undefined) target = ((this.keys.right.isDown || this.keys.d.isDown ? 1 : 0) - (this.keys.left.isDown || this.keys.a.isDown ? 1 : 0)) * Feel.chefSpeed;
    const step = Feel.chefAccel * dt;
    this.vx += Phaser.Math.Clamp(target - this.vx, -step, step);
    this.x = Phaser.Math.Clamp(this.x + this.vx * dt, margin, W - margin);
    if (this.x === margin || this.x === W - margin) this.vx = 0;

    const lean = Phaser.Math.Clamp(this.vx / Feel.chefSpeed, -1, 1);
    const floor = viewSize(this).H - Feel.counterHeight + 4;
    const isWalking = Math.abs(lean) > 0.12;
    this.walkPhase += Math.abs(this.vx * dt) / 22;
    // The walk frames carry the step bounce; the old bob only remains as a light sway.
    const bob = isWalking ? 0 : Math.sin(this.time.now / 400) * 1.2;
    this.chef.setPosition(this.x, floor + bob).setRotation(lean * 0.1);
    if (Math.abs(lean) > 0.05) this.chef.setScale(S * 1.25 * Math.sign(lean), S * 1.25);
    this.bowl.setPosition(this.x + lean * 10, floor - 160 + bob).setRotation(lean * 0.08);
    this.moodHold = Math.max(0, this.moodHold - delta);
    if (this.moodHold === 0) {
      const key = isWalking ? `chef-walk-${Math.floor(this.walkPhase) % CHEF_WALK_FRAMES}` : 'chef-idle';
      if (this.chef.texture.key !== key) this.chef.setTexture(key);
    }

    // Drops.
    const p = pace(this.ordersDone);
    this.untilDrop -= delta * slow;
    if (this.untilDrop <= 0) {
      this.spawn(p.fall);
      this.untilDrop = p.every * (0.75 + Math.random() * 0.5);
    }
    const rimY = this.bowl.y - 22;
    const wanted = this.magnetT > 0 ? missing(this.order) : [];
    for (const f of this.falling) {
      f.vy = Math.min(f.vy + 300 * dt, p.fall * 1.25);
      f.img.y += f.vy * dt * slow;
      if (f.kind === 'food' && f.item !== undefined && wanted.includes(f.item) && f.img.y > 140) {
        const dx = this.bowl.x - f.img.x;
        f.img.x += Phaser.Math.Clamp(dx, -420 * dt, 420 * dt);
      }
      f.img.rotation += f.spin * dt;
      const inX = Math.abs(f.img.x - this.bowl.x) < Feel.bowlWidth / 2;
      if (f.img.active && f.img.y > rimY - 10 && f.img.y < rimY + 26 && inX) this.caught(f);
      else if (f.img.active && f.img.y > viewSize(this).H - Feel.counterHeight - 10) this.missed(f);
    }
    this.falling = this.falling.filter((f) => f.img.active);
  }

  private spawn(fall: number): void {
    const d = nextDrop(this.order, this.ordersDone);
    const key = d.kind === 'food' ? d.item : d.kind === 'power' ? d.power : d.kind;
    const x = Phaser.Math.Between(90, viewSize(this).W - 90);
    const img = this.add.image(x, -40, key).setScale(S * (d.kind === 'star' ? 1.3 : 1.1)).setDepth(8);
    if (d.kind === 'power') {
      img.setScale(S * 1.15);
      this.tweens.add({ targets: img, scale: S * 1.35, yoyo: true, repeat: -1, duration: 280 });
    }
    this.falling.push({ img, kind: d.kind, ...(d.kind === 'food' ? { item: d.item } : {}), ...(d.kind === 'power' ? { power: d.power } : {}), spin: d.kind === 'power' ? 0 : (Math.random() - 0.5) * 3, vy: fall * 0.6 });
  }

  private caught(f: Falling): void {
    const { x, y } = f.img;
    f.img.destroy();
    if (f.kind === 'sprout') {
      this.hearts--;
      this.combo = 0;
      this.chef.setTexture('chef-sorry');
      this.moodHold = 800;
      Sfx.hurt();
      GameKit.haptic('fail');
      this.cameras.main.shake(180, 0.008);
      this.hud.hearts.forEach((h, i) => h.setTexture(i < this.hearts ? 'heart' : 'heartEmpty'));
      if (this.hearts <= 0) this.endGame();
      this.drawCombo();
      return;
    }
    this.tweens.add({ targets: this.bowl, scaleY: S * 0.86, duration: 70, yoyo: true });
    if (f.kind === 'power' && f.power !== undefined) {
      const pw = f.power;
      if (pw === 'heartUp') {
        this.hearts = Math.min(Feel.maxHearts, this.hearts + 1);
        this.hud.hearts.forEach((h, i) => h.setTexture(i < this.hearts ? 'heart' : 'heartEmpty'));
      } else if (pw === 'magnet') this.magnetT = POWER_SECONDS.magnet;
      else this.slowT = POWER_SECONDS.slowmo;
      this.addScore(25, x, y, pw === 'magnet' ? t('cc.magnet') : pw === 'slowmo' ? t('cc.slow') : t('cc.heart'));
      this.chef.setTexture('chef-happy');
      this.moodHold = 700;
      Sfx.star();
      GameKit.haptic('light');
      this.sparkles.explode(14, x, y);
      return;
    }
    if (f.kind === 'star') {
      this.addScore(50 + this.combo * 5, x, y);
      Sfx.star();
      this.sparkles.explode(10, x, y);
      return;
    }
    const r = catchInto(this.order, f.item!);
    if (r === 'extra') {
      this.combo = 0;
      this.addScore(5, x, y);
      Sfx.land();
    } else {
      this.combo++;
      this.addScore(20 * Math.min(5, 1 + Math.floor(this.combo / 3)), x, y);
      Sfx.ingredient();
      GameKit.haptic('light');
      this.sparkles.explode(8, x, y);
      if (r === 'done') this.finishOrder();
    }
    this.drawOrder(false);
    this.drawCombo();
  }

  private missed(f: Falling): void {
    const img = f.img;
    img.setActive(false);
    this.tweens.add({ targets: img, scaleY: S * 0.4, scaleX: S * 1.4, y: img.y + 12, alpha: 0, duration: 260, onComplete: () => img.destroy() });
  }

  private finishOrder(): void {
    this.ordersDone++;
    const bonus = 150 + this.ordersDone * 25;
    this.addScore(bonus, this.bowl.x, this.bowl.y - 80, `${this.order.recipe.name}! +${bonus}`);
    this.chef.setTexture('chef-success');
    this.moodHold = 1200;
    Sfx.win();
    GameKit.haptic('success');
    this.add
      .particles(this.bowl.x, this.bowl.y - 30, 'sparkle', { lifespan: 1000, speed: { min: 200, max: 480 }, angle: { min: 220, max: 320 }, gravityY: 700, scale: { start: 1.3, end: 0 }, tint: [0xffd24a, 0xff8a6b, 0x8edb6a, 0xff9cc6], emitting: false })
      .setDepth(20)
      .explode(40);
    this.order = newOrder(this.ordersDone);
    this.time.delayedCall(10, () => this.drawOrder(true));
  }

  private addScore(n: number, x: number, y: number, text = `+${n}`): void {
    this.score += n;
    this.hud.score.setText(String(this.score));
    const pop = label(this, x, y, text, text.length > 5 ? 34 : 26, '#FFFFFF', '#E0663A').setDepth(25);
    this.tweens.add({ targets: pop, y: y - 70, alpha: 0, duration: text.length > 5 ? 1300 : 700, ease: 'Quad.Out', onComplete: () => pop.destroy() });
  }

  private drawCombo(): void {
    this.hud.combo.setText(this.combo >= 3 ? t('cc.combo', { n: Math.min(5, 1 + Math.floor(this.combo / 3)) }) : '');
  }

  /** The order card at the top: recipe name and each ingredient with how many are still needed. */
  private drawOrder(isNew: boolean): void {
    const L = this.hud.orderLayer;
    L.removeAll(true);
    const { W } = viewSize(this);
    const entries = Object.entries(this.order.recipe.needs) as [Ingredient, number][];
    const name = label(this, 0, 0, tl(this.order.recipe.name), 26, '#B0703E', '#FFF4E6');
    const w = Math.max(name.width + 40, entries.length * 78 + 30);
    L.add(card(this, W / 2, 70, w, 124, 22));
    name.setPosition(W / 2, 30);
    L.add(name);
    entries.forEach(([k, n], i) => {
      const x = W / 2 + (i - (entries.length - 1) / 2) * 78;
      const have = this.order.got[k] ?? 0;
      const img = this.add.image(x, 78, k).setScale(S * 0.85);
      if (have >= n) img.setAlpha(0.35);
      L.add(img);
      L.add(label(this, x + 20, 108, have >= n ? '✓' : `${n - have}`, 22, have >= n ? '#3E9B3A' : '#5A3424', '#FFF4E6'));
    });
    if (isNew) this.tweens.add({ targets: L, y: { from: -40, to: 0 }, alpha: { from: 0, to: 1 }, duration: 350, ease: 'Back.Out' });
  }

  private endGame(): void {
    this.isOver = true;
    const seconds = Math.round((this.time.now - this.startedAt) / 1000);
    GameKit.submitScore('catch-endless', this.score, { durationMs: seconds * 1000, stars: 0, ingredients: this.ordersDone, hits: Feel.maxHearts });
    this.time.delayedCall(700, () => this.scene.start('over', { score: this.score, orders: this.ordersDone, seconds }));
  }
}

/** Pause card over the frozen game. */
export class PauseScene extends Phaser.Scene {
  constructor() {
    super('pause');
  }

  create(): void {
    const { W, H } = fit(this);
    this.add.rectangle(W / 2, H / 2, W, H, 0x2b1d17, 0.55).setInteractive();
    card(this, W / 2, H / 2, 440, 340);
    label(this, W / 2, H / 2 - 110, t('paused'), 50);
    button(this, W / 2, H / 2 - 10, t('resume'), () => {
      this.scene.stop();
      this.scene.resume('play');
    });
    button(this, W / 2, H / 2 + 85, t('menu'), () => {
      this.scene.stop('play');
      this.scene.start('title');
    }, { color: 0x8fb8d9 });
  }
}

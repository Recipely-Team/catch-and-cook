import * as Phaser from 'phaser';
import { spriteArt, type SpriteArt } from '../art/sprite-art';
import { themes, utensilsArt, wallArt, windowArt } from '../art/backdrop-art';
import { chefSvg, chefWalkSvg, defaultChefLook } from '../chef/chef-art.generated.js';

/** Art is rasterised at 2× and drawn at ½ so it is sharp on phone screens. */
export const SS = 2;
export const CHEF_W = 96;
export const CHEF_H = Math.round((CHEF_W * 276) / 240);
const MOODS = ['idle', 'happy', 'surprised', 'sorry', 'success', 'hello'] as const;
/** Walk-cycle frames (`chef-walk-0` … `chef-walk-3`): feet step, body bobs, arms swing. */
export const CHEF_WALK_FRAMES = 4;

const bowl: SpriteArt = {
  w: 150,
  h: 74,
  svg: `<svg xmlns="http://www.w3.org/2000/svg" width="150" height="74" viewBox="0 0 150 74"><defs>
    <linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ED8F5"/><stop offset="1" stop-color="#4E9CC8"/></linearGradient></defs>
    <path d="M6 16 Q10 70 75 70 Q140 70 144 16 Z" fill="url(#b)" stroke="#2F6F95" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="75" cy="16" rx="70" ry="11" fill="#E8F7FF" stroke="#2F6F95" stroke-width="3"/>
    <ellipse cx="75" cy="17" rx="60" ry="6" fill="#3A7FA8" opacity="0.35"/>
    <path d="M22 32 Q30 56 60 62" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.6"/>
    <path d="M58 44 h34" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.8"/></svg>`,
};

const sized = (svg: string, w: number, h: number): string => svg.replace(/<svg([^>]*?)width="[^"]*"([^>]*?)height="[^"]*"/, `<svg$1width="${w}"$2height="${h}"`);

const loadImage = (svg: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('svg failed'));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });

const add = (scene: Phaser.Scene, key: string, svg: string, w: number, h: number): Promise<void> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (scene.textures.exists(key)) scene.textures.remove(key);
      scene.textures.addImage(key, img);
      resolve();
    };
    img.onerror = () => reject(new Error(`svg ${key}`));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sized(svg, w * SS, h * SS))}`;
  });

/**
 * Chef textures for one look; called again when the app sends a new look (Game Kit `launch`,
 * `chefChanged`). Each mood is a canvas texture that is repainted in place: removing a texture that
 * images on screen still use crashes Phaser ("reading 'resolution'"), so the key never goes away.
 */
export const buildChefTextures = async (scene: Phaser.Scene, look: unknown = defaultChefLook): Promise<void> => {
  const w = CHEF_W * SS;
  const h = CHEF_H * SS;
  const frames: { key: string; svg: string }[] = [
    ...MOODS.map((mood) => ({ key: `chef-${mood}`, svg: chefSvg(look, mood) })),
    ...Array.from({ length: CHEF_WALK_FRAMES }, (_, i) => ({ key: `chef-walk-${i}`, svg: chefWalkSvg(look, i) })),
  ];
  const imgs = await Promise.all(frames.map((f) => loadImage(sized(f.svg.replace('<svg ', `<svg width="${CHEF_W}" height="${CHEF_H}" `), w, h))));
  frames.forEach(({ key }, i) => {
    const img = imgs[i];
    if (img === undefined) return;
    const existing = scene.textures.exists(key) ? scene.textures.get(key) : null;
    if (existing !== null && !(existing instanceof Phaser.Textures.CanvasTexture)) return;
    const tex = existing ?? scene.textures.createCanvas(key, w, h);
    if (tex === null) return;
    tex.context.clearRect(0, 0, w, h);
    tex.context.drawImage(img, 0, 0, w, h);
    tex.refresh();
  });
};

export const buildTextures = async (scene: Phaser.Scene): Promise<void> => {
  const jobs: Promise<unknown>[] = Object.entries(spriteArt).map(([k, a]) => add(scene, k, a.svg, a.w, a.h));
  jobs.push(add(scene, 'bowl', bowl.svg, bowl.w, bowl.h));
  jobs.push(add(scene, 'wall', wallArt(themes.morning).svg, 256, 256), add(scene, 'window', windowArt(themes.sunset).svg, 260, 220), add(scene, 'utensils', utensilsArt().svg, 300, 170));
  jobs.push(buildChefTextures(scene));
  await Promise.all(jobs);
};

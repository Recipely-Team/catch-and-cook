import { describe, expect, it } from 'vitest';
import { RECIPES, catchInto, missing, newOrder, nextDrop, pace } from '../src/game/orders';

describe('orders', () => {
  it('counts needed ingredients and finishes the dish on the last one', () => {
    const o = newOrder(0);
    expect(catchInto(o, 'tomato')).toBe('needed');
    expect(catchInto(o, 'tomato')).toBe('needed');
    expect(catchInto(o, 'tomato')).toBe('extra');
    expect(catchInto(o, 'egg')).toBe('extra');
    expect(catchInto(o, 'basil')).toBe('needed');
    expect(catchInto(o, 'cheese')).toBe('done');
    expect(missing(o)).toEqual([]);
  });

  it('cycles through every recipe', () => {
    expect(RECIPES.map((_, i) => newOrder(i).recipe.name)).toEqual(RECIPES.map((r) => r.name));
    expect(newOrder(RECIPES.length).recipe).toBe(RECIPES[0]);
  });

  it('gets faster but never unplayable', () => {
    expect(pace(0).fall).toBeLessThan(pace(5).fall);
    expect(pace(100).fall).toBeLessThanOrEqual(640);
    expect(pace(100).every).toBeGreaterThanOrEqual(380);
  });

  it('drops mostly what the order still needs', () => {
    let seed = 1;
    const rnd = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const o = newOrder(1);
    const drops = Array.from({ length: 2000 }, () => nextDrop(o, 0, rnd));
    const needed = drops.filter((d) => d.kind === 'food' && (d.item === 'egg' || d.item === 'mushroom')).length;
    const sprouts = drops.filter((d) => d.kind === 'sprout').length;
    expect(needed / drops.length).toBeGreaterThan(0.4);
    expect(sprouts / drops.length).toBeGreaterThan(0.06);
    expect(sprouts / drops.length).toBeLessThan(0.14);
  });
});

describe('power-ups', () => {
  it('never drop before the first dish, and drop now and then after it', () => {
    let seed = 7;
    const rnd = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const o = newOrder(0);
    expect(Array.from({ length: 2000 }, () => nextDrop(o, 0, rnd)).some((d) => d.kind === 'power')).toBe(false);
    const later = Array.from({ length: 4000 }, () => nextDrop(o, 3, rnd));
    const powers = later.filter((d) => d.kind === 'power').length / later.length;
    expect(powers).toBeGreaterThan(0.03);
    expect(powers).toBeLessThan(0.08);
  });
});

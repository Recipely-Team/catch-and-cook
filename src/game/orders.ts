/** Ingredients that fall; the same art as Kitchen Dash. */
export type Ingredient = 'tomato' | 'cheese' | 'basil' | 'mushroom' | 'egg' | 'berry' | 'flour' | 'milk';
export const INGREDIENTS: readonly Ingredient[] = ['tomato', 'cheese', 'basil', 'mushroom', 'egg', 'berry', 'flour', 'milk'];

export interface Recipe {
  readonly name: string;
  readonly needs: Readonly<Partial<Record<Ingredient, number>>>;
}

/** Recipes the orders come from; a later recipe needs more items. */
export const RECIPES: readonly Recipe[] = [
  { name: 'Caprese Salad', needs: { tomato: 2, basil: 1, cheese: 1 } },
  { name: 'Mushroom Omelette', needs: { egg: 2, mushroom: 2 } },
  { name: 'Margherita', needs: { tomato: 2, cheese: 2, basil: 1 } },
  { name: 'Berry Pancakes', needs: { egg: 1, milk: 1, flour: 1, berry: 2 } },
  { name: 'Garden Frittata', needs: { egg: 2, mushroom: 1, basil: 1, cheese: 1, tomato: 1 } },
];

export interface Order {
  readonly recipe: Recipe;
  readonly got: Partial<Record<Ingredient, number>>;
}

export type CatchResult = 'needed' | 'extra' | 'done';

export const newOrder = (index: number): Order => ({ recipe: RECIPES[index % RECIPES.length]!, got: {} });

export const missing = (o: Order): Ingredient[] =>
  (Object.entries(o.recipe.needs) as [Ingredient, number][]).filter(([k, n]) => (o.got[k] ?? 0) < n).map(([k]) => k);

/** Puts one caught ingredient into the order. Returns whether it was needed and whether the dish is done. */
export const catchInto = (o: Order, item: Ingredient): CatchResult => {
  const need = o.recipe.needs[item] ?? 0;
  const have = o.got[item] ?? 0;
  if (have >= need) return 'extra';
  o.got[item] = have + 1;
  return missing(o).length === 0 ? 'done' : 'needed';
};

/** Difficulty for the n-th order: fall speed (px/s) and time between drops (ms). */
export const pace = (ordersDone: number): { fall: number; every: number } => ({
  fall: Math.min(640, 250 + ordersDone * 32),
  every: Math.max(380, 950 - ordersDone * 60),
});

/** What drops next: mostly what the order still needs, then other food, sprouts, stars. */
export type Drop = { kind: 'food'; item: Ingredient } | { kind: 'sprout' } | { kind: 'star' };

export const nextDrop = (o: Order, ordersDone: number, rnd: () => number = Math.random): Drop => {
  const r = rnd();
  const sproutChance = Math.min(0.26, 0.1 + ordersDone * 0.02);
  if (r < sproutChance) return { kind: 'sprout' };
  if (r < sproutChance + 0.08) return { kind: 'star' };
  const need = missing(o);
  if (need.length > 0 && rnd() < 0.62) return { kind: 'food', item: need[Math.floor(rnd() * need.length)]! };
  return { kind: 'food', item: INGREDIENTS[Math.floor(rnd() * INGREDIENTS.length)]! };
};

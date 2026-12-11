import type { AiMealPlanItem } from './interfaces/ai.interfaces';

export interface PlannerMenuItem {
  menuItemId: string;
  name: string;
  price: number;
  image: string | null;
  categoryName: string;
  description?: string;
}

export interface PlannerCombo {
  items: AiMealPlanItem[];
  subtotal: number;
  peopleCovered: number;
}

const MAIN_PATTERN = /biryani|karahi|karhai|burger|pizza|tikka|boti|kabab|kebab|seekh|wrap|pulao|broast|shawarma|chicken|beef|mutton|thali|plate|roll|steak|sandwich|pasta|nihari|haleem|qorma|curry/i;
const NON_VEG_PATTERN = /chicken|beef|mutton|fish|prawn|kabab|kebab|tikka|boti|seekh|biryani|karahi|broast|shawarma|nihari|haleem|qorma/i;

export function isMainDish(item: PlannerMenuItem): boolean {
  return MAIN_PATTERN.test(`${item.name} ${item.categoryName}`);
}

export function isLikelyVegetarian(item: PlannerMenuItem): boolean {
  return !NON_VEG_PATTERN.test(`${item.name} ${item.description || ''} ${item.categoryName}`);
}

export function buildBudgetCombos(
  items: PlannerMenuItem[],
  people: number,
  maxSubtotal: number,
  options: { preference?: string; mealType?: string } = {},
): PlannerCombo[] {
  const safePeople = Math.max(1, Math.min(people, 20));
  const safeBudget = Math.max(0, maxSubtotal);
  if (!items.length || safeBudget <= 0) return [];

  let pool = items.filter((item) => item.price > 0 && item.price <= safeBudget);
  if (options.preference && /veg|vegetarian|سبزی/.test(options.preference)) {
    const vegetarian = pool.filter(isLikelyVegetarian);
    if (vegetarian.length) pool = vegetarian;
  }
  if (options.preference && /chicken/.test(options.preference)) {
    pool = [...pool].sort((a, b) => Number(/chicken/i.test(b.name)) - Number(/chicken/i.test(a.name)) || a.price - b.price);
  }

  const mains = pool.filter(isMainDish).sort((a, b) => a.price - b.price || b.name.localeCompare(a.name));
  const others = pool.filter((item) => !isMainDish(item)).sort((a, b) => a.price - b.price);
  const byPrice = [...pool].sort((a, b) => a.price - b.price);
  if (!byPrice.length) return [];

  const combos = new Map<string, PlannerCombo>();

  const add = (lines: { item: PlannerMenuItem; quantity: number }[]) => {
    const merged = new Map<string, { item: PlannerMenuItem; quantity: number }>();
    for (const line of lines) {
      if (line.quantity <= 0) continue;
      const current = merged.get(line.item.menuItemId);
      if (current) current.quantity += line.quantity;
      else merged.set(line.item.menuItemId, { item: line.item, quantity: line.quantity });
    }
    if (!merged.size) return;
    const normalized = [...merged.values()];
    const subtotal = normalized.reduce((sum, line) => sum + line.item.price * line.quantity, 0);
    if (subtotal > safeBudget) return;
    const peopleCovered = normalized.reduce((sum, line) => sum + line.quantity, 0);
    const itemsOut: AiMealPlanItem[] = normalized.map((line) => ({
      menuItemId: line.item.menuItemId,
      name: line.item.name,
      price: line.item.price,
      quantity: line.quantity,
      image: line.item.image,
      lineTotal: line.item.price * line.quantity,
    }));
    const key = itemsOut
      .map((item) => `${item.menuItemId}:${item.quantity}`)
      .sort()
      .join('|');
    if (!combos.has(key)) combos.set(key, { items: itemsOut, subtotal, peopleCovered });
  };

  // 1) One inexpensive main dish for each person.
  for (const main of mains.slice(0, 6)) {
    for (let quantity = safePeople; quantity >= 1; quantity -= 1) {
      add([{ item: main, quantity }]);
    }
  }

  // 2) A single affordable dish (fallback when no category looks like a main).
  for (const item of byPrice.slice(0, 4)) {
    for (let quantity = safePeople; quantity >= 1; quantity -= 1) {
      add([{ item, quantity }]);
    }
  }

  // 3) Variety: different mains, one serving at a time, then a side/drink if room remains.
  if (mains.length) {
    const chosen = mains.slice(0, Math.min(6, safePeople));
    const lines = chosen.map((item) => ({ item, quantity: 1 }));
    add(lines);
    for (let peopleCount = lines.length + 1; peopleCount <= safePeople; peopleCount += 1) {
      const currentSubtotal = lines.reduce((sum, line) => sum + line.item.price * line.quantity, 0);
      const cheapest = mains.find((item) => currentSubtotal + item.price <= safeBudget);
      if (!cheapest) break;
      const existing = lines.find((line) => line.item.menuItemId === cheapest.menuItemId);
      if (existing) existing.quantity += 1;
      else lines.push({ item: cheapest, quantity: 1 });
    }
    add(lines);
    for (const extra of others.slice(0, 2)) add([...lines, { item: extra, quantity: 1 }]);
  }

  // 4) Shared family style: two mains split between the group.
  for (const first of mains.slice(0, 4)) {
    for (const second of mains.slice(0, 4)) {
      if (first.menuItemId === second.menuItemId) continue;
      add([
        { item: first, quantity: Math.max(1, Math.ceil(safePeople / 2)) },
        { item: second, quantity: Math.max(1, Math.floor(safePeople / 2)) },
      ]);
    }
  }

  // 5) A main plus the cheapest side or drink.
  for (const main of mains.slice(0, 4)) {
    for (const extra of others.slice(0, 2)) {
      for (let quantity = safePeople; quantity >= 1; quantity -= 1) {
        add([
          { item: main, quantity },
          { item: extra, quantity: 1 },
        ]);
      }
    }
  }

  // 6) Two different affordable items for smaller groups.
  for (const first of byPrice.slice(0, 5)) {
    for (const second of byPrice.slice(0, 5)) {
      if (first.menuItemId === second.menuItemId) continue;
      add([
        { item: first, quantity: Math.max(1, Math.ceil(safePeople / 2)) },
        { item: second, quantity: Math.max(1, Math.floor(safePeople / 2)) },
      ]);
    }
  }

  return [...combos.values()];
}

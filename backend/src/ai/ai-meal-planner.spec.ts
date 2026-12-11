import { buildBudgetCombos, PlannerMenuItem } from './ai-meal-planner.util';

const items: PlannerMenuItem[] = [
  { menuItemId: '1', name: 'Chicken Biryani', price: 350, image: null, categoryName: 'Biryani', description: 'Classic chicken biryani' },
  { menuItemId: '2', name: 'Chicken Karahi (Half)', price: 850, image: null, categoryName: 'Karahi', description: 'Rich tomato karahi' },
  { menuItemId: '3', name: 'Naan', price: 40, image: null, categoryName: 'Breads', description: 'Fresh tandoor naan' },
  { menuItemId: '4', name: 'Raita', price: 60, image: null, categoryName: 'Sides', description: 'Yogurt raita' },
  { menuItemId: '5', name: 'Chicken Burger', price: 400, image: null, categoryName: 'Burgers', description: 'Crispy chicken burger' },
  { menuItemId: '6', name: 'Salad', price: 50, image: null, categoryName: 'Sides', description: 'Fresh salad' },
];

describe('buildBudgetCombos', () => {
  it('finds combinations that cover the group without exceeding the budget', () => {
    const combos = buildBudgetCombos(items, 2, 900);
    expect(combos.length).toBeGreaterThan(0);
    const covering = combos.filter((combo) => combo.peopleCovered >= 2);
    expect(covering.length).toBeGreaterThan(0);
    combos.forEach((combo) => expect(combo.subtotal).toBeLessThanOrEqual(900));
  });

  it('returns partial combinations when the budget is too small for the full group', () => {
    const combos = buildBudgetCombos(items, 4, 120);
    expect(combos.length).toBeGreaterThan(0);
    const best = combos.sort((a, b) => b.peopleCovered - a.peopleCovered)[0];
    expect(best.peopleCovered).toBeLessThan(4);
    expect(best.subtotal).toBeLessThanOrEqual(120);
  });

  it('returns no combinations when nothing is affordable', () => {
    expect(buildBudgetCombos(items, 2, 20)).toEqual([]);
  });

  it('uses backend item prices for every line total', () => {
    const combos = buildBudgetCombos(items, 2, 1200);
    combos.forEach((combo) => {
      combo.items.forEach((line) => {
        expect(line.lineTotal).toBe(line.price * line.quantity);
      });
      expect(combo.items.reduce((sum, line) => sum + line.lineTotal, 0)).toBe(combo.subtotal);
    });
  });

  it('respects a vegetarian preference using menu names only', () => {
    const combos = buildBudgetCombos(items, 2, 200, { preference: 'vegetarian' });
    expect(combos.length).toBeGreaterThan(0);
    combos.forEach((combo) => {
      combo.items.forEach((line) => {
        expect(line.name).not.toMatch(/chicken|beef|mutton/i);
      });
    });
  });
});

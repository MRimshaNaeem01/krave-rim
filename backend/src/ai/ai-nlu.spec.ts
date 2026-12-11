import { AiNluService } from './ai-nlu.service';

describe('AiNluService', () => {
  const nlu = new AiNluService();

  it('understands English budget and category queries', () => {
    const query = nlu.parse('Find me a burger under Rs. 700');
    expect(query.language).toBe('en');
    expect(query.budget).toBe(700);
    expect(query.categories).toContain('Burgers');
    expect(query.intent).toBe('food-search');
  });

  it('understands Urdu script queries', () => {
    const query = nlu.parse('مجھے 500 روپے میں بریانی دکھاؤ');
    expect(query.language).toBe('ur');
    expect(query.budget).toBe(500);
    expect(query.categories).toContain('Biryani');
  });

  it('understands Roman Urdu budget and spice filters', () => {
    const query = nlu.parse('Mujhe 500 rupay tak spicy chicken dikhao');
    expect(query.language).toBe('roman-ur');
    expect(query.budget).toBe(500);
    expect(query.spice).toBe('spicy');
    expect(query.keywords).toContain('chicken');
  });

  it('detects dinner plan requirements with budget and people', () => {
    const query = nlu.parse('Dinner for two under Rs. 1,500');
    expect(query.budget).toBe(1500);
    expect(query.people).toBe(2);
    expect(query.mealType).toBe('dinner');
    expect(query.intent).toBe('meal-plan');
  });

  it('treats family meal requests as four people', () => {
    const query = nlu.parse('Family meal under Rs. 2,000');
    expect(query.budget).toBe(2000);
    expect(query.people).toBe(4);
    expect(query.intent).toBe('meal-plan');
  });

  it('detects recommendation and reorder intents', () => {
    expect(nlu.parse('What should I eat today?').intent).toBe('recommendation');
    expect(nlu.parse('Reorder my last order').intent).toBe('reorder');
  });

  it('merges only valid provider filters and ignores invented filters', () => {
    const base = nlu.parse('Show me something affordable');
    const merged = nlu.mergeProviderFilters(base, {
      budget: 999999,
      people: -2,
      language: 'roman-ur',
      categories: ['Burgers', 'Invented Category'],
      cuisine: 'Martian',
      keywords: ['chicken'],
      intent: 'meal-plan',
    });
    expect(merged.language).toBe('roman-ur');
    expect(merged.budget).toBeUndefined();
    expect(merged.people).toBeUndefined();
    expect(merged.categories).toEqual(['Burgers']);
    expect(merged.cuisine).toBeUndefined();
    expect(merged.keywords).toContain('chicken');
  });
});

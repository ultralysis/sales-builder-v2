import { formatLevelLabel } from './format-level-label';

describe('formatLevelLabel', () => {
  it.each([
    ['MY BRAND GROUP', 'My Brand Group'],
    ['FIELD_SEASONALITY', 'Field Seasonality'],
    ['MASTER SKU', 'Master SKU'],
    ['SEASONAL AYR', 'Seasonal AYR'],
    ['BASE SKU', 'Base SKU'],
    ['PIN', 'PIN'],
    ['sub category', 'Sub Category'],
    ['  MY   BRAND ', 'My Brand'],
  ])('shows %j as %j', (stored, shown) => {
    expect(formatLevelLabel(stored)).toBe(shown);
  });
});

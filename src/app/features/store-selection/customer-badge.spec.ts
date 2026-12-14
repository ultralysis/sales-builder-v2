import { customerBadge, customerMonogram, NEUTRAL_BADGE } from './customer-badge';

describe('customerMonogram', () => {
  it.each([
    ['TESCO', 'T'],
    ["SAINSBURY'S", 'S'],
    ['CO-OPERATIVE GROUP', 'CG'],
    ['marks and spencer', 'MS'],
    ['THE CO-OPERATIVE', 'C'],
    ['  asda  ', 'A'],
    ['', '?'],
  ])('shows %j as %j', (name, monogram) => {
    expect(customerMonogram(name)).toBe(monogram);
  });
});

describe('customerBadge', () => {
  it('uses the configured colour with the more readable text colour', () => {
    expect(customerBadge('#00539F')).toEqual({ background: '#00539F', text: '#ffffff' });
    expect(customerBadge('#ffd400')).toEqual({ background: '#FFD400', text: '#000000' });
    expect(customerBadge('#abc')).toEqual({ background: '#AABBCC', text: '#000000' });
  });

  it('falls back to the neutral colour when none or an unusable one is configured', () => {
    expect(customerBadge(null)).toEqual({ background: NEUTRAL_BADGE, text: '#ffffff' });
    expect(customerBadge('green')).toEqual({ background: NEUTRAL_BADGE, text: '#ffffff' });
  });
});

import {
  contrastOnWhite,
  customerBadge,
  customerLogo,
  customerMonogram,
  NEUTRAL_BADGE,
} from './customer-badge';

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

describe('customerLogo', () => {
  it('writes short names in capitals and longer ones as stored, as the prototype does', () => {
    expect(customerLogo('Asda', '#78BE21').text).toBe('ASDA');
    expect(customerLogo('Tesco', '#00539F').text).toBe('TESCO');
    expect(customerLogo("Sainsbury's", null).text).toBe("Sainsbury's");
    expect(customerLogo('COOP Hive', null).text).toBe('COOP Hive');
  });

  it('falls back to the monogram for a name too long for the logo', () => {
    expect(customerLogo('CO-OPERATIVE GROUP', null).text).toBe('CG');
    expect(customerLogo('Sainsbury Supermarkets', null).text).toBe('SS');
    expect(customerLogo('Superdrugstores', null).text).toBe('S');
  });

  it('keeps the brand colour for the underline and darkens the text colour to at least 4.5:1 on white', () => {
    const logo = customerLogo('Asda', '#78BE21');
    expect(logo.underline).toBe('#78BE21');
    expect(contrastOnWhite(logo.text === '' ? '#000' : logo.color)).toBeGreaterThanOrEqual(4.5);
    expect(customerLogo('Tesco', '#00539F').color).toBe('#00539F');
  });

  it('uses the neutral colour when none is configured', () => {
    expect(customerLogo('Waitrose', null)).toMatchObject({
      color: '#666666',
      underline: '#666666',
    });
  });
});

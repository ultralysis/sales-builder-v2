import { matchTerritory, suggestTerritories } from './territory-match';

const CODES = ['RDM23010', 'SW23020', 'RDM23011', 'BIR10020', 'XRDM1'];

describe('suggestTerritories', () => {
  it('lists every code, in project order, before anything is typed', () => {
    expect(suggestTerritories(CODES, '')).toEqual(CODES);
    expect(suggestTerritories(CODES, '   ')).toEqual(CODES);
  });

  it('lists the codes containing the typed text, in any case, codes starting with it first', () => {
    expect(suggestTerritories(CODES, 'rdm')).toEqual(['RDM23010', 'RDM23011', 'XRDM1']);
    expect(suggestTerritories(CODES, ' Sw2 ')).toEqual(['SW23020']);
  });

  it('finds a code by a part from its middle or end', () => {
    expect(suggestTerritories(CODES, '23010')).toEqual(['RDM23010']);
    expect(suggestTerritories(CODES, '0020')).toEqual(['BIR10020']);
  });

  it('lists nothing when no code contains the text', () => {
    expect(suggestTerritories(CODES, 'leeds')).toEqual([]);
  });
});

describe('matchTerritory', () => {
  it('returns the project code that exactly matches, ignoring case and spaces around it', () => {
    expect(matchTerritory(CODES, 'rdm23010')).toBe('RDM23010');
    expect(matchTerritory(CODES, ' SW23020 ')).toBe('SW23020');
  });

  it('returns null for a partial or unknown code', () => {
    expect(matchTerritory(CODES, 'RDM2301')).toBeNull();
    expect(matchTerritory(CODES, 'RDM23010X')).toBeNull();
    expect(matchTerritory(CODES, '')).toBeNull();
  });
});

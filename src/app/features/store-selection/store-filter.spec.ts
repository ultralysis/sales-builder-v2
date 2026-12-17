import { RDM_STORES, SW_STORES } from '../../../testing/sample-data';
import { filterStores } from './store-filter';

const STORES = [...RDM_STORES, ...SW_STORES];
const names = (stores: { name: string }[]) => stores.map((s) => s.name);

describe('filterStores', () => {
  it('matches the text anywhere in the customer name, store name or store number, in any case', () => {
    expect(names(filterStores(STORES, 'swan', null))).toEqual([
      'Swansea City',
      'Swansea Pontardulais Road',
    ]);
    expect(names(filterStores(STORES, 'TESCO', null))).toEqual([
      'Birmingham New Street',
      'Carmarthen Extra',
      'Llanelli Parc Trostre',
      'Neath Extra',
    ]);
    expect(names(filterStores(STORES, '3289', null))).toEqual(['Swansea City']);
  });

  it('keeps every store for empty text and no customer', () => {
    expect(filterStores(STORES, '  ', null)).toEqual(STORES);
  });

  it('applies the customer filter together with the text', () => {
    expect(names(filterStores(STORES, '', 5))).toEqual([
      'Birmingham New Street',
      'Carmarthen Extra',
      'Llanelli Parc Trostre',
      'Neath Extra',
    ]);
    expect(names(filterStores(STORES, 'extra', 5))).toEqual(['Carmarthen Extra', 'Neath Extra']);
    expect(names(filterStores(STORES, 'swan', 5))).toEqual([]);
  });
});

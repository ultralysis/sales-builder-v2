import { Customer, ProjectConfig, Store } from '../app/core/api/tabapp-v2.types';

/** Shaped like the prototype's demo data: three territories, three customers. */
export const TERRITORY_CONFIG: ProjectConfig = {
  projectName: 'Ferrero Master',
  currencySign: '£',
  territoryMode: 'single',
  storeListMode: 'full',
  minSearchLength: 3,
  timeUnits: ['week'],
  levels: [
    { key: 'PNAME_ROLLUP2', label: 'MASTER SKU', showsId: false },
    { key: 'agg1', label: 'BRAND', showsId: false },
    { key: 'agg2', label: 'BRAND RANGE', showsId: false },
  ],
};

export const NO_TERRITORY_CONFIG: ProjectConfig = {
  ...TERRITORY_CONFIG,
  projectName: 'Gaylea',
  territoryMode: 'none',
};

export const SEARCH_CONFIG: ProjectConfig = {
  ...TERRITORY_CONFIG,
  projectName: 'P&G Daily',
  territoryMode: 'none',
  storeListMode: 'search',
};

export const TERRITORIES = ['RDM23010', 'SW23020', 'BIR10020'];

export const CUSTOMERS: Customer[] = [
  { gid: 1, name: 'Asda', color: '#78BE21' },
  { gid: 3, name: "Sainsbury's", color: null },
  { gid: 5, name: 'Tesco', color: '#00539F' },
];

/** Stores of territory RDM23010, sorted by customer then name as the backend returns them. */
export const RDM_STORES: Store[] = [
  { gid: 1, customer: 'Asda', customerColor: '#78BE21', sno: '4949', name: 'Wolverhampton ASDA' },
  { gid: 3, customer: "Sainsbury's", customerColor: null, sno: '1065', name: 'Solihull' },
  { gid: 3, customer: "Sainsbury's", customerColor: null, sno: '3289', name: 'Swansea City' },
  { gid: 5, customer: 'Tesco', customerColor: '#00539F', sno: '1065', name: 'Birmingham New Street' },
  { gid: 5, customer: 'Tesco', customerColor: '#00539F', sno: '5331', name: 'Carmarthen Extra' },
  { gid: 5, customer: 'Tesco', customerColor: '#00539F', sno: '5218', name: 'Llanelli Parc Trostre' },
];

export const SW_STORES: Store[] = [
  { gid: 1, customer: 'Asda', customerColor: '#78BE21', sno: '3812', name: 'Swansea Pontardulais Road' },
  { gid: 5, customer: 'Tesco', customerColor: '#00539F', sno: '1087', name: 'Neath Extra' },
];

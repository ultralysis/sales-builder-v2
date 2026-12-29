import {
  Customer,
  LevelItem,
  ProjectConfig,
  ProjectSticker,
  Store,
  WeekSales,
} from '../app/core/api/tabapp-v2.types';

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
  {
    gid: 1,
    customer: 'Asda',
    customerColor: '#78BE21',
    customerLogo: null,
    sno: '4949',
    name: 'Wolverhampton ASDA',
  },
  {
    gid: 3,
    customer: "Sainsbury's",
    customerColor: null,
    customerLogo: null,
    sno: '1065',
    name: 'Solihull',
  },
  {
    gid: 3,
    customer: "Sainsbury's",
    customerColor: null,
    customerLogo: null,
    sno: '3289',
    name: 'Swansea City',
  },
  {
    gid: 5,
    customer: 'Tesco',
    customerColor: '#00539F',
    customerLogo: null,
    sno: '1065',
    name: 'Birmingham New Street',
  },
  {
    gid: 5,
    customer: 'Tesco',
    customerColor: '#00539F',
    customerLogo: null,
    sno: '5331',
    name: 'Carmarthen Extra',
  },
  {
    gid: 5,
    customer: 'Tesco',
    customerColor: '#00539F',
    customerLogo: null,
    sno: '5218',
    name: 'Llanelli Parc Trostre',
  },
];

export const SW_STORES: Store[] = [
  {
    gid: 1,
    customer: 'Asda',
    customerColor: '#78BE21',
    customerLogo: null,
    sno: '3812',
    name: 'Swansea Pontardulais Road',
  },
  {
    gid: 5,
    customer: 'Tesco',
    customerColor: '#00539F',
    customerLogo: null,
    sno: '1087',
    name: 'Neath Extra',
  },
];

/** The sample store's brands, highest 52-week value first, as LevelItems returns them. */
export const BRANDS = ['NUTELLA', 'KINDER', 'FERRERO ROCHER'] as const;

/**
 * Weekly value of each sample brand over the 52 weeks, oldest first.
 * Nutella jumps in week index 30, so that is the largest rise of the whole store and of Nutella.
 */
export function brandValue(brand: string, index: number): number {
  switch (brand) {
    case 'NUTELLA':
      return 40 + (index % 3) * 2 + (index >= 30 && index < 34 ? 60 : 0);
    case 'KINDER':
      return 30 + (index % 2) * 3;
    case 'FERRERO ROCHER':
      return 20 + (index % 5);
    default:
      return 0;
  }
}

/** Sales of products outside the three brands, per week. */
export const OTHER_VALUE = 10;

/** The sample weeks: 2025 week 48 to 2026 week 47, ending on Fridays. */
export function sampleWeek(index: number): { year: number; week: number; endDate: string } {
  const end = new Date(Date.UTC(2025, 11, 5 + 7 * index));
  const ordinal = 48 + index;
  const year = ordinal > 52 ? 2026 : 2025;
  return {
    year,
    week: ordinal > 52 ? ordinal - 52 : ordinal,
    endDate: end.toISOString().slice(0, 10),
  };
}

/** The sample store's weekly sales for the whole store, or for the given brands combined. */
export function sampleStoreWeeks(brands?: readonly string[]): WeekSales[] {
  return Array.from({ length: 52 }, (_, index) => {
    const value = brands
      ? brands.reduce((sum, brand) => sum + brandValue(brand, index), 0)
      : BRANDS.reduce((sum, brand) => sum + brandValue(brand, index), 0) + OTHER_VALUE;
    return { ...sampleWeek(index), value, units: Math.round(value / 2) };
  });
}

/** The sample store's brands with their 52-week totals and weekly sales, highest value first. */
export function sampleBrandItems(): LevelItem[] {
  return BRANDS.map((name) => {
    const weekly = Array.from({ length: 52 }, (_, i) => brandValue(name, i));
    const value = weekly.reduce((a, b) => a + b, 0);
    return {
      name,
      value,
      units: value / 2,
      weekly: { value: weekly, units: weekly.map((v) => v / 2) },
    };
  });
}

/** A project's uploaded stickers as Stickers returns them, by name; "Summer sale" is wide. */
export const PROJECT_STICKERS: ProjectSticker[] = [
  {
    id: 9,
    name: 'Easter egg',
    width: 300,
    height: 300,
    image:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP4v4rhPwAG/gKp3Pb2hwAAAABJRU5ErkJggg==',
  },
  {
    id: 4,
    name: 'Summer sale',
    width: 500,
    height: 250,
    image:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAADklEQVR42mN4pmHzH4QBFDsEk5POdX4AAAAASUVORK5CYII=',
  },
];

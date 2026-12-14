/** Response contracts of the comphp tabappv2 resources (see design.md Decisions 2, 4 and 5). */

export interface Level {
  /** Column name, sent back by later steps. */
  key: string;
  /** client_config label as stored, for example "MY BRAND GROUP". */
  label: string;
  /** Items of this level carry an ID shown next to the name. */
  showsId: boolean;
}

export interface ProjectConfig {
  projectName: string;
  currencySign: string;
  territoryMode: 'single' | 'none';
  storeListMode: 'full' | 'search';
  minSearchLength: number;
  timeUnits: string[];
  levels: Level[];
}

export interface Customer {
  gid: number;
  name: string;
  color: string | null;
}

export interface Store {
  gid: number;
  customer: string;
  customerColor: string | null;
  sno: string;
  name: string;
}

export interface TerritoriesResult {
  /** The project's territory codes; empty when the project has no territory. */
  territories: string[];
  /** All customers of the project, used by the search-mode customer filter. */
  customers: Customer[];
}

export interface StoresQuery {
  territory?: string;
  customer?: number;
  q?: string;
}

export interface StoresResult {
  stores: Store[];
  /** Customers present in the returned scope. */
  customers: Customer[];
  /** More stores matched than were returned (search mode only). */
  truncated: boolean;
}

export type Envelope<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message?: string; param?: string; setting?: string } };

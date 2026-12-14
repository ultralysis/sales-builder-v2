import { Observable, of } from 'rxjs';
import { TabappV2Client } from '../app/core/api/tabapp-v2-client';
import {
  LevelItemsQuery,
  LevelItemsResult,
  ProjectConfig,
  StoresQuery,
  StoresResult,
  StoreWeeksQuery,
  StoreWeeksResult,
  TerritoriesResult,
} from '../app/core/api/tabapp-v2.types';
import {
  CUSTOMERS,
  RDM_STORES,
  sampleBrandItems,
  sampleStoreWeeks,
  SW_STORES,
  TERRITORIES,
  TERRITORY_CONFIG,
} from './sample-data';

export interface StoresCall {
  projectId: string;
  query: StoresQuery;
}

/**
 * Test double for TabappV2Client, the seam between the screens and the backend.
 * Each handler can be replaced per test; calls are recorded.
 */
export class FakeTabappV2Client
  implements Pick<TabappV2Client, 'projectConfig' | 'territories' | 'stores' | 'storeWeeks' | 'levelItems'>
{
  readonly configCalls: string[] = [];
  readonly territoryCalls: string[] = [];
  readonly storeCalls: StoresCall[] = [];
  readonly weekCalls: { projectId: string; query: StoreWeeksQuery }[] = [];
  readonly itemCalls: { projectId: string; query: LevelItemsQuery }[] = [];

  onProjectConfig: (projectId: string) => Observable<ProjectConfig> = () => of(TERRITORY_CONFIG);
  onTerritories: (projectId: string) => Observable<TerritoriesResult> = () =>
    of({ territories: TERRITORIES, customers: CUSTOMERS });
  onStores: (projectId: string, query: StoresQuery) => Observable<StoresResult> = (_id, query) => {
    const stores = query.territory === 'SW23020' ? SW_STORES : RDM_STORES;
    return of({ stores, customers: customersOf(stores), truncated: false });
  };

  /** Every store has the sample weeks; with a level, only the given brands are summed. */
  onStoreWeeks: (projectId: string, query: StoreWeeksQuery) => Observable<StoreWeeksResult> = (_id, query) =>
    of({ weeks: sampleStoreWeeks(query.level === undefined ? undefined : query.items) });
  /** Every level of every store lists the sample brands. */
  onLevelItems: (projectId: string, query: LevelItemsQuery) => Observable<LevelItemsResult> = () =>
    of({ items: sampleBrandItems() });

  projectConfig(projectId: string): Observable<ProjectConfig> {
    this.configCalls.push(projectId);
    return this.onProjectConfig(projectId);
  }

  territories(projectId: string): Observable<TerritoriesResult> {
    this.territoryCalls.push(projectId);
    return this.onTerritories(projectId);
  }

  stores(projectId: string, query: StoresQuery): Observable<StoresResult> {
    this.storeCalls.push({ projectId, query });
    return this.onStores(projectId, query);
  }

  storeWeeks(projectId: string, query: StoreWeeksQuery): Observable<StoreWeeksResult> {
    this.weekCalls.push({ projectId, query });
    return this.onStoreWeeks(projectId, query);
  }

  levelItems(projectId: string, query: LevelItemsQuery): Observable<LevelItemsResult> {
    this.itemCalls.push({ projectId, query });
    return this.onLevelItems(projectId, query);
  }
}

function customersOf(stores: StoresResult['stores']) {
  return CUSTOMERS.filter((c) => stores.some((s) => s.gid === c.gid));
}

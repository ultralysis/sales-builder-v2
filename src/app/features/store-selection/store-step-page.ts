import { Component, computed, DestroyRef, effect, inject, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { apiErrorOf } from '../../core/api/api-error';
import { TabappV2Client } from '../../core/api/tabapp-v2-client';
import { Customer, Store, StoresQuery } from '../../core/api/tabapp-v2.types';
import { ProjectContext } from '../../core/project/project-context';
import { TerritoryMemory } from '../../core/storage/territory-memory';
import { StoryFlow } from '../../flow/story-flow';
import { SelectedStoreBar } from './selected-store-bar/selected-store-bar';
import { StoreCard } from './store-card/store-card';
import { filterStores } from './store-filter';
import { StoreStepState } from './store-step-state';
import { TerritoryField } from './territory-field/territory-field';
import { matchTerritory, suggestTerritories } from './territory-match';

/** Pause after typing before a search-mode request is made. */
export const SEARCH_DEBOUNCE_MS = 300;

/** Step 1: find the store where the uplift was spotted. */
@Component({
  selector: 'sb-store-step-page',
  imports: [SelectedStoreBar, StoreCard, TerritoryField],
  templateUrl: './store-step-page.html',
  styleUrl: './store-step-page.scss',
})
export class StoreStepPage {
  private readonly project = inject(ProjectContext);
  private readonly client = inject(TabappV2Client);
  private readonly memory = inject(TerritoryMemory);
  private readonly router = inject(Router);
  protected readonly flow = inject(StoryFlow);
  protected readonly state = inject(StoreStepState);

  protected readonly config = this.project.config;
  private readonly projectId = computed(() => this.project.projectId() ?? '');
  protected readonly hasTerritory = computed(() => this.config()?.territoryMode === 'single');
  protected readonly isSearchMode = computed(() => this.config()?.storeListMode === 'search');

  private readonly territoriesResource = rxResource({
    params: () => (this.hasTerritory() || this.isSearchMode() ? this.projectId() : undefined),
    stream: ({ params }) => this.client.territories(params),
  });

  protected readonly territoryCodes = computed(() =>
    this.territoriesResource.hasValue() ? this.territoriesResource.value().territories : [],
  );
  protected readonly territoriesLoaded = computed(() => this.territoriesResource.hasValue());
  protected readonly territoriesFailed = computed(() => this.territoriesResource.error() !== undefined);
  protected readonly matchedTerritory = computed(() =>
    matchTerritory(this.territoryCodes(), this.state.territoryText()),
  );

  private readonly storesQuery = computed<StoresQuery | undefined>(
    () => {
      const config = this.config();
      if (!config) return undefined;
      const territory = this.hasTerritory() ? this.matchedTerritory() : null;
      if (this.hasTerritory() && territory === null) return undefined;
      const scope: StoresQuery = territory === null ? {} : { territory };
      if (config.storeListMode === 'full') return scope;
      const q = this.state.settledSearchText().trim();
      if (q.length < config.minSearchLength) return undefined;
      const customer = this.state.customer();
      return customer === null ? { ...scope, q } : { ...scope, q, customer };
    },
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
  );

  private readonly storesResource = rxResource({
    params: () => {
      const query = this.storesQuery();
      return query === undefined ? undefined : { projectId: this.projectId(), query };
    },
    stream: ({ params }) => this.client.stores(params.projectId, params.query),
  });

  protected readonly loadedStores = computed<Store[]>(() =>
    this.storesResource.hasValue() ? this.storesResource.value().stores : [],
  );

  /** Customers offered by the customer filter: the project's in search mode, the listed ones in full mode. */
  protected readonly customers = computed<Customer[]>(() => {
    if (this.isSearchMode()) {
      return this.territoriesResource.hasValue() ? this.territoriesResource.value().customers : [];
    }
    return this.storesResource.hasValue() ? this.storesResource.value().customers : [];
  });

  /** In search mode the backend has already applied the text and customer. */
  protected readonly visibleStores = computed(() =>
    this.isSearchMode()
      ? this.loadedStores()
      : filterStores(this.loadedStores(), this.state.searchText(), this.state.customer()),
  );

  protected readonly truncated = computed(
    () => this.storesResource.hasValue() && this.storesResource.value().truncated,
  );

  protected readonly minSearchLength = computed(() => this.config()?.minSearchLength ?? 3);

  /** Search and customer fields are shown once there is a scope to search in. */
  protected readonly showStoreTools = computed(() => {
    const area = this.storeArea();
    if (area === 'list' || area === 'noMatches' || area === 'typeMore') return true;
    return this.isSearchMode() && (area === 'loading' || area === 'storesError');
  });

  private searchTimer: ReturnType<typeof setTimeout> | undefined;

  protected readonly storeArea = computed<
    | 'territoriesError'
    | 'loadingTerritories'
    | 'enterTerritory'
    | 'chooseTerritory'
    | 'unknownTerritory'
    | 'typeMore'
    | 'loading'
    | 'storesError'
    | 'noMatches'
    | 'list'
  >(() => {
    if (this.territoriesFailed()) return 'territoriesError';
    if (this.hasTerritory()) {
      if (!this.territoriesLoaded()) return 'loadingTerritories';
      if (this.state.territoryText().trim() === '') return 'enterTerritory';
      if (this.matchedTerritory() === null) {
        return suggestTerritories(this.territoryCodes(), this.state.territoryText()).length > 0
          ? 'chooseTerritory'
          : 'unknownTerritory';
      }
    }
    if (this.isSearchMode() && this.state.searchText().trim().length < this.minSearchLength()) return 'typeMore';
    if (this.storesResource.error()) return 'storesError';
    if (this.storesResource.isLoading() || !this.storesResource.hasValue()) return 'loading';
    return this.visibleStores().length === 0 ? 'noMatches' : 'list';
  });

  constructor() {
    this.prefillOnFirstVisit();
    inject(DestroyRef).onDestroy(() => clearTimeout(this.searchTimer));

    // A remembered code that is no longer one of the project's codes is forgotten.
    effect(() => {
      if (!this.territoriesLoaded() || !this.state.territoryFromMemory()) return;
      if (this.matchedTerritory() === null) {
        untracked(() => {
          this.memory.remove(this.projectId());
          this.state.territoryFromMemory.set(false);
        });
      }
    });

    effect(() => {
      const failure = this.territoriesResource.error() ?? this.storesResource.error();
      if (failure && apiErrorOf(failure).kind === 'unauthenticated') {
        untracked(() => this.project.reportSessionEnded());
      }
    });
  }

  /** The message for a refused store request, or null for a failure worth retrying. */
  protected readonly refusedMessage = computed(() => {
    const failure = this.storesResource.error();
    if (!failure) return null;
    const error = apiErrorOf(failure);
    return error.kind === 'validation' ? `${error.message} Try different words.` : null;
  });

  protected retryTerritories(): void {
    this.territoriesResource.reload();
  }

  protected retryStores(): void {
    this.storesResource.reload();
  }

  protected storeKey(store: Store): string {
    return `${store.gid}-${store.sno}`;
  }

  protected isSelected(store: Store): boolean {
    const chosen = this.flow.store();
    return chosen !== null && chosen.gid === store.gid && chosen.sno === store.sno;
  }

  protected onTerritoryText(text: string): void {
    const before = this.matchedTerritory();
    this.state.territoryText.set(text);
    this.state.territoryFromMemory.set(false);
    const after = this.matchedTerritory();
    if (after !== before) {
      this.flow.chooseStore(null);
    }
    if (after !== null && this.state.remember()) {
      this.memory.save(this.projectId(), after);
    }
  }

  protected onRememberChange(remember: boolean): void {
    this.state.remember.set(remember);
    const matched = this.matchedTerritory();
    if (!remember) {
      this.memory.remove(this.projectId());
    } else if (matched !== null) {
      this.memory.save(this.projectId(), matched);
    }
  }

  protected onSearchInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    this.state.searchText.set(text);
    if (this.isSearchMode()) {
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(() => this.state.settledSearchText.set(text), SEARCH_DEBOUNCE_MS);
    }
  }

  protected onCustomerChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.state.customer.set(value === '' ? null : Number(value));
  }

  protected continueWithStore(): void {
    if (this.flow.store()) {
      void this.router.navigate(['/uplift']);
    }
  }

  /** Fills Step 1 from the tablet's memory the first time it opens for this project. */
  private prefillOnFirstVisit(): void {
    const projectId = this.projectId();
    if (this.state.projectId() === projectId) return;
    this.state.projectId.set(projectId);
    const remembered = this.memory.load(projectId);
    this.state.territoryText.set(remembered ?? '');
    this.state.territoryFromMemory.set(remembered !== null);
    // Off by default; shown on when the user chose to remember a code for this project earlier.
    this.state.remember.set(remembered !== null);
    this.state.searchText.set('');
    this.state.settledSearchText.set('');
    this.state.customer.set(null);
  }
}

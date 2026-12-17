import { Service, signal } from '@angular/core';

/**
 * What the user has entered on Step 1, kept while the app is open so that
 * returning with "Change store" shows Step 1 as it was left.
 */
@Service()
export class StoreStepState {
  /** The project these inputs were first filled for; null until Step 1 first opens. */
  readonly projectId = signal<string | null>(null);
  readonly territoryText = signal('');
  /** The code remembered on this tablet for the project, offered as the "Recent on this tablet" chip. */
  readonly recentCode = signal<string | null>(null);
  /** Remember the territory in this browser: off until the user turns it on, or a code is remembered. */
  readonly remember = signal(false);
  readonly searchText = signal('');
  /** The search text after the user paused typing (search mode). */
  readonly settledSearchText = signal('');
  readonly customer = signal<number | null>(null);
}

import { Service, signal } from '@angular/core';

export type Metric = 'value' | 'units';
export type ItemMode = 'single' | 'multiple';

/** Weeks shown on the chart: half-open index range into the 52 weeks. */
export interface ShownRange {
  start: number;
  end: number;
}

/**
 * What the user has chosen on Step 2, kept while the app is open so that returning from
 * Step 3 shows Step 2 as it was left. Reset when Step 2 opens for another store.
 */
@Service()
export class FindUpliftState {
  /** The store these choices belong to ("<gid>:<sno>"); null until Step 2 first opens. */
  readonly storeKey = signal<string | null>(null);
  readonly metric = signal<Metric>('value');
  /** Chart level key, or null for the whole store. */
  readonly level = signal<string | null>(null);
  readonly mode = signal<ItemMode>('single');
  /** Chosen items of the level, in the order chosen. */
  readonly items = signal<readonly string[]>([]);
  readonly itemSearch = signal('');
  /** Index of the inspected week, or null. */
  readonly inspected = signal<number | null>(null);
  /** Chart window: weeks each side of the inspected week, or null. */
  readonly window = signal<number | null>(null);
  /** Weeks zoomed in to by dragging, or null for the full range. */
  readonly zoom = signal<ShownRange | null>(null);

  /** Starts afresh for a store, unless these choices already belong to it. */
  openFor(storeKey: string): void {
    if (this.storeKey() === storeKey) return;
    this.storeKey.set(storeKey);
    this.metric.set('value');
    this.level.set(null);
    this.mode.set('single');
    this.items.set([]);
    this.itemSearch.set('');
    this.clearWeek();
  }

  /** Back to all 52 weeks. Only another store does this: items, level and metric keep the weeks chosen. */
  private clearWeek(): void {
    this.inspected.set(null);
    this.window.set(null);
    this.zoom.set(null);
  }
}

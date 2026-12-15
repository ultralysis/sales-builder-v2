import {
  StoreListWatch,
  StoreListWatcher,
} from '../app/features/store-selection/store-list-watcher';

/** Stands in for the browser watcher: the test sets the cards per row. */
export class FakeStoreListWatcher extends StoreListWatcher {
  private current: StoreListWatch | null = null;
  private columnCount = 4;

  override watch(_grid: HTMLElement, watch: StoreListWatch): () => void {
    this.current = watch;
    watch.columns(this.columnCount);
    return () => {
      if (this.current === watch) this.current = null;
    };
  }

  /** The grid now shows this many cards per row, as after a resize. */
  setColumns(count: number): void {
    this.columnCount = count;
    this.current?.columns(count);
  }
}

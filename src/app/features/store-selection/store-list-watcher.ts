import { Service } from '@angular/core';

/** What the store list hears from the browser while it is shown. */
export interface StoreListWatch {
  /** The grid shows this many cards per row; called at once and after each change. */
  columns(count: number): void;
}

/** Cards per row when the grid cannot be measured. */
const DEFAULT_COLUMNS = 4;

/**
 * Watches the store grid's cards per row, from its computed `grid-template-columns`.
 * Replaced by a fake in tests, where the browser does no layout.
 */
@Service()
export class StoreListWatcher {
  watch(grid: HTMLElement, watch: StoreListWatch): () => void {
    const view = grid.ownerDocument.defaultView;
    const stops: (() => void)[] = [];

    const readColumns = () => watch.columns(columnsOf(grid, view));
    readColumns();
    if (view && typeof view.ResizeObserver === 'function') {
      const resize = new view.ResizeObserver(readColumns);
      resize.observe(grid);
      stops.push(() => resize.disconnect());
    }

    return () => stops.forEach((stop) => stop());
  }
}

function columnsOf(grid: HTMLElement, view: Window | null): number {
  const template = view?.getComputedStyle(grid).gridTemplateColumns ?? '';
  // A laid-out grid reports one length per column, for example "240px 240px 240px 240px".
  // Anything else, such as the declared "repeat(4, minmax(0, 1fr))" where nothing is laid out, says nothing.
  const parts = template.trim().split(/\s+/);
  const laidOut = parts.length > 0 && parts.every((part) => /^\d+(\.\d+)?px$/.test(part));
  return laidOut ? parts.length : DEFAULT_COLUMNS;
}

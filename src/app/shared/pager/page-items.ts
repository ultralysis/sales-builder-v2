/** A page number, or a gap mark standing for the pages left out. */
export type PageItem = number | 'gap';

/** Most items shown; with more pages some are left out behind gap marks. */
const MAX_ITEMS = 7;

/**
 * The pager's items for a 1-based page out of count pages: every page when they fit in 7 items,
 * otherwise the first, the last and the current page's neighbours, always 7 items.
 */
export function pageItems(page: number, count: number): PageItem[] {
  const range = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => from + i);
  if (count <= MAX_ITEMS) return range(1, count);
  if (page <= 4) return [...range(1, 5), 'gap', count];
  if (page >= count - 3) return [1, 'gap', ...range(count - 4, count)];
  return [1, 'gap', page - 1, page, page + 1, 'gap', count];
}

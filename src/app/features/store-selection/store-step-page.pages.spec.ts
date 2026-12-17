import { of } from 'rxjs';
import { Customer, Store } from '../../core/api/tabapp-v2.types';
import { axeViolations, describeViolations } from '../../../testing/axe';
import { FakeStoreListWatcher } from '../../../testing/fake-store-list-watcher';
import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import {
  buttonNamed,
  byLabel,
  choose,
  linkNamed,
  openStep1WithTerritory,
  resetLocation,
  textOf,
  typeInto,
} from '../../../testing/open-app';
import { StoreListWatcher } from './store-list-watcher';

const ASDA: Customer = { gid: 1, name: 'Asda', color: '#78BE21' };
const TESCO: Customer = { gid: 5, name: 'Tesco', color: '#00539F' };

/** "Store 001" to "Store <count>", alternating Asda and Tesco. */
function manyStores(count: number): Store[] {
  return Array.from({ length: count }, (_, i) => {
    const customer = i % 2 === 0 ? ASDA : TESCO;
    const n = String(i + 1).padStart(3, '0');
    return {
      gid: customer.gid,
      customer: customer.name,
      customerColor: customer.color,
      customerLogo: null,
      sno: `9${n}`,
      name: `Store ${n}`,
    };
  });
}

async function openWithStores(count = 120) {
  const client = new FakeTabappV2Client();
  client.onStores = () =>
    of({ stores: manyStores(count), customers: [ASDA, TESCO], truncated: false });
  const watcher = new FakeStoreListWatcher();
  const app = await openStep1WithTerritory('RDM23010', {
    client,
    providers: [{ provide: StoreListWatcher, useValue: watcher }],
  });
  await app.settle();
  return { ...app, watcher };
}

function names(root: HTMLElement): string[] {
  return [...root.querySelectorAll('[data-testid="store-name"]')].map((n) => textOf(n));
}

function shown(root: HTMLElement): string {
  return textOf(root.querySelector('[data-testid="shown-count"]'));
}

function pager(root: HTMLElement): HTMLElement {
  const nav = root.querySelector<HTMLElement>('nav[aria-label="Store pages"]');
  if (!nav) throw new Error('No store pager');
  return nav;
}

/** The pager's items as read: page numbers, "…" for a gap, the current page marked with "*". */
function pagerItems(root: HTMLElement): string[] {
  return [...pager(root).querySelectorAll('[data-testid="page-item"]')].map((item) => {
    const label = textOf(item).replace('Page ', '');
    return item.getAttribute('aria-current') === 'page' ? `${label}*` : label;
  });
}

describe('Step 1 store pages', () => {
  afterEach(resetLocation);

  it('shows the first 5 rows of 4 stores with the count and the pager on page 1', async () => {
    const { root } = await openWithStores();

    expect(names(root)).toHaveLength(20);
    expect(names(root)[0]).toBe('Store 001');
    expect(names(root)[19]).toBe('Store 020');
    expect(shown(root)).toBe('Showing 1-20 of 120 stores');
    expect(root.querySelector('[data-testid="shown-count"]')?.getAttribute('role')).toBe('status');
    expect(pagerItems(root)).toEqual(['1*', '2', '3', '4', '5', '6']);
    expect(buttonNamed(pager(root), 'Previous')?.disabled).toBe(true);
    expect(buttonNamed(pager(root), 'Next')?.disabled).toBe(false);
  });

  it('goes to the next page with "Next", and back with "Previous"', async () => {
    const { root, settle } = await openWithStores();

    buttonNamed(pager(root), 'Next')?.click();
    await settle();
    expect(names(root)[0]).toBe('Store 021');
    expect(names(root)).toHaveLength(20);
    expect(shown(root)).toBe('Showing 21-40 of 120 stores');
    expect(pagerItems(root)).toEqual(['1', '2*', '3', '4', '5', '6']);

    buttonNamed(pager(root), 'Previous')?.click();
    await settle();
    expect(shown(root)).toBe('Showing 1-20 of 120 stores');
  });

  it('goes to a page by its number, with "Next" disabled on the last page', async () => {
    const { root, settle } = await openWithStores(110);

    buttonNamed(pager(root), 'Page 6')?.click();
    await settle();

    expect(names(root)).toHaveLength(10);
    expect(names(root)[0]).toBe('Store 101');
    expect(shown(root)).toBe('Showing 101-110 of 110 stores');
    expect(buttonNamed(pager(root), 'Next')?.disabled).toBe(true);
  });

  it('brings the top of the store grid into view on a page change', async () => {
    const { root, settle } = await openWithStores();
    const grid = root.querySelector<HTMLElement>('[role="radiogroup"][aria-label="Stores"]');
    const scrolled: unknown[] = [];
    if (grid) grid.scrollIntoView = (options?: unknown) => void scrolled.push(options);

    buttonNamed(pager(root), 'Next')?.click();
    await settle();

    expect(scrolled).toEqual([{ block: 'start' }]);
  });

  it('shows no pager or count when the stores fit on one page', async () => {
    const { root } = await openWithStores(20);

    expect(names(root)).toHaveLength(20);
    expect(root.querySelector('nav[aria-label="Store pages"]')).toBeNull();
    expect(root.querySelector('[data-testid="shown-count"]')).toBeNull();
  });

  it('shows the first, the last and the neighbours of the current page when there are many pages', async () => {
    const { root, settle } = await openWithStores(200);

    buttonNamed(pager(root), 'Page 4')?.click();
    await settle();
    buttonNamed(pager(root), 'Page 5')?.click();
    await settle();

    expect(pagerItems(root)).toEqual(['1', '…', '4', '5*', '6', '…', '10']);
  });

  it('makes a page 5 rows of the cards per row, keeping the first shown store on the page', async () => {
    const { root, settle, watcher } = await openWithStores();
    buttonNamed(pager(root), 'Page 2')?.click();
    await settle();

    watcher.setColumns(2);
    await settle();

    expect(names(root)).toHaveLength(10);
    expect(names(root)[0]).toBe('Store 021');
    expect(shown(root)).toBe('Showing 21-30 of 120 stores');
    expect(pagerItems(root)).toEqual(['1', '2', '3*', '4', '5', '…', '12']);
  });

  it('goes back to the first page when the search, the customer or the territory changes', async () => {
    const { root, settle } = await openWithStores();
    buttonNamed(pager(root), 'Page 3')?.click();
    await settle();

    typeInto(byLabel(root, 'Search stores'), 'asda');
    await settle();
    expect(shown(root)).toBe('Showing 1-20 of 60 stores');

    buttonNamed(pager(root), 'Page 2')?.click();
    await settle();
    typeInto(byLabel(root, 'Search stores'), '');
    choose(byLabel(root, 'Customer'), 'Tesco');
    await settle();
    expect(shown(root)).toBe('Showing 1-20 of 60 stores');

    buttonNamed(pager(root), 'Page 2')?.click();
    await settle();
    typeInto(byLabel(root, 'Territory code'), 'SW23020');
    await settle();
    // The customer filter stays on Tesco.
    expect(shown(root)).toBe('Showing 1-20 of 60 stores');
  });

  it("opens on the selected store's page when coming back to Step 1", async () => {
    const { root, settle } = await openWithStores();
    buttonNamed(pager(root), 'Page 3')?.click();
    await settle();
    const card = [...root.querySelectorAll<HTMLElement>('[data-testid="store-card"]')].find((c) =>
      textOf(c).includes('Store 050'),
    );
    card?.querySelector<HTMLInputElement>('input[type="radio"]')?.click();
    await settle();
    buttonNamed(root, 'Continue with this store')?.click();
    await settle();

    linkNamed(root, 'Change store')?.click();
    await settle();

    expect(shown(root)).toBe('Showing 41-60 of 120 stores');
    const selected = root.querySelector('[data-testid="store-card"] input:checked');
    expect(textOf(selected?.closest('[data-testid="store-card"]') ?? null)).toContain('Store 050');
  });

  it('passes the axe checks with the pager shown', async () => {
    const { root, settle } = await openWithStores();
    buttonNamed(pager(root), 'Page 2')?.click();
    await settle();

    expect(describeViolations(await axeViolations(root))).toEqual([]);
  });
});

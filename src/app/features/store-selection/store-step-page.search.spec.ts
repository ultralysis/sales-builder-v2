import { of, Subject, throwError } from 'rxjs';
import { ApiFailure } from '../../core/api/api-error';
import { StoresResult } from '../../core/api/tabapp-v2.types';
import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import {
  buttonNamed,
  byLabel,
  choose,
  openApp,
  resetLocation,
  textOf,
  typeInto,
} from '../../../testing/open-app';
import { CUSTOMERS, RDM_STORES, SEARCH_CONFIG } from '../../../testing/sample-data';

function searchClient() {
  const client = new FakeTabappV2Client();
  client.onProjectConfig = () => of(SEARCH_CONFIG);
  client.onStores = (_id, query) =>
    of({
      stores: RDM_STORES.filter((s) => s.name.toLowerCase().includes(query.q ?? '')),
      customers: CUSTOMERS,
      truncated: false,
    });
  return client;
}

function storeArea(root: HTMLElement) {
  return textOf(root.querySelector('[data-testid="store-area"]'));
}

function names(root: HTMLElement) {
  return [...root.querySelectorAll('[data-testid="store-card"] [data-testid="store-name"]')].map(
    (n) => textOf(n),
  );
}

/** Types on fake timers and lets the given time pass. Call finish() to let the app settle afterwards. */
async function typeAndPause(root: HTMLElement, text: string, ms: number) {
  vi.useFakeTimers();
  typeInto(byLabel(root, 'Search stores'), text);
  await vi.advanceTimersByTimeAsync(ms);
}

/** Runs the timers the app scheduled meanwhile (including Angular's own), then settles on real timers. */
async function finish(settle: () => Promise<void>) {
  await vi.runAllTimersAsync();
  vi.useRealTimers();
  await settle();
}

async function typeAndWait(
  root: HTMLElement,
  settle: () => Promise<void>,
  text: string,
  ms: number,
) {
  await typeAndPause(root, text, ms);
  await finish(settle);
}

describe('Step 1 in search mode', () => {
  afterEach(() => {
    vi.useRealTimers();
    resetLocation();
  });

  it('loads no store list and asks for at least 3 characters', async () => {
    const client = searchClient();
    const { root, settle } = await openApp('/store', { client });

    expect(client.storeCalls).toEqual([]);
    expect(storeArea(root)).toContain('at least 3 characters');

    await typeAndWait(root, settle, 'le', 1000);
    expect(client.storeCalls).toEqual([]);
    expect(storeArea(root)).toContain('at least 3 characters');
  });

  it('searches once the user pauses for 300 ms, and lists the matches', async () => {
    const client = searchClient();
    const { root, settle } = await openApp('/store', { client });

    await typeAndPause(root, 'swan', 299);
    expect(client.storeCalls).toEqual([]);

    await vi.advanceTimersByTimeAsync(1);
    await finish(settle);
    expect(client.storeCalls).toEqual([{ projectId: 'P497', query: { q: 'swan' } }]);
    expect(names(root)).toEqual(['Swansea City']);
  });

  it('notes when more stores match than are shown', async () => {
    const client = searchClient();
    client.onStores = () => of({ stores: RDM_STORES, customers: CUSTOMERS, truncated: true });
    const { root, settle } = await openApp('/store', { client });

    await typeAndWait(root, settle, 'store', 300);

    expect(names(root)).toHaveLength(RDM_STORES.length);
    expect(storeArea(root)).toContain('more specific');
  });

  it('offers all project customers and sends the chosen one with the search', async () => {
    const client = searchClient();
    const { root, settle } = await openApp('/store', { client });
    const options = [...(byLabel<HTMLSelectElement>(root, 'Customer')?.options ?? [])].map((o) =>
      o.text.trim(),
    );
    expect(options).toEqual(['All customers', 'Asda', "Sainsbury's", 'Tesco']);

    choose(byLabel(root, 'Customer'), 'Tesco');
    await typeAndWait(root, settle, 'extra', 300);

    expect(client.storeCalls.at(-1)?.query).toEqual({ q: 'extra', customer: 5 });
  });

  it('shows only the results of the latest search text', async () => {
    const client = searchClient();
    const slow = new Subject<StoresResult>();
    client.onStores = (_id, query) =>
      query.q === 'swa'
        ? slow
        : of({
            stores: RDM_STORES.filter((s) => s.name.startsWith('Swansea')),
            customers: CUSTOMERS,
            truncated: false,
          });
    const { root, settle } = await openApp('/store', { client });

    // The search for "swa" starts and is still running when the user types more.
    await typeAndPause(root, 'swa', 300);
    await vi.runAllTimersAsync();
    expect(client.storeCalls.at(-1)?.query).toEqual({ q: 'swa' });

    typeInto(byLabel(root, 'Search stores'), 'swansea');
    await vi.advanceTimersByTimeAsync(300);
    await finish(settle);
    slow.next({ stores: RDM_STORES, customers: CUSTOMERS, truncated: false });
    slow.complete();
    await settle();

    expect(names(root)).toEqual(['Swansea City']);
  });

  it('explains a search text the server refuses, without offering to repeat it', async () => {
    const client = searchClient();
    client.onStores = () =>
      throwError(
        () =>
          new ApiFailure({
            kind: 'validation',
            message: 'The text contains words that cannot be searched.',
            param: 'q',
          }),
      );
    const { root, settle } = await openApp('/store', { client });

    await typeAndWait(root, settle, 'stoke or trent', 300);

    expect(storeArea(root)).toContain('The text contains words that cannot be searched.');
    expect(
      buttonNamed(root.querySelector('[data-testid="store-area"]') as HTMLElement, 'Try again'),
    ).toBeNull();
    expect(byLabel<HTMLInputElement>(root, 'Search stores')?.value).toBe('stoke or trent');
  });
});

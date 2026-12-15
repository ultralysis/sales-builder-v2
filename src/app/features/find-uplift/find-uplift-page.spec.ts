import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ApiFailure } from '../../core/api/api-error';
import { StoreWeeksQuery } from '../../core/api/tabapp-v2.types';
import { StoryFlow } from '../../flow/story-flow';
import { axeViolations, describeViolations } from '../../../testing/axe';
import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import {
  buttonNamed,
  byLabel,
  openApp,
  resetLocation,
  textOf,
  typeInto,
} from '../../../testing/open-app';
import { RDM_STORES, sampleStoreWeeks } from '../../../testing/sample-data';

/** Opens Step 2 for the sample store, as a user arriving from Step 1. */
async function openStep2(client = new FakeTabappV2Client()) {
  const app = await openApp('/uplift', {
    client,
    before: () => TestBed.inject(StoryFlow).chooseStore(RDM_STORES[0]),
  });
  await app.settle();
  return app;
}

function chartTitle(root: HTMLElement) {
  return textOf(root.querySelector('[data-testid="chart-title"]'));
}

function insight(root: HTMLElement) {
  return textOf(root.querySelector('[data-testid="insight"]'));
}

function chartArea(root: HTMLElement) {
  return textOf(root.querySelector('[data-testid="chart-area"]'));
}

function pressed(root: HTMLElement, name: string) {
  return buttonNamed(root, name)?.getAttribute('aria-pressed');
}

function itemNames(root: HTMLElement) {
  return [...root.querySelectorAll('[data-testid="item-name"]')].map((item) => textOf(item));
}

function lastWeeksQuery(client: FakeTabappV2Client): StoreWeeksQuery | undefined {
  return client.weekCalls.at(-1)?.query;
}

describe('Step 2 find uplift', () => {
  afterEach(resetLocation);

  it("shows the chosen store and the whole store's sales value for the latest 52 weeks", async () => {
    const client = new FakeTabappV2Client();
    const { root } = await openStep2(client);

    expect(textOf(root.querySelector('h1'))).toBe('Find a sales story');
    expect(textOf(root.querySelector('[data-testid="chosen-store"]'))).toContain(
      'Wolverhampton ASDA',
    );
    expect(textOf(root.querySelector('[data-testid="chosen-store"]'))).toContain('4949');
    expect(client.weekCalls).toEqual([
      { projectId: 'P497', query: { customer: 1, store: '4949' } },
    ]);
    expect(chartTitle(root)).toBe('All store sales');
    expect(root.querySelectorAll('[data-testid="chart-week"]').length).toBe(52);
    expect(pressed(root, 'Sales value')).toBe('true');
  });

  it('points out the largest rise over the previous 3-week average', async () => {
    const { root } = await openStep2();

    // Week ending 3 Jul 2026: 160 against an average of 107 over the 3 weeks before.
    expect(insight(root)).toBe(
      'Largest rise: £53 in the week ending 3 Jul 2026 (+50% on the previous 3-week average)',
    );
  });

  it('switches to units', async () => {
    const { root, settle } = await openStep2();

    buttonNamed(root, 'Units')?.click();
    await settle();

    expect(pressed(root, 'Units')).toBe('true');
    expect(textOf(root.querySelector('[data-testid="chart-subtitle"]'))).toContain('Units');
    expect(insight(root)).toBe(
      'Largest rise: 26 units in the week ending 3 Jul 2026 (+48% on the previous 3-week average)',
    );
  });

  it('offers the store and each chart level in rows of three', async () => {
    const { root } = await openStep2();

    expect(
      ['Store', 'Master SKU', 'Brand', 'Brand Range'].map(
        (name) => buttonNamed(root, name) !== null,
      ),
    ).toEqual([true, true, true, true]);
    expect(pressed(root, 'Store')).toBe('true');
  });

  it('opens a checklist level on "All brands", showing the whole store combined', async () => {
    const client = new FakeTabappV2Client();
    const { root, settle } = await openStep2(client);

    buttonNamed(root, 'Brand')?.click();
    await settle();

    expect(client.itemCalls.at(-1)?.query).toEqual({ customer: 1, store: '4949', level: 'agg1' });
    expect(byLabel<HTMLInputElement>(root, 'All brands')?.checked).toBe(true);
    expect(itemNames(root)).toEqual(['NUTELLA', 'KINDER', 'FERRERO ROCHER']);
    expect(lastWeeksQuery(client)).toEqual({ customer: 1, store: '4949' });
    expect(chartTitle(root)).toBe('All brands · combined');
    expect(buttonNamed(root, '1 item')).toBeNull();
  });

  it('combines the ticked brands, and goes back to "All brands" when none is ticked', async () => {
    const client = new FakeTabappV2Client();
    const { root, settle } = await openStep2(client);
    buttonNamed(root, 'Brand')?.click();
    await settle();

    byLabel<HTMLInputElement>(root, 'KINDER')?.click();
    await settle();
    byLabel<HTMLInputElement>(root, 'NUTELLA')?.click();
    await settle();

    expect(byLabel<HTMLInputElement>(root, 'All brands')?.checked).toBe(false);
    expect(lastWeeksQuery(client)).toEqual({
      customer: 1,
      store: '4949',
      level: 'agg1',
      items: ['KINDER', 'NUTELLA'],
    });
    expect(chartTitle(root)).toBe('KINDER + NUTELLA');
    expect(textOf(root.querySelector('[data-testid="selection-summary"]'))).toBe(
      'Showing combined sales for 2 selected brands.',
    );

    byLabel<HTMLInputElement>(root, 'KINDER')?.click();
    await settle();
    byLabel<HTMLInputElement>(root, 'NUTELLA')?.click();
    await settle();

    expect(byLabel<HTMLInputElement>(root, 'All brands')?.checked).toBe(true);
    expect(chartTitle(root)).toBe('All brands · combined');
  });

  it('opens the last level on its first item in "1 item" mode', async () => {
    const client = new FakeTabappV2Client();
    const { root, settle } = await openStep2(client);

    buttonNamed(root, 'Brand Range')?.click();
    await settle();

    expect(pressed(root, '1 item')).toBe('true');
    expect(byLabel<HTMLInputElement>(root, 'NUTELLA')?.checked).toBe(true);
    expect(byLabel<HTMLInputElement>(root, 'NUTELLA')?.type).toBe('radio');
    expect(lastWeeksQuery(client)).toEqual({
      customer: 1,
      store: '4949',
      level: 'agg2',
      items: ['NUTELLA'],
    });
    expect(chartTitle(root)).toBe('NUTELLA');
  });

  it('combines ticked items in "Multiple items" mode at the last level, and keeps the last ticked item', async () => {
    const client = new FakeTabappV2Client();
    const { root, settle } = await openStep2(client);
    buttonNamed(root, 'Brand Range')?.click();
    await settle();

    buttonNamed(root, 'Multiple items')?.click();
    await settle();
    byLabel<HTMLInputElement>(root, 'KINDER')?.click();
    await settle();

    expect(lastWeeksQuery(client)?.items).toEqual(['NUTELLA', 'KINDER']);
    expect(chartTitle(root)).toBe('NUTELLA + KINDER');

    byLabel<HTMLInputElement>(root, 'KINDER')?.click();
    await settle();
    byLabel<HTMLInputElement>(root, 'NUTELLA')?.click();
    await settle();

    expect(byLabel<HTMLInputElement>(root, 'NUTELLA')?.checked).toBe(true);
    expect(lastWeeksQuery(client)?.items).toEqual(['NUTELLA']);
  });

  it('keeps the first ticked item when switching back to "1 item"', async () => {
    const client = new FakeTabappV2Client();
    const { root, settle } = await openStep2(client);
    buttonNamed(root, 'Brand Range')?.click();
    await settle();
    buttonNamed(root, 'Multiple items')?.click();
    await settle();
    byLabel<HTMLInputElement>(root, 'FERRERO ROCHER')?.click();
    await settle();

    buttonNamed(root, '1 item')?.click();
    await settle();

    expect(lastWeeksQuery(client)?.items).toEqual(['NUTELLA']);
    expect(byLabel<HTMLInputElement>(root, 'NUTELLA')?.type).toBe('radio');
  });

  it('searches the items by any part of the name, in any case', async () => {
    const { root, settle } = await openStep2();
    buttonNamed(root, 'Brand')?.click();
    await settle();

    typeInto(byLabel(root, 'Search brands'), 'kind');
    await settle();

    expect(itemNames(root)).toEqual(['KINDER']);
  });

  it('goes back to the whole store', async () => {
    const client = new FakeTabappV2Client();
    const { root, settle } = await openStep2(client);
    buttonNamed(root, 'Brand')?.click();
    await settle();

    buttonNamed(root, 'Store')?.click();
    await settle();

    expect(lastWeeksQuery(client)).toEqual({ customer: 1, store: '4949' });
    expect(chartTitle(root)).toBe('All store sales');
    expect(itemNames(root)).toEqual([]);
  });

  it('shows an error with "Try again" when the weeks cannot be loaded', async () => {
    const client = new FakeTabappV2Client();
    const working = client.onStoreWeeks;
    client.onStoreWeeks = () => throwError(() => new ApiFailure({ kind: 'server' }));
    const { root, settle } = await openStep2(client);

    expect(chartArea(root)).toContain('could not load');
    client.onStoreWeeks = working;
    buttonNamed(root, 'Try again')?.click();
    await settle();

    expect(root.querySelectorAll('[data-testid="chart-week"]').length).toBe(52);
  });

  it('says so when the store has no sales in the 52 weeks', async () => {
    const client = new FakeTabappV2Client();
    client.onStoreWeeks = () =>
      of({ weeks: sampleStoreWeeks().map((w) => ({ ...w, value: 0, units: 0 })) });
    const { root } = await openStep2(client);

    expect(chartArea(root)).toContain('no sales in the latest 52 weeks');
    expect(root.querySelectorAll('[data-testid="chart-week"]').length).toBe(0);
  });

  it('passes the axe checks with a level open', async () => {
    const { root, settle } = await openStep2();
    buttonNamed(root, 'Brand')?.click();
    await settle();

    expect(describeViolations(await axeViolations(root))).toEqual([]);
  });
});

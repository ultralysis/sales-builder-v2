import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { StoryFlow } from '../../flow/story-flow';
import { axeViolations, describeViolations } from '../../../testing/axe';
import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import {
  buttonNamed,
  openApp,
  pointerClick,
  press,
  resetLocation,
  textOf,
} from '../../../testing/open-app';
import { RDM_STORES } from '../../../testing/sample-data';

async function openStep2(client = new FakeTabappV2Client()) {
  const app = await openApp('/uplift', {
    client,
    before: () => TestBed.inject(StoryFlow).chooseStore(RDM_STORES[0]),
  });
  await app.settle();
  return app;
}

/** The tap target of a week, by its index among the 52 weeks. */
function weekColumn(root: HTMLElement, index: number): HTMLElement | null {
  return root.querySelector<HTMLElement>(`[data-testid="chart-hit"][data-index="${index}"]`);
}

function shownWeeks(root: HTMLElement): number {
  return root.querySelectorAll('[data-testid="chart-week"]').length;
}

function subtitle(root: HTMLElement): string {
  return textOf(root.querySelector('[data-testid="chart-subtitle"]'));
}

/** The listed items as read: name and sales. */
function itemSales(root: HTMLElement): string[] {
  return [...root.querySelectorAll('[data-testid="item"]')].map((item) =>
    [...item.querySelectorAll('.filter-item__name, .filter-item__meta')].map(textOf).join(' '),
  );
}

function detail(root: HTMLElement): string {
  return textOf(root.querySelector('[data-testid="week-detail"]'));
}

function chart(root: HTMLElement): HTMLElement | null {
  return root.querySelector<HTMLElement>('[data-testid="chart-keys"]');
}

/** A drag from one week's column to another's, as a finger or mouse does it. */
function drag(root: HTMLElement, from: number, to: number): void {
  const init = { bubbles: true, cancelable: true, button: 0, pointerId: 1, isPrimary: true };
  const Pointer: typeof MouseEvent = typeof PointerEvent === 'function' ? PointerEvent : MouseEvent;
  weekColumn(root, from)?.dispatchEvent(new Pointer('pointerdown', init));
  weekColumn(root, Math.round((from + to) / 2))?.dispatchEvent(new Pointer('pointermove', init));
  weekColumn(root, to)?.dispatchEvent(new Pointer('pointerup', init));
}

describe('Step 2 chart', () => {
  afterEach(resetLocation);

  it('keeps the first and last date labels inside the chart, starting and ending at their weeks', async () => {
    const { root, settle } = await openStep2();
    const dateLabels = () => [
      ...root.querySelectorAll<SVGTextElement>('[data-testid="chart-date"]'),
    ];
    const anchors = () => dateLabels().map((label) => label.getAttribute('text-anchor'));

    expect(dateLabels().length).toBeGreaterThan(2);
    expect(anchors()[0]).toBe('start');
    expect(
      anchors()
        .slice(1, -1)
        .every((anchor) => anchor === 'middle'),
    ).toBe(true);
    expect(anchors().at(-1)).toBe('end');

    // The last label still names the latest week, at its point.
    const lastWeek = root.querySelectorAll<SVGCircleElement>('[data-testid="chart-week"]');
    expect(dateLabels().at(-1)?.getAttribute('x')).toBe(
      lastWeek[lastWeek.length - 1].getAttribute('cx'),
    );
    await settle();
  });

  it('asks to tap a week until one is inspected', async () => {
    const { root } = await openStep2();

    expect(detail(root)).toContain('Tap the chart, or use the arrow keys, to inspect a week');
    expect(buttonNamed(root, 'Use this week')?.disabled).toBe(true);
  });

  it('inspects the tapped week with its sales and before and after averages', async () => {
    const { root, settle } = await openStep2();

    pointerClick(weekColumn(root, 30));
    await settle();

    expect(detail(root)).toContain('Week ending 3 Jul 2026: £160');
    expect(detail(root)).toContain('30 weeks before');
    expect(detail(root)).toContain('Activity week and 21 weeks after');
    expect(buttonNamed(root, 'Use this week')?.disabled).toBe(false);
  });

  it('narrows the periods and the chart to a 4-week window each side', async () => {
    const { root, settle } = await openStep2();
    pointerClick(weekColumn(root, 30));
    await settle();

    buttonNamed(root, '4')?.click();
    await settle();

    expect(shownWeeks(root)).toBe(8);
    expect(detail(root)).toContain('4 weeks before: average £107');
    expect(detail(root)).toContain('Activity week and 3 weeks after: average £165');
    expect(detail(root)).toContain('Uplift +54%, added value £232');

    buttonNamed(root, 'Clear')?.click();
    await settle();

    expect(shownWeeks(root)).toBe(52);
    expect(detail(root)).toContain('30 weeks before');
  });

  it('keeps a window within the weeks there are', async () => {
    const { root, settle } = await openStep2();
    pointerClick(weekColumn(root, 2));
    await settle();

    buttonNamed(root, '5')?.click();
    await settle();

    expect(detail(root)).toContain('2 weeks before');
    expect(detail(root)).toContain('Activity week and 4 weeks after');
  });

  it('moves the inspected week with Previous week and Next week', async () => {
    const { root, settle } = await openStep2();
    pointerClick(weekColumn(root, 30));
    await settle();

    root.querySelector<HTMLButtonElement>('[aria-label="Next week"]')?.click();
    await settle();
    expect(detail(root)).toContain('Week ending 10 Jul 2026');

    root.querySelector<HTMLButtonElement>('[aria-label="Previous week"]')?.click();
    root.querySelector<HTMLButtonElement>('[aria-label="Previous week"]')?.click();
    await settle();
    expect(detail(root)).toContain('Week ending 26 Jun 2026');
  });

  it('inspects weeks with the keyboard', async () => {
    const { root, settle } = await openStep2();
    const keys = chart(root);
    expect(keys?.tabIndex).toBe(0);

    keys?.focus();
    for (let i = 0; i < 4; i++) {
      press(keys, 'ArrowRight');
      await settle();
    }
    // The fourth shown week: 2025 week 51, ending 26 Dec 2025.
    expect(detail(root)).toContain('Week ending 26 Dec 2025');

    press(keys, 'End');
    await settle();
    expect(detail(root)).toContain('Week ending 27 Nov 2026');

    press(keys, 'Home');
    await settle();
    expect(detail(root)).toContain('Week ending 5 Dec 2025');
  });

  it('announces the inspected week to screen readers', async () => {
    const { root } = await openStep2();

    expect(root.querySelector('[data-testid="week-detail"]')?.getAttribute('aria-live')).toBe(
      'polite',
    );
  });

  it('zooms to the weeks dragged across, clears an inspected week outside them, and resets', async () => {
    const { root, settle } = await openStep2();
    pointerClick(weekColumn(root, 40));
    await settle();

    drag(root, 10, 20);
    await settle();

    expect(shownWeeks(root)).toBe(11);
    expect(detail(root)).toContain('Tap the chart');

    buttonNamed(root, 'Reset to 52 weeks')?.click();
    await settle();
    expect(shownWeeks(root)).toBe(52);
  });

  it('shows the item sales and the dates of the weeks zoomed to, and of all 52 again on reset', async () => {
    const { root, settle } = await openStep2();
    buttonNamed(root, 'Brand')?.click();
    await settle();
    expect(itemSales(root)).toEqual(['NUTELLA £2,422', 'KINDER £1,638', 'FERRERO ROCHER £1,141']);

    drag(root, 10, 20);
    await settle();

    // Weeks 10 to 20: Nutella 11 x 40 + 24, Kinder 11 x 30 + 15, Rocher 11 x 20 + 20.
    expect(itemSales(root)).toEqual(['NUTELLA £464', 'KINDER £345', 'FERRERO ROCHER £240']);
    expect(subtitle(root)).toBe('Sales value, week ending 13 Feb 2026 to 24 Apr 2026');

    buttonNamed(root, 'Units')?.click();
    await settle();
    expect(itemSales(root)[0]).toBe('NUTELLA 232 units');

    buttonNamed(root, 'Reset to 52 weeks')?.click();
    await settle();
    expect(itemSales(root)[0]).toBe('NUTELLA 1,211 units');
    expect(subtitle(root)).toContain('5 Dec 2025 to 27 Nov 2026');
  });

  it('shows the item sales of the chart window', async () => {
    const { root, settle } = await openStep2();
    buttonNamed(root, 'Brand')?.click();
    await settle();
    pointerClick(weekColumn(root, 30));
    await settle();
    buttonNamed(root, '4')?.click();
    await settle();

    // Weeks 26 to 33: 8 x 30 plus 3 in each of the 4 odd weeks.
    expect(itemSales(root)).toContain('KINDER £252');
  });

  it('orders the items by units when units are chosen, and opens the last level on the first', async () => {
    const client = new FakeTabappV2Client();
    const item = (name: string, value: number, units: number) => ({
      name,
      value: 52 * value,
      units: 52 * units,
      weekly: { value: Array(52).fill(value), units: Array(52).fill(units) },
    });
    client.onLevelItems = () => of({ items: [item('BOX', 9, 1), item('BAR', 5, 7)] });
    const { root, settle } = await openStep2(client);
    buttonNamed(root, 'Brand')?.click();
    await settle();
    expect(itemSales(root)).toEqual(['BOX £468', 'BAR £260']);

    buttonNamed(root, 'Units')?.click();
    await settle();
    expect(itemSales(root)).toEqual(['BAR 364 units', 'BOX 52 units']);

    buttonNamed(root, 'Brand Range')?.click();
    await settle();
    expect(textOf(root.querySelector('[data-testid="chart-title"]'))).toBe('BAR');
  });

  it('keeps the zoomed weeks when the items, the level or the measure change', async () => {
    const { root, settle } = await openStep2();
    drag(root, 10, 20);
    await settle();

    const change = async (act: () => void) => {
      act();
      await settle();
      expect(shownWeeks(root)).toBe(11);
      expect(subtitle(root)).toContain('13 Feb 2026 to 24 Apr 2026');
    };
    await change(() => buttonNamed(root, 'Brand')?.click());
    await change(() => root.querySelector<HTMLElement>('[data-testid="item"] input')?.click());
    await change(() => buttonNamed(root, 'Units')?.click());
    await change(() => buttonNamed(root, 'Brand Range')?.click());
    await change(() => buttonNamed(root, 'Multiple items')?.click());

    buttonNamed(root, 'Reset to 52 weeks')?.click();
    await settle();
    expect(shownWeeks(root)).toBe(52);
  });

  it("keeps the inspected week and its window for another item, with that item's figures", async () => {
    const { root, settle } = await openStep2();
    pointerClick(weekColumn(root, 30));
    await settle();
    buttonNamed(root, '4')?.click();
    await settle();

    buttonNamed(root, 'Brand')?.click();
    await settle();
    root.querySelectorAll<HTMLElement>('[data-testid="item"] input')[1]?.click();
    await settle();

    expect(textOf(root.querySelector('[data-testid="chart-title"]'))).toBe('KINDER');
    expect(shownWeeks(root)).toBe(8);
    expect(detail(root)).toContain('Week ending 3 Jul 2026: £30');
  });

  it('orders the items by their sales in the shown weeks', async () => {
    const client = new FakeTabappV2Client();
    const weekly = (early: number, late: number) =>
      Array.from({ length: 52 }, (_, i) => (i < 26 ? early : late));
    const item = (name: string, early: number, late: number) => ({
      name,
      value: 26 * (early + late),
      units: 26 * (early + late),
      weekly: { value: weekly(early, late), units: weekly(early, late) },
    });
    client.onLevelItems = () => of({ items: [item('EARLY', 9, 1), item('LATE', 0, 5)] });
    const { root, settle } = await openStep2(client);
    buttonNamed(root, 'Brand')?.click();
    await settle();
    expect(itemSales(root)).toEqual(['EARLY £260', 'LATE £130']);

    drag(root, 30, 39);
    await settle();

    expect(itemSales(root)).toEqual(['LATE £50', 'EARLY £10']);
  });

  it('does not zoom to fewer than 3 weeks', async () => {
    const { root, settle } = await openStep2();

    drag(root, 10, 11);
    await settle();

    expect(shownWeeks(root)).toBe(52);
  });

  it('keeps the inspected week when the measure changes', async () => {
    const { root, settle } = await openStep2();
    pointerClick(weekColumn(root, 30));
    await settle();

    buttonNamed(root, 'Units')?.click();
    await settle();

    expect(detail(root)).toContain('Week ending 3 Jul 2026: 80 units');
  });

  it('passes the axe checks with a week inspected', async () => {
    const { root, settle } = await openStep2();
    pointerClick(weekColumn(root, 30));
    await settle();
    buttonNamed(root, '4')?.click();
    await settle();

    expect(describeViolations(await axeViolations(root))).toEqual([]);
  });

  it('passes the axe checks with items ticked at a level and a week inspected in a window', async () => {
    const { root, settle } = await openStep2();
    buttonNamed(root, 'Brand Range')?.click();
    await settle();
    buttonNamed(root, 'Multiple items')?.click();
    await settle();
    root.querySelectorAll<HTMLInputElement>('[data-testid="item"] input')[1]?.click();
    await settle();
    pointerClick(weekColumn(root, 30));
    await settle();
    buttonNamed(root, '4')?.click();
    await settle();

    expect(textOf(root.querySelector('[data-testid="chart-title"]'))).toBe('NUTELLA + KINDER');
    expect(shownWeeks(root)).toBe(8);
    expect(describeViolations(await axeViolations(root))).toEqual([]);
  });
});

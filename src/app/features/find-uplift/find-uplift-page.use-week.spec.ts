import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { StoryFlow } from '../../flow/story-flow';
import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import {
  buttonNamed,
  openApp,
  pointerClick,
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

function weekColumn(root: HTMLElement, index: number) {
  return root.querySelector(`[data-testid="chart-hit"][data-index="${index}"]`);
}

describe('Step 2 use this week', () => {
  afterEach(resetLocation);

  it('keeps the inspected week as the activity week and opens Step 3', async () => {
    const { root, settle } = await openStep2();
    buttonNamed(root, 'Brand Range')?.click();
    await settle();
    pointerClick(weekColumn(root, 30));
    await settle();
    buttonNamed(root, '4')?.click();
    await settle();

    buttonNamed(root, 'Use this week')?.click();
    await settle();

    expect(TestBed.inject(Location).path()).toBe('/story');
    expect(textOf(root.querySelector('main h1'))).toBe('Make it a story worth sharing');
    const activity = TestBed.inject(StoryFlow).activity();
    expect(activity?.weekIndex).toBe(30);
    expect(activity?.week.endDate).toBe('2026-07-03');
    expect(activity?.level).toBe('agg2');
    expect(activity?.items).toEqual(['NUTELLA']);
    expect(activity?.window).toBe(4);
    expect(activity?.shown).toEqual({ start: 26, end: 34 });
    expect(activity?.title).toBe('NUTELLA');
    expect(activity?.figures.afterWeeks).toBe(4);
  });

  it('shows Step 2 as it was left when the user comes back from Step 3', async () => {
    const { root, settle, harness } = await openStep2();
    buttonNamed(root, 'Units')?.click();
    await settle();
    buttonNamed(root, 'Brand')?.click();
    await settle();
    pointerClick(weekColumn(root, 30));
    await settle();
    buttonNamed(root, 'Use this week')?.click();
    await settle();

    await harness.navigateByUrl('/uplift');
    await settle();

    expect(buttonNamed(root, 'Units')?.getAttribute('aria-pressed')).toBe('true');
    expect(buttonNamed(root, 'Brand')?.getAttribute('aria-pressed')).toBe('true');
    expect(textOf(root.querySelector('[data-testid="week-detail"]'))).toContain(
      'Week ending 3 Jul 2026',
    );
  });

  it('starts afresh when Step 2 opens for another store', async () => {
    const { root, settle, harness } = await openStep2();
    buttonNamed(root, 'Brand')?.click();
    await settle();
    pointerClick(weekColumn(root, 30));
    await settle();

    TestBed.inject(StoryFlow).chooseStore(RDM_STORES[1]);
    await harness.navigateByUrl('/store');
    await harness.navigateByUrl('/uplift');
    await settle();

    expect(buttonNamed(root, 'Store')?.getAttribute('aria-pressed')).toBe('true');
    expect(textOf(root.querySelector('[data-testid="week-detail"]'))).toContain('Tap the chart');
  });
});

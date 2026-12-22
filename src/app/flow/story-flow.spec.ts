import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideAppRouter } from '../app.routes';
import { RDM_STORES, sampleStoreWeeks } from '../../testing/sample-data';
import { figures } from '../features/find-uplift/uplift';
import { Activity, StoryFlow } from './story-flow';

function activity(): Activity {
  const series = sampleStoreWeeks();
  return {
    weekIndex: 30,
    week: series[30],
    series,
    metric: 'value',
    level: null,
    items: [],
    window: 4,
    shown: { start: 26, end: 34 },
    title: 'All store sales',
    figures: figures(
      series.map((w) => w.value),
      30,
      4,
    ),
  };
}

describe('StoryFlow', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideAppRouter()] }));

  it('starts on Choose store with later steps unreachable', () => {
    const flow = TestBed.inject(StoryFlow);

    expect(flow.store()).toBeNull();
    expect(flow.canEnter('store')).toBe(true);
    expect(flow.canEnter('uplift')).toBe(false);
    expect(flow.canEnter('story')).toBe(false);
  });

  it('makes Find uplift reachable once a store is chosen, and not again after clearing it', () => {
    const flow = TestBed.inject(StoryFlow);

    flow.chooseStore(RDM_STORES[1]);
    expect(flow.store()).toEqual(RDM_STORES[1]);
    expect(flow.canEnter('uplift')).toBe(true);
    expect(flow.canEnter('story')).toBe(false);

    flow.chooseStore(null);
    expect(flow.canEnter('uplift')).toBe(false);
  });

  it('sends /uplift back to /store when no store is chosen', async () => {
    await RouterTestingHarness.create('/uplift');

    expect(TestBed.inject(Location).path()).toBe('/store');
  });

  it('opens /uplift once a store is chosen, and sends /story to the furthest reachable step', async () => {
    TestBed.inject(StoryFlow).chooseStore(RDM_STORES[0]);
    const harness = await RouterTestingHarness.create('/uplift');
    expect(TestBed.inject(Location).path()).toBe('/uplift');

    await harness.navigateByUrl('/story');
    expect(TestBed.inject(Location).path()).toBe('/uplift');
  });

  it('makes Build story reachable once an activity week is used, and keeps it while the same store is chosen', () => {
    const flow = TestBed.inject(StoryFlow);
    flow.chooseStore(RDM_STORES[0]);

    flow.useActivity(activity());
    expect(flow.activity()?.weekIndex).toBe(30);
    expect(flow.canEnter('story')).toBe(true);

    flow.chooseStore({ ...RDM_STORES[0] });
    expect(flow.activity()).not.toBeNull();
  });

  it('forgets the activity week when another store is chosen', () => {
    const flow = TestBed.inject(StoryFlow);
    flow.chooseStore(RDM_STORES[0]);
    flow.useActivity(activity());

    flow.chooseStore(RDM_STORES[1]);

    expect(flow.activity()).toBeNull();
    expect(flow.canEnter('story')).toBe(false);
  });

  it('opens /story once an activity week is used', async () => {
    const flow = TestBed.inject(StoryFlow);
    flow.chooseStore(RDM_STORES[0]);
    flow.useActivity(activity());

    await RouterTestingHarness.create('/story');

    expect(TestBed.inject(Location).path()).toBe('/story');
  });
});

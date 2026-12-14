import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideAppRouter } from '../app.routes';
import { RDM_STORES } from '../../testing/sample-data';
import { StoryFlow } from './story-flow';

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
});

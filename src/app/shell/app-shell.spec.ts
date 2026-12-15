import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { StoryFlow } from '../flow/story-flow';
import { axeViolations, describeViolations } from '../../testing/axe';
import { buttonNamed, openApp, resetLocation, textOf } from '../../testing/open-app';
import { MemoryStorage } from '../../testing/memory-storage';
import { sampleActivity } from '../../testing/sample-activity';
import { RDM_STORES } from '../../testing/sample-data';

function progressItems(root: HTMLElement) {
  const nav = root.querySelector('nav[aria-label="Progress"]');
  return [...(nav?.querySelectorAll('li') ?? [])].map((li) => ({
    label: li.textContent?.replace(/\s+/g, ' ').trim(),
    current: li.querySelector('[aria-current="step"]') !== null,
    link: li.querySelector('a')?.getAttribute('href') ?? null,
  }));
}

describe('AppShell', () => {
  afterEach(resetLocation);

  it('shows the project name and Choose store as the current step, with later steps unavailable', async () => {
    const { root } = await openApp('/store');

    expect(root.querySelector('header')?.textContent).toContain('Ferrero Master');
    expect(progressItems(root)).toEqual([
      { label: expect.stringContaining('Choose store'), current: true, link: null },
      { label: expect.stringContaining('Find uplift'), current: false, link: null },
      { label: expect.stringContaining('Build story'), current: false, link: null },
    ]);
  });

  it('names the app "Build your store story" with the project name underneath', async () => {
    const { root } = await openApp('/store');

    expect(textOf(root.querySelector('[data-testid="app-title"]'))).toBe('Build your store story');
    expect(textOf(root.querySelector('[data-testid="project-name"]'))).toBe('Ferrero Master');
  });

  it('starts again from Step 3: no store chosen, later steps unavailable, the remembered code kept', async () => {
    const storage = new MemoryStorage();
    storage.setItem('sales-builder-v2.territory.P497', 'SW23020');
    const { root, settle } = await openApp('/story', {
      storage,
      before: () => {
        const flow = TestBed.inject(StoryFlow);
        flow.chooseStore(RDM_STORES[0]);
        flow.useActivity(sampleActivity());
      },
    });

    buttonNamed(root, 'Start again')?.click();
    await settle();

    expect(TestBed.inject(Location).path()).toBe('/store');
    expect(TestBed.inject(StoryFlow).store()).toBeNull();
    expect(TestBed.inject(StoryFlow).activity()).toBeNull();
    expect(progressItems(root).map((i) => i.link)).toEqual([null, null, null]);
    expect(storage.getItem('sales-builder-v2.territory.P497')).toBe('SW23020');
  });

  it('marks Find uplift current after a store is chosen, with Choose store available to return to', async () => {
    const { root } = await openApp('/uplift', {
      before: () => TestBed.inject(StoryFlow).chooseStore(RDM_STORES[0]),
    });

    expect(progressItems(root)).toEqual([
      { label: expect.stringContaining('Choose store'), current: false, link: '/store' },
      { label: expect.stringContaining('Find uplift'), current: true, link: null },
      { label: expect.stringContaining('Build story'), current: false, link: null },
    ]);
  });

  it('moves focus to the new step heading when the step changes, but not on first load', async () => {
    const { root, harness, settle } = await openApp('/store', {
      before: () => TestBed.inject(StoryFlow).chooseStore(RDM_STORES[0]),
    });
    expect(document.activeElement).not.toBe(root.querySelector('main h1'));

    await harness.navigateByUrl('/uplift');
    await settle();

    const heading = root.querySelector('main h1');
    expect(heading?.textContent).not.toContain('Choose your store');
    expect(document.activeElement).toBe(heading);
  });

  it('passes axe checks', async () => {
    const { root } = await openApp('/store');

    expect(describeViolations(await axeViolations(root))).toEqual([]);
  });
});

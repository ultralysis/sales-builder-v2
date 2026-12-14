import { TestBed } from '@angular/core/testing';
import { StoryFlow } from '../flow/story-flow';
import { axeViolations, describeViolations } from '../../testing/axe';
import { openApp, resetLocation } from '../../testing/open-app';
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

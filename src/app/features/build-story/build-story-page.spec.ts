import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { StoryFlow } from '../../flow/story-flow';
import { axeViolations, describeViolations } from '../../../testing/axe';
import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import {
  buttonNamed,
  byLabel,
  linkNamed,
  openApp,
  resetLocation,
  textOf,
  typeInto,
} from '../../../testing/open-app';
import { openStep3, slideText } from '../../../testing/open-step3';
import { sampleActivity } from '../../../testing/sample-activity';
import { RDM_STORES } from '../../../testing/sample-data';

describe('Step 3 build story', () => {
  afterEach(resetLocation);

  it('builds the slide from the activity week', async () => {
    const { root } = await openStep3();

    expect(textOf(root.querySelector('h1'))).toBe('Make it a story worth sharing');
    expect(textOf(root.querySelector('[data-testid="activity-note"]'))).toBe(
      'Activity week ending 3 Jul 2026',
    );
    const slide = slideText(root);
    expect(slide).toContain('Asda Wolverhampton ASDA | All store sales');
    expect(slide).toContain('5 Jun 2026 to 24 Jul 2026');
    expect(slide).toContain('Sales change +54%');
    expect(slide).toContain('Added value £232');
    expect(slide).toContain('WHAT HAPPENED IN STORE');
  });

  it('sends an opening without an activity week to the furthest reachable step', async () => {
    await openApp('/story', { before: () => TestBed.inject(StoryFlow).chooseStore(RDM_STORES[0]) });

    expect(TestBed.inject(Location).path()).toBe('/uplift');
  });

  it('offers the Photo, Sales and Simple layouts, Photo first', async () => {
    const { root, settle } = await openStep3();
    const preview = () => root.querySelector('[data-testid="slide-preview"]');

    expect(buttonNamed(root, 'Photo')?.getAttribute('aria-pressed')).toBe('true');
    expect(preview()?.getAttribute('data-layout')).toBe('photo');

    buttonNamed(root, 'Sales')?.click();
    await settle();
    expect(buttonNamed(root, 'Sales')?.getAttribute('aria-pressed')).toBe('true');
    expect(preview()?.getAttribute('data-layout')).toBe('sales');

    buttonNamed(root, 'Simple')?.click();
    await settle();
    expect(slideText(root)).toContain('THE STORE STORY');
  });

  it('shows what the user writes on the slide, within the length limits', async () => {
    const { root, settle } = await openStep3();

    typeInto(byLabel(root, 'What did you do?'), 'Built a side stack by the till.');
    typeInto(byLabel(root, 'Headline'), 'Sales up 54% in four weeks');
    await settle();

    expect(slideText(root)).toContain('Built a side stack by the till.');
    expect(slideText(root)).toContain('Sales up 54% in four weeks');
    expect(byLabel<HTMLTextAreaElement>(root, 'What did you do?')?.maxLength).toBe(280);
    expect(byLabel<HTMLInputElement>(root, 'Headline')?.maxLength).toBe(90);
    expect(textOf(root.querySelector('[data-testid="headline-left"]'))).toBe('64 characters left');
  });

  it('edits the slide title from the pencil and resets it to the default', async () => {
    const { root, settle } = await openStep3();
    expect(textOf(root.querySelector('.title-line strong'))).toBe('WHAT HAPPENED IN STORE');
    expect(byLabel(root, 'Slide title')).toBeNull();

    buttonNamed(root, 'Edit slide title')?.click();
    await settle();
    expect(byLabel<HTMLInputElement>(root, 'Slide title')?.maxLength).toBe(60);
    typeInto(byLabel(root, 'Slide title'), 'OUR SIDE STACK');
    await settle();
    expect(slideText(root)).toContain('OUR SIDE STACK');
    expect(textOf(root.querySelector('.title-line strong'))).toBe('OUR SIDE STACK');

    buttonNamed(root, 'Reset title')?.click();
    await settle();
    expect(byLabel<HTMLInputElement>(root, 'Slide title')?.value).toBe('WHAT HAPPENED IN STORE');
  });

  it('keeps the story when the user goes back to the chart and returns', async () => {
    const { root, settle, harness } = await openStep3();
    typeInto(byLabel(root, 'Headline'), 'Kept headline');
    await settle();

    linkNamed(root, 'Back to chart')?.click();
    await settle();
    expect(TestBed.inject(Location).path()).toBe('/uplift');

    await harness.navigateByUrl('/story');
    await settle();
    expect(byLabel<HTMLInputElement>(root, 'Headline')?.value).toBe('Kept headline');
  });

  it('passes the axe checks', async () => {
    const { root } = await openStep3();

    expect(describeViolations(await axeViolations(root))).toEqual([]);
  });
});

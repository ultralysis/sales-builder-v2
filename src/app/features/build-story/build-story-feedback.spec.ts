import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import { axeViolations, describeViolations } from '../../../testing/axe';
import { buttonNamed, byLabel, press, resetLocation, typeInto } from '../../../testing/open-app';
import { openStep3, slideText } from '../../../testing/open-step3';
import { DownloadSink } from './download-sink';

const sink = { downloadUrl: () => undefined, downloadBlob: () => undefined };

async function open(client = new FakeTabappV2Client()) {
  const app = await openStep3(client, [{ provide: DownloadSink, useValue: sink }]);
  return { ...app, client };
}

function tab(root: HTMLElement, name: string) {
  return [...root.querySelectorAll<HTMLElement>('[role="tab"]')].find((t) => t.textContent?.trim() === name) ?? null;
}

function rating(root: HTMLElement, question: string) {
  return [...root.querySelectorAll<HTMLElement>('[role="radiogroup"]')].find((g) => g.getAttribute('aria-label') === question) ?? null;
}

function stars(group: HTMLElement | null) {
  return [...(group?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])];
}

function checkedStars(group: HTMLElement | null) {
  return stars(group).findIndex((s) => s.getAttribute('aria-checked') === 'true') + 1;
}

describe('Step 3 optional feedback', () => {
  afterEach(resetLocation);

  it('opens the "Optional feedback" tab with the private questions and ratings', async () => {
    const { root, settle } = await open();
    expect(tab(root, 'Build slide')?.getAttribute('aria-selected')).toBe('true');

    tab(root, 'Optional feedback')?.click();
    await settle();

    expect(tab(root, 'Optional feedback')?.getAttribute('aria-selected')).toBe('true');
    expect(byLabel(root, 'Tell us more about how you landed this activation')).not.toBeNull();
    expect(byLabel(root, 'What were your main challenges?')).not.toBeNull();
    expect(stars(rating(root, 'Would you recommend this type of unit?'))).toHaveLength(5);
    expect(rating(root, 'How easy was it to set up?')).not.toBeNull();
    expect(rating(root, 'How confident are you that the activity helped drive the uplift?')).not.toBeNull();
  });

  it('moves between the tabs with the arrow keys', async () => {
    const { root, settle } = await open();
    tab(root, 'Build slide')?.focus();

    press(tab(root, 'Build slide'), 'ArrowRight');
    await settle();

    expect(tab(root, 'Optional feedback')?.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tab(root, 'Optional feedback'));
  });

  it('rates by tapping a star, without changing the slide', async () => {
    const { root, settle } = await open();
    tab(root, 'Optional feedback')?.click();
    await settle();
    const before = slideText(root);

    stars(rating(root, 'How easy was it to set up?'))[3]?.click();
    await settle();

    expect(checkedStars(rating(root, 'How easy was it to set up?'))).toBe(4);
    expect(stars(rating(root, 'How easy was it to set up?'))[3]?.getAttribute('aria-label')).toBe('4 out of 5 stars');
    expect(slideText(root)).toBe(before);
  });

  it('rates with the arrow keys', async () => {
    const { root, settle } = await open();
    tab(root, 'Optional feedback')?.click();
    await settle();
    const group = rating(root, 'Would you recommend this type of unit?');
    const first = stars(group)[0];
    expect(first?.tabIndex).toBe(0);
    first?.focus();

    press(document.activeElement, 'ArrowRight');
    await settle();
    press(document.activeElement, 'ArrowRight');
    await settle();

    expect(checkedStars(rating(root, 'Would you recommend this type of unit?'))).toBe(2);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('2 out of 5 stars');
  });

  it('saves the feedback with the story only', async () => {
    const { root, settle, client } = await open();
    tab(root, 'Optional feedback')?.click();
    await settle();
    typeInto(byLabel(root, 'Tell us more about how you landed this activation'), 'Spotted it on a visit.');
    typeInto(byLabel(root, 'What were your main challenges?'), 'Space by the till.');
    stars(rating(root, 'How confident are you that the activity helped drive the uplift?'))[4]?.click();
    await settle();
    expect(slideText(root)).not.toContain('Spotted it on a visit.');

    buttonNamed(root, 'Download slide PNG')?.click();
    await settle();

    expect(client.saveCalls[0].story.feedback).toEqual({
      activationSource: 'Spotted it on a visit.',
      challenges: 'Space by the till.',
      ratings: { recommend: 0, ease: 0, uplift: 5 },
    });
  });

  it('passes the axe checks on the feedback tab', async () => {
    const { root, settle } = await open();
    tab(root, 'Optional feedback')?.click();
    await settle();

    expect(describeViolations(await axeViolations(root))).toEqual([]);
  });
});

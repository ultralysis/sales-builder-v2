import { buttonNamed, byLabel, resetLocation, textOf, typeInto } from '../../../testing/open-app';
import { openStep3, slideText } from '../../../testing/open-step3';

describe('Step 3 caption', () => {
  afterEach(resetLocation);

  it('shows the caption on the photo, at the bottom by default, within 120 characters', async () => {
    const { root, settle } = await openStep3();

    typeInto(byLabel(root, 'Photo caption'), '40 cases ordered');
    await settle();

    expect(slideText(root)).toContain('Photo caption, at the bottom of the photo: 40 cases ordered');
    expect(byLabel<HTMLInputElement>(root, 'Photo caption')?.maxLength).toBe(120);
    expect(buttonNamed(root, 'Bottom of photo')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('places the caption at the top, above or below the photo', async () => {
    const { root, settle } = await openStep3();
    typeInto(byLabel(root, 'Photo caption'), '40 cases ordered');
    await settle();

    buttonNamed(root, 'Above photo')?.click();
    await settle();
    expect(slideText(root)).toContain('Photo caption, above the photo: 40 cases ordered');

    buttonNamed(root, 'Below photo')?.click();
    await settle();
    expect(slideText(root)).toContain('Photo caption, below the photo: 40 cases ordered');

    buttonNamed(root, 'Top of photo')?.click();
    await settle();
    expect(slideText(root)).toContain('Photo caption, at the top of the photo: 40 cases ordered');
  });

  it('sets the caption background colour and transparency', async () => {
    const { root, settle } = await openStep3();
    typeInto(byLabel(root, 'Photo caption'), '40 cases ordered');
    await settle();

    const colour = byLabel<HTMLInputElement>(root, 'Caption background');
    if (colour) colour.value = '#ffcc00';
    colour?.dispatchEvent(new Event('input', { bubbles: true }));
    const transparency = byLabel<HTMLInputElement>(root, 'Transparency');
    expect(transparency?.value).toBe('8');
    if (transparency) transparency.value = '40';
    transparency?.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();

    expect(byLabel<HTMLInputElement>(root, 'Caption background')?.value).toBe('#ffcc00');
    expect(textOf(root.querySelector('[data-testid="transparency-value"]'))).toBe('40%');
  });
});

import { byLabel, resetLocation, textOf } from '../../../testing/open-app';
import { openStep3, slideText } from '../../../testing/open-step3';

describe('Step 3 slide options', () => {
  afterEach(resetLocation);

  it('names the customer in the slide footer while "Show customer logo" is on, as it is first', async () => {
    const { root, settle } = await openStep3();
    expect(byLabel<HTMLInputElement>(root, 'Show customer logo')?.checked).toBe(true);
    expect(slideText(root)).toContain('Footer: Asda · Sales Builder');

    byLabel<HTMLInputElement>(root, 'Show customer logo')?.click();
    await settle();

    expect(slideText(root)).toContain('Footer: Sales Builder');
    expect(slideText(root)).not.toContain('Footer: Asda');
  });

  it('offers "Show stock" as unavailable, with a note', async () => {
    const { root } = await openStep3();

    expect(byLabel<HTMLInputElement>(root, 'Show stock')?.disabled).toBe(true);
    expect(textOf(root.querySelector('[data-testid="stock-note"]'))).toBe(
      'Stock is not available for this project.',
    );
  });
});

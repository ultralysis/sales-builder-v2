import { byLabel, resetLocation, textOf } from '../../../testing/open-app';
import { openStep3, slideText } from '../../../testing/open-step3';
import { RDM_STORES } from '../../../testing/sample-data';
import { LogoLoader } from './logo';

describe('Step 3 slide options', () => {
  afterEach(resetLocation);

  it('shows the customer name as the logo while "Show customer logo" is on, as it is first', async () => {
    const { root, settle } = await openStep3();
    expect(byLabel<HTMLInputElement>(root, 'Show customer logo')?.checked).toBe(true);
    expect(slideText(root)).toContain('Customer logo: Asda');

    byLabel<HTMLInputElement>(root, 'Show customer logo')?.click();
    await settle();

    expect(slideText(root)).not.toContain('Customer logo');
  });

  it("loads the customer's logo image of Step 1", async () => {
    const asked: string[] = [];
    const path = '/assets/img/apk-group-logo/1.png?v=1';
    const loader = {
      load: async (url: string) => {
        asked.push(url);
        return null;
      },
    };
    await openStep3(undefined, [{ provide: LogoLoader, useValue: loader }], {
      ...RDM_STORES[0],
      customerLogo: path,
    });

    expect(asked).toEqual([path]);
  });

  it('offers "Show stock" as unavailable, with a note', async () => {
    const { root } = await openStep3();

    expect(byLabel<HTMLInputElement>(root, 'Show stock')?.disabled).toBe(true);
    expect(textOf(root.querySelector('[data-testid="stock-note"]'))).toBe(
      'Stock is not available for this project.',
    );
  });
});

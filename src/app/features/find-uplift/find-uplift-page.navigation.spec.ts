import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { axeViolations, describeViolations } from '../../../testing/axe';
import {
  buttonNamed,
  linkNamed,
  openStep1WithTerritory,
  resetLocation,
  textOf,
} from '../../../testing/open-app';

describe('Step 2 navigation', () => {
  afterEach(resetLocation);

  it('opens from Step 1 with the chosen store, and Change store returns to Step 1 with the store still selected', async () => {
    const { root, settle } = await openStep1WithTerritory('RDM23010');
    const swansea = [...root.querySelectorAll<HTMLElement>('[data-testid="store-card"]')].find(
      (c) => textOf(c).includes('Swansea City'),
    );
    swansea?.querySelector<HTMLInputElement>('input[type="radio"]')?.click();
    await settle();
    buttonNamed(root, 'Continue with this store')?.click();
    await settle();

    const main = textOf(root.querySelector('main'));
    expect(textOf(root.querySelector('main h1'))).toBe('Find a sales story');
    expect(main).toContain("Sainsbury's");
    expect(main).toContain('Swansea City');
    expect(main).toContain('3289');
    expect(describeViolations(await axeViolations(root))).toEqual([]);

    linkNamed(root, 'Change store')?.click();
    await settle();

    expect(TestBed.inject(Location).path()).toBe('/store');
    expect(textOf(root.querySelector('[data-testid="selected-store"]'))).toContain(
      "Sainsbury's - Swansea City",
    );
    const selected = [
      ...root.querySelectorAll<HTMLInputElement>('[data-testid="store-card"] input[type="radio"]'),
    ].filter((r) => r.checked);
    expect(selected.map((r) => textOf(r.closest('label')))).toEqual([
      expect.stringContaining('Swansea City'),
    ]);
  });
});

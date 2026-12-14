import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { openApp, resetLocation } from '../testing/open-app';

describe('app routes', () => {
  afterEach(resetLocation);

  it('redirects the root path to Step 1', async () => {
    const { root } = await openApp('/');

    expect(TestBed.inject(Location).path()).toBe('/store');
    expect(root.querySelector('h1')?.textContent).toContain('Choose your store');
  });
});

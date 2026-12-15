import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { axeViolations, describeViolations } from '../../../testing/axe';
import { MemoryStorage } from '../../../testing/memory-storage';
import {
  buttonNamed,
  byLabel,
  choose,
  openApp,
  openStep1WithTerritory,
  resetLocation,
  textOf,
  typeInto,
} from '../../../testing/open-app';

/** Opens Step 1 with territory RDM23010 entered, so its stores are listed. */
async function openWithStores() {
  return openStep1WithTerritory('RDM23010');
}

function cards(root: HTMLElement) {
  return [...root.querySelectorAll<HTMLElement>('[data-testid="store-card"]')];
}

function card(root: HTMLElement, name: string, customer?: string) {
  const found = cards(root).find(
    (c) =>
      textOf(c.querySelector('[data-testid="store-name"]')) === name &&
      (!customer || textOf(c).includes(customer)),
  );
  if (!found) throw new Error(`No store card "${name}"`);
  return found;
}

function radioOf(cardEl: HTMLElement) {
  return cardEl.querySelector<HTMLInputElement>('input[type="radio"]');
}

function select(cardEl: HTMLElement) {
  radioOf(cardEl)?.click();
}

function names(root: HTMLElement) {
  return cards(root).map((c) => textOf(c.querySelector('[data-testid="store-name"]')));
}

describe('Step 1 stores', () => {
  afterEach(resetLocation);

  it('shows each customer logo as its name in its configured colour, or the neutral colour', async () => {
    const { root } = await openWithStores();

    const tesco = card(root, 'Carmarthen Extra').querySelector<HTMLElement>(
      '[data-testid="customer-badge"]',
    );
    const sainsburys = card(root, 'Swansea City').querySelector<HTMLElement>(
      '[data-testid="customer-badge"]',
    );
    expect(textOf(tesco)).toBe('TESCO');
    expect(tesco?.style.color).toBe('rgb(0, 83, 159)');
    expect(tesco?.style.borderBottomColor).toBe('rgb(0, 83, 159)');
    expect(textOf(sainsburys)).toBe("Sainsbury's");
    expect(sainsburys?.style.color).toBe('rgb(102, 102, 102)');
  });

  it('selects a store, names it in the summary bar and enables Continue', async () => {
    const { root, settle } = await openWithStores();
    expect(buttonNamed(root, 'Continue with this store')?.disabled).toBe(true);

    select(card(root, 'Swansea City'));
    await settle();

    expect(radioOf(card(root, 'Swansea City'))?.checked).toBe(true);
    expect(card(root, 'Swansea City').className).toContain('selected');
    const summary = textOf(root.querySelector('[data-testid="selected-store"]'));
    expect(summary).toContain("Sainsbury's - Swansea City");
    expect(summary).toContain('3289');
    expect(buttonNamed(root, 'Continue with this store')?.disabled).toBe(false);
  });

  it('keeps stores with the same number at different customers apart', async () => {
    const { root, settle } = await openWithStores();
    expect(cards(root).filter((c) => textOf(c).includes('Store 1065'))).toHaveLength(2);

    select(card(root, 'Solihull', "Sainsbury's"));
    await settle();

    expect(radioOf(card(root, 'Solihull'))?.checked).toBe(true);
    expect(radioOf(card(root, 'Birmingham New Street'))?.checked).toBe(false);
    expect(cards(root).filter((c) => radioOf(c)?.checked)).toHaveLength(1);
  });

  it('clears the selection when a different territory code is entered', async () => {
    const { root, settle } = await openWithStores();
    select(card(root, 'Swansea City'));
    await settle();

    typeInto(byLabel(root, 'Territory code'), 'SW23020');
    await settle();

    expect(textOf(root.querySelector('[data-testid="selected-store"]'))).toContain(
      'Choose a store to continue',
    );
    expect(buttonNamed(root, 'Continue with this store')?.disabled).toBe(true);
  });

  it('filters by text anywhere in customer, name or number, and by customer, together', async () => {
    const { root, settle } = await openWithStores();

    typeInto(byLabel(root, 'Search stores'), 'swan');
    await settle();
    expect(names(root)).toEqual(['Swansea City']);

    typeInto(byLabel(root, 'Search stores'), '');
    choose(byLabel(root, 'Customer'), 'Tesco');
    await settle();
    expect(names(root)).toEqual([
      'Birmingham New Street',
      'Carmarthen Extra',
      'Llanelli Parc Trostre',
    ]);

    typeInto(byLabel(root, 'Search stores'), 'extra');
    await settle();
    expect(names(root)).toEqual(['Carmarthen Extra']);
  });

  it('lists only customers present in the store list, after All customers', async () => {
    const { root } = await openWithStores();

    const options = [...(byLabel<HTMLSelectElement>(root, 'Customer')?.options ?? [])].map((o) =>
      o.text.trim(),
    );
    expect(options).toEqual(['All customers', 'Asda', "Sainsbury's", 'Tesco']);
  });

  it('says no stores match and suggests clearing the search when the filters leave none', async () => {
    const { root, settle } = await openWithStores();

    typeInto(byLabel(root, 'Search stores'), 'leeds');
    await settle();

    expect(names(root)).toEqual([]);
    expect(textOf(root.querySelector('[data-testid="store-area"]'))).toContain('No stores match');
    expect(textOf(root.querySelector('[data-testid="store-area"]'))).toContain(
      'clearing the search',
    );
  });

  it('keeps a selected store that the search no longer shows', async () => {
    const { root, settle } = await openWithStores();
    select(card(root, 'Swansea City'));
    await settle();

    typeInto(byLabel(root, 'Search stores'), 'tesco');
    await settle();

    expect(names(root)).not.toContain('Swansea City');
    expect(textOf(root.querySelector('[data-testid="selected-store"]'))).toContain(
      "Sainsbury's - Swansea City",
    );
    expect(buttonNamed(root, 'Continue with this store')?.disabled).toBe(false);
  });

  it('continues to Step 2 with the chosen store', async () => {
    const { root, settle } = await openWithStores();
    select(card(root, 'Carmarthen Extra'));
    await settle();

    buttonNamed(root, 'Continue with this store')?.click();
    await settle();

    expect(TestBed.inject(Location).path()).toBe('/uplift');
  });

  it('offers each store as a keyboard-operable radio named by its customer, name and number, and passes axe', async () => {
    const { root, settle } = await openWithStores();
    select(card(root, 'Swansea City'));
    await settle();

    expect(root.querySelector('[role="radiogroup"]')?.getAttribute('aria-label')).toBe('Stores');
    const radio = radioOf(card(root, 'Carmarthen Extra'));
    expect(radio?.tabIndex).not.toBe(-1);
    expect(textOf(radio?.closest('label'))).toContain('Carmarthen Extra');
    expect(textOf(radio?.closest('label'))).toContain('Store 5331');
    expect(describeViolations(await axeViolations(root))).toEqual([]);
  });
});

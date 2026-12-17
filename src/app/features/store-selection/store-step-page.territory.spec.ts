import { axeViolations, describeViolations } from '../../../testing/axe';
import { MemoryStorage } from '../../../testing/memory-storage';
import {
  buttonNamed,
  byLabel,
  comboboxOptions,
  openApp,
  pointerClick,
  press,
  resetLocation,
  textOf,
  typeInto,
} from '../../../testing/open-app';

const KEY_497 = 'sales-builder-v2.territory.P497';

function storeArea(root: HTMLElement) {
  return root.querySelector('[data-testid="store-area"]');
}

/** Whether a territory list is on screen: rendered and not hidden. */
function listShown(root: HTMLElement): boolean {
  return [...root.querySelectorAll('[role="listbox"]')].some((list) => !list.closest('[hidden]'));
}

function storeNames(root: HTMLElement) {
  return [...root.querySelectorAll('[data-testid="store-card"] [data-testid="store-name"]')].map(
    (n) => textOf(n),
  );
}

describe('Step 1 territory', () => {
  afterEach(resetLocation);

  it('asks for a territory code and lists no stores while the field is empty', async () => {
    const { root, client } = await openApp('/store');

    expect(byLabel(root, 'Territory code')).not.toBeNull();
    expect(textOf(storeArea(root))).toContain('Enter a territory code');
    expect(storeNames(root)).toEqual([]);
    expect(client.storeCalls).toEqual([]);
  });

  it('opens a list of every territory code when the empty field is clicked', async () => {
    const { root, settle } = await openApp('/store');
    const field = byLabel<HTMLInputElement>(root, 'Territory code');

    expect(field?.getAttribute('role')).toBe('combobox');
    expect(field?.getAttribute('aria-expanded')).toBe('false');
    pointerClick(field);
    await settle();

    expect(field?.getAttribute('aria-expanded')).toBe('true');
    expect(listShown(root)).toBe(true);
    expect(comboboxOptions(field)).toEqual(['RDM23010', 'SW23020', 'BIR10020']);
  });

  it('lists the codes containing the typed text, codes starting with it first', async () => {
    const { root, settle } = await openApp('/store');
    const field = byLabel<HTMLInputElement>(root, 'Territory code');

    pointerClick(field);
    typeInto(field, 'r');
    await settle();
    expect(comboboxOptions(field)).toEqual(['RDM23010', 'BIR10020']);

    typeInto(field, '23010');
    await settle();
    expect(comboboxOptions(field)).toEqual(['RDM23010']);
  });

  it('chooses a code with the arrow keys and Enter, closes the list and lists its stores', async () => {
    const { root, client, settle } = await openApp('/store');
    const field = byLabel<HTMLInputElement>(root, 'Territory code');

    // The list opens with its first code active, so one Down moves to the second code.
    pointerClick(field);
    await settle();
    press(field, 'ArrowDown');
    await settle();
    press(field, 'Enter');
    await settle();

    expect(field?.value).toBe('SW23020');
    expect(field?.getAttribute('aria-expanded')).toBe('false');
    expect(client.storeCalls).toEqual([{ projectId: 'P497', query: { territory: 'SW23020' } }]);
  });

  it('chooses a code when it is clicked in the list', async () => {
    const { root, client, settle } = await openApp('/store');
    const field = byLabel<HTMLInputElement>(root, 'Territory code');

    pointerClick(field);
    await settle();
    const id = field?.getAttribute('aria-controls');
    const option = [
      ...(document.getElementById(id ?? '')?.querySelectorAll('[role="option"]') ?? []),
    ].find((o) => o.textContent?.trim() === 'BIR10020');
    pointerClick(option ?? null);
    await settle();

    expect(field?.value).toBe('BIR10020');
    expect(field?.getAttribute('aria-expanded')).toBe('false');
    expect(listShown(root)).toBe(false);
    expect(client.storeCalls).toEqual([{ projectId: 'P497', query: { territory: 'BIR10020' } }]);
  });

  it('closes the list with Escape and keeps the typed text', async () => {
    const { root, settle } = await openApp('/store');
    const field = byLabel<HTMLInputElement>(root, 'Territory code');

    pointerClick(field);
    typeInto(field, 'rdm');
    await settle();
    press(field, 'Escape');
    await settle();

    expect(field?.getAttribute('aria-expanded')).toBe('false');
    expect(listShown(root)).toBe(false);
    expect(field?.value).toBe('rdm');
  });

  it('passes the axe checks with the list open and a code active', async () => {
    const { root, settle } = await openApp('/store');
    const field = byLabel<HTMLInputElement>(root, 'Territory code');

    pointerClick(field);
    typeInto(field, 'r');
    await settle();
    press(field, 'ArrowDown');
    await settle();

    expect(field?.getAttribute('aria-activedescendant')).toBeTruthy();
    // The list may be rendered outside the page component, so the whole document is checked.
    expect(describeViolations(await axeViolations(document.body))).toEqual([]);
  });

  it('asks to choose from the list while the text is part of a code, and lists no stores', async () => {
    const { root, client, settle } = await openApp('/store');

    typeInto(byLabel(root, 'Territory code'), 'RDM230');
    await settle();

    expect(textOf(storeArea(root))).toContain('Choose your territory from the list');
    expect(textOf(storeArea(root))).not.toContain('No territory matches');
    expect(client.storeCalls).toEqual([]);
  });

  it('says no territory matches an unknown code, and lists no stores', async () => {
    const { root, client, settle } = await openApp('/store');

    typeInto(byLabel(root, 'Territory code'), 'XYZ123');
    await settle();

    expect(textOf(storeArea(root))).toContain('No territory matches');
    expect(client.storeCalls).toEqual([]);
  });

  it('lists the stores of an exactly matching code, typed in any case, in backend order', async () => {
    const { root, client, settle } = await openApp('/store');

    typeInto(byLabel(root, 'Territory code'), 'rdm23010');
    await settle();

    expect(client.storeCalls).toEqual([{ projectId: 'P497', query: { territory: 'RDM23010' } }]);
    expect(storeNames(root)).toEqual([
      'Wolverhampton ASDA',
      'Solihull',
      'Swansea City',
      'Birmingham New Street',
      'Carmarthen Extra',
      'Llanelli Parc Trostre',
    ]);
  });

  it('starts with an empty field and the remember option off, and does not store a code', async () => {
    const storage = new MemoryStorage();
    const { root, settle } = await openApp('/store', { storage });
    expect(byLabel<HTMLInputElement>(root, 'Territory code')?.value).toBe('');
    const remember = byLabel<HTMLInputElement>(root, 'Remember this territory');
    expect(remember?.checked).toBe(false);
    expect(textOf(remember?.closest('label'))).toBe(
      'Remember this territory Only saved in this browser',
    );

    typeInto(byLabel(root, 'Territory code'), 'sw23020');
    await settle();

    expect(storage.getItem(KEY_497)).toBeNull();
  });

  it('remembers the matched code for this project once the option is turned on', async () => {
    const storage = new MemoryStorage();
    const { root, settle } = await openApp('/store', { storage });

    typeInto(byLabel(root, 'Territory code'), 'sw23020');
    await settle();
    byLabel<HTMLInputElement>(root, 'Remember this territory')?.click();
    await settle();
    expect(storage.getItem(KEY_497)).toBe('SW23020');

    typeInto(byLabel(root, 'Territory code'), 'rdm23010');
    await settle();
    expect(storage.getItem(KEY_497)).toBe('RDM23010');
  });

  it('shows a remembered code as a recent chip, with the field empty and the option on', async () => {
    const storage = new MemoryStorage();
    storage.setItem(KEY_497, 'SW23020');
    const { root, client } = await openApp('/store', { storage });

    expect(byLabel<HTMLInputElement>(root, 'Territory code')?.value).toBe('');
    expect(byLabel<HTMLInputElement>(root, 'Remember this territory')?.checked).toBe(true);
    expect(textOf(buttonNamed(root, 'Recent on this tablet'))).toBe(
      'Recent on this tablet: SW23020',
    );
    expect(client.storeCalls).toEqual([]);
  });

  it('puts the recent code in the field and lists its stores when the chip is chosen', async () => {
    const storage = new MemoryStorage();
    storage.setItem(KEY_497, 'SW23020');
    const { root, settle } = await openApp('/store', { storage });

    buttonNamed(root, 'Recent on this tablet')?.click();
    await settle();

    expect(byLabel<HTMLInputElement>(root, 'Territory code')?.value).toBe('SW23020');
    expect(storeNames(root)).toEqual(['Swansea Pontardulais Road', 'Neath Extra']);
  });

  it('shows no chip for a code remembered for another project', async () => {
    const storage = new MemoryStorage();
    storage.setItem('sales-builder-v2.territory.OTHER', 'SW23020');
    const { root } = await openApp('/store', { storage });

    expect(buttonNamed(root, 'Recent on this tablet')).toBeNull();
  });

  it('removes the remembered code and its chip when the option is turned off', async () => {
    const storage = new MemoryStorage();
    storage.setItem(KEY_497, 'SW23020');
    const { root, settle } = await openApp('/store', { storage });

    byLabel<HTMLInputElement>(root, 'Remember this territory')?.click();
    await settle();

    expect(storage.getItem(KEY_497)).toBeNull();
    expect(buttonNamed(root, 'Recent on this tablet')).toBeNull();
  });

  it('forgets a remembered code that is no longer one of the project codes, without a chip', async () => {
    const storage = new MemoryStorage();
    storage.setItem(KEY_497, 'OLD999');
    const { root } = await openApp('/store', { storage });

    expect(buttonNamed(root, 'Recent on this tablet')).toBeNull();
    expect(storage.getItem(KEY_497)).toBeNull();
  });
});

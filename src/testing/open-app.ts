import { ApplicationRef, EnvironmentProviders, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideAppRouter } from '../app/app.routes';
import { TabappV2Client } from '../app/core/api/tabapp-v2-client';
import { BROWSER_STORAGE } from '../app/core/storage/browser-storage';
import { FakeTabappV2Client } from './fake-tabapp-v2-client';
import { MemoryStorage } from './memory-storage';

export interface OpenAppOptions {
  /** Query string of the page URL, for example "?projectID=abc". */
  search?: string;
  client?: FakeTabappV2Client;
  /** Browser storage seen by the app; a fresh empty one by default. */
  storage?: MemoryStorage;
  /** Extra providers, added last so they can replace the app's, for example a test storage or the real client. */
  providers?: (Provider | EnvironmentProviders)[];
  /** Runs before the first navigation, for example to choose a store. */
  before?: () => void;
}

/** Renders the whole app at a route, the way a user opens it, with the fake backend client. */
export async function openApp(path: string, options: OpenAppOptions = {}) {
  window.history.replaceState(null, '', `/${options.search ?? '?projectID=P497'}`);
  const client = options.client ?? new FakeTabappV2Client();
  TestBed.configureTestingModule({
    providers: [
      provideAppRouter(),
      { provide: TabappV2Client, useValue: client },
      { provide: BROWSER_STORAGE, useValue: options.storage ?? new MemoryStorage() },
      ...(options.providers ?? []),
    ],
  });
  options.before?.();
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(path);
  await TestBed.inject(ApplicationRef).whenStable();
  harness.detectChanges();
  const root = harness.fixture.nativeElement as HTMLElement;
  return {
    harness,
    client,
    root,
    /** Waits for pending requests and rendering. */
    settle: async () => {
      await TestBed.inject(ApplicationRef).whenStable();
      harness.detectChanges();
    },
  };
}

export function resetLocation(): void {
  window.history.replaceState(null, '', '/');
}

/** Types into a text field the way a user does: sets the value and fires "input". */
export function typeInto(field: Element | null, value: string): void {
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement))
    throw new Error('Expected a text field');
  field.value = value;
  field.dispatchEvent(new Event('input', { bubbles: true }));
}

/** Presses a key on an element the way a keyboard does: fires "keydown" then "keyup". */
export function press(element: Element | null, key: string): void {
  if (!element) throw new Error(`Nothing to press "${key}" on`);
  element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  element.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true }));
}

/** Clicks an element the way a mouse or finger does: pointer and mouse events, then "click". */
export function pointerClick(element: Element | null): void {
  if (!(element instanceof Element)) throw new Error('Nothing to click');
  const init = {
    bubbles: true,
    cancelable: true,
    button: 0,
    pointerId: 1,
    pointerType: 'mouse',
    isPrimary: true,
  };
  const PointerCtor: typeof MouseEvent =
    typeof PointerEvent === 'function' ? PointerEvent : MouseEvent;
  element.dispatchEvent(new PointerCtor('pointerdown', init));
  element.dispatchEvent(new MouseEvent('mousedown', init));
  if (element instanceof HTMLElement || element instanceof SVGElement) element.focus();
  element.dispatchEvent(new PointerCtor('pointerup', init));
  element.dispatchEvent(new MouseEvent('mouseup', init));
  element.dispatchEvent(new MouseEvent('click', init));
}

/** The options of the list a combobox controls, by their text; empty while the list is closed. */
export function comboboxOptions(combobox: Element | null): string[] {
  const id = combobox?.getAttribute('aria-controls');
  const list = id ? document.getElementById(id) : null;
  return [...(list?.querySelectorAll('[role="option"]') ?? [])].map(
    (option) => option.textContent?.trim() ?? '',
  );
}

/** Chooses a file in a file field, as the tablet's picker does, and fires "change". */
export function chooseFile(field: Element | null, file: File): void {
  if (!(field instanceof HTMLInputElement) || field.type !== 'file')
    throw new Error('Expected a file field');
  Object.defineProperty(field, 'files', { value: [file], configurable: true });
  field.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Picks an option of a select by its visible text and fires "change". */
export function choose(select: Element | null, optionText: string): void {
  if (!(select instanceof HTMLSelectElement)) throw new Error('Expected a select');
  const option = [...select.options].find((o) => o.text.trim() === optionText);
  if (!option) throw new Error(`No option "${optionText}"`);
  select.value = option.value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

export function byLabel<T extends Element = HTMLElement>(
  root: HTMLElement,
  label: string,
): T | null {
  const labelEl = [...root.querySelectorAll('label')].find((l) =>
    l.textContent?.trim().startsWith(label),
  );
  const id = labelEl?.getAttribute('for');
  if (id) return root.querySelector<T>(`#${CSS.escape(id)}`);
  return (
    (labelEl?.querySelector('input, select') as T | null) ??
    root.querySelector<T>(`[aria-label="${label}"]`)
  );
}

export function buttonNamed(root: HTMLElement, name: string): HTMLButtonElement | null {
  return (
    [...root.querySelectorAll('button')].find((b) => b.textContent?.trim().startsWith(name)) ?? null
  );
}

export function textOf(element: Element | null | undefined): string {
  return element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

export function linkNamed(root: HTMLElement, name: string): HTMLAnchorElement | null {
  return [...root.querySelectorAll('a')].find((a) => textOf(a).includes(name)) ?? null;
}

/** Opens Step 1 and enters a territory code, as a user does, so its stores are listed. */
export async function openStep1WithTerritory(code = 'RDM23010', options: OpenAppOptions = {}) {
  const app = await openApp('/store', options);
  typeInto(byLabel(app.root, 'Territory code'), code);
  await app.settle();
  return app;
}

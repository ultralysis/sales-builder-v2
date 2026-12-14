import { DOCUMENT, inject, InjectionToken } from '@angular/core';

export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** The browser's localStorage, or null where reading it is not allowed (some private modes throw). */
export const BROWSER_STORAGE = new InjectionToken<KeyValueStorage | null>('BROWSER_STORAGE', {
  factory: () => {
    try {
      return inject(DOCUMENT).defaultView?.localStorage ?? null;
    } catch {
      return null;
    }
  },
});

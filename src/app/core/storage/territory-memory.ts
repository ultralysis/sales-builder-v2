import { inject, Service } from '@angular/core';
import { BROWSER_STORAGE } from './browser-storage';

const KEY_PREFIX = 'sales-builder-v2.territory.';

/**
 * The territory code remembered on this tablet, one per project. It stays in the browser.
 * Storage failures are ignored: remembering is a convenience, never a reason to stop the user.
 */
@Service()
export class TerritoryMemory {
  private readonly storage = inject(BROWSER_STORAGE);

  load(projectId: string): string | null {
    try {
      return this.storage?.getItem(KEY_PREFIX + projectId) ?? null;
    } catch {
      return null;
    }
  }

  save(projectId: string, territory: string): void {
    try {
      this.storage?.setItem(KEY_PREFIX + projectId, territory);
    } catch {
      // Full or blocked storage: the code is simply not remembered.
    }
  }

  remove(projectId: string): void {
    try {
      this.storage?.removeItem(KEY_PREFIX + projectId);
    } catch {
      // Nothing to do: if storage cannot be written, nothing new was remembered either.
    }
  }
}

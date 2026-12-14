import { TestBed } from '@angular/core/testing';
import { BROWSER_STORAGE } from './browser-storage';
import { TerritoryMemory } from './territory-memory';
import { MemoryStorage } from '../../../testing/memory-storage';

class ThrowingStorage implements Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  getItem(): string | null {
    throw new DOMException('denied', 'SecurityError');
  }
  setItem(): void {
    throw new DOMException('full', 'QuotaExceededError');
  }
  removeItem(): void {
    throw new DOMException('denied', 'SecurityError');
  }
}

function memoryWith(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null) {
  TestBed.configureTestingModule({ providers: [{ provide: BROWSER_STORAGE, useValue: storage }] });
  return TestBed.inject(TerritoryMemory);
}

describe('TerritoryMemory', () => {
  it('remembers a territory for the project it was saved for only', () => {
    const memory = memoryWith(new MemoryStorage());

    memory.save('PROJECT-A', 'RDM23010');

    expect(memory.load('PROJECT-A')).toBe('RDM23010');
    expect(memory.load('PROJECT-B')).toBeNull();
  });

  it('forgets the territory of one project without touching another', () => {
    const memory = memoryWith(new MemoryStorage());
    memory.save('PROJECT-A', 'RDM23010');
    memory.save('PROJECT-B', 'SW23020');

    memory.remove('PROJECT-A');

    expect(memory.load('PROJECT-A')).toBeNull();
    expect(memory.load('PROJECT-B')).toBe('SW23020');
  });

  it('ignores storage that throws or is unavailable', () => {
    for (const storage of [new ThrowingStorage(), null]) {
      TestBed.resetTestingModule();
      const memory = memoryWith(storage);

      expect(() => memory.save('PROJECT-A', 'RDM23010')).not.toThrow();
      expect(() => memory.remove('PROJECT-A')).not.toThrow();
      expect(memory.load('PROJECT-A')).toBeNull();
    }
  });
});

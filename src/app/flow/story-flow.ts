import { computed, inject, Service, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store } from '../core/api/tabapp-v2.types';

export type StepId = 'store' | 'uplift' | 'story';

export interface StepInfo {
  id: StepId;
  label: string;
}

export const STEPS: readonly StepInfo[] = [
  { id: 'store', label: 'Choose store' },
  { id: 'uplift', label: 'Find uplift' },
  { id: 'story', label: 'Build story' },
];

/**
 * Where the user is in the 3-step story: what has been chosen and which steps may be entered.
 * A step can be entered only when every earlier step is complete.
 */
@Service()
export class StoryFlow {
  private readonly chosenStore = signal<Store | null>(null);

  readonly store = this.chosenStore.asReadonly();

  /** Steps 2 and 3 have nothing to complete until they are built. */
  private readonly complete = computed<Record<StepId, boolean>>(() => ({
    store: this.chosenStore() !== null,
    uplift: false,
    story: false,
  }));

  /** The last step that may be entered now. */
  readonly furthestStep = computed<StepId>(() => {
    let furthest: StepId = 'store';
    for (const step of STEPS.slice(0, -1)) {
      if (!this.complete()[step.id]) break;
      furthest = STEPS[STEPS.indexOf(step) + 1].id;
    }
    return furthest;
  });

  chooseStore(store: Store | null): void {
    this.chosenStore.set(store);
  }

  canEnter(step: StepId): boolean {
    return stepIndex(step) <= stepIndex(this.furthestStep());
  }
}

function stepIndex(step: StepId): number {
  return STEPS.findIndex((s) => s.id === step);
}

/** Route guard for a step route: redirects to the furthest reachable step when the step is not reachable yet. */
export function stepGuard(step: StepId): CanActivateFn {
  return () => {
    const flow = inject(StoryFlow);
    return flow.canEnter(step) ? true : inject(Router).createUrlTree(['/', flow.furthestStep()]);
  };
}

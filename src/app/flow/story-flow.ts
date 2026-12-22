import { computed, inject, Service, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store, WeekSales } from '../core/api/tabapp-v2.types';
import { Figures, WeekRange } from '../features/find-uplift/uplift';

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

/** The week chosen in Step 2 as the activity week, with what the story needs about it. */
export interface Activity {
  /** Index of the activity week in `series`. */
  weekIndex: number;
  week: WeekSales;
  /** The chart's 52 weeks, oldest first, for the scope chosen. */
  series: readonly WeekSales[];
  metric: 'value' | 'units';
  /** Chart level key, or null for the whole store. */
  level: string | null;
  items: readonly string[];
  /** Weeks each side, or null for every week each side. */
  window: number | null;
  /** The weeks the Step 2 chart showed, from the first to just past the last. */
  shown: WeekRange;
  /** The chart title, for example "NUTELLA + KINDER". */
  title: string;
  figures: Figures;
}

/**
 * Where the user is in the 3-step story: what has been chosen and which steps may be entered.
 * A step can be entered only when every earlier step is complete.
 */
@Service()
export class StoryFlow {
  private readonly chosenStore = signal<Store | null>(null);
  private readonly chosenActivity = signal<Activity | null>(null);
  private readonly downloaded = signal(false);

  readonly store = this.chosenStore.asReadonly();
  readonly activity = this.chosenActivity.asReadonly();
  /** Step 3 is complete once its slide was downloaded for the current activity. */
  readonly storyDownloaded = this.downloaded.asReadonly();

  private readonly complete = computed<Record<StepId, boolean>>(() => ({
    store: this.chosenStore() !== null,
    uplift: this.chosenStore() !== null && this.chosenActivity() !== null,
    story: this.chosenActivity() !== null && this.downloaded(),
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

  /** Choosing another store forgets the activity week, which belonged to the previous store. */
  chooseStore(store: Store | null): void {
    const before = this.chosenStore();
    if (store === null || before === null || store.gid !== before.gid || store.sno !== before.sno) {
      this.chosenActivity.set(null);
      this.downloaded.set(false);
    }
    this.chosenStore.set(store);
  }

  useActivity(activity: Activity): void {
    if (this.chosenActivity() !== activity) this.downloaded.set(false);
    this.chosenActivity.set(activity);
  }

  markStoryDownloaded(): void {
    this.downloaded.set(true);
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

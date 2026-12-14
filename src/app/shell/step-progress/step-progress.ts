import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { STEPS, StepId, StoryFlow } from '../../flow/story-flow';

type ItemState = 'done' | 'current' | 'available' | 'locked';

/** The 3-step progress in the top bar. Steps that may be entered, other than the current one, are links. */
@Component({
  selector: 'sb-step-progress',
  imports: [RouterLink],
  templateUrl: './step-progress.html',
  styleUrl: './step-progress.scss',
})
export class StepProgress {
  private readonly flow = inject(StoryFlow);

  /** The step on screen, or null while no step is shown. */
  readonly current = input.required<StepId | null>();

  protected readonly items = computed(() => {
    const current = this.current();
    const currentIndex = STEPS.findIndex((s) => s.id === current);
    return STEPS.map((step, index) => ({
      ...step,
      number: index + 1,
      state: stateOf(step.id === current, index < currentIndex, this.flow.canEnter(step.id)),
    }));
  });
}

function stateOf(isCurrent: boolean, isBefore: boolean, canEnter: boolean): ItemState {
  if (isCurrent) return 'current';
  if (!canEnter) return 'locked';
  return isBefore ? 'done' : 'available';
}

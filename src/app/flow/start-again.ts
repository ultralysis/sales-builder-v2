import { inject, Service } from '@angular/core';
import { Router } from '@angular/router';
import { BuildStoryState } from '../features/build-story/build-story-state';
import { FindUpliftState } from '../features/find-uplift/find-uplift-state';
import { StoreStepState } from '../features/store-selection/store-step-state';
import { StoryFlow } from './story-flow';

/**
 * "Start again": forgets the chosen store, the Step 2 choices and the Step 3 story for this visit,
 * keeps any territory code remembered on the tablet, and returns to Step 1.
 */
@Service()
export class StartAgain {
  private readonly flow = inject(StoryFlow);
  private readonly storeStep = inject(StoreStepState);
  private readonly findUplift = inject(FindUpliftState);
  private readonly buildStory = inject(BuildStoryState);
  private readonly router = inject(Router);

  run(): void {
    this.flow.chooseStore(null);
    // Each step starts afresh the next time it opens.
    this.storeStep.projectId.set(null);
    this.findUplift.storeKey.set(null);
    this.buildStory.activityKey.set(null);
    void this.router.navigate(['/store']);
  }
}

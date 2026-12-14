import { ActivatedRouteSnapshot } from '@angular/router';
import { StepId } from '../flow/story-flow';

/** The step of the deepest active route, from its `data.step`. */
export function stepOf(route: ActivatedRouteSnapshot): StepId | null {
  let step: StepId | null = null;
  for (let r: ActivatedRouteSnapshot | null = route; r; r = r.firstChild) {
    const value: unknown = r.data['step'];
    if (value === 'store' || value === 'uplift' || value === 'story') step = value;
  }
  return step;
}

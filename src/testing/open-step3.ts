import { Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Store } from '../app/core/api/tabapp-v2.types';
import { StoryFlow } from '../app/flow/story-flow';
import { FakeTabappV2Client } from './fake-tabapp-v2-client';
import { openApp, textOf } from './open-app';
import { sampleActivity } from './sample-activity';
import { RDM_STORES } from './sample-data';

/** Opens Step 3 for the sample store's activity, as a user arriving from Step 2. */
export async function openStep3(
  client = new FakeTabappV2Client(),
  providers: Provider[] = [],
  store: Store = RDM_STORES[0],
) {
  const app = await openApp('/story', {
    client,
    providers,
    before: () => {
      const flow = TestBed.inject(StoryFlow);
      flow.chooseStore(store);
      flow.useActivity(sampleActivity());
    },
  });
  await app.settle();
  return app;
}

/** The slide preview's text description. */
export function slideText(root: HTMLElement): string {
  return textOf(root.querySelector('[data-testid="slide-description"]'));
}

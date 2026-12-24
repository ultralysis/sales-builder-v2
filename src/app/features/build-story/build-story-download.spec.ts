import { TestBed } from '@angular/core/testing';
import { throwError } from 'rxjs';
import { ApiFailure } from '../../core/api/api-error';
import { StoryFlow } from '../../flow/story-flow';
import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import {
  buttonNamed,
  byLabel,
  openApp,
  resetLocation,
  textOf,
  typeInto,
} from '../../../testing/open-app';
import { sampleActivity } from '../../../testing/sample-activity';
import { RDM_STORES } from '../../../testing/sample-data';
import { DownloadSink } from './download-sink';

/** Records downloads instead of starting them. */
class RecordingSink {
  readonly urls: { url: string; name: string }[] = [];
  readonly blobs: { blob: Blob; name: string }[] = [];
  downloadUrl(url: string, name: string): void {
    this.urls.push({ url, name });
  }
  downloadBlob(blob: Blob, name: string): void {
    this.blobs.push({ blob, name });
  }
}

async function openStep3(client = new FakeTabappV2Client()) {
  const sink = new RecordingSink();
  const app = await openApp('/story', {
    client,
    providers: [{ provide: DownloadSink, useValue: sink }],
    before: () => {
      const flow = TestBed.inject(StoryFlow);
      flow.chooseStore(RDM_STORES[0]);
      flow.useActivity(sampleActivity());
    },
  });
  await app.settle();
  return { ...app, sink };
}

/** Waits for the PowerPoint to be written (pptxgenjs works asynchronously). */
async function until(check: () => boolean, settle: () => Promise<void>): Promise<void> {
  for (let i = 0; i < 100 && !check(); i++) {
    await new Promise((resolve) => setTimeout(resolve, 20));
    await settle();
  }
}

function saveStatus(root: HTMLElement) {
  return textOf(root.querySelector('[data-testid="save-status"]'));
}

describe('Step 3 downloads', () => {
  afterEach(resetLocation);

  it('downloads the slide as a PNG named from the customer, store and week, and saves the story', async () => {
    const client = new FakeTabappV2Client();
    const { root, settle, sink } = await openStep3(client);
    typeInto(byLabel(root, 'Headline'), 'Sales up 54%');
    await settle();

    buttonNamed(root, 'Download slide PNG')?.click();
    await settle();

    expect(sink.urls).toEqual([
      { url: 'data:image/png;base64,UkVDT1JERUQ=', name: 'asda-wolverhampton-asda-2026-07-03.png' },
    ]);
    expect(client.saveCalls).toHaveLength(1);
    const save = client.saveCalls[0];
    expect(save.revision).toBe(1);
    expect(save.storyId).toMatch(/^[0-9a-f-]{36}$/);
    expect(save.story).toMatchObject({
      customer: 1,
      store: '4949',
      storeName: 'Wolverhampton ASDA',
      customerName: 'Asda',
      week: { year: 2026, week: 26, endDate: '2026-07-03' },
      metric: 'value',
      level: null,
      window: 4,
      // The window's weeks 26 to 33, both on the chart and in the averages.
      chartRange: { from: '2026-06-05', to: '2026-07-24' },
      averagesRange: { from: '2026-06-05', to: '2026-07-24' },
      preset: 'none',
      layout: 'photo',
      slideTitle: 'ACTION TAKEN',
      headline: 'Sales up 54%',
      downloads: ['png'],
    });
    expect(saveStatus(root)).toBe('Story saved.');
    expect(TestBed.inject(StoryFlow).storyDownloaded()).toBe(true);
  });

  it('saves the dates of a zoomed chart apart from the 52 weeks its averages cover', async () => {
    const client = new FakeTabappV2Client();
    const { root, settle } = await openStep3(client);
    TestBed.inject(StoryFlow).useActivity({
      ...sampleActivity(),
      window: null,
      shown: { start: 20, end: 35 },
    });
    await settle();

    buttonNamed(root, 'Download slide PNG')?.click();
    await settle();

    expect(client.saveCalls[0].story).toMatchObject({
      window: null,
      chartRange: { from: '2026-04-24', to: '2026-07-31' },
      averagesRange: { from: '2025-12-05', to: '2026-11-27' },
    });
  });

  it('downloads the PowerPoint, and saves the same story again with both downloads', async () => {
    const client = new FakeTabappV2Client();
    const { root, settle, sink } = await openStep3(client);
    buttonNamed(root, 'Download slide PNG')?.click();
    await settle();

    buttonNamed(root, 'Download PowerPoint')?.click();
    await until(() => sink.blobs.length > 0 && client.saveCalls.length > 1, settle);

    expect(sink.blobs.map((b) => b.name)).toEqual(['asda-wolverhampton-asda-2026-07-03.pptx']);
    expect(sink.blobs[0].blob.size).toBeGreaterThan(1000);
    expect(client.saveCalls.map((c) => [c.revision, c.story.downloads])).toEqual([
      [1, ['png']],
      [2, ['png', 'pptx']],
    ]);
    expect(client.saveCalls[1].storyId).toBe(client.saveCalls[0].storyId);
    expect(root.querySelector('[data-testid="pptx-ready"]')).not.toBeNull();
  });

  it('still downloads when the story cannot be saved, and saves it on "Try again"', async () => {
    const client = new FakeTabappV2Client();
    const working = client.onSaveStory;
    client.onSaveStory = () => throwError(() => new ApiFailure({ kind: 'server' }));
    const { root, settle, sink } = await openStep3(client);

    buttonNamed(root, 'Download slide PNG')?.click();
    await settle();

    expect(sink.urls).toHaveLength(1);
    expect(saveStatus(root)).toBe('Your slide was downloaded, but the story was not saved.');

    client.onSaveStory = working;
    buttonNamed(root, 'Try again')?.click();
    await settle();

    expect(saveStatus(root)).toBe('Story saved.');
    expect(client.saveCalls.map((c) => c.revision)).toEqual([1, 1]);
  });
});

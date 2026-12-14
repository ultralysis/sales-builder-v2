import JSZip from 'jszip';
import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import { buttonNamed, byLabel, choose, chooseFile, resetLocation, textOf, typeInto } from '../../../testing/open-app';
import { openStep3, slideText } from '../../../testing/open-step3';
import { DownloadSink } from './download-sink';
import { LoadedPhoto, PhotoLoader } from './photo';

class RecordingSink {
  readonly urls: string[] = [];
  readonly blobs: Blob[] = [];
  downloadUrl(url: string): void {
    this.urls.push(url);
  }
  downloadBlob(blob: Blob): void {
    this.blobs.push(blob);
  }
}

class FakePhotoLoader {
  async load(file: File): Promise<LoadedPhoto> {
    return { name: file.name, width: 2000, height: 1000, source: document.createElement('canvas') };
  }
}

async function open(client = new FakeTabappV2Client()) {
  const sink = new RecordingSink();
  const app = await openStep3(client, [
    { provide: DownloadSink, useValue: sink },
    { provide: PhotoLoader, useValue: new FakePhotoLoader() },
  ]);
  return { ...app, sink, client };
}

function image(name: string): File {
  return new File(['x'], name, { type: 'image/jpeg' });
}

async function until(check: () => boolean, settle: () => Promise<void>): Promise<void> {
  for (let i = 0; i < 100 && !check(); i++) {
    await new Promise((resolve) => setTimeout(resolve, 20));
    await settle();
  }
}

describe('Step 3 presets', () => {
  afterEach(resetLocation);

  it('starts with No preset and the standard questions', async () => {
    const { root } = await open();

    expect(byLabel<HTMLSelectElement>(root, 'Preset template')?.value).toBe('none');
    expect(byLabel(root, 'Store photo')).not.toBeNull();
    expect(byLabel(root, 'What did you do?')).not.toBeNull();
  });

  it('changes the photo label, the questions and the extra question for Display Unit', async () => {
    const { root, settle } = await open();

    choose(byLabel(root, 'Preset template'), 'Display Unit - Set up a display');
    await settle();

    expect(byLabel(root, 'Display unit photo')).not.toBeNull();
    expect(byLabel(root, 'How did you set up the display unit?')).not.toBeNull();
    expect(byLabel<HTMLTextAreaElement>(root, 'Which products did the display feature?')?.maxLength).toBe(280);
    expect(textOf(root.querySelector('[data-testid="preset-description"]'))).toContain('Display Unit preset');
  });

  it('saves the extra answer with the story but does not put it on the slide', async () => {
    const { root, settle, client } = await open();
    choose(byLabel(root, 'Preset template'), 'Display Unit - Set up a display');
    await settle();

    typeInto(byLabel(root, 'Which products did the display feature?'), 'Kinder Bueno and Nutella');
    await settle();
    expect(slideText(root)).not.toContain('Kinder Bueno and Nutella');

    buttonNamed(root, 'Download slide PNG')?.click();
    await settle();
    expect(client.saveCalls[0].story).toMatchObject({ preset: 'display-unit', extraAnswer: 'Kinder Bueno and Nutella' });
  });

  it('refuses to download a Shelf Reset story without the before photo, and moves focus to it', async () => {
    const { root, settle, sink, client } = await open();
    choose(byLabel(root, 'Preset template'), 'Shelf Reset - Before and after');
    await settle();

    buttonNamed(root, 'Download slide PNG')?.click();
    await settle();

    expect(sink.urls).toEqual([]);
    expect(client.saveCalls).toEqual([]);
    expect(textOf(root.querySelector('[data-testid="photo-error"]'))).toBe('Add the before shelf reset photo to continue.');
    expect(document.activeElement?.id).toBe('photo-file');
  });

  it('puts the Shelf Reset after photo on a second PowerPoint slide', async () => {
    const { root, settle, sink } = await open();
    choose(byLabel(root, 'Preset template'), 'Shelf Reset - Before and after');
    await settle();
    chooseFile(byLabel(root, 'Before shelf reset photo'), image('before.jpg'));
    await settle();
    chooseFile(byLabel(root, 'After shelf reset photo'), image('after.jpg'));
    await settle();
    expect(textOf(root.querySelector('[data-testid="after-photo-status"]'))).toBe(
      'Selected: after.jpg. It goes on a second PowerPoint slide, not on this slide.',
    );

    buttonNamed(root, 'Download PowerPoint')?.click();
    await until(() => sink.blobs.length > 0, settle);

    const zip = await JSZip.loadAsync(await sink.blobs[0].arrayBuffer());
    expect(await zip.file('ppt/slides/slide2.xml')?.async('string')).toContain('After shelf reset');
  });
});

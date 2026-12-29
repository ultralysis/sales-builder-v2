import { axeViolations, describeViolations } from '../../../testing/axe';
import {
  buttonNamed,
  byLabel,
  chooseFile,
  resetLocation,
  typeInto,
} from '../../../testing/open-app';
import { openStep3 } from '../../../testing/open-step3';
import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import { PROJECT_STICKERS } from '../../../testing/sample-data';
import { of, throwError } from 'rxjs';
import { ApiFailure } from '../../core/api/api-error';
import { LoadedPhoto, PhotoLoader } from './photo';

class FakePhotoLoader {
  async load(file: File): Promise<LoadedPhoto> {
    return { name: file.name, width: 2000, height: 1000, source: document.createElement('canvas') };
  }
}

describe('Step 3 accessibility', () => {
  afterEach(resetLocation);

  it('passes the axe checks with a photo, caption, sticker and feedback, in every layout', async () => {
    const { root, settle } = await openStep3(new FakeTabappV2Client(), [
      { provide: PhotoLoader, useValue: new FakePhotoLoader() },
    ]);
    chooseFile(byLabel(root, 'Store photo'), new File(['x'], 'shelf.jpg', { type: 'image/jpeg' }));
    chooseFile(
      root.querySelector('#product-photo-file'),
      new File(['x'], 'nutella.png', { type: 'image/png' }),
    );
    await settle();
    typeInto(byLabel(root, 'Photo caption'), '40 cases ordered');
    buttonNamed(root, 'Add Smiley')?.click();
    buttonNamed(root, 'Improve the photo')?.click();
    buttonNamed(root, 'Caption background colour and transparency')?.click();
    await settle();

    for (const layout of ['Photo', 'Sales', 'Simple']) {
      buttonNamed(root, layout)?.click();
      await settle();
      expect(describeViolations(await axeViolations(root))).toEqual([]);
    }

    [...root.querySelectorAll<HTMLElement>('[role="tab"]')]
      .find((t) => t.textContent?.trim() === 'Optional feedback')
      ?.click();
    await settle();
    typeInto(byLabel(root, 'What were your main challenges?'), 'Space by the till.');
    await settle();
    expect(describeViolations(await axeViolations(root))).toEqual([]);
  });

  it("passes the axe checks with the project's stickers, and when they could not be loaded", async () => {
    const client = new FakeTabappV2Client();
    client.onStickers = () => throwError(() => new ApiFailure({ kind: 'server' }));
    const { root, settle } = await openStep3(client);
    expect(describeViolations(await axeViolations(root))).toEqual([]);

    client.onStickers = () => of({ builtIn: true, stickers: PROJECT_STICKERS });
    buttonNamed(root, 'Try again')?.click();
    await settle();
    buttonNamed(root, 'Add Summer sale')?.click();
    await settle();
    expect(describeViolations(await axeViolations(root))).toEqual([]);
  });
});

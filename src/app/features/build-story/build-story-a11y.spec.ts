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
});

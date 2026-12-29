import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import { buttonNamed, byLabel, chooseFile, resetLocation, textOf } from '../../../testing/open-app';
import { openStep3, slideText } from '../../../testing/open-step3';
import { LoadedPhoto, PhotoLoader } from './photo';

class FakePhotoLoader {
  async load(file: File): Promise<LoadedPhoto> {
    if (file.name === 'broken.jpg') throw new Error('cannot decode');
    return { name: file.name, width: 2000, height: 1000, source: document.createElement('canvas') };
  }
}

function open() {
  return openStep3(new FakeTabappV2Client(), [
    { provide: PhotoLoader, useValue: new FakePhotoLoader() },
  ]);
}

function file(name: string, type = 'image/jpeg') {
  return new File(['x'], name, { type });
}

function field(root: HTMLElement) {
  return root.querySelector<HTMLInputElement>('#product-photo-file');
}

function error(root: HTMLElement) {
  return textOf(root.querySelector('#product-photo-error'));
}

describe('Step 3 without the product photo', () => {
  afterEach(resetLocation);

  it('does not offer a product photo, and still takes the store photo', async () => {
    const { root, settle } = await open();
    expect(field(root)).toBeNull();
    expect(textOf(root)).not.toContain('Product photo');

    chooseFile(byLabel(root, 'Store photo'), file('shelf.jpg'));
    await settle();

    expect(slideText(root)).toContain('Photo: shelf.jpg');
    expect(slideText(root)).not.toContain('Product photo');
  });
});

// Skipped while <sb-product-photo-editor /> is commented out in build-story-page.html (client feedback of
// 2026-12-29). When it comes back, remove ".skip" here and the describe above.
describe.skip('Step 3 product photo', () => {
  afterEach(resetLocation);

  it('is optional, and goes on the slide next to the store photo', async () => {
    const { root, settle } = await open();
    expect(textOf(root.querySelector('label[for="product-photo-file"]'))).toBe(
      'Product photo (optional)',
    );
    expect(slideText(root)).not.toContain('Product photo');
    expect(buttonNamed(root, 'Remove product photo')).toBeFalsy();

    chooseFile(byLabel(root, 'Store photo'), file('shelf.jpg'));
    chooseFile(field(root), file('nutella.png', 'image/png'));
    await settle();

    expect(slideText(root)).toContain('Photo: shelf.jpg');
    expect(slideText(root)).toContain('Product photo: nutella.png');
  });

  it('can be removed, with focus back on its field', async () => {
    const { root, settle } = await open();
    chooseFile(field(root), file('nutella.png', 'image/png'));
    await settle();

    buttonNamed(root, 'Remove product photo')?.click();
    await settle();

    expect(slideText(root)).not.toContain('Product photo');
    expect(document.activeElement).toBe(field(root));
  });

  it('refuses a file that is not an image or cannot be opened, and keeps the previous one', async () => {
    const { root, settle } = await open();
    chooseFile(field(root), file('nutella.png', 'image/png'));
    await settle();

    chooseFile(field(root), file('prices.pdf', 'application/pdf'));
    await settle();
    expect(error(root)).not.toBe('');
    expect(slideText(root)).toContain('Product photo: nutella.png');

    chooseFile(field(root), file('broken.jpg'));
    await settle();
    expect(error(root)).toBe('This photo could not be opened. Choose another photo.');
    expect(slideText(root)).toContain('Product photo: nutella.png');

    chooseFile(field(root), file('kinder.png', 'image/png'));
    await settle();
    expect(error(root)).toBe('');
    expect(slideText(root)).toContain('Product photo: kinder.png');
  });
});

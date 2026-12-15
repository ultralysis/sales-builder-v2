import { axeViolations, describeViolations } from '../../../testing/axe';
import { FakeTabappV2Client } from '../../../testing/fake-tabapp-v2-client';
import {
  buttonNamed,
  byLabel,
  chooseFile,
  resetLocation,
  textOf,
  typeInto,
} from '../../../testing/open-app';
import { openStep3, slideText } from '../../../testing/open-step3';
import { LoadedPhoto, PhotoLoader } from './photo';

class FakePhotoLoader {
  async load(file: File): Promise<LoadedPhoto> {
    return { name: file.name, width: 2000, height: 1000, source: document.createElement('canvas') };
  }
}

/** Opens Step 3 and chooses a photo, which brings up the photo panel holding the caption. */
async function openWithPhoto() {
  const app = await openStep3(new FakeTabappV2Client(), [
    { provide: PhotoLoader, useValue: new FakePhotoLoader() },
  ]);
  chooseFile(
    byLabel(app.root, 'Store photo'),
    new File(['x'], 'shelf.jpg', { type: 'image/jpeg' }),
  );
  await app.settle();
  return app;
}

function placementButton(root: HTMLElement) {
  return buttonNamed(root, 'Caption placement');
}

describe('Step 3 caption', () => {
  afterEach(resetLocation);

  it('offers no caption before a photo is chosen', async () => {
    const { root } = await openStep3();

    expect(byLabel(root, 'Photo caption')).toBeNull();
  });

  it('offers the caption in the photo panel once a photo is chosen', async () => {
    const { root } = await openWithPhoto();

    expect(root.querySelector('[data-testid="photo-panel"] #caption-text')).not.toBeNull();
  });

  it('shows the caption on the photo, at the bottom by default, within 120 characters', async () => {
    const { root, settle } = await openWithPhoto();

    typeInto(byLabel(root, 'Photo caption'), '40 cases ordered');
    await settle();

    expect(slideText(root)).toContain(
      'Photo caption, at the bottom of the photo: 40 cases ordered',
    );
    expect(byLabel<HTMLInputElement>(root, 'Photo caption')?.maxLength).toBe(120);
    expect(textOf(root.querySelector('[data-testid="caption-left"]'))).toContain(
      '104 characters left',
    );
    expect(textOf(root.querySelector('[data-testid="caption-placement"]'))).toBe('Bottom on photo');
  });

  it('moves the caption through top on photo, above and below the photo with the placement button', async () => {
    const { root, settle } = await openWithPhoto();
    typeInto(byLabel(root, 'Photo caption'), '40 cases ordered');
    await settle();

    placementButton(root)?.click();
    await settle();
    expect(slideText(root)).toContain('Photo caption, at the top of the photo: 40 cases ordered');
    expect(textOf(root.querySelector('[data-testid="caption-placement"]'))).toBe('Top on photo');

    placementButton(root)?.click();
    await settle();
    expect(slideText(root)).toContain('Photo caption, above the photo: 40 cases ordered');

    placementButton(root)?.click();
    await settle();
    expect(slideText(root)).toContain('Photo caption, below the photo: 40 cases ordered');
    expect(textOf(placementButton(root))).toBe('Caption placement: below photo. Press to change.');

    placementButton(root)?.click();
    await settle();
    expect(slideText(root)).toContain(
      'Photo caption, at the bottom of the photo: 40 cases ordered',
    );
  });

  it('sets the caption background colour and transparency in the colour pop-up', async () => {
    const { root, settle } = await openWithPhoto();
    typeInto(byLabel(root, 'Photo caption'), '40 cases ordered');
    await settle();

    const trigger = buttonNamed(root, 'Caption background colour and transparency');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
    expect(byLabel(root, 'Caption background')).toBeNull();
    trigger?.click();
    await settle();
    expect(trigger?.getAttribute('aria-expanded')).toBe('true');

    const colour = byLabel<HTMLInputElement>(root, 'Caption background');
    if (colour) colour.value = '#ffcc00';
    colour?.dispatchEvent(new Event('input', { bubbles: true }));
    const transparency = byLabel<HTMLInputElement>(root, 'Transparency');
    expect(transparency?.value).toBe('8');
    if (transparency) transparency.value = '40';
    transparency?.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();

    expect(byLabel<HTMLInputElement>(root, 'Caption background')?.value).toBe('#ffcc00');
    expect(textOf(root.querySelector('[data-testid="transparency-value"]'))).toBe('40%');
    expect(
      root.querySelector<HTMLElement>('[data-testid="caption-swatch"]')?.style.backgroundColor,
    ).toBe('rgb(255, 204, 0)');
  });

  it('passes the axe checks with the colour pop-up open', async () => {
    const { root, settle } = await openWithPhoto();
    buttonNamed(root, 'Caption background colour and transparency')?.click();
    await settle();

    expect(describeViolations(await axeViolations(root))).toEqual([]);
  });
});

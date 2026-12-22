import { TestBed } from '@angular/core/testing';
import { StoryFlow } from '../../flow/story-flow';
import { axeViolations, describeViolations } from '../../../testing/axe';
import {
  buttonNamed,
  byLabel,
  chooseFile,
  openApp,
  press,
  resetLocation,
  textOf,
} from '../../../testing/open-app';
import { sampleActivity } from '../../../testing/sample-activity';
import { RDM_STORES } from '../../../testing/sample-data';
import { LoadedPhoto, MAX_PHOTO_BYTES, PhotoLoader } from './photo';

/** Decodes nothing: every image becomes a 2000 x 1000 photo with the file's name. */
class FakePhotoLoader {
  readonly loaded: string[] = [];
  async load(file: File): Promise<LoadedPhoto> {
    this.loaded.push(file.name);
    return { name: file.name, width: 2000, height: 1000, source: document.createElement('canvas') };
  }
}

async function openStep3() {
  const loader = new FakePhotoLoader();
  const app = await openApp('/story', {
    providers: [{ provide: PhotoLoader, useValue: loader }],
    before: () => {
      const flow = TestBed.inject(StoryFlow);
      flow.chooseStore(RDM_STORES[0]);
      flow.useActivity(sampleActivity());
    },
  });
  await app.settle();
  return { ...app, loader };
}

function image(name: string, size = 1000, type = 'image/jpeg'): File {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

function slideText(root: HTMLElement) {
  return textOf(root.querySelector('[data-testid="slide-description"]'));
}

function framing(root: HTMLElement) {
  return textOf(root.querySelector('[data-testid="photo-framing"]'));
}

describe('Step 3 photo', () => {
  afterEach(resetLocation);

  it('puts the chosen photo on the slide', async () => {
    const { root, settle } = await openStep3();
    expect(slideText(root)).toContain('No photo');

    chooseFile(byLabel(root, 'Store photo'), image('shelf.jpg'));
    await settle();

    expect(slideText(root)).toContain('Photo: shelf.jpg');
    expect(framing(root)).toBe('Zoom 1x, centred');
  });

  it('refuses a file that is not an image, and keeps the slide as it was', async () => {
    const { root, settle, loader } = await openStep3();
    chooseFile(byLabel(root, 'Store photo'), image('shelf.jpg'));
    await settle();

    chooseFile(byLabel(root, 'Store photo'), image('report.pdf', 1000, 'application/pdf'));
    await settle();

    expect(textOf(root.querySelector('[data-testid="photo-error"]'))).toBe(
      'Choose an image file, such as a photo from your tablet.',
    );
    expect(loader.loaded).toEqual(['shelf.jpg']);
    expect(slideText(root)).toContain('Photo: shelf.jpg');
  });

  it('refuses a photo larger than 15 MB', async () => {
    const { root, settle } = await openStep3();

    chooseFile(byLabel(root, 'Store photo'), image('huge.jpg', MAX_PHOTO_BYTES + 1));
    await settle();

    expect(textOf(root.querySelector('[data-testid="photo-error"]'))).toContain(
      'larger than 15 MB',
    );
    expect(slideText(root)).toContain('No photo');
  });

  it('shows the "Adjust your photo" panel with the zoom value once a photo is chosen', async () => {
    const { root, settle } = await openStep3();
    expect(root.querySelector('[data-testid="photo-panel"]')).toBeNull();

    chooseFile(byLabel(root, 'Store photo'), image('shelf.jpg'));
    await settle();

    expect(textOf(root.querySelector('[data-testid="photo-status"]'))).toBe('Adjust your photo');
    expect(textOf(root.querySelector('[data-testid="zoom-value"]'))).toBe('1×');
    expect(byLabel(root, 'Photo caption')).not.toBeNull();
  });

  it('zooms and moves the photo with the keyboard', async () => {
    const { root, settle } = await openStep3();
    chooseFile(byLabel(root, 'Store photo'), image('shelf.jpg'));
    await settle();

    const zoom = byLabel<HTMLInputElement>(root, 'Zoom');
    if (zoom) zoom.value = '2';
    zoom?.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    const area = root.querySelector<HTMLElement>('[data-testid="photo-area"]');
    expect(area?.tabIndex).toBe(0);
    press(area, 'ArrowRight');
    press(area, 'ArrowRight');
    press(area, 'ArrowUp');
    await settle();

    expect(framing(root)).toBe('Zoom 2x, moved 20% right and 10% up');
    expect(textOf(root.querySelector('[data-testid="zoom-value"]'))).toBe('2×');
  });

  it('locks the framing and adjustments with "Done with photo" until "Edit photo"', async () => {
    const { root, settle } = await openStep3();
    chooseFile(byLabel(root, 'Store photo'), image('shelf.jpg'));
    await settle();

    buttonNamed(root, 'Done with photo')?.click();
    await settle();
    expect(textOf(root.querySelector('[data-testid="photo-status"]'))).toBe('Photo ready ✓');
    expect(byLabel<HTMLInputElement>(root, 'Zoom')?.disabled).toBe(true);
    expect(buttonNamed(root, 'Reset photo')?.disabled).toBe(true);
    expect(buttonNamed(root, 'Improve the photo')?.disabled).toBe(true);
    press(root.querySelector('[data-testid="photo-area"]'), 'ArrowRight');
    await settle();
    expect(framing(root)).toBe('Zoom 1x, centred');

    buttonNamed(root, 'Edit photo')?.click();
    await settle();
    expect(textOf(root.querySelector('[data-testid="photo-status"]'))).toBe('Adjust your photo');
    expect(byLabel<HTMLInputElement>(root, 'Zoom')?.disabled).toBe(false);
  });

  it('adjusts brightness, contrast and colour, and improves automatically, in the "Improve the photo" pop-up', async () => {
    const { root, settle } = await openStep3();
    chooseFile(byLabel(root, 'Store photo'), image('shelf.jpg'));
    await settle();

    const toggle = buttonNamed(root, 'Improve the photo');
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    expect(byLabel(root, 'Brightness')).toBeNull();
    toggle?.click();
    await settle();
    expect(toggle?.getAttribute('aria-expanded')).toBe('true');

    const brightness = byLabel<HTMLInputElement>(root, 'Brightness');
    if (brightness) brightness.value = '120';
    brightness?.dispatchEvent(new Event('input', { bubbles: true }));
    buttonNamed(root, 'Auto improve')?.click();
    await settle();

    expect(textOf(root.querySelector('[data-testid="brightness-value"]'))).toBe('120%');
    expect(buttonNamed(root, 'Auto improve')?.getAttribute('aria-pressed')).toBe('true');
    expect(byLabel<HTMLInputElement>(root, 'Contrast')?.value).toBe('100');
    expect(byLabel<HTMLInputElement>(root, 'Colour')?.value).toBe('100');

    press(toggle, 'Escape');
    await settle();
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
  });

  it('resets the framing and the adjustments together with "Reset photo"', async () => {
    const { root, settle } = await openStep3();
    chooseFile(byLabel(root, 'Store photo'), image('shelf.jpg'));
    await settle();
    const zoom = byLabel<HTMLInputElement>(root, 'Zoom');
    if (zoom) zoom.value = '2';
    zoom?.dispatchEvent(new Event('input', { bubbles: true }));
    press(root.querySelector('[data-testid="photo-area"]'), 'ArrowRight');
    buttonNamed(root, 'Improve the photo')?.click();
    await settle();
    const brightness = byLabel<HTMLInputElement>(root, 'Brightness');
    if (brightness) brightness.value = '120';
    brightness?.dispatchEvent(new Event('input', { bubbles: true }));
    buttonNamed(root, 'Auto improve')?.click();
    await settle();

    buttonNamed(root, 'Reset photo')?.click();
    await settle();

    expect(framing(root)).toBe('Zoom 1x, centred');
    expect(byLabel<HTMLInputElement>(root, 'Brightness')?.value).toBe('100');
    expect(buttonNamed(root, 'Auto improve')?.getAttribute('aria-pressed')).toBe('false');
  });

  it("starts with the photo's own shape and changes it with the shape buttons", async () => {
    const { root, settle } = await openStep3();
    expect(buttonNamed(root, 'Portrait')).toBeFalsy();
    chooseFile(byLabel(root, 'Store photo'), image('shelf.jpg'));
    await settle();
    const pressed = (name: string) => buttonNamed(root, name)?.getAttribute('aria-pressed');
    expect([pressed('Portrait'), pressed('Square'), pressed('Landscape')]).toEqual([
      'false',
      'false',
      'true',
    ]);

    buttonNamed(root, 'Portrait')?.click();
    await settle();

    expect([pressed('Portrait'), pressed('Landscape')]).toEqual(['true', 'false']);
    const area = root.querySelector<HTMLCanvasElement>('canvas[data-testid="photo-area"]');
    expect((area?.width ?? 0) / (area?.height ?? 1)).toBeCloseTo(3 / 4, 1);
  });

  it('passes the axe checks with a photo', async () => {
    const { root, settle } = await openStep3();
    chooseFile(byLabel(root, 'Store photo'), image('shelf.jpg'));
    await settle();

    expect(describeViolations(await axeViolations(root))).toEqual([]);
  });
});

import { RecordingCanvas } from '../../../testing/recording-canvas';
import {
  adjustPixels,
  CENTRED,
  checkPhotoFile,
  MAX_PHOTO_BYTES,
  NEUTRAL,
  placeIn,
  renderPhoto,
  shownPart,
} from './photo';

const FRAME = { width: 1700, height: 1000 };
const LANDSCAPE = { width: 2000, height: 1000 };
const PORTRAIT = { width: 1000, height: 2000 };

describe('placeIn', () => {
  it('fits the whole photo in the frame at 1x, centred', () => {
    // A 2000 x 1000 photo in a 1700 x 1000 frame: full width, centred vertically.
    expect(placeIn(FRAME, LANDSCAPE, 1, 0, 0)).toEqual({ x: 0, y: 75, width: 1700, height: 850 });
    // A portrait photo: full height, centred across.
    expect(placeIn(FRAME, PORTRAIT, 1, 0, 0)).toEqual({ x: 600, y: 0, width: 500, height: 1000 });
  });

  it('enlarges the photo from the centre when zoomed, so it fills the frame and its edges are cropped', () => {
    expect(placeIn(FRAME, LANDSCAPE, 2, 0, 0)).toEqual({
      x: -850,
      y: -350,
      width: 3400,
      height: 1700,
    });
  });

  it('pans along the sides that overflow the frame, -1 and 1 reaching the photo edges', () => {
    expect(placeIn(FRAME, LANDSCAPE, 2, 1, 0)).toEqual({
      x: -1700,
      y: -350,
      width: 3400,
      height: 1700,
    });
    expect(placeIn(FRAME, LANDSCAPE, 2, -1, -1)).toEqual({ x: 0, y: 0, width: 3400, height: 1700 });
  });

  it('keeps the photo centred along a side that is smaller than the frame', () => {
    // At 2x the portrait photo is 1000 x 2000: narrower than the frame, taller than it.
    expect(placeIn(FRAME, PORTRAIT, 2, 1, -1)).toEqual({ x: 350, y: 0, width: 1000, height: 2000 });
  });

  it('keeps zoom and pan within their ranges', () => {
    expect(placeIn(FRAME, LANDSCAPE, 9, 5, 0)).toEqual(placeIn(FRAME, LANDSCAPE, 3, 1, 0));
    expect(placeIn(FRAME, LANDSCAPE, 0.2, 0, 0)).toEqual(placeIn(FRAME, LANDSCAPE, 1, 0, 0));
  });
});

describe('renderPhoto', () => {
  it('draws the photo on the page colour, so no box shows around a photo of another shape', () => {
    const canvas = new RecordingCanvas();
    const photo = { name: 'shelf.jpg', ...PORTRAIT, source: {} as CanvasImageSource };

    const framed = renderPhoto(photo, 1.7, CENTRED, () => canvas as unknown as HTMLCanvasElement);

    expect(framed.width).toBe(1200);
    expect(canvas.context.rectFills[0]).toBe('#fbfaf6');
    expect(canvas.context.calls).toEqual(['fillRect', 'drawImage']);
  });
});

describe('shownPart', () => {
  it('finds the part of the frame the photo covers from top to bottom', () => {
    // A 2:1 photo in a square frame covers its middle half.
    expect(shownPart({ width: 2000, height: 1000 }, 1, CENTRED)).toEqual({
      top: 0.25,
      bottom: 0.75,
    });
    expect(shownPart({ width: 2000, height: 1000 }, 1, { ...CENTRED, zoom: 3 })).toEqual({
      top: 0,
      bottom: 1,
    });
  });
});

describe('checkPhotoFile', () => {
  it('accepts images up to 15 MB', () => {
    expect(checkPhotoFile({ type: 'image/jpeg', size: MAX_PHOTO_BYTES })).toBeNull();
  });

  it('refuses other files and larger images with a message', () => {
    expect(checkPhotoFile({ type: 'application/pdf', size: 1000 })).toBe(
      'Choose an image file, such as a photo from your tablet.',
    );
    expect(checkPhotoFile({ type: 'image/png', size: MAX_PHOTO_BYTES + 1 })).toBe(
      'The photo is larger than 15 MB. Choose a smaller photo.',
    );
  });
});

describe('adjustPixels', () => {
  const pixel = (r: number, g: number, b: number) => new Uint8ClampedArray([r, g, b, 255]);
  const rgb = (data: Uint8ClampedArray) => [data[0], data[1], data[2], data[3]];

  it('leaves the pixels as they are with neutral settings', () => {
    expect(rgb(adjustPixels(pixel(10, 120, 240), NEUTRAL))).toEqual([10, 120, 240, 255]);
  });

  it('scales brightness, keeping transparency', () => {
    expect(rgb(adjustPixels(pixel(100, 100, 100), { ...NEUTRAL, brightness: 150 }))).toEqual([
      150, 150, 150, 255,
    ]);
  });

  it('spreads contrast around mid-grey, within 0 to 255', () => {
    expect(rgb(adjustPixels(pixel(200, 56, 250), { ...NEUTRAL, contrast: 150 }))).toEqual([
      236, 20, 255, 255,
    ]);
  });

  it('removes colour towards grey at 0 colour', () => {
    const [r, g, b] = rgb(adjustPixels(pixel(255, 0, 0), { ...NEUTRAL, colour: 0 }));
    expect([r, g, b]).toEqual([54, 54, 54]);
  });

  it('lifts the shadows and softens the highlights with "Auto improve"', () => {
    const [shadow, , highlight] = rgb(adjustPixels(pixel(0, 128, 250), { ...NEUTRAL, auto: true }));
    expect(shadow).toBe(7);
    expect(highlight).toBe(237);
  });
});

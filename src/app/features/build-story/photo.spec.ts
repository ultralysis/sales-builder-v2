import { adjustPixels, checkPhotoFile, cropFor, MAX_PHOTO_BYTES, NEUTRAL } from './photo';

describe('cropFor', () => {
  it('takes the largest centred part of the image that fills the frame', () => {
    // A 2000 x 1000 image in a 1.7 frame: full height, 1700 wide, centred.
    expect(cropFor(1.7, { width: 2000, height: 1000 }, 1, 0, 0)).toEqual({ x: 150, y: 0, width: 1700, height: 1000 });
    // A portrait image: full width, centred vertically.
    expect(cropFor(1.7, { width: 1000, height: 2000 }, 1, 0, 0)).toEqual({ x: 0, y: 706, width: 1000, height: 588 });
  });

  it('zooms in on the centre', () => {
    expect(cropFor(1.7, { width: 2000, height: 1000 }, 2, 0, 0)).toEqual({ x: 575, y: 250, width: 850, height: 500 });
  });

  it('pans within the image, -1 and 1 reaching its edges', () => {
    expect(cropFor(1.7, { width: 2000, height: 1000 }, 2, 1, 0)).toEqual({ x: 1150, y: 250, width: 850, height: 500 });
    expect(cropFor(1.7, { width: 2000, height: 1000 }, 2, -1, -1)).toEqual({ x: 0, y: 0, width: 850, height: 500 });
  });

  it('keeps zoom and pan within their ranges', () => {
    expect(cropFor(1.7, { width: 2000, height: 1000 }, 9, 5, 0)).toEqual(cropFor(1.7, { width: 2000, height: 1000 }, 3, 1, 0));
    expect(cropFor(1.7, { width: 2000, height: 1000 }, 0.2, 0, 0)).toEqual(cropFor(1.7, { width: 2000, height: 1000 }, 1, 0, 0));
  });
});

describe('checkPhotoFile', () => {
  it('accepts images up to 15 MB', () => {
    expect(checkPhotoFile({ type: 'image/jpeg', size: MAX_PHOTO_BYTES })).toBeNull();
  });

  it('refuses other files and larger images with a message', () => {
    expect(checkPhotoFile({ type: 'application/pdf', size: 1000 })).toBe('Choose an image file, such as a photo from your tablet.');
    expect(checkPhotoFile({ type: 'image/png', size: MAX_PHOTO_BYTES + 1 })).toBe('The photo is larger than 15 MB. Choose a smaller photo.');
  });
});

describe('adjustPixels', () => {
  const pixel = (r: number, g: number, b: number) => new Uint8ClampedArray([r, g, b, 255]);
  const rgb = (data: Uint8ClampedArray) => [data[0], data[1], data[2], data[3]];

  it('leaves the pixels as they are with neutral settings', () => {
    expect(rgb(adjustPixels(pixel(10, 120, 240), NEUTRAL))).toEqual([10, 120, 240, 255]);
  });

  it('scales brightness, keeping transparency', () => {
    expect(rgb(adjustPixels(pixel(100, 100, 100), { ...NEUTRAL, brightness: 150 }))).toEqual([150, 150, 150, 255]);
  });

  it('spreads contrast around mid-grey, within 0 to 255', () => {
    expect(rgb(adjustPixels(pixel(200, 56, 250), { ...NEUTRAL, contrast: 150 }))).toEqual([236, 20, 255, 255]);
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

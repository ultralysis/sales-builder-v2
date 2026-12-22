import { contentBox } from './logo';

/** A white 6 x 4 image with the given pixels painted red. */
function image(...painted: [number, number][]) {
  const data = new Uint8ClampedArray(6 * 4 * 4).fill(255);
  for (const [x, y] of painted) data.set([220, 0, 0, 255], (y * 6 + x) * 4);
  return { data, width: 6, height: 4 };
}

describe('contentBox', () => {
  it('leaves out the white margins of a logo', () => {
    expect(contentBox(image([1, 1], [4, 2]))).toEqual({ x: 1, y: 1, w: 4, h: 2 });
  });

  it('leaves out transparent margins', () => {
    const { data, ...size } = image([2, 1]);
    for (let i = 0; i < data.length; i += 4) if (data[i] === 255) data.set([0, 0, 0, 0], i);

    expect(contentBox({ data, ...size })).toEqual({ x: 2, y: 1, w: 1, h: 1 });
  });

  it('keeps the whole of an image that is all white', () => {
    expect(contentBox(image())).toEqual({ x: 0, y: 0, w: 6, h: 4 });
  });
});

import { DOCUMENT, inject, Service } from '@angular/core';

/** A customer's logo or a product photo, ready for the canvas and the PowerPoint. */
export interface LogoImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  /** The image as a PNG data URL. */
  data: string;
}

/** The part of an image inside its transparent or white margins; the whole image when it has nothing else. */
export function contentBox(image: { data: Uint8ClampedArray; width: number; height: number }): {
  x: number;
  y: number;
  w: number;
  h: number;
} {
  const { data, width, height } = image;
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (data[i + 3] < 16 || Math.min(data[i], data[i + 1], data[i + 2]) > 244) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = y;
    }
  }
  if (right < 0) return { x: 0, y: 0, w: width, h: height };
  return { x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
}

/** Product photos are kept at most this many pixels on their long side; they are small on the slide. */
const MAX_LOGO_SIDE = 600;

/**
 * An image as a logo: at most 600 pixels on its long side and without its white or transparent
 * margins, which would make it small on the slide. Throws for an image the browser will not export,
 * which would also stop the PNG download.
 */
export function toLogo(
  source: CanvasImageSource,
  size: { width: number; height: number },
  createCanvas: () => HTMLCanvasElement,
): LogoImage {
  const scale = Math.min(1, MAX_LOGO_SIDE / Math.max(size.width, size.height));
  const whole = createCanvas();
  whole.width = Math.max(1, Math.round(size.width * scale));
  whole.height = Math.max(1, Math.round(size.height * scale));
  const context = whole.getContext('2d');
  if (!context) throw new Error('This browser cannot draw the image.');
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, whole.width, whole.height);
  const part = contentBox(context.getImageData(0, 0, whole.width, whole.height));
  const canvas = createCanvas();
  canvas.width = part.w;
  canvas.height = part.h;
  canvas.getContext('2d')?.drawImage(whole, -part.x, -part.y);
  const data = canvas.toDataURL('image/png');
  return { source: canvas, width: canvas.width, height: canvas.height, data };
}

/** Loads a customer's logo image, the one Step 1 shows on the store card. */
@Service()
export class LogoLoader {
  private readonly document = inject(DOCUMENT);

  /** The logo, or null when it cannot be loaded or exported; the slide then writes the customer's name. */
  async load(url: string): Promise<LogoImage | null> {
    try {
      const image = this.document.createElement('img');
      image.src = url;
      await image.decode();
      const size = { width: image.naturalWidth, height: image.naturalHeight };
      return toLogo(image, size, () => this.document.createElement('canvas'));
    } catch {
      return null;
    }
  }
}

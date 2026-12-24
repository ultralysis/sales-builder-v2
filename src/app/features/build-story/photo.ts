import { DOCUMENT, inject, Service } from '@angular/core';
import { COLORS } from './slide';

/** Photos larger than this are refused before decoding (confirmed with the user on 2026-12-14). */
export const MAX_PHOTO_BYTES = 15 * 1024 * 1024;
/** Decoded photos are downsized to at most this many pixels on their long side. */
export const MAX_PHOTO_SIDE = 1600;
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 3;

export interface Size {
  width: number;
  height: number;
}

export interface Rect extends Size {
  x: number;
  y: number;
}

/** A photo chosen on the tablet, decoded and downsized; it never leaves the tablet. */
export interface LoadedPhoto extends Size {
  name: string;
  source: CanvasImageSource;
}

/** How the photo sits in its frame: zoom 1 to 3, pan -1 to 1 each way (0 is centred). */
export interface Framing {
  zoom: number;
  panX: number;
  panY: number;
}

export const CENTRED: Framing = { zoom: 1, panX: 0, panY: 0 };

/** Brightness, contrast and colour in percent (100 = unchanged), and "Auto improve". */
export interface Adjustments {
  brightness: number;
  contrast: number;
  colour: number;
  auto: boolean;
}

export const NEUTRAL: Adjustments = { brightness: 100, contrast: 100, colour: 100, auto: false };

export function isNeutral(a: Adjustments): boolean {
  return a.brightness === 100 && a.contrast === 100 && a.colour === 100 && !a.auto;
}

/**
 * The prototype's photo adjustments on RGBA pixels: brightness scales, contrast spreads around
 * mid-grey, "Auto improve" lifts shadows and softens highlights, colour moves towards or away from
 * grey. Returns a new array; transparency is kept.
 */
export function adjustPixels(data: Uint8ClampedArray, a: Adjustments): Uint8ClampedArray {
  const out = new Uint8ClampedArray(data);
  if (isNeutral(a)) return out;
  const brightness = a.brightness / 100;
  const contrast = a.contrast / 100;
  const colour = a.colour / 100;
  const tone = (v: number) => {
    let t = (v * brightness - 128) * contrast + 128;
    if (a.auto) {
      if (t < 72) t += ((72 - t) / 72) * 7;
      if (t > 218) t = 218 + (t - 218) * 0.58;
    }
    return t;
  };
  for (let i = 0; i < out.length; i += 4) {
    const r = tone(out[i]);
    const g = tone(out[i + 1]);
    const b = tone(out[i + 2]);
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    out[i] = lum + (r - lum) * colour;
    out[i + 1] = lum + (g - lum) * colour;
    out[i + 2] = lum + (b - lum) * colour;
  }
  return out;
}

/** Why a file cannot be the photo, or null when it can. */
export function checkPhotoFile(file: { type: string; size: number }): string | null {
  if (!file.type.startsWith('image/'))
    return 'Choose an image file, such as a photo from your tablet.';
  if (file.size > MAX_PHOTO_BYTES) return 'The photo is larger than 15 MB. Choose a smaller photo.';
  return null;
}

/**
 * Where the photo is drawn in its frame, in frame pixels, as in the prototype: at 1x the whole photo
 * fits, centred; the zoom enlarges it from there. Along a side where it is larger than the frame, the
 * pan moves it, -1 and 1 reaching the photo's edges; along a side where it is smaller, it stays centred.
 */
export function placeIn(frame: Size, image: Size, zoom: number, panX: number, panY: number): Rect {
  const scale =
    Math.min(frame.width / image.width, frame.height / image.height) *
    clamp(zoom, MIN_ZOOM, MAX_ZOOM);
  const width = Math.round(image.width * scale);
  const height = Math.round(image.height * scale);
  const offset = (size: number, frameSize: number, pan: number) => {
    const slack = size - frameSize;
    // "+ 0" turns -0 into 0.
    return Math.round(slack > 0 ? (-slack / 2) * (1 + clamp(pan, -1, 1)) : -slack / 2) + 0;
  };
  return {
    x: offset(width, frame.width, panX),
    y: offset(height, frame.height, panY),
    width,
    height,
  };
}

/** Part of the photo frame's height, from 0 at its top to 1 at its bottom. */
export interface ShownPart {
  top: number;
  bottom: number;
}

/** The part of the frame the photo covers: less than all of it where the photo is wider than the frame. */
export function shownPart(photo: Size, frameAspect: number, framing: Framing): ShownPart {
  const frame = { width: 1200, height: Math.round(1200 / frameAspect) };
  const { y, height } = placeIn(frame, photo, framing.zoom, framing.panX, framing.panY);
  return {
    top: Math.max(0, y) / frame.height,
    bottom: Math.min(frame.height, y + height) / frame.height,
  };
}

/**
 * Draws the framed, adjusted photo onto a canvas of the frame's shape, 1200 pixels wide. Around a photo
 * of another shape it is the slide's page colour, so no box shows, also in the PowerPoint's JPEG.
 */
export function renderPhoto(
  photo: LoadedPhoto,
  frameAspect: number,
  framing: Framing,
  createCanvas: () => HTMLCanvasElement,
  adjustments: Adjustments = NEUTRAL,
): HTMLCanvasElement {
  const canvas = createCanvas();
  canvas.width = 1200;
  canvas.height = Math.round(1200 / frameAspect);
  const place = placeIn(canvas, photo, framing.zoom, framing.panX, framing.panY);
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = COLORS.paper;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(photo.source, place.x, place.y, place.width, place.height);
    if (!isNeutral(adjustments) && typeof context.getImageData === 'function') {
      // The photo's own pixels only: the page colour around it stays as it is.
      const x = Math.max(0, place.x);
      const y = Math.max(0, place.y);
      const right = Math.min(canvas.width, place.x + place.width);
      const bottom = Math.min(canvas.height, place.y + place.height);
      const image = context.getImageData(x, y, right - x, bottom - y);
      image.data.set(adjustPixels(image.data, adjustments));
      context.putImageData(image, x, y);
    }
  }
  return canvas;
}

/** Decodes a chosen file and downsizes it on a canvas. */
@Service()
export class PhotoLoader {
  private readonly document = inject(DOCUMENT);

  async load(file: File): Promise<LoadedPhoto> {
    const bitmap = await createImageBitmap(file);
    try {
      const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(bitmap.width, bitmap.height));
      const canvas = this.document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('This browser cannot draw the photo.');
      context.imageSmoothingQuality = 'high';
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return { name: file.name, width: canvas.width, height: canvas.height, source: canvas };
    } finally {
      bitmap.close();
    }
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * A stand-in for a canvas and its 2D context in tests (jsdom draws nothing): records the texts
 * and images drawn and the fill styles, and measures text as half the font size per character.
 */
export class RecordingContext {
  readonly texts: string[] = [];
  /** The fill style each text was drawn in, by its text. */
  readonly textFills = new Map<string, string>();
  /** Where each text was drawn and how it was aligned there, by its text. */
  readonly textPlaces = new Map<string, { x: number; y: number; align: CanvasTextAlign }>();
  /** The fill style of each filled rectangle, in drawing order. */
  readonly rectFills: string[] = [];
  /** The box each image was drawn in, in drawing order. */
  readonly images: { source: unknown; box: number[] }[] = [];
  readonly calls: string[] = [];
  font = '10px sans-serif';
  fillStyle: string | CanvasGradient | CanvasPattern = '#000';
  strokeStyle: string | CanvasGradient | CanvasPattern = '#000';
  globalAlpha = 1;
  lineWidth = 1;
  lineCap: CanvasLineCap = 'butt';
  lineJoin: CanvasLineJoin = 'miter';
  textAlign: CanvasTextAlign = 'start';
  textBaseline: CanvasTextBaseline = 'alphabetic';
  imageSmoothingQuality: ImageSmoothingQuality = 'high';

  fillText(text: string, x = 0, y = 0): void {
    this.texts.push(text);
    this.textPlaces.set(text, { x, y, align: this.textAlign });
    this.textFills.set(text, String(this.fillStyle));
  }
  measureText(text: string): TextMetrics {
    const size = Number(/(\d+(?:\.\d+)?)px/.exec(this.font)?.[1] ?? 10);
    return { width: text.length * size * 0.5 } as TextMetrics;
  }
  drawImage(source: unknown, ...box: number[]): void {
    this.calls.push('drawImage');
    this.images.push({ source, box });
  }
  fillRect(): void {
    this.calls.push('fillRect');
    this.rectFills.push(String(this.fillStyle));
  }
  /** All white, so trimming margins keeps the whole image. */
  getImageData(_x: number, _y: number, width: number, height: number) {
    return { data: new Uint8ClampedArray(width * height * 4).fill(255), width, height };
  }
  putImageData(): void {}
  strokeRect(): void {}
  beginPath(): void {}
  closePath(): void {}
  moveTo(): void {}
  lineTo(): void {}
  arc(): void {
    this.calls.push('arc');
  }
  rect(): void {}
  roundRect(): void {}
  fill(): void {
    this.calls.push('fill');
  }
  stroke(): void {}
  save(): void {}
  restore(): void {}
  clip(): void {}
  setLineDash(): void {}
}

export class RecordingCanvas {
  width = 300;
  height = 150;
  readonly context = new RecordingContext();

  getContext(): RecordingContext {
    return this.context;
  }
  toDataURL(type = 'image/png'): string {
    return `data:${type};base64,UkVDT1JERUQ=`;
  }
}

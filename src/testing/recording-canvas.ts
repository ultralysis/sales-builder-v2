/**
 * A stand-in for a canvas and its 2D context in tests (jsdom draws nothing): records the texts
 * drawn and the fill styles, and measures text as half the font size per character.
 */
export class RecordingContext {
  readonly texts: string[] = [];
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

  fillText(text: string): void {
    this.texts.push(text);
  }
  measureText(text: string): TextMetrics {
    const size = Number(/(\d+(?:\.\d+)?)px/.exec(this.font)?.[1] ?? 10);
    return { width: text.length * size * 0.5 } as TextMetrics;
  }
  drawImage(): void {
    this.calls.push('drawImage');
  }
  fillRect(): void {
    this.calls.push('fillRect');
  }
  strokeRect(): void {}
  beginPath(): void {}
  closePath(): void {}
  moveTo(): void {}
  lineTo(): void {}
  arc(): void {}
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

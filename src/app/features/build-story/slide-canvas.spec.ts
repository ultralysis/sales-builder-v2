import { RecordingCanvas } from '../../../testing/recording-canvas';
import { buildSlide, defaultInputs, SlideFacts } from './slide';
import { canvasMeasure, drawSlide, exportPng } from './slide-canvas';

const FACTS: SlideFacts = {
  customer: 'Asda',
  store: 'GOOSE GREEN ASD',
  scopeTitle: 'NUTELLA',
  periodText: '5 Jun 2026 to 24 Jul 2026',
  upliftText: '+54%',
  addedText: '£232',
  addedUnitsSuffix: '',
  series: Array.from({ length: 52 }, (_, i) => 100 + i),
  labels: Array.from({ length: 52 }, (_, i) => `week ${i + 1}`),
  split: 30,
  firstLabel: '5 Dec 2025',
  lastLabel: '27 Nov 2026',
};

const NO_IMAGES = { photo: null, stickers: { smiley: null, tree: null } };

describe('slide canvas', () => {
  it('draws every text line, card and the chart labels', () => {
    const canvas = new RecordingCanvas();
    const context = canvas.getContext();
    const slide = buildSlide(
      FACTS,
      { ...defaultInputs(), headline: 'Nutella up 54%' },
      canvasMeasure(context as unknown as CanvasRenderingContext2D),
    );

    drawSlide(context as unknown as CanvasRenderingContext2D, slide, NO_IMAGES);

    expect(context.texts).toEqual(
      expect.arrayContaining([
        'Asda GOOSE GREEN ASD | NUTELLA',
        'WHAT HAPPENED IN STORE',
        'Nutella up 54%',
        'SALES CHANGE',
        '+54%',
        'ADDED VALUE',
        '£232',
        '5 Dec 2025',
        '27 Nov 2026',
      ]),
    );
  });

  it('draws the prototype look: off-white page, green title, the STORE PHOTO frame and a bright green change card', () => {
    const canvas = new RecordingCanvas();
    const context = canvas.getContext();
    const slide = buildSlide(
      FACTS,
      defaultInputs(),
      canvasMeasure(context as unknown as CanvasRenderingContext2D),
    );

    drawSlide(context as unknown as CanvasRenderingContext2D, slide, NO_IMAGES);

    expect(context.rectFills[0]).toBe('#fbfaf6');
    expect(context.textFills.get('Asda GOOSE GREEN ASD | NUTELLA')).toBe('#2d7637');
    expect(context.textFills.get('WHAT HAPPENED IN STORE')).toBe('#2d7637');
    expect(context.rectFills).toContain('#e6e2d4');
    expect(context.textFills.get('STORE PHOTO')).toBe('#52704f');
    expect(context.textFills.get('Choose a photo from your tablet')).toBe('#52704f');
    expect(context.rectFills).toContain('#4cbb5b');
  });

  it('draws no placeholder once a photo is chosen', () => {
    const canvas = new RecordingCanvas();
    const context = canvas.getContext();
    const slide = buildSlide(
      FACTS,
      defaultInputs(),
      canvasMeasure(context as unknown as CanvasRenderingContext2D),
    );

    drawSlide(context as unknown as CanvasRenderingContext2D, slide, {
      ...NO_IMAGES,
      photo: new RecordingCanvas() as unknown as HTMLCanvasElement,
    });

    expect(context.texts).not.toContain('STORE PHOTO');
    expect(context.calls).toContain('drawImage');
  });

  it('exports a 1600 x 900 PNG named from the customer, store and week end', () => {
    const canvas = new RecordingCanvas();
    const downloads: { url: string; name: string }[] = [];
    const slide = buildSlide(FACTS, defaultInputs(), (text, font) => text.length * font.size * 0.5);

    exportPng(
      slide,
      NO_IMAGES,
      () => canvas as unknown as HTMLCanvasElement,
      'asda-goose-green-asd-2026-07-03.png',
      (url: string, name: string) => downloads.push({ url, name }),
    );

    expect([canvas.width, canvas.height]).toEqual([1600, 900]);
    expect(downloads).toEqual([
      { url: 'data:image/png;base64,UkVDT1JERUQ=', name: 'asda-goose-green-asd-2026-07-03.png' },
    ]);
  });
});

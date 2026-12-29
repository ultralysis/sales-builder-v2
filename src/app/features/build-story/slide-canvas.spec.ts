import { RecordingCanvas } from '../../../testing/recording-canvas';
import { SAMPLE_FACTS } from '../../../testing/sample-slide-facts';
import { buildSlide, defaultInputs } from './slide';
import { canvasMeasure, drawSlide, exportPng, fitLogo, SlideImages } from './slide-canvas';

const FACTS = SAMPLE_FACTS;

const NO_IMAGES: SlideImages = {
  photo: null,
  logo: null,
  product: null,
  stickers: new Map(),
};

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
        'ACTION TAKEN',
        'Nutella up 54%',
        'SALES UPLIFT',
        '54%',
        'INCREMENTAL VALUE',
        '£232',
        'week 1',
        'week 52',
        '100',
      ]),
    );
  });

  it('draws the off-white page, navy titles, the STORE PHOTO frame and the green and red cards', () => {
    const canvas = new RecordingCanvas();
    const context = canvas.getContext();
    const slide = buildSlide(
      FACTS,
      defaultInputs(),
      canvasMeasure(context as unknown as CanvasRenderingContext2D),
    );

    drawSlide(context as unknown as CanvasRenderingContext2D, slide, NO_IMAGES);

    expect(context.rectFills[0]).toBe('#fbfaf6');
    expect(context.textFills.get('Asda GOOSE GREEN ASD | NUTELLA')).toBe('#355477');
    expect(context.textFills.get('ACTION TAKEN')).toBe('#355477');
    expect(context.rectFills).toContain('#e6e2d4');
    expect(context.textFills.get('STORE PHOTO')).toBe('#52704f');
    expect(context.textFills.get('Choose a photo from your tablet')).toBe('#52704f');
    expect(context.rectFills).toContain('#20a33a');
    expect(context.rectFills).toContain('#e3262e');
  });

  it('draws a point on every week, also when all 52 are shown', () => {
    const context = new RecordingCanvas().getContext();
    const slide = buildSlide(FACTS, defaultInputs(), (t, f) => t.length * f.size * 0.5);

    drawSlide(context as unknown as CanvasRenderingContext2D, slide, NO_IMAGES);

    expect(context.calls.filter((call) => call === 'arc')).toHaveLength(52);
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

  it('centres the caption text in its box', () => {
    const context = new RecordingCanvas().getContext();
    const slide = buildSlide(
      FACTS,
      { ...defaultInputs(), caption: '40 cases ordered' },
      canvasMeasure(context as unknown as CanvasRenderingContext2D),
    );

    drawSlide(context as unknown as CanvasRenderingContext2D, slide, NO_IMAGES);

    const box = slide.caption!.box;
    const place = context.textPlaces.get('40 cases ordered')!;
    expect(place).toMatchObject({ x: box.x + box.w / 2, align: 'center' });
    // Capitals are about 0.72 of the type size high: their middle is the middle of the box.
    const middle = place.y - slide.caption!.size * 0.36;
    expect(Math.abs(middle - (box.y + box.h / 2))).toBeLessThanOrEqual(1);
  });

  it("draws the customer's logo image, or the customer's name without one", () => {
    const draw = (logo: SlideImages['logo']) => {
      const context = new RecordingCanvas().getContext();
      const slide = buildSlide(FACTS, defaultInputs(), (t, f) => t.length * f.size * 0.5);
      drawSlide(context as unknown as CanvasRenderingContext2D, slide, { ...NO_IMAGES, logo });
      return context;
    };
    const source = new RecordingCanvas() as unknown as HTMLCanvasElement;

    const withImage = draw({ source, width: 125, height: 64 });
    expect(withImage.calls).toContain('drawImage');
    expect(withImage.texts).not.toContain('ASDA');
    expect(draw(null).texts).toContain('ASDA');
  });

  it('draws the product photo when there is one', () => {
    const images = (product: SlideImages['product']) => {
      const context = new RecordingCanvas().getContext();
      const slide = buildSlide(FACTS, defaultInputs(), (t, f) => t.length * f.size * 0.5);
      drawSlide(context as unknown as CanvasRenderingContext2D, slide, { ...NO_IMAGES, product });
      return context.calls.filter((call) => call === 'drawImage').length;
    };
    const source = new RecordingCanvas() as unknown as HTMLCanvasElement;

    expect(images(null)).toBe(0);
    expect(images({ source, width: 64, height: 64 })).toBe(1);
  });

  it('draws each sticker by its key in its box, once its image is ready', () => {
    const wide = { id: 's1', key: 'project-4', name: 'Summer sale', aspect: 2 };
    const slide = buildSlide(
      FACTS,
      { ...defaultInputs(), stickers: [{ ...wide, x: 400, y: 300, size: 200 }] },
      (t, f) => t.length * f.size * 0.5,
    );
    const source = new RecordingCanvas() as unknown as HTMLCanvasElement;
    const draw = (stickers: SlideImages['stickers']) => {
      const context = new RecordingCanvas().getContext();
      drawSlide(context as unknown as CanvasRenderingContext2D, slide, { ...NO_IMAGES, stickers });
      return context.images;
    };

    expect(draw(new Map([['smiley', source]]))).toEqual([]);
    expect(draw(new Map([['project-4', source]]))).toEqual([{ source, box: [300, 250, 200, 100] }]);
  });

  it('fits a logo in its box without stretching it', () => {
    const box = { x: 70, y: 812, w: 220, h: 64 };

    expect(fitLogo(box, { width: 125, height: 64 })).toEqual({ x: 70, y: 812, w: 125, h: 64 });
    expect(fitLogo(box, { width: 125, height: 64 }, 'right').x).toBe(165);
    expect(fitLogo(box, { width: 440, height: 64 })).toEqual({ x: 70, y: 828, w: 220, h: 32 });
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

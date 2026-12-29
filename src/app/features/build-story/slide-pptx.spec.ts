import JSZip from 'jszip';
import { SAMPLE_FACTS } from '../../../testing/sample-slide-facts';
import { buildSlide, defaultInputs } from './slide';
import { buildDeck, DeckWriter, PptxImages, writePptxBytes } from './slide-pptx';

const FACTS = SAMPLE_FACTS;

const measure = (text: string, font: { size: number }) => text.length * font.size * 0.5;
const PHOTO =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const IMAGES: PptxImages = {
  photo: PHOTO,
  afterPhoto: null,
  logo: null,
  product: null,
  stickers: new Map(),
};

interface Call {
  slide: number;
  kind: string;
  args: unknown;
}

/** Records what the deck asks of a presentation. */
class RecordingDeck implements DeckWriter {
  readonly calls: Call[] = [];
  readonly backgrounds: string[] = [];
  private slides = 0;

  addSlide(background: string) {
    this.backgrounds.push(background);
    const slide = ++this.slides;
    const record = (kind: string) => (args: unknown) => void this.calls.push({ slide, kind, args });
    return {
      text: record('text'),
      image: record('image'),
      shape: record('shape'),
      lineChart: record('lineChart'),
    };
  }

  of(kind: string, slide = 1) {
    return this.calls
      .filter((c) => c.kind === kind && c.slide === slide)
      .map((c) => c.args as Record<string, unknown>);
  }
}

describe('PowerPoint deck', () => {
  it('writes the slide texts as text boxes, in points, with the same lines as the slide', () => {
    const deck = new RecordingDeck();
    const slide = buildSlide(FACTS, { ...defaultInputs(), headline: 'Nutella up 54%' }, measure);

    buildDeck(deck, slide, IMAGES, null);

    const texts = deck.of('text');
    expect(texts.map((t) => t['lines'])).toEqual(
      expect.arrayContaining([
        ['Asda GOOSE GREEN ASD | NUTELLA'],
        ['ACTION TAKEN'],
        ['Nutella up 54%'],
      ]),
    );
    const headline = texts.find((t) => (t['lines'] as string[])[0] === 'Nutella up 54%');
    // 1600 px is 13.333 in: 120 px per inch; 22 px type is 13.2 pt.
    expect(headline).toMatchObject({ x: 726 / 120, w: 793 / 120, fontSize: 13.2, bold: true });
  });

  it('places the photo and draws the weekly sales as a two-series line chart', () => {
    const deck = new RecordingDeck();
    const slide = buildSlide(FACTS, defaultInputs(), measure);
    buildDeck(deck, slide, IMAGES, null);

    expect(deck.of('image')[0]).toMatchObject({
      data: PHOTO,
      x: slide.photo.x / 120,
      y: slide.photo.y / 120,
      w: slide.photo.w / 120,
      h: slide.photo.h / 120,
    });
    const chart = deck.of('lineChart')[0] as {
      series: { name: string; values: (number | null)[] }[];
      labels: string[];
    };
    expect(chart.labels).toHaveLength(52);
    expect(chart.series.map((s) => s.name)).toEqual(['Before', 'From the activity week']);
    expect(chart.series[0].values[29]).toBe(129);
    expect(chart.series[0].values[30]).toBeNull();
    expect(chart.series[1].values[28]).toBeNull();
    expect(chart.series[1].values[29]).toBe(129);
    expect(chart.series[1].values[30]).toBe(130);
  });

  it('draws the cards with their labels and values', () => {
    const deck = new RecordingDeck();
    buildDeck(deck, buildSlide(FACTS, defaultInputs(), measure), IMAGES, null);

    const texts = deck.of('text').map((t) => (t['lines'] as string[]).join(' '));
    expect(texts).toEqual(
      expect.arrayContaining(['SALES UPLIFT', '54%', 'INCREMENTAL VALUE', '£232']),
    );
    expect(deck.of('shape').length).toBeGreaterThanOrEqual(2);
  });

  it('uses the off-white page, and shows the STORE PHOTO frame until a photo is chosen', () => {
    const deck = new RecordingDeck();
    const slide = buildSlide(FACTS, defaultInputs(), measure);
    buildDeck(deck, slide, { ...IMAGES, photo: null }, null);

    expect(deck.backgrounds).toEqual(['#fbfaf6']);
    expect(deck.of('image')).toHaveLength(0);
    const frame = deck.of('shape').find((s) => s['fill'] === '#e6e2d4');
    expect(frame).toMatchObject({ x: slide.photo.x / 120, w: slide.photo.w / 120 });
    expect(frame?.['radius']).toBeUndefined();
    const texts = deck.of('text').map((t) => (t['lines'] as string[]).join(' '));
    expect(texts).toEqual(
      expect.arrayContaining(['STORE PHOTO', 'Choose a photo from your tablet']),
    );
    expect(
      deck.of('text').find((t) => (t['lines'] as string[])[0] === 'Asda GOOSE GREEN ASD | NUTELLA'),
    ).toMatchObject({
      color: '#355477',
    });
  });

  it('centres the caption text', () => {
    const deck = new RecordingDeck();
    buildDeck(
      deck,
      buildSlide(FACTS, { ...defaultInputs(), caption: '40 cases ordered' }, measure),
      IMAGES,
      null,
    );

    expect(
      deck.of('text').find((t) => (t['lines'] as string[])[0] === '40 cases ordered'),
    ).toMatchObject({ align: 'center' });
  });

  it("places the customer's logo without stretching it, or the customer's name without one", () => {
    const slide = buildSlide(FACTS, defaultInputs(), measure);
    const withLogo = new RecordingDeck();
    buildDeck(withLogo, slide, { ...IMAGES, logo: { data: 'LOGO', width: 128, height: 64 } }, null);
    const logo = withLogo.of('image').find((i) => i['data'] === 'LOGO') as { w: number; h: number };
    expect(logo.w / logo.h).toBeCloseTo(2);

    const without = new RecordingDeck();
    buildDeck(without, slide, IMAGES, null);
    expect(without.of('text').map((t) => (t['lines'] as string[])[0])).toContain('ASDA');
  });

  it('places the product photo at the bottom right without stretching it', () => {
    const deck = new RecordingDeck();
    const product = { data: 'PRODUCT', width: 50, height: 100 };
    buildDeck(deck, buildSlide(FACTS, defaultInputs(), measure), { ...IMAGES, product }, null);

    const image = deck.of('image').find((i) => i['data'] === 'PRODUCT') as Record<string, number>;
    expect(image['w'] / image['h']).toBeCloseTo(0.5);
    expect(image['x'] + image['w']).toBeCloseTo(1519 / 120);
    expect(image['y'] + image['h']).toBeLessThan(900 / 120);
  });

  it('places a wide sticker unstretched, as its own PNG', () => {
    const deck = new RecordingDeck();
    const wide = { id: 's1', key: 'project-4', name: 'Summer sale', aspect: 2 };
    const slide = buildSlide(
      FACTS,
      { ...defaultInputs(), stickers: [{ ...wide, x: 400, y: 300, size: 200 }] },
      measure,
    );
    const stickers = new Map([
      ['smiley', 'SMILEY'],
      ['project-4', 'WIDE'],
    ]);
    buildDeck(deck, slide, { ...IMAGES, photo: null, stickers }, null);

    expect(deck.of('image')).toEqual([
      { data: 'WIDE', x: 300 / 120, y: 250 / 120, w: 200 / 120, h: 100 / 120 },
    ]);
  });

  it('adds an "After shelf reset" slide with the after photo', () => {
    const deck = new RecordingDeck();
    buildDeck(
      deck,
      buildSlide(FACTS, defaultInputs(), measure),
      { ...IMAGES, afterPhoto: PHOTO },
      'After shelf reset',
    );

    expect(deck.of('text', 2).map((t) => t['lines'])).toEqual(
      expect.arrayContaining([['After shelf reset']]),
    );
    expect(deck.of('image', 2)[0]).toMatchObject({ data: PHOTO });
  });

  it('writes a real .pptx whose slide holds the title text and whose chart is a line chart', async () => {
    const bytes = await writePptxBytes(
      buildSlide(FACTS, { ...defaultInputs(), headline: 'Nutella up 54%' }, measure),
      IMAGES,
      null,
    );
    const zip = await JSZip.loadAsync(bytes);

    const slideXml = await zip.file('ppt/slides/slide1.xml')?.async('string');
    expect(slideXml).toContain('Nutella up 54%');
    expect(slideXml).toContain('ACTION TAKEN');
    const chartName = Object.keys(zip.files).find((name) =>
      /^ppt\/charts\/chart\d+\.xml$/.test(name),
    );
    expect(chartName).toBeDefined();
    expect(await zip.file(chartName!)?.async('string')).toMatch(
      /<c:lineChart>[\s\S]*<c:symbol val="circle"/,
    );
  });
});

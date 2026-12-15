import JSZip from 'jszip';
import { buildSlide, defaultInputs, SlideFacts } from './slide';
import { buildDeck, DeckWriter, PptxImages, writePptxBytes } from './slide-pptx';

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
  firstLabel: 'week 1',
  lastLabel: 'week 52',
};

const measure = (text: string, font: { size: number }) => text.length * font.size * 0.5;
const PHOTO =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const IMAGES: PptxImages = {
  photo: PHOTO,
  afterPhoto: null,
  stickers: { smiley: PHOTO, tree: PHOTO },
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
        ['WHAT HAPPENED IN STORE'],
        ['Nutella up 54%'],
      ]),
    );
    const headline = texts.find((t) => (t['lines'] as string[])[0] === 'Nutella up 54%');
    // 1600 px is 13.333 in: 120 px per inch; 24 px type is 14.4 pt.
    expect(headline).toMatchObject({ x: 6, w: 790 / 120, fontSize: 14.4, bold: true });
  });

  it('places the photo and draws the weekly sales as a two-series line chart', () => {
    const deck = new RecordingDeck();
    buildDeck(deck, buildSlide(FACTS, defaultInputs(), measure), IMAGES, null);

    expect(deck.of('image')[0]).toMatchObject({
      data: PHOTO,
      x: 70 / 120,
      y: 150 / 120,
      w: 600 / 120,
    });
    const chart = deck.of('lineChart')[0] as {
      series: { name: string; values: (number | null)[] }[];
      labels: string[];
    };
    expect(chart.labels).toHaveLength(52);
    expect(chart.series.map((s) => s.name)).toEqual(['Before', 'From the activity week']);
    expect(chart.series[0].values[29]).toBe(129);
    expect(chart.series[0].values[31]).toBeNull();
    expect(chart.series[1].values[29]).toBeNull();
    expect(chart.series[1].values[30]).toBe(130);
  });

  it('draws the cards with their labels and values', () => {
    const deck = new RecordingDeck();
    buildDeck(deck, buildSlide(FACTS, defaultInputs(), measure), IMAGES, null);

    const texts = deck.of('text').map((t) => (t['lines'] as string[]).join(' '));
    expect(texts).toEqual(expect.arrayContaining(['SALES CHANGE', '+54%', 'ADDED VALUE', '£232']));
    expect(deck.of('shape').length).toBeGreaterThanOrEqual(2);
  });

  it('uses the off-white page, and shows the STORE PHOTO frame until a photo is chosen', () => {
    const deck = new RecordingDeck();
    buildDeck(deck, buildSlide(FACTS, defaultInputs(), measure), { ...IMAGES, photo: null }, null);

    expect(deck.backgrounds).toEqual(['#fbfaf6']);
    expect(deck.of('image')).toHaveLength(0);
    expect(deck.of('shape')[0]).toMatchObject({
      x: 70 / 120,
      y: 150 / 120,
      w: 600 / 120,
      fill: '#e6e2d4',
    });
    expect(deck.of('shape')[0]['radius']).toBeUndefined();
    const texts = deck.of('text').map((t) => (t['lines'] as string[]).join(' '));
    expect(texts).toEqual(
      expect.arrayContaining(['STORE PHOTO', 'Choose a photo from your tablet']),
    );
    expect(
      deck.of('text').find((t) => (t['lines'] as string[])[0] === 'Asda GOOSE GREEN ASD | NUTELLA'),
    ).toMatchObject({
      color: '#2d7637',
    });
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
    expect(slideXml).toContain('WHAT HAPPENED IN STORE');
    const chartName = Object.keys(zip.files).find((name) =>
      /^ppt\/charts\/chart\d+\.xml$/.test(name),
    );
    expect(chartName).toBeDefined();
    expect(await zip.file(chartName!)?.async('string')).toContain('<c:lineChart>');
  });
});

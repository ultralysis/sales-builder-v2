import { fitLines, slideFileName, buildSlide, SlideFacts, StoryInputs, defaultInputs } from './slide';
import { PRESETS, preset } from './presets';

/** Every character is half the font size wide, so fitting is predictable. */
const measure = (text: string, font: { size: number }) => text.length * font.size * 0.5;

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

function inputs(change: Partial<StoryInputs> = {}): StoryInputs {
  return { ...defaultInputs(), ...change };
}

function text(slide: ReturnType<typeof buildSlide>, id: string) {
  return slide.texts.find((t) => t.id === id);
}

describe('buildSlide', () => {
  it('draws the Photo layout as in the prototype', () => {
    const slide = buildSlide(FACTS, inputs({ layout: 'photo' }), measure);

    expect(slide).toMatchObject({ width: 1600, height: 900 });
    expect(text(slide, 'store')?.lines).toEqual(['Asda GOOSE GREEN ASD | NUTELLA']);
    expect(text(slide, 'period')?.lines).toEqual(['5 Jun 2026 to 24 Jul 2026 · One-page success story']);
    expect(slide.photo).toEqual({ x: 70, y: 150, w: 600, h: 353 });
    expect(text(slide, 'actionTitle')).toMatchObject({ x: 720, y: 190, lines: ['WHAT HAPPENED IN STORE'] });
    expect(text(slide, 'action')).toMatchObject({ x: 720, y: 235, lines: ['Store activity'] });
    expect(text(slide, 'headline')).toMatchObject({ x: 720, y: 342, lines: ['Store success story'] });
    expect(slide.cards.map((c) => [c.label, c.value])).toEqual([
      ['SALES CHANGE', '+54%'],
      ['ADDED VALUE', '£232'],
    ]);
    expect(slide.chart?.box).toEqual({ x: 720, y: 565, w: 790, h: 190 });
    expect(slide.chart?.split).toBe(30);
  });

  it('draws the Sales layout with the large chart', () => {
    const slide = buildSlide(FACTS, inputs({ layout: 'sales', headline: 'Nutella up 54%' }), measure);

    expect(text(slide, 'headline')).toMatchObject({ x: 70, y: 155, lines: ['Nutella up 54%'] });
    expect(slide.chart?.box).toEqual({ x: 70, y: 200, w: 1460, h: 405 });
    expect(slide.photo).toEqual({ x: 70, y: 620, w: 360, h: 215 });
    expect(slide.cards.map((c) => c.label)).toEqual(['CHANGE', 'ADDED']);
  });

  it('draws the Simple layout with "THE STORE STORY" and large cards', () => {
    const slide = buildSlide(FACTS, inputs({ layout: 'simple' }), measure);

    expect(text(slide, 'kicker')?.lines).toEqual(['THE STORE STORY']);
    expect(text(slide, 'headline')).toMatchObject({ x: 70, y: 230, size: 48 });
    expect(slide.photo).toEqual({ x: 1040, y: 170, w: 490, h: 288 });
    expect(slide.cards.map((c) => c.box)).toEqual([
      { x: 70, y: 455, w: 390, h: 150 },
      { x: 490, y: 455, w: 390, h: 150 },
    ]);
    expect(slide.chart).toBeNull();
  });

  it('moves the photo down when the caption goes above it', () => {
    const slide = buildSlide(FACTS, inputs({ layout: 'photo', caption: '40 cases', captionPlacement: 'above' }), measure);

    expect(slide.photo.y).toBe(260);
    expect(slide.caption?.box.y).toBeLessThan(260);
  });

  it('places the caption on, above or below the photo', () => {
    const y = (placement: StoryInputs['captionPlacement']) =>
      buildSlide(FACTS, inputs({ layout: 'photo', caption: '40 cases', captionPlacement: placement }), measure).caption?.box.y ?? 0;

    expect(y('top')).toBe(150 + 12);
    expect(y('bottom') + (buildSlide(FACTS, inputs({ caption: '40 cases' }), measure).caption?.box.h ?? 0)).toBe(150 + 353 - 12);
    expect(y('below')).toBe(150 + 353 + 6);
  });

  it('has no caption box without caption text, and carries its colour and transparency', () => {
    expect(buildSlide(FACTS, inputs(), measure).caption).toBeNull();
    const caption = buildSlide(FACTS, inputs({ caption: 'Hi', captionColor: '#fff8dc', captionOpacity: 80 }), measure).caption;
    expect(caption).toMatchObject({ background: '#fff8dc', opacity: 0.8, lines: ['Hi'] });
  });

  it('shows "n/a" when the uplift is not available', () => {
    const slide = buildSlide({ ...FACTS, upliftText: null, addedText: null }, inputs(), measure);

    expect(slide.cards.map((c) => c.value)).toEqual(['n/a', 'n/a']);
  });

  it('places stickers centred on their position', () => {
    const slide = buildSlide(FACTS, inputs({ stickers: [{ id: 's1', kind: 'smiley', x: 400, y: 300, size: 100 }] }), measure);

    expect(slide.stickers).toEqual([{ id: 's1', kind: 'smiley', box: { x: 350, y: 255, w: 100, h: 90 } }]);
  });
});

describe('fitLines', () => {
  it('wraps words within the width', () => {
    // 10 px per character at size 20: 12 characters fit in 120 px.
    expect(fitLines('built a side stack by the till', 120, 4, { size: 20, bold: false }, measure)).toEqual([
      'built a side',
      'stack by the',
      'till',
    ]);
  });

  it('ends the last allowed line with an ellipsis when the text is longer', () => {
    expect(fitLines('built a side stack by the till', 120, 2, { size: 20, bold: false }, measure)).toEqual([
      'built a side',
      'stack by…',
    ]);
  });

  it('breaks a word longer than the width', () => {
    expect(fitLines('ABCDEFGHIJKLMNOP', 100, 3, { size: 20, bold: false }, measure)).toEqual(['ABCDEFGHIJ', 'KLMNOP']);
  });
});

describe('slideFileName', () => {
  it('uses the customer, store and week end with only letters, digits and hyphens', () => {
    expect(slideFileName('Asda', "WOLVERHAMPTON ASD (St. John's)", '2026-07-03', 'png')).toBe(
      'asda-wolverhampton-asd-st-john-s-2026-07-03.png',
    );
  });
});

describe('presets', () => {
  it('offers the five prototype presets, No preset first', () => {
    expect(PRESETS.map((p) => p.id)).toEqual(['none', 'display-unit', 'shelf-tidy', 'golden-bay', 'shelf-reset']);
  });

  it('sets the Display Unit texts', () => {
    expect(preset('display-unit')).toMatchObject({
      photoLabel: 'Display unit photo',
      actionQuestion: 'How did you set up the display unit?',
      extraQuestion: 'Which products did the display feature?',
      beforePhotoRequired: false,
    });
  });

  it('makes Shelf Reset require the before photo and offer the after photo', () => {
    expect(preset('shelf-reset')).toMatchObject({ photoLabel: 'Before shelf reset photo', beforePhotoRequired: true, afterPhoto: true });
    expect(preset('none').extraQuestion).toBe('');
  });
});

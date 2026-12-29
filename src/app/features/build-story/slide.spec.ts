import { fitLines, slideFileName, buildSlide, shapeOf, StoryInputs, defaultInputs } from './slide';
import { PRESETS, preset } from './presets';
import { SAMPLE_FACTS } from '../../../testing/sample-slide-facts';

/** Every character is half the font size wide, so fitting is predictable. */
const measure = (text: string, font: { size: number }) => text.length * font.size * 0.5;

const FACTS = SAMPLE_FACTS;

function inputs(change: Partial<StoryInputs> = {}): StoryInputs {
  return { ...defaultInputs(), ...change };
}

function text(slide: ReturnType<typeof buildSlide>, id: string) {
  return slide.texts.find((t) => t.id === id);
}

describe('buildSlide', () => {
  it("draws the Photo layout as the client's original slide", () => {
    const slide = buildSlide(FACTS, inputs({ layout: 'photo' }), measure);

    expect(slide).toMatchObject({ width: 1600, height: 900 });
    expect(text(slide, 'store')?.lines).toEqual(['Asda GOOSE GREEN ASD | NUTELLA']);
    expect(text(slide, 'period')?.lines).toEqual([
      '5 Jun 2026 - 24 Jul 2026\u00a0 |\u00a0 One-page success story',
    ]);
    expect(text(slide, 'actionTitle')?.lines).toEqual(['ACTION TAKEN']);
    expect(text(slide, 'action')?.lines).toEqual(['Store activity']);
    expect(slide.cards.map((c) => [c.label, c.value])).toEqual([
      ['SALES UPLIFT', '54%'],
      ['INCREMENTAL VALUE', '£232'],
    ]);
    expect(text(slide, 'chartTitle')?.lines).toEqual(['SALES MOVEMENT']);
    expect(text(slide, 'beforeActivity')?.lines).toEqual(['Before Activity']);
    expect(text(slide, 'duringActivity')?.lines).toEqual(['During Activity']);
    expect(text(slide, 'averageLabel')?.lines).toEqual(['Average weekly sales']);
    expect(text(slide, 'averageBefore')?.lines).toEqual(['£56 pre']);
    expect(text(slide, 'averageAfter')?.lines).toEqual(['£422 post']);
    expect(text(slide, 'footer')?.lines).toEqual([
      'Sales data for GOOSE GREEN ASD Asda (4949) | NUTELLA',
    ]);
    expect(text(slide, 'pageNumber')?.lines).toEqual(['1']);
    // Only the averages bar: nothing is drawn behind the photo.
    expect(slide.panels.map((p) => p.fill)).toEqual(['#f2f3f5']);
  });

  it('shows the headline on the Photo layout only when one was written', () => {
    expect(text(buildSlide(FACTS, inputs(), measure), 'headline')).toBeUndefined();
    expect(
      text(buildSlide(FACTS, inputs({ headline: 'Nutella up' }), measure), 'headline')?.lines,
    ).toEqual(['Nutella up']);
  });

  it('leaves out "Before Activity" when no week before the activity is shown', () => {
    const slide = buildSlide({ ...FACTS, split: 0 }, inputs(), measure);

    expect(text(slide, 'beforeActivity')).toBeUndefined();
    expect(text(slide, 'duringActivity')).toBeDefined();
  });

  it('draws the Sales layout with the large chart', () => {
    const slide = buildSlide(
      FACTS,
      inputs({ layout: 'sales', headline: 'Nutella up 54%' }),
      measure,
    );

    expect(text(slide, 'headline')).toMatchObject({ x: 70, y: 155, lines: ['Nutella up 54%'] });
    expect(slide.chart?.box).toMatchObject({ x: 70, w: 1460 });
    expect(slide.cards.map((c) => c.label)).toEqual(['UPLIFT', 'ADDED']);
  });

  it.each(['photo', 'sales', 'simple'] as const)(
    'keeps large figures inside their cards on the %s layout',
    (layout) => {
      const facts = { ...FACTS, upliftText: '+12,856%', addedText: '1,234,567 units' };

      for (const card of buildSlide(facts, inputs({ layout }), measure).cards) {
        expect(measure(card.value, { size: card.valueSize })).toBeLessThanOrEqual(card.box.w - 40);
      }
    },
  );

  it('draws the Simple layout with "THE STORE STORY", large cards and no chart', () => {
    const slide = buildSlide(FACTS, inputs({ layout: 'simple' }), measure);

    expect(text(slide, 'kicker')?.lines).toEqual(['THE STORE STORY']);
    expect(text(slide, 'headline')).toMatchObject({ x: 70, y: 230, size: 48 });
    expect(slide.cards).toHaveLength(2);
    expect(slide.chart).toBeNull();
  });

  it.each(['photo', 'sales', 'simple'] as const)(
    'gives the photo the chosen shape on the %s layout, clear of the customer logo',
    (layout) => {
      const frame = (photoShape: StoryInputs['photoShape']) =>
        buildSlide(FACTS, inputs({ layout, photoShape }), measure);
      for (const [shape, aspect] of [
        ['portrait', 3 / 4],
        ['square', 1],
        ['landscape', 4 / 3],
      ] as const) {
        const slide = frame(shape);
        expect(slide.photo.w / slide.photo.h).toBeCloseTo(aspect, 1);
        expect(slide.photo.y + slide.photo.h).toBeLessThanOrEqual(slide.logo?.box.y ?? 0);
      }
    },
  );

  it('uses the space of the Photo layout for a portrait photo', () => {
    const { photo } = buildSlide(FACTS, inputs({ photoShape: 'portrait' }), measure);

    expect(photo.h).toBeGreaterThan(600);
  });

  it.each(['portrait', 'square', 'landscape'] as const)(
    'lets a caption above or below a %s photo overlap its edge, inside the photo area',
    (photoShape) => {
      const slide = (captionPlacement: StoryInputs['captionPlacement']) =>
        buildSlide(FACTS, inputs({ photoShape, caption: '40 cases', captionPlacement }), measure);
      const above = slide('above');
      const below = slide('below');
      const card = { y: 118, h: 662 };
      const box = (s: typeof above) => s.caption?.box ?? { x: 0, y: 0, w: 0, h: 0 };

      expect(box(above).y).toBeGreaterThanOrEqual(card.y);
      expect(box(above).y + box(above).h).toBeGreaterThan(above.photo.y);
      expect(box(above).y).toBeLessThan(above.photo.y);
      expect(box(below).y).toBeLessThan(below.photo.y + below.photo.h);
      expect(box(below).y + box(below).h).toBeGreaterThan(below.photo.y + below.photo.h);
      expect(box(below).y + box(below).h).toBeLessThanOrEqual(card.y + card.h);
    },
  );

  it('draws the chart from zero in round steps, with the activity week marked only by colour', () => {
    const facts = { ...FACTS, series: [45, 25, 55, 95, 755, 610, 240, 90], split: 4 };

    const { chart } = buildSlide(facts, inputs(), measure);
    expect(chart).toMatchObject({ scale: { min: 0, max: 800, step: 200 }, marker: false });
    expect(buildSlide(facts, inputs({ layout: 'sales' }), measure).chart?.marker).toBe(true);
  });

  it('keeps long axis labels inside the chart', () => {
    const facts = { ...FACTS, series: [1_200_000, 3_400_000], split: 1 };
    const chart = buildSlide(facts, inputs({ layout: 'sales' }), measure).chart!;

    expect(chart.plot.x - 12 - measure('4,000,000', { size: 17 })).toBeGreaterThanOrEqual(
      chart.box.x,
    );
  });

  it('places the caption at the top or bottom on a photo that fills its area', () => {
    const slide = (captionPlacement: StoryInputs['captionPlacement']) =>
      buildSlide(
        FACTS,
        inputs({ photoShape: 'portrait', caption: '40 cases', captionPlacement }),
        measure,
      );
    const top = slide('top');
    const bottom = slide('bottom');
    const { photo } = top;

    expect(top.caption?.box.y).toBe(photo.y + 12);
    expect((bottom.caption?.box.y ?? 0) + (bottom.caption?.box.h ?? 0)).toBe(
      photo.y + photo.h - 12,
    );
    const middle = (top.caption?.box.x ?? 0) + (top.caption?.box.w ?? 0) / 2;
    expect(Math.abs(middle - (photo.x + photo.w / 2))).toBeLessThanOrEqual(1);
  });

  it.each(['above', 'below', 'top', 'bottom'] as const)(
    'keeps a caption %s against a photo smaller than its frame',
    (captionPlacement) => {
      const change = inputs({ photoShape: 'square', caption: '40 cases', captionPlacement });
      const full = buildSlide(FACTS, change, measure);
      const part = buildSlide(FACTS, change, measure, { top: 0.25, bottom: 0.75 });
      const quarter = Math.round(full.photo.h / 4);
      const down = captionPlacement === 'above' || captionPlacement === 'top';

      expect(part.photo).toEqual(full.photo);
      expect((part.caption?.box.y ?? 0) - (full.caption?.box.y ?? 0)).toBeCloseTo(
        down ? quarter : -quarter,
        -1,
      );
    },
  );

  it('puts the caption below the photo by default', () => {
    expect(defaultInputs().captionPlacement).toBe('below');
  });

  it('has a customer logo box only while "Show customer logo" is on', () => {
    expect(buildSlide(FACTS, inputs(), measure).logo).toMatchObject({
      customer: 'Asda',
      text: 'ASDA',
    });
    expect(buildSlide(FACTS, inputs({ showCustomer: false }), measure).logo).toBeNull();
  });

  it('has no caption box without caption text, and carries its colour and transparency', () => {
    expect(buildSlide(FACTS, inputs(), measure).caption).toBeNull();
    const caption = buildSlide(
      FACTS,
      inputs({ caption: 'Hi', captionColor: '#fff8dc', captionOpacity: 80 }),
      measure,
    ).caption;
    expect(caption).toMatchObject({ background: '#fff8dc', opacity: 0.8, lines: ['Hi'] });
  });

  it('shows "n/a" when the uplift is not available', () => {
    const slide = buildSlide({ ...FACTS, upliftText: null, addedText: null }, inputs(), measure);

    expect(slide.cards.map((c) => c.value)).toEqual(['n/a', 'n/a']);
  });

  const stickerBox = (aspect: number, size: number) =>
    buildSlide(
      FACTS,
      inputs({ stickers: [{ id: 's1', key: 'any', name: 'Any', aspect, x: 400, y: 300, size }] }),
      measure,
    ).stickers[0].box;

  it('places stickers centred on their position, with their key and name', () => {
    const smiley = { id: 's1', key: 'smiley', name: 'Smiley', aspect: 10 / 9 };
    const slide = buildSlide(
      FACTS,
      inputs({ stickers: [{ ...smiley, x: 400, y: 300, size: 100 }] }),
      measure,
    );

    expect(slide.stickers).toEqual([
      { id: 's1', key: 'smiley', name: 'Smiley', box: { x: 350, y: 255, w: 100, h: 90 } },
    ]);
  });

  it('draws a wide or tall sticker whole and unstretched inside the square of its size', () => {
    expect(stickerBox(500 / 250, 200)).toEqual({ x: 300, y: 250, w: 200, h: 100 });
    expect(stickerBox(250 / 500, 200)).toEqual({ x: 350, y: 200, w: 100, h: 200 });
  });

  it('keeps the built-in boxes at every size: 10:9 is 0.9 high, 1:1 is square', () => {
    expect(stickerBox(10 / 9, 60)).toEqual({ x: 370, y: 273, w: 60, h: 54 });
    expect(stickerBox(10 / 9, 70)).toEqual({ x: 365, y: 269, w: 70, h: 63 });
    expect(stickerBox(10 / 9, 240)).toEqual({ x: 280, y: 192, w: 240, h: 216 });
    expect(stickerBox(1, 130)).toEqual({ x: 335, y: 235, w: 130, h: 130 });
  });
});

describe('shapeOf', () => {
  it('finds the shape nearest to a photo', () => {
    expect(shapeOf({ width: 900, height: 1600 })).toBe('portrait');
    expect(shapeOf({ width: 1200, height: 1600 })).toBe('portrait');
    expect(shapeOf({ width: 1000, height: 1050 })).toBe('square');
    expect(shapeOf({ width: 1600, height: 1200 })).toBe('landscape');
  });
});

describe('fitLines', () => {
  it('wraps words within the width', () => {
    // 10 px per character at size 20: 12 characters fit in 120 px.
    expect(
      fitLines('built a side stack by the till', 120, 4, { size: 20, bold: false }, measure),
    ).toEqual(['built a side', 'stack by the', 'till']);
  });

  it('ends the last allowed line with an ellipsis when the text is longer', () => {
    expect(
      fitLines('built a side stack by the till', 120, 2, { size: 20, bold: false }, measure),
    ).toEqual(['built a side', 'stack by…']);
  });

  it('breaks a word longer than the width', () => {
    expect(fitLines('ABCDEFGHIJKLMNOP', 100, 3, { size: 20, bold: false }, measure)).toEqual([
      'ABCDEFGHIJ',
      'KLMNOP',
    ]);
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
    expect(PRESETS.map((p) => p.id)).toEqual([
      'none',
      'display-unit',
      'shelf-tidy',
      'golden-bay',
      'shelf-reset',
    ]);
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
    expect(preset('shelf-reset')).toMatchObject({
      photoLabel: 'Before shelf reset photo',
      beforePhotoRequired: true,
      afterPhoto: true,
    });
    expect(preset('none').extraQuestion).toBe('');
  });
});

/**
 * The Step 3 slide as data: every box, line of text, card, the chart, the caption and the stickers,
 * in pixels of a 1600 x 900 slide, laid out as the prototype draws it. The canvas (preview and PNG)
 * and the PowerPoint both draw this one model, so they show the same lines.
 */

export type Layout = 'photo' | 'sales' | 'simple';
export type CaptionPlacement = 'top' | 'bottom' | 'above' | 'below';
export type StickerKind = 'smiley' | 'tree';

export const SLIDE_WIDTH = 1600;
export const SLIDE_HEIGHT = 900;
/** The photo frame's width : height, as in the prototype. */
export const PHOTO_ASPECT = 1.7;
export const DEFAULT_ACTION_TITLE = 'WHAT HAPPENED IN STORE';
export const DEFAULT_ACTION_TEXT = 'Store activity';
export const DEFAULT_HEADLINE = 'Store success story';

/** The slide's colours, as the prototype draws the slide. */
export const COLORS = {
  ink: '#1d2734',
  muted: '#5c6670',
  green: '#2d7637',
  /** The sales change card's stripe. */
  brightGreen: '#4cbb5b',
  grey: '#6a6b6e',
  cardBorder: '#d8dfe7',
  /** Cards and the chart's marker fill. */
  page: '#ffffff',
  /** The slide's off-white page. */
  paper: '#fbfaf6',
  /** The empty photo frame and its "STORE PHOTO" text. */
  photoFrame: '#e6e2d4',
  photoFrameText: '#52704f',
};

/** Shown in the photo frame until a photo is chosen. */
export const PHOTO_PLACEHOLDER = ['STORE PHOTO', 'Choose a photo from your tablet'] as const;

export interface StickerPlacement {
  id: string;
  kind: StickerKind;
  /** Centre on the slide. */
  x: number;
  y: number;
  /** Width in slide pixels. */
  size: number;
}

/** What the user chose and wrote on Step 3. */
export interface StoryInputs {
  layout: Layout;
  slideTitle: string;
  actionText: string;
  headline: string;
  caption: string;
  captionPlacement: CaptionPlacement;
  captionColor: string;
  /** 0 to 100. */
  captionOpacity: number;
  stickers: readonly StickerPlacement[];
  /** "Show customer logo": the customer's name in the footer. */
  showCustomer: boolean;
}

export function defaultInputs(): StoryInputs {
  return {
    layout: 'photo',
    slideTitle: DEFAULT_ACTION_TITLE,
    actionText: '',
    headline: '',
    caption: '',
    captionPlacement: 'bottom',
    captionColor: '#fff8dc',
    captionOpacity: 92,
    stickers: [],
    showCustomer: true,
  };
}

/** What the slide shows from Steps 1 and 2, already formatted. */
export interface SlideFacts {
  customer: string;
  store: string;
  scopeTitle: string;
  periodText: string;
  /** For example "+54%", or null when not available. */
  upliftText: string | null;
  /** For example "£232" or "120 units", or null when not available. */
  addedText: string | null;
  /** Appended to the added value in the large cards, for example " units" (empty for money). */
  addedUnitsSuffix: string;
  series: readonly number[];
  /** Each week's label, for example "3 Jul 2026". */
  labels: readonly string[];
  /** Index of the activity week in the series. */
  split: number;
  firstLabel: string;
  lastLabel: string;
}

export interface FontSpec {
  size: number;
  bold: boolean;
}

/** Width in slide pixels of a text in a font. */
export type Measure = (text: string, font: FontSpec) => number;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SlideText {
  id: string;
  x: number;
  /** Baseline of the first line. */
  y: number;
  width: number;
  lines: string[];
  size: number;
  lineHeight: number;
  bold: boolean;
  color: string;
}

export interface SlideCard {
  box: Box;
  label: string;
  value: string;
  accent: string;
  valueSize: number;
}

export interface SlideCaption {
  box: Box;
  lines: string[];
  size: number;
  lineHeight: number;
  background: string;
  /** 0 to 1. */
  opacity: number;
}

export interface SlideSpec {
  width: number;
  height: number;
  texts: SlideText[];
  photo: Box;
  caption: SlideCaption | null;
  cards: SlideCard[];
  /** The weekly sales chart; the Simple layout has none, as in the prototype. */
  chart: {
    box: Box;
    values: readonly number[];
    labels: readonly string[];
    split: number;
    firstLabel: string;
    lastLabel: string;
  } | null;
  stickers: { id: string; kind: StickerKind; box: Box }[];
}

export function buildSlide(facts: SlideFacts, inputs: StoryInputs, measure: Measure): SlideSpec {
  const texts: SlideText[] = [];
  const add = (
    id: string,
    value: string,
    x: number,
    y: number,
    width: number,
    maxLines: number,
    size: number,
    lineHeight: number,
    bold: boolean,
    color: string,
  ) => {
    texts.push({
      id,
      x,
      y,
      width,
      lines: fitLines(value, width, maxLines, { size, bold }, measure),
      size,
      lineHeight,
      bold,
      color,
    });
  };

  add(
    'store',
    `${facts.customer} ${facts.store} | ${facts.scopeTitle}`,
    70,
    72,
    1460,
    1,
    38,
    44,
    true,
    COLORS.green,
  );
  add(
    'period',
    `${facts.periodText} · One-page success story`,
    70,
    110,
    1460,
    1,
    22,
    28,
    false,
    COLORS.muted,
  );

  const actionTitle = inputs.slideTitle.trim() || DEFAULT_ACTION_TITLE;
  const action = inputs.actionText.trim() || DEFAULT_ACTION_TEXT;
  const headline = inputs.headline.trim() || DEFAULT_HEADLINE;
  const uplift = facts.upliftText ?? 'n/a';
  const added = facts.addedText ?? 'n/a';
  const chartFacts = {
    values: facts.series,
    labels: facts.labels,
    split: facts.split,
    firstLabel: facts.firstLabel,
    lastLabel: facts.lastLabel,
  };
  const card = (
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    value: string,
    accent: string,
  ): SlideCard => ({
    box: { x, y, w, h },
    label,
    value,
    accent,
    valueSize: 42,
  });

  let photo: Box;
  let cards: SlideCard[];
  let chartBox: Box | null;

  switch (inputs.layout) {
    case 'sales':
      add('headline', headline, 70, 155, 1450, 2, 32, 40, true, COLORS.ink);
      chartBox = { x: 70, y: 200, w: 1460, h: 405 };
      photo = { x: 70, y: 620, w: 360, h: 215 };
      add('actionTitle', actionTitle, 475, 660, 700, 1, 19, 24, true, COLORS.green);
      add('action', action, 475, 700, 700, 3, 25, 34, true, COLORS.ink);
      cards = [
        card(1210, 640, 145, 135, 'CHANGE', uplift, COLORS.brightGreen),
        card(1370, 640, 165, 135, 'ADDED', added, COLORS.grey),
      ];
      break;
    case 'simple':
      add('kicker', 'THE STORE STORY', 70, 165, 900, 1, 22, 28, true, COLORS.green);
      add('headline', headline, 70, 230, 900, 3, 48, 58, true, COLORS.ink);
      cards = [
        card(70, 455, 390, 150, 'SALES CHANGE', uplift, COLORS.brightGreen),
        card(
          490,
          455,
          390,
          150,
          'ADDED VALUE',
          facts.addedText === null ? added : added + facts.addedUnitsSuffix,
          COLORS.grey,
        ),
      ];
      photo = { x: 1040, y: 170, w: 490, h: Math.round(490 / PHOTO_ASPECT) };
      add('actionTitle', actionTitle, 70, 690, 900, 1, 20, 26, true, COLORS.green);
      add('action', action, 70, 730, 900, 3, 27, 35, true, COLORS.ink);
      chartBox = null;
      break;
    default: {
      const photoY =
        inputs.captionPlacement === 'above' && inputs.caption.trim() !== '' ? 260 : 150;
      photo = { x: 70, y: photoY, w: 600, h: Math.round(600 / PHOTO_ASPECT) };
      add('actionTitle', actionTitle, 720, 190, 790, 1, 20, 26, true, COLORS.green);
      add('action', action, 720, 235, 790, 3, 30, 34, true, COLORS.ink);
      add('headline', headline, 720, 342, 790, 2, 24, 30, true, COLORS.ink);
      cards = [
        card(720, 415, 360, 115, 'SALES CHANGE', uplift, COLORS.brightGreen),
        card(
          1110,
          415,
          360,
          115,
          'ADDED VALUE',
          facts.addedText === null ? added : added + facts.addedUnitsSuffix,
          COLORS.grey,
        ),
      ];
      chartBox = { x: 720, y: 565, w: 790, h: 190 };
    }
  }

  add(
    'footer',
    inputs.showCustomer ? `${facts.customer} · Sales Builder` : 'Sales Builder',
    70,
    870,
    1460,
    1,
    16,
    20,
    false,
    COLORS.muted,
  );

  return {
    width: SLIDE_WIDTH,
    height: SLIDE_HEIGHT,
    texts,
    photo,
    caption: buildCaption(inputs, photo, measure),
    cards,
    chart: chartBox === null ? null : { box: chartBox, ...chartFacts },
    stickers: inputs.stickers.map((s) => {
      const h = Math.round(s.kind === 'smiley' ? s.size * 0.9 : s.size);
      return {
        id: s.id,
        kind: s.kind,
        box: { x: Math.round(s.x - s.size / 2), y: Math.round(s.y - h / 2), w: s.size, h },
      };
    }),
  };
}

/** The prototype's photo caption: up to 3 lines, shrinking the font to 14 before cutting. */
function buildCaption(inputs: StoryInputs, photo: Box, measure: Measure): SlideCaption | null {
  const text = inputs.caption.trim();
  if (text === '') return null;
  const pad = 14;
  const w = photo.w - 48;
  let size = Math.round(Math.min(24, Math.max(14, photo.w * 0.038)));
  let lines = fitLines(text, w - pad * 2, 99, { size, bold: true }, measure);
  while (lines.length > 3 && size > 14) {
    size--;
    lines = fitLines(text, w - pad * 2, 99, { size, bold: true }, measure);
  }
  lines = fitLines(text, w - pad * 2, 3, { size, bold: true }, measure);
  const lineHeight = Math.ceil(size * 1.25);
  const h = lines.length * lineHeight + pad * 2;
  const placement = inputs.captionPlacement;
  let y =
    placement === 'top'
      ? photo.y + 12
      : placement === 'above'
        ? photo.y - h - 6
        : placement === 'below'
          ? photo.y + photo.h + 6
          : photo.y + photo.h - h - 12;
  y = Math.max(8, Math.min(SLIDE_HEIGHT - h - 8, y));
  return {
    box: { x: photo.x + 24, y, w, h },
    lines,
    size,
    lineHeight,
    background: inputs.captionColor,
    opacity: Math.max(0, Math.min(100, inputs.captionOpacity)) / 100,
  };
}

/** Word-wraps a text to a width; past the last allowed line, the line ends with an ellipsis. */
export function fitLines(
  text: string,
  width: number,
  maxLines: number,
  font: FontSpec,
  measure: Measure,
): string[] {
  const fits = (value: string) => measure(value, font) <= width;
  const words = text
    .trim()
    .split(/\s+/)
    .filter((w) => w !== '');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line === '' ? word : `${line} ${word}`;
    if (fits(candidate)) {
      line = candidate;
      continue;
    }
    if (line !== '') lines.push(line);
    line = word;
    while (!fits(line)) {
      // A word wider than the line is broken at the last character that fits.
      let cut = line.length - 1;
      while (cut > 1 && !fits(line.slice(0, cut))) cut--;
      lines.push(line.slice(0, cut));
      line = line.slice(cut);
    }
  }
  if (line !== '') lines.push(line);
  if (lines.length <= maxLines) return lines;

  const kept = lines.slice(0, maxLines);
  // Shorten the last line, word by word (a single word by characters), until it fits with an ellipsis.
  let last = kept[maxLines - 1];
  while (!fits(`${last}…`) && last.length > 1) {
    last = last.includes(' ') ? last.replace(/\s+\S*$/, '') : last.slice(0, -1);
  }
  kept[maxLines - 1] = `${last}…`;
  return kept;
}

/** "<customer>-<store>-<week end>.<extension>", lower case, any other characters as single hyphens. */
export function slideFileName(
  customer: string,
  store: string,
  weekEnd: string,
  extension: string,
): string {
  const slug = `${customer} ${store} ${weekEnd}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug}.${extension}`;
}

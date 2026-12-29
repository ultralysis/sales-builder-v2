/**
 * The Step 3 slide as data: every box, line of text, card, the chart, the caption and the stickers,
 * in pixels of a 1600 x 900 slide; the Photo layout follows the client's original slide. The canvas (preview and PNG)
 * and the PowerPoint both draw this one model, so they show the same lines.
 */

import { formatMoney } from '../find-uplift/format';

export type Layout = 'photo' | 'sales' | 'simple';
export type CaptionPlacement = 'top' | 'bottom' | 'above' | 'below';
export type PhotoShape = 'portrait' | 'square' | 'landscape';

export const SLIDE_WIDTH = 1600;
export const SLIDE_HEIGHT = 900;
/** The photo frame's width : height, by shape. */
export const PHOTO_ASPECTS: Record<PhotoShape, number> = {
  portrait: 3 / 4,
  square: 1,
  landscape: 4 / 3,
};
export const DEFAULT_ACTION_TITLE = 'ACTION TAKEN';
export const DEFAULT_ACTION_TEXT = 'Store activity';
export const DEFAULT_HEADLINE = 'Store success story';

/** The slide's colours. */
export const COLORS = {
  ink: '#202020',
  muted: '#6d6d6d',
  /** Text about the weeks from the activity on; darker than the line, for contrast. */
  green: '#17832f',
  /** Titles. */
  navy: '#355477',
  /** The weeks before the activity. */
  blue: '#1f5a99',
  /** The chart's weeks from the activity on, and the uplift card's stripe. */
  brightGreen: '#20a33a',
  /** The incremental card's stripe. */
  red: '#e3262e',
  cardBorder: '#e1e1e1',
  /** The chart's horizontal lines. */
  grid: '#e1e4e7',
  /** The averages bar. */
  bar: '#f2f3f5',
  /** Cards and the chart's marker fill. */
  page: '#ffffff',
  /** The slide's off-white page. */
  paper: '#fbfaf6',
  /** The empty photo frame and its "STORE PHOTO" text. */
  photoFrame: '#e6e2d4',
  photoFrameText: '#52704f',
};

/** How far a card taller than the Photo-led ones moves its label and figure down, to stay centred. */
export function cardOffset(card: { box: { h: number } }): number {
  return Math.max(0, Math.round((card.box.h - 106) / 2));
}

/** Shown in the photo frame until a photo is chosen. */
export const PHOTO_PLACEHOLDER = ['STORE PHOTO', 'Choose a photo from your tablet'] as const;

export interface StickerPlacement {
  id: string;
  /** The sticker's key in the catalogue; its picture is found by it. */
  key: string;
  name: string;
  /** Width / height of its picture. */
  aspect: number;
  /** Centre on the slide. */
  x: number;
  y: number;
  /** Side in slide pixels of the square the picture fits in. */
  size: number;
}

/** What the user chose and wrote on Step 3. */
export interface StoryInputs {
  layout: Layout;
  photoShape: PhotoShape;
  slideTitle: string;
  actionText: string;
  headline: string;
  caption: string;
  captionPlacement: CaptionPlacement;
  captionColor: string;
  /** 0 to 100. */
  captionOpacity: number;
  stickers: readonly StickerPlacement[];
  /** "Show customer logo". */
  showCustomer: boolean;
}

export function defaultInputs(): StoryInputs {
  return {
    layout: 'photo',
    photoShape: 'square',
    slideTitle: DEFAULT_ACTION_TITLE,
    actionText: '',
    headline: '',
    caption: '',
    captionPlacement: 'below',
    captionColor: '#fef6d5',
    captionOpacity: 100,
    stickers: [],
    showCustomer: true,
  };
}

/** What the slide shows from Steps 1 and 2, already formatted. */
export interface SlideFacts {
  customer: string;
  /** The customer's name as Step 1 draws it when there is no logo image. */
  customerMark: { text: string; color: string };
  store: string;
  storeNumber: string;
  scopeTitle: string;
  periodText: string;
  /** For example "54%", or null when not available. */
  upliftText: string | null;
  /** For example "£232" or "120 units", or null when not available. */
  addedText: string | null;
  /** "INCREMENTAL VALUE" or "INCREMENTAL UNITS". */
  addedLabel: string;
  /** The average weekly sales before the activity, for example "£56". */
  beforeText: string;
  /** The average weekly sales from the activity week on, for example "£422". */
  afterText: string;
  /** The weeks the Step 2 chart showed. */
  series: readonly number[];
  /** Each of those weeks' labels, for example "3 Jul". */
  labels: readonly string[];
  /** Index of the activity week in the series. */
  split: number;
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
  /** Left edge of the text's box; centred text is centred in its width. */
  x: number;
  /** Baseline of the first line. */
  y: number;
  width: number;
  lines: string[];
  size: number;
  lineHeight: number;
  bold: boolean;
  color: string;
  align: 'left' | 'center';
}

/** A plain rounded box behind other parts: the averages bar. */
export interface SlidePanel {
  box: Box;
  fill: string;
}

export interface AxisScale {
  min: number;
  max: number;
  step: number;
}

export interface SlideChart {
  box: Box;
  /** Where the line is drawn, inside the axis labels. */
  plot: Box;
  scale: AxisScale;
  values: readonly number[];
  labels: readonly string[];
  split: number;
  /** Whether a dashed line marks the activity week. */
  marker: boolean;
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
  border: string;
  /** 0 to 1. */
  opacity: number;
}

export interface SlideSpec {
  width: number;
  height: number;
  panels: SlidePanel[];
  texts: SlideText[];
  photo: Box;
  caption: SlideCaption | null;
  cards: SlideCard[];
  /** The weekly sales chart; the Simple layout has none, as in the prototype. */
  chart: SlideChart | null;
  /** Where the customer's logo goes, with the name to write when there is no image. */
  logo: { box: Box; customer: string; text: string; color: string } | null;
  /** Where a product photo goes when there is one. */
  product: Box;
  /** The arrow between the two averages. */
  arrow: Box | null;
  stickers: { id: string; key: string; name: string; box: Box }[];
}

/** Type size of the chart's axis labels. */
export const AXIS_SIZE = 17;
/** Space between the axis labels and the line's area. */
export const AXIS_GAP = 12;
/** Where the product photo goes, at the bottom right as the product logo on the client's slide. */
const PRODUCT_BOX: Box = { x: 1319, y: 804, w: 200, h: 74 };
/** The part of a caption above or below the photo that overlaps the photo, as on the client's slide. */
const CAPTION_OVERLAP = 0.34;

/** A value axis from zero (or below it for negative sales) in about four round steps. */
export function slideScale(values: readonly number[]): AxisScale {
  const high = Math.max(0, ...values);
  const low = Math.min(0, ...values);
  const raw = Math.max(1, (high - low) / 4);
  const power = 10 ** Math.floor(Math.log10(raw));
  const steps = power >= 10 ? [1, 2, 2.5, 5, 10] : [1, 2, 5, 10];
  const step = (steps.find((s) => s * power >= raw) ?? 10) * power;
  const min = low < 0 ? Math.floor(low / step) * step : 0;
  return { min, max: Math.max(min + step, Math.ceil(high / step) * step), step };
}

function chartIn(box: Box, facts: SlideFacts, marker: boolean, measure: Measure): SlideChart {
  const scale = slideScale(facts.series);
  const font = { size: AXIS_SIZE, bold: false };
  const labelWidth = Math.max(
    ...[scale.min, scale.max].map((value) => measure(formatMoney(value, ''), font)),
  );
  const inset = Math.max(45, Math.ceil(labelWidth) + AXIS_GAP);
  return {
    box,
    plot: { x: box.x + inset, y: box.y + 10, w: box.w - inset - 25, h: box.h - 42 },
    scale,
    values: facts.series,
    labels: facts.labels,
    split: facts.split,
    marker,
  };
}

/** The shape nearest to a photo's own. */
export function shapeOf(photo: { width: number; height: number }): PhotoShape {
  const aspect = photo.width / photo.height;
  if (aspect < 0.87) return 'portrait';
  return aspect > 1.15 ? 'landscape' : 'square';
}

export function buildSlide(
  facts: SlideFacts,
  inputs: StoryInputs,
  measure: Measure,
  /** The part of the photo frame's height the photo covers (0 to 1). */
  shown: { top: number; bottom: number } = { top: 0, bottom: 1 },
): SlideSpec {
  const texts: SlideText[] = [];
  const add = (
    id: string,
    value: string,
    box: { x: number; y: number; width: number },
    font: { size: number; lineHeight?: number; bold?: boolean; color: string },
    maxLines = 1,
    align: SlideText['align'] = 'left',
  ) => {
    const { size, lineHeight = Math.round(size * 1.3), bold = true, color } = font;
    texts.push({
      id,
      ...box,
      lines: fitLines(value, box.width, maxLines, { size, bold }, measure),
      size,
      lineHeight,
      bold,
      color,
      align,
    });
  };

  const actionTitle = inputs.slideTitle.trim() || DEFAULT_ACTION_TITLE;
  const action = inputs.actionText.trim() || DEFAULT_ACTION_TEXT;
  const writtenHeadline = inputs.headline.trim();
  const headline = writtenHeadline || DEFAULT_HEADLINE;
  const uplift = facts.upliftText ?? 'n/a';
  const added = facts.addedText ?? 'n/a';
  const card = (box: Box, label: string, value: string, accent: string): SlideCard => {
    // Large figures are written smaller, so they stay inside their card.
    let valueSize = Math.min(50, Math.round(box.h * 0.47));
    while (valueSize > 14 && measure(value, { size: valueSize, bold: true }) > box.w - 40)
      valueSize--;
    return { box, label, value, accent, valueSize };
  };

  const margin = inputs.layout === 'photo' ? 54 : 70;
  add(
    'store',
    `${facts.customer} ${facts.store} | ${facts.scopeTitle}`,
    { x: margin, y: 55, width: 1530 - margin },
    { size: 44, bold: false, color: COLORS.navy },
  );
  add(
    'period',
    `${facts.periodText}\u00a0 |\u00a0 One-page success story`,
    { x: margin, y: 87, width: 1530 - margin },
    { size: 25, bold: false, color: COLORS.muted },
  );

  const panels: SlidePanel[] = [];
  let photoArea: Box;
  let cards: SlideCard[];
  let chart: SlideChart | null;
  let arrow: Box | null = null;

  switch (inputs.layout) {
    case 'sales':
      add(
        'headline',
        headline,
        { x: 70, y: 155, width: 1450 },
        { size: 32, lineHeight: 40, color: COLORS.ink },
      );
      chart = chartIn({ x: 70, y: 180, w: 1460, h: 400 }, facts, true, measure);
      photoArea = { x: 70, y: 595, w: 360, h: 205 };
      add(
        'actionTitle',
        actionTitle,
        { x: 475, y: 640, width: 610 },
        { size: 19, color: COLORS.navy },
      );
      add(
        'action',
        action,
        { x: 475, y: 680, width: 610 },
        { size: 25, lineHeight: 34, color: COLORS.ink },
        3,
      );
      cards = [
        card({ x: 1110, y: 620, w: 200, h: 135 }, 'UPLIFT', uplift, COLORS.brightGreen),
        card({ x: 1330, y: 620, w: 200, h: 135 }, 'ADDED', added, COLORS.red),
      ];
      break;
    case 'simple':
      add(
        'kicker',
        'THE STORE STORY',
        { x: 70, y: 165, width: 900 },
        { size: 22, color: COLORS.navy },
      );
      add(
        'headline',
        headline,
        { x: 70, y: 230, width: 900 },
        { size: 48, lineHeight: 58, color: COLORS.ink },
        3,
      );
      cards = [
        card({ x: 70, y: 455, w: 390, h: 150 }, 'SALES UPLIFT', uplift, COLORS.brightGreen),
        card({ x: 490, y: 455, w: 390, h: 150 }, facts.addedLabel, added, COLORS.red),
      ];
      photoArea = { x: 1040, y: 146, w: 490, h: 654 };
      add(
        'actionTitle',
        actionTitle,
        { x: 70, y: 680, width: 900 },
        { size: 20, color: COLORS.navy },
      );
      add(
        'action',
        action,
        { x: 70, y: 718, width: 900 },
        { size: 27, lineHeight: 35, color: COLORS.ink },
        3,
      );
      chart = null;
      break;
    default: {
      // Measured on the client's slide, scaled to 1600 x 900.
      const left = 726;
      const width = 793;
      photoArea = { x: 70, y: 118, w: 605, h: 662 };
      add('actionTitle', actionTitle, { x: left, y: 103, width }, { size: 17, color: COLORS.navy });
      add(
        'action',
        action,
        { x: left, y: 135, width },
        { size: 28, lineHeight: 35, color: COLORS.ink },
        3,
      );
      if (writtenHeadline !== '') {
        // Below what was done: two lines, or one smaller line when that took three.
        const actionLines = texts.at(-1)?.lines.length ?? 1;
        const lines = actionLines < 3 ? 2 : 1;
        let size = 22;
        while (size > 16 && measure(writtenHeadline, { size, bold: true }) > width * lines * 0.92)
          size--;
        add(
          'headline',
          writtenHeadline,
          { x: left, y: 135 + actionLines * 35 + (actionLines < 3 ? 2 : -2), width },
          { size, lineHeight: 27, color: COLORS.ink },
          lines,
        );
      }
      cards = [
        card({ x: left, y: 259, w: 372, h: 106 }, 'SALES UPLIFT', uplift, COLORS.brightGreen),
        card({ x: 1146, y: 259, w: 373, h: 106 }, facts.addedLabel, added, COLORS.red),
      ];
      add(
        'chartTitle',
        'SALES MOVEMENT',
        { x: left, y: 405, width },
        { size: 17, color: COLORS.navy },
      );
      chart = chartIn({ x: left, y: 423, w: width, h: 255 }, facts, false, measure);
      const { plot } = chart;
      const last = Math.max(1, facts.series.length - 1);
      const under = (id: string, label: string, from: number, to: number, color: string) => {
        const centre = plot.x + ((from + to) / 2 / last) * plot.w;
        const x = Math.min(Math.max(centre - 100, left), left + width - 200);
        add(id, label, { x, y: 692, width: 200 }, { size: 17, color }, 1, 'center');
      };
      if (facts.split > 0)
        under('beforeActivity', 'Before Activity', 0, facts.split - 1, COLORS.blue);
      under('duringActivity', 'During Activity', facts.split, last, COLORS.green);

      panels.push({ box: { x: left, y: 723, w: width, h: 63 }, fill: COLORS.bar });
      add(
        'averageLabel',
        'Average weekly sales',
        { x: left + 35, y: 762, width: 270 },
        { size: 25, color: COLORS.muted },
      );
      const average = (id: string, value: string, x: number, w: number, color: string) => {
        let size = 28;
        while (size > 16 && measure(value, { size, bold: true }) > w) size--;
        add(id, value, { x, y: 763, width: w }, { size, color }, 1, 'center');
      };
      average('averageBefore', `${facts.beforeText} pre`, 1040, 170, COLORS.blue);
      arrow = { x: 1222, y: 739, w: 32, h: 28 };
      average('averageAfter', `${facts.afterText} post`, 1270, 236, COLORS.green);
    }
  }

  add(
    'footer',
    `Sales data for ${facts.store} ${facts.customer} (${facts.storeNumber}) | ${facts.scopeTitle}`,
    { x: 330, y: 835, width: 940 },
    { size: 17, bold: false, color: COLORS.muted },
    1,
    'center',
  );
  add(
    'pageNumber',
    '1',
    { x: 1535, y: 882, width: 40 },
    { size: 13, bold: false, color: COLORS.muted },
    1,
    'center',
  );

  return {
    width: SLIDE_WIDTH,
    height: SLIDE_HEIGHT,
    panels,
    texts,
    ...placePhoto(photoArea, inputs, measure, shown),
    cards,
    chart,
    product: PRODUCT_BOX,
    arrow,
    logo: inputs.showCustomer
      ? {
          box: { x: margin, y: 818, w: 240, h: 60 },
          customer: facts.customer,
          ...facts.customerMark,
        }
      : null,
    stickers: inputs.stickers.map((s) => ({
      id: s.id,
      key: s.key,
      name: s.name,
      box: stickerBox(s),
    })),
  };
}

/** The largest box of the sticker's own shape inside the square of its size, centred on its position. */
function stickerBox({ x, y, size, aspect }: StickerPlacement): Box {
  const w = Math.round(size * Math.min(1, aspect));
  const h = Math.round(size * Math.min(1, 1 / aspect));
  return { x: Math.round(x - w / 2), y: Math.round(y - h / 2), w, h };
}

/**
 * The photo frame, as large as its shape allows in the layout's photo area, and its caption: on the
 * photo, or over its upper or lower edge with the photo made smaller where the caption needs the room.
 * The edges are those of the photo as shown, which may cover only part of the frame.
 */
function placePhoto(
  area: Box,
  inputs: StoryInputs,
  measure: Measure,
  shown: { top: number; bottom: number },
): { photo: Box; caption: SlideCaption | null } {
  const aspect = PHOTO_ASPECTS[inputs.photoShape];
  const fit = (height: number) => {
    const w = Math.min(area.w, height * aspect);
    return { w: Math.round(w), h: Math.round(w / aspect) };
  };
  const centre = area.x + area.w / 2;
  const caption = captionText(inputs, area.w, fit(area.h).w, measure);
  const placement = inputs.captionPlacement;
  const outside = caption !== null && (placement === 'above' || placement === 'below');
  const strip = outside ? Math.round(caption.h * (1 - CAPTION_OVERLAP)) : 0;
  const { w, h } = fit(area.h - strip);
  const top = Math.floor(area.y + (area.h - h - strip) / 2);
  const photo: Box = {
    x: Math.round(centre - w / 2),
    y: top + (placement === 'above' ? strip : 0),
    w,
    h,
  };
  if (caption === null) return { photo, caption };

  const { w: captionWidth, h: captionHeight, ...text } = caption;
  const upper = photo.y + Math.round(photo.h * shown.top);
  const lower = photo.y + Math.round(photo.h * shown.bottom);
  const y = {
    top: upper + 12,
    bottom: lower - captionHeight - 12,
    above: upper - strip,
    below: lower + strip - captionHeight,
  }[placement];
  return {
    photo,
    caption: {
      ...text,
      box: { x: Math.round(centre - captionWidth / 2), y, w: captionWidth, h: captionHeight },
      background: inputs.captionColor,
      border: borderOf(inputs.captionColor),
      opacity: Math.max(0, Math.min(100, inputs.captionOpacity)) / 100,
    },
  };
}

/** The caption's lines and box size: up to 3 lines, shrinking the font to 14 before cutting. */
function captionText(inputs: StoryInputs, areaWidth: number, photoWidth: number, measure: Measure) {
  const text = inputs.caption.trim();
  if (text === '') return null;
  const pad = 14;
  const padY = Math.round(Math.min(25, Math.max(12, photoWidth * 0.042)));
  // A narrow photo's caption may be wider than the photo, so it stays readable.
  const w = Math.min(areaWidth - 24, Math.max(photoWidth - 57, 300));
  let size = Math.round(Math.min(22, Math.max(14, photoWidth * 0.038)));
  const fit = (maxLines: number) =>
    fitLines(text, w - pad * 2, maxLines, { size, bold: true }, measure);
  while (fit(99).length > 3 && size > 14) size--;
  const lines = fit(3);
  const lineHeight = Math.ceil(size * 1.25);
  return { lines, size, lineHeight, w, h: lines.length * lineHeight + padY * 2 };
}

/** A stronger shade of a "#rrggbb" colour, for the line around the caption. */
function borderOf(color: string): string {
  const channels = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return `#${channels
    .map((c) => Math.round(Math.max(c * 0.6, 255 - (255 - c) * 3.5 - 8, 0)))
    .map((c) => c.toString(16).padStart(2, '0'))
    .join('')}`;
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
    .split(/[^\S\u00a0]+/)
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

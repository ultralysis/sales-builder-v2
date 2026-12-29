import {
  AXIS_GAP,
  AXIS_SIZE,
  Box,
  cardOffset,
  COLORS,
  FontSpec,
  Measure,
  PHOTO_PLACEHOLDER,
  SLIDE_HEIGHT,
  SLIDE_WIDTH,
  SlideChart,
  SlideSpec,
} from './slide';
import { formatMoney } from '../find-uplift/format';
import { LogoImage } from './logo';

/** The pictures the slide draws: the framed, adjusted photo, the customer's logo and the stickers. */
export interface SlideImages {
  photo: CanvasImageSource | null;
  /** Null while it loads and when the customer has none. */
  logo: Omit<LogoImage, 'data'> | null;
  /** The optional product photo. */
  product: Omit<LogoImage, 'data'> | null;
  /** By sticker key; a sticker is drawn once its picture is here. */
  stickers: ReadonlyMap<string, CanvasImageSource>;
}

/** Type size of the customer's name when it stands in for the logo. */
export const LOGO_TEXT_SIZE = 38;
/** At most this many week labels go below the chart. */
const MAX_WEEK_LABELS = 10;
const FONT_FAMILY = 'Aptos, Lato, Arial, sans-serif';

export function fontOf(font: FontSpec): string {
  return `${font.bold ? 'bold ' : ''}${font.size}px ${FONT_FAMILY}`;
}

/** Measures with a canvas context, so the slide model wraps text as the canvas draws it. */
export function canvasMeasure(context: CanvasRenderingContext2D): Measure {
  return (text, font) => {
    context.font = fontOf(font);
    return context.measureText(text).width;
  };
}

/** Draws the slide model on a 1600 x 900 canvas context. */
export function drawSlide(
  c: CanvasRenderingContext2D,
  slide: SlideSpec,
  images: SlideImages,
): void {
  c.save();
  c.globalAlpha = 1;
  c.fillStyle = COLORS.paper;
  c.fillRect(0, 0, slide.width, slide.height);
  c.textBaseline = 'alphabetic';
  c.textAlign = 'start';

  for (const panel of slide.panels) {
    c.fillStyle = panel.fill;
    c.strokeStyle = COLORS.cardBorder;
    c.lineWidth = 1.5;
    roundedRect(c, panel.box, 12);
    c.fill();
    c.stroke();
  }

  drawPhoto(c, slide.photo, images.photo);
  if (slide.caption) {
    const { box, lines, size, lineHeight, background, border, opacity } = slide.caption;
    c.globalAlpha = opacity;
    c.fillStyle = background;
    c.strokeStyle = border;
    c.lineWidth = 1.5;
    roundedRect(c, box, 6);
    c.fill();
    c.stroke();
    c.globalAlpha = 1;
    c.fillStyle = COLORS.ink;
    c.font = fontOf({ size, bold: true });
    const top = box.y + (box.h - lines.length * lineHeight) / 2 + lineHeight / 2 + size * 0.36;
    c.textAlign = 'center';
    lines.forEach((line, i) => c.fillText(line, box.x + box.w / 2, top + i * lineHeight));
    c.textAlign = 'start';
  }

  for (const text of slide.texts) {
    c.fillStyle = text.color;
    c.font = fontOf(text);
    const centred = text.align === 'center';
    c.textAlign = centred ? 'center' : 'start';
    const x = centred ? text.x + text.width / 2 : text.x;
    text.lines.forEach((line, i) => c.fillText(line, x, text.y + i * text.lineHeight));
  }
  c.textAlign = 'start';

  for (const card of slide.cards) {
    const { x, y, h } = card.box;
    c.fillStyle = COLORS.page;
    c.strokeStyle = COLORS.cardBorder;
    c.lineWidth = 1.5;
    roundedRect(c, card.box, 10);
    c.fill();
    c.stroke();
    c.fillStyle = card.accent;
    c.fillRect(x, y, 10, h);
    c.fillStyle = COLORS.muted;
    c.font = fontOf({ size: 17, bold: true });
    c.fillText(card.label, x + 25, y + 31 + cardOffset(card));
    c.fillStyle = COLORS.ink;
    c.font = fontOf({ size: card.valueSize, bold: true });
    c.fillText(card.value, x + 25, y + 80 + cardOffset(card));
  }

  if (slide.chart) drawChart(c, slide.chart);
  if (slide.arrow) drawArrow(c, slide.arrow);

  if (slide.logo && images.logo) {
    const box = fitLogo(slide.logo.box, images.logo);
    c.drawImage(images.logo.source, box.x, box.y, box.w, box.h);
  } else if (slide.logo) {
    c.fillStyle = slide.logo.color;
    c.font = fontOf({ size: LOGO_TEXT_SIZE, bold: true });
    c.fillText(slide.logo.text, slide.logo.box.x, slide.logo.box.y + 42);
  }

  if (images.product) {
    const box = fitLogo(slide.product, images.product, 'right');
    c.drawImage(images.product.source, box.x, box.y, box.w, box.h);
  }

  c.imageSmoothingQuality = 'high';
  for (const sticker of slide.stickers) {
    const image = images.stickers.get(sticker.key);
    if (image) c.drawImage(image, sticker.box.x, sticker.box.y, sticker.box.w, sticker.box.h);
  }
  c.restore();
}

/** A logo at its own proportions, as large as fits, at one side of its box and centred in its height. */
export function fitLogo(
  box: Box,
  image: { width: number; height: number },
  side: 'left' | 'right' = 'left',
): Box {
  const scale = Math.min(box.w / image.width, box.h / image.height);
  const w = image.width * scale;
  const h = image.height * scale;
  const x = side === 'left' ? box.x : box.x + box.w - w;
  return { x, y: box.y + (box.h - h) / 2, w, h };
}

/** Draws the slide on a new 1600 x 900 canvas and hands its PNG to the download, in the same tap. */
export function exportPng(
  slide: SlideSpec,
  images: SlideImages,
  createCanvas: () => HTMLCanvasElement,
  fileName: string,
  download: (url: string, fileName: string) => void,
): void {
  const canvas = createCanvas();
  canvas.width = SLIDE_WIDTH;
  canvas.height = SLIDE_HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot draw the slide.');
  drawSlide(context, slide, images);
  // Synchronous, inside the tap: tablet browsers drop downloads started from a later callback.
  download(canvas.toDataURL('image/png'), fileName);
}

/** The photo in its square frame, or the prototype's "STORE PHOTO" placeholder until one is chosen. */
function drawPhoto(c: CanvasRenderingContext2D, box: Box, photo: CanvasImageSource | null): void {
  c.save();
  c.beginPath();
  c.rect(box.x, box.y, box.w, box.h);
  c.clip();
  if (photo) {
    c.drawImage(photo, box.x, box.y, box.w, box.h);
  } else {
    c.fillStyle = COLORS.photoFrame;
    c.fillRect(box.x, box.y, box.w, box.h);
    c.fillStyle = COLORS.photoFrameText;
    c.textAlign = 'start';
    c.font = fontOf({ size: 22, bold: true });
    c.fillText(PHOTO_PLACEHOLDER[0], box.x + 22, box.y + 44);
    c.font = fontOf({ size: 16, bold: false });
    c.fillText(PHOTO_PLACEHOLDER[1], box.x + 22, box.y + 74);
  }
  c.restore();
}

function drawChart(c: CanvasRenderingContext2D, chart: SlideChart): void {
  const { values, labels, split, plot, marker } = chart;
  const bottom = plot.y + plot.h;
  const { min, max, step } = chart.scale;
  const last = values.length - 1;
  const x = (i: number) => plot.x + (last <= 0 ? 0 : (i / last) * plot.w);
  const y = (v: number) => bottom - ((v - min) / (max - min)) * plot.h;

  c.font = fontOf({ size: AXIS_SIZE, bold: false });
  c.textAlign = 'end';
  c.lineWidth = 1;
  for (let i = 0; i <= Math.round((max - min) / step); i++) {
    const value = min + i * step;
    c.strokeStyle = COLORS.grid;
    c.beginPath();
    c.moveTo(plot.x, y(value));
    c.lineTo(plot.x + plot.w, y(value));
    c.stroke();
    c.fillStyle = COLORS.muted;
    c.fillText(formatMoney(value, ''), plot.x - AXIS_GAP, y(value) + 5);
  }

  c.textAlign = 'center';
  for (const i of weekLabels(values.length)) c.fillText(labels[i], x(i), bottom + 23);
  c.textAlign = 'start';

  const line = (from: number, to: number, color: string) => {
    c.strokeStyle = color;
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    for (let i = from; i <= to; i++)
      (i === from ? c.moveTo.bind(c) : c.lineTo.bind(c))(x(i), y(values[i]));
    c.stroke();
  };
  const turn = Math.max(0, split - 1);
  line(0, turn, COLORS.blue);
  line(turn, last, COLORS.brightGreen);

  if (marker) {
    c.strokeStyle = COLORS.navy;
    c.lineWidth = 2;
    c.setLineDash([5, 5]);
    c.beginPath();
    c.moveTo(x(split), plot.y);
    c.lineTo(x(split), bottom);
    c.stroke();
    c.setLineDash([]);
  }

  const point = (i: number, radius: number, color: string) => {
    c.fillStyle = COLORS.page;
    c.strokeStyle = color;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x(i), y(values[i]), radius, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  };
  const radius = isDense(values.length) ? 3.5 : 5;
  values.forEach((_, i) => point(i, radius, i < split ? COLORS.blue : COLORS.brightGreen));
  if (marker) point(split, 7, COLORS.navy);
}

/** A bold arrow to the right that fills its box. */
function drawArrow(c: CanvasRenderingContext2D, { x, y, w, h }: Box): void {
  c.strokeStyle = COLORS.muted;
  c.lineWidth = 5;
  c.lineCap = 'butt';
  c.lineJoin = 'miter';
  c.beginPath();
  c.moveTo(x, y + h / 2);
  c.lineTo(x + w - 3, y + h / 2);
  c.moveTo(x + w - h / 2 - 2, y + 2);
  c.lineTo(x + w - 3, y + h / 2);
  c.lineTo(x + w - h / 2 - 2, y + h - 2);
  c.stroke();
}

/** Whether the weeks are so close together that their points are drawn smaller. */
export function isDense(weeks: number): boolean {
  return weeks > 20;
}

/** The weeks labelled below the chart: all of them while they fit, else evenly spread from first to last. */
function weekLabels(weeks: number): number[] {
  const count = Math.min(MAX_WEEK_LABELS, weeks);
  if (count <= 1) return weeks === 0 ? [] : [0];
  return Array.from({ length: count }, (_, t) => Math.round((t * (weeks - 1)) / (count - 1)));
}

function roundedRect(c: CanvasRenderingContext2D, box: Box, radius: number): void {
  c.beginPath();
  if (typeof c.roundRect === 'function') c.roundRect(box.x, box.y, box.w, box.h, radius);
  else c.rect(box.x, box.y, box.w, box.h);
}

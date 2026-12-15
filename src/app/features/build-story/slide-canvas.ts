import {
  Box,
  COLORS,
  FontSpec,
  Measure,
  PHOTO_PLACEHOLDER,
  SLIDE_HEIGHT,
  SLIDE_WIDTH,
  SlideSpec,
  StickerKind,
} from './slide';

/** The pictures the slide draws: the cropped, adjusted photo and the sticker drawings. */
export interface SlideImages {
  photo: CanvasImageSource | null;
  stickers: Record<StickerKind, CanvasImageSource | null>;
}

const FONT_FAMILY = 'Lato, Arial, sans-serif';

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

  drawPhoto(c, slide.photo, images.photo);
  if (slide.caption) {
    const { box, lines, size, lineHeight, background, opacity } = slide.caption;
    c.globalAlpha = opacity;
    c.fillStyle = background;
    roundedRect(c, box, 10);
    c.fill();
    c.globalAlpha = 1;
    c.fillStyle = COLORS.ink;
    c.font = fontOf({ size, bold: true });
    const top = box.y + (box.h - lines.length * lineHeight) / 2 + size * 0.82;
    lines.forEach((line, i) => c.fillText(line, box.x + 14, top + i * lineHeight));
  }

  for (const text of slide.texts) {
    c.fillStyle = text.color;
    c.font = fontOf(text);
    text.lines.forEach((line, i) => c.fillText(line, text.x, text.y + i * text.lineHeight));
  }

  for (const card of slide.cards) {
    const { x, y, h } = card.box;
    c.fillStyle = COLORS.page;
    c.strokeStyle = COLORS.cardBorder;
    c.lineWidth = 2;
    roundedRect(c, card.box, 12);
    c.fill();
    c.stroke();
    c.fillStyle = card.accent;
    c.fillRect(x, y, 10, h);
    c.fillStyle = COLORS.muted;
    c.font = fontOf({ size: 18, bold: true });
    c.fillText(card.label, x + 26, y + 38);
    c.fillStyle = COLORS.ink;
    c.font = fontOf({ size: Math.min(card.valueSize, Math.round(h * 0.34)), bold: true });
    c.fillText(card.value, x + 26, y + Math.min(92, h - 22));
  }

  if (slide.chart) drawChart(c, slide.chart);

  for (const sticker of slide.stickers) {
    const image = images.stickers[sticker.kind];
    if (image) c.drawImage(image, sticker.box.x, sticker.box.y, sticker.box.w, sticker.box.h);
  }
  c.restore();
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

function drawChart(c: CanvasRenderingContext2D, chart: NonNullable<SlideSpec['chart']>): void {
  const { box, values, split } = chart;
  const left = box.x + 10;
  const right = box.x + box.w - 10;
  const top = box.y + 10;
  const bottom = box.y + box.h - 30;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const range = hi - lo || Math.max(1, Math.abs(hi) * 0.2);
  const x = (i: number) =>
    left + (values.length <= 1 ? 0 : (i / (values.length - 1)) * (right - left));
  const y = (v: number) => bottom - ((v - lo + range * 0.1) / (range * 1.2)) * (bottom - top);

  c.strokeStyle = '#dbe2e9';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(left, bottom);
  c.lineTo(right, bottom);
  c.stroke();

  const line = (from: number, to: number, color: string) => {
    if (to < from) return;
    c.strokeStyle = color;
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    for (let i = from; i <= to; i++)
      (i === from ? c.moveTo.bind(c) : c.lineTo.bind(c))(x(i), y(values[i]));
    c.stroke();
  };
  line(0, split, COLORS.grey);
  line(split, values.length - 1, COLORS.green);

  c.strokeStyle = '#17345b';
  c.lineWidth = 2;
  c.setLineDash([5, 5]);
  c.beginPath();
  c.moveTo(x(split), top);
  c.lineTo(x(split), bottom);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = COLORS.page;
  c.lineWidth = 4;
  c.beginPath();
  c.arc(x(split), y(values[split]), 7, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.fillStyle = COLORS.muted;
  c.font = fontOf({ size: 14, bold: false });
  c.fillText(chart.firstLabel, left, box.y + box.h - 8);
  c.textAlign = 'end';
  c.fillText(chart.lastLabel, right, box.y + box.h - 8);
  c.textAlign = 'start';
}

function roundedRect(c: CanvasRenderingContext2D, box: Box, radius: number): void {
  c.beginPath();
  if (typeof c.roundRect === 'function') c.roundRect(box.x, box.y, box.w, box.h, radius);
  else c.rect(box.x, box.y, box.w, box.h);
}

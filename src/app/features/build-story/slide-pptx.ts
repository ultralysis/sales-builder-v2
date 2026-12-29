import type PptxGenJS from 'pptxgenjs';
import { LogoImage } from './logo';
import { fitLogo, isDense, LOGO_TEXT_SIZE } from './slide-canvas';
import {
  AXIS_SIZE,
  AxisScale,
  Box,
  cardOffset,
  COLORS,
  PHOTO_PLACEHOLDER,
  SlideSpec,
} from './slide';

/** Slide pixels per inch: the 1600 px slide is 13.333 in wide (PowerPoint's 16:9 "wide" layout). */
const PX_PER_INCH = 120;
/** Points per slide pixel: the 960 pt slide width over 1600 px. */
const PT_PER_PX = 0.6;
/** The typeface of the client's original slide. */
const FONT_FACE = 'Aptos';

/** A size in slide pixels as points, to the hundredth. */
const pt = (px: number) => Math.round(px * PT_PER_PX * 100) / 100;

/** The pictures the PowerPoint needs, as data URLs. */
export interface PptxImages {
  photo: string | null;
  /** Shelf Reset's after photo, on a second slide. */
  afterPhoto: string | null;
  logo: Omit<LogoImage, 'source'> | null;
  product: Omit<LogoImage, 'source'> | null;
  /** By sticker key. */
  stickers: ReadonlyMap<string, string>;
}

export interface TextBox {
  lines: string[];
  x: number;
  y: number;
  w: number;
  h: number;
  fontSize: number;
  lineSpacing: number;
  bold: boolean;
  color: string;
  align?: 'left' | 'center' | 'right';
}

export interface ImageBox {
  data: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ShapeBox {
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  /** 0 (opaque) to 100 (clear). */
  transparency?: number;
  line?: string;
  radius?: number;
}

export interface LineChartBox {
  series: { name: string; values: (number | null)[]; color: string }[];
  labels: string[];
  scale: AxisScale;
  /** The line's area as fractions of the chart's box. */
  plot: { x: number; y: number; w: number; h: number };
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The part of a presentation the deck needs; pptxgenjs in the app, a recorder in tests. */
export interface DeckWriter {
  /** Adds a slide with the given background colour. */
  addSlide(background: string): {
    text(box: TextBox): void;
    image(box: ImageBox): void;
    shape(box: ShapeBox): void;
    lineChart(box: LineChartBox): void;
  };
}

/** Writes the slide model into a presentation, with Shelf Reset's after photo on a second slide. */
export function buildDeck(
  deck: DeckWriter,
  slide: SlideSpec,
  images: PptxImages,
  afterTitle: string | null,
): void {
  const page = deck.addSlide(COLORS.paper);
  const inch = (px: number) => px / PX_PER_INCH;
  const box = (b: Box) => ({ x: inch(b.x), y: inch(b.y), w: inch(b.w), h: inch(b.h) });

  for (const panel of slide.panels) {
    page.shape({ ...box(panel.box), fill: panel.fill, line: COLORS.cardBorder, radius: 0.1 });
  }

  if (images.photo) {
    page.image({ data: images.photo, ...box(slide.photo) });
  } else {
    // The prototype's empty frame: "STORE PHOTO" at its top left.
    const { x, y, w } = slide.photo;
    page.shape({ ...box(slide.photo), fill: COLORS.photoFrame });
    PHOTO_PLACEHOLDER.forEach((line, i) => {
      const size = i === 0 ? 22 : 16;
      page.text({
        lines: [line],
        x: inch(x + 22),
        y: inch(y + (i === 0 ? 22 : 58)),
        w: inch(w - 44),
        h: inch(size * 1.4),
        fontSize: pt(size),
        lineSpacing: pt(size * 1.25),
        bold: i === 0,
        color: COLORS.photoFrameText,
      });
    });
  }

  if (slide.caption) {
    const c = slide.caption;
    page.shape({
      ...box(c.box),
      fill: c.background,
      transparency: Math.round((1 - c.opacity) * 100),
      line: c.border,
      radius: 0.05,
    });
    page.text({
      lines: c.lines,
      ...box({
        x: c.box.x + 14,
        y: c.box.y + (c.box.h - c.lines.length * c.lineHeight) / 2,
        w: c.box.w - 28,
        h: c.lines.length * c.lineHeight,
      }),
      fontSize: pt(c.size),
      lineSpacing: pt(c.lineHeight),
      bold: true,
      color: COLORS.ink,
      align: 'center',
    });
  }

  for (const text of slide.texts) {
    // The model gives the first baseline; a text box starts about one type size above it.
    const top = text.y - text.size;
    page.text({
      lines: text.lines,
      x: inch(text.x),
      y: inch(top),
      w: inch(text.width),
      h: inch(text.lines.length * text.lineHeight + text.size * 0.4),
      fontSize: pt(text.size),
      lineSpacing: pt(text.lineHeight),
      bold: text.bold,
      color: text.color,
      align: text.align,
    });
  }

  for (const card of slide.cards) {
    page.shape({ ...box(card.box), fill: COLORS.page, line: COLORS.cardBorder, radius: 0.1 });
    page.shape({ ...box({ ...card.box, w: 10 }), fill: card.accent });
    const valueSize = card.valueSize;
    page.text({
      lines: [card.label],
      ...box({
        x: card.box.x + 25,
        y: card.box.y + 14 + cardOffset(card),
        w: card.box.w - 35,
        h: 28,
      }),
      fontSize: pt(17),
      lineSpacing: pt(22),
      bold: true,
      color: COLORS.muted,
    });
    page.text({
      lines: [card.value],
      ...box({
        x: card.box.x + 25,
        y: card.box.y + 80 + cardOffset(card) - valueSize,
        w: card.box.w - 36,
        h: valueSize * 1.3,
      }),
      fontSize: pt(valueSize),
      lineSpacing: pt(valueSize * 1.2),
      bold: true,
      color: COLORS.ink,
    });
  }

  if (slide.chart) {
    const { values, split, labels, scale, plot, box: chartBox } = slide.chart;
    const turn = Math.max(0, split - 1);
    page.lineChart({
      ...box(slide.chart.box),
      labels: [...labels],
      scale,
      plot: {
        x: (plot.x - chartBox.x) / chartBox.w,
        y: (plot.y - chartBox.y) / chartBox.h,
        w: plot.w / chartBox.w,
        h: plot.h / chartBox.h,
      },
      series: [
        {
          name: 'Before',
          values: values.map((v, i) => (i <= turn ? v : null)),
          color: COLORS.blue,
        },
        {
          name: 'From the activity week',
          values: values.map((v, i) => (i >= turn ? v : null)),
          color: COLORS.brightGreen,
        },
      ],
    });
  }

  if (slide.arrow) {
    const { x, y, w, h } = slide.arrow;
    page.text({
      lines: ['→'],
      ...box({ x: x - 10, y: y - 8, w: w + 20, h: h + 16 }),
      fontSize: pt(36),
      lineSpacing: pt(40),
      bold: true,
      color: COLORS.muted,
      align: 'center',
    });
  }

  if (slide.logo && images.logo) {
    page.image({ data: images.logo.data, ...box(fitLogo(slide.logo.box, images.logo)) });
  } else if (slide.logo) {
    page.text({
      lines: [slide.logo.text],
      ...box(slide.logo.box),
      fontSize: pt(LOGO_TEXT_SIZE),
      lineSpacing: pt(LOGO_TEXT_SIZE * 1.3),
      bold: true,
      color: slide.logo.color,
    });
  }

  if (images.product) {
    page.image({
      data: images.product.data,
      ...box(fitLogo(slide.product, images.product, 'right')),
    });
  }

  for (const sticker of slide.stickers) {
    const data = images.stickers.get(sticker.key);
    if (data) page.image({ data, ...box(sticker.box) });
  }

  if (afterTitle !== null && images.afterPhoto) {
    const after = deck.addSlide(COLORS.paper);
    after.text({
      lines: [afterTitle],
      x: inch(70),
      y: inch(40),
      w: inch(1460),
      h: inch(60),
      fontSize: pt(38),
      lineSpacing: pt(44),
      bold: true,
      color: COLORS.ink,
    });
    after.image({
      data: images.afterPhoto,
      x: inch(70),
      y: inch(130),
      w: inch(1190),
      h: inch(700),
    });
  }
}

/** Adapts pptxgenjs to the deck writer. */
export function pptxDeck(pres: PptxGenJS): DeckWriter {
  const hex = (color: string) => color.replace('#', '').toUpperCase();
  return {
    addSlide(background) {
      const slide = pres.addSlide();
      slide.background = { color: hex(background) };
      return {
        text: (t) =>
          slide.addText(t.lines.join('\n'), {
            x: t.x,
            y: t.y,
            w: t.w,
            h: t.h,
            fontFace: FONT_FACE,
            fontSize: t.fontSize,
            lineSpacing: t.lineSpacing,
            bold: t.bold,
            color: hex(t.color),
            align: t.align ?? 'left',
            valign: 'top',
            margin: 0,
            fit: 'none',
            // The slide model already broke the lines; another font must not break them again.
            wrap: false,
          }),
        image: (i) => slide.addImage({ data: i.data, x: i.x, y: i.y, w: i.w, h: i.h }),
        shape: (s) =>
          slide.addShape(s.radius ? pres.ShapeType.roundRect : pres.ShapeType.rect, {
            x: s.x,
            y: s.y,
            w: s.w,
            h: s.h,
            fill: { color: hex(s.fill), transparency: s.transparency ?? 0 },
            line: s.line ? { color: hex(s.line), width: 0.75 } : { type: 'none' },
            rectRadius: s.radius,
          }),
        lineChart: (c) =>
          slide.addChart(
            pres.ChartType.line,
            c.series.map((s) => ({ name: s.name, labels: c.labels, values: s.values as number[] })),
            {
              x: c.x,
              y: c.y,
              w: c.w,
              h: c.h,
              chartColors: c.series.map((s) => hex(s.color)),
              lineSize: 2,
              layout: c.plot,
              lineDataSymbol: 'circle',
              lineDataSymbolSize: isDense(c.labels.length) ? 4 : 6,
              displayBlanksAs: 'gap',
              showLegend: false,
              catAxisLabelFontFace: FONT_FACE,
              valAxisLabelFontFace: FONT_FACE,
              catAxisLabelFontSize: pt(AXIS_SIZE),
              valAxisLabelFontSize: pt(AXIS_SIZE),
              catAxisLabelColor: hex(COLORS.muted),
              valAxisLabelColor: hex(COLORS.muted),
              catAxisLabelFrequency: String(Math.ceil(c.labels.length / 10)),
              valAxisMinVal: c.scale.min,
              valAxisMaxVal: c.scale.max,
              valAxisMajorUnit: c.scale.step,
              valAxisLabelFormatCode: '#,##0',
              valGridLine: { color: hex(COLORS.grid), size: 0.5 },
            },
          ),
      };
    },
  };
}

async function presentation(
  slide: SlideSpec,
  images: PptxImages,
  afterTitle: string | null,
): Promise<PptxGenJS> {
  const { default: PptxGen } = await import('pptxgenjs');
  const pres = new PptxGen();
  pres.layout = 'LAYOUT_WIDE';
  pres.title = 'Store success story';
  buildDeck(pptxDeck(pres), slide, images, afterTitle);
  return pres;
}

/** The .pptx as bytes (for tests and other callers). */
export async function writePptxBytes(
  slide: SlideSpec,
  images: PptxImages,
  afterTitle: string | null,
): Promise<ArrayBuffer> {
  const pres = await presentation(slide, images, afterTitle);
  return (await pres.write({ outputType: 'arraybuffer' })) as ArrayBuffer;
}

/** The .pptx as a Blob, for the download. */
export async function writePptxBlob(
  slide: SlideSpec,
  images: PptxImages,
  afterTitle: string | null,
): Promise<Blob> {
  const pres = await presentation(slide, images, afterTitle);
  return (await pres.write({ outputType: 'blob' })) as Blob;
}

/** Loads pptxgenjs ahead of the tap, so the PowerPoint is written quickly once asked for. */
export function preloadPptx(): Promise<unknown> {
  return import('pptxgenjs');
}

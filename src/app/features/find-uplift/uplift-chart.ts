import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ShownRange } from './find-uplift-state';

/** The designed drawing width; narrower charts scale it down. */
const WIDTH = 960;
const HEIGHT = 360;
const LEFT = 72;
const RIGHT = 22;
const TOP = 18;
const BOTTOM = 48;
const PLOT_HEIGHT = HEIGHT - TOP - BOTTOM;
/** How much larger than designed the chart's text may get on a wide chart. */
const MAX_TEXT_SCALE = 1.1;

/**
 * The drawing width for a chart this many pixels wide: the designed width, or wider on wide charts
 * so the drawing gains room instead of its text growing past MAX_TEXT_SCALE.
 */
export function chartWidth(pixels: number): number {
  return Math.max(WIDTH, Math.round(pixels / MAX_TEXT_SCALE));
}

interface Point {
  index: number;
  x: number;
  y: number;
  after: boolean;
}

/**
 * The weekly sales line of Step 2, drawn in SVG as in the prototype: grey before the inspected
 * week, green from it on, with the inspected week (or the largest rise) marked.
 */
@Component({
  selector: 'sb-uplift-chart',
  templateUrl: './uplift-chart.html',
  styleUrl: './uplift-chart.scss',
})
export class UpliftChart {
  /** All weeks' values, oldest first. */
  readonly series = input.required<readonly number[]>();
  /** Each week's label, for example "3 Jul 2026". */
  readonly labels = input.required<readonly string[]>();
  readonly range = input.required<ShownRange>();
  readonly inspected = input<number | null>(null);
  /** The week to mark while none is inspected (the largest rise). */
  readonly marked = input<number | null>(null);
  readonly formatValue = input.required<(value: number) => string>();
  /** Accessible name of the chart. */
  readonly label = input.required<string>();

  /** A week was tapped, or chosen with the arrow keys. */
  readonly inspect = output<number>();
  /** Weeks were dragged across: the half-open range from the first to the last. */
  readonly zoomTo = output<ShownRange>();

  private readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');
  private readonly dragFrom = signal<number | null>(null);
  private readonly dragTo = signal<number | null>(null);

  /** The drawing width, following the chart's width on the page. */
  protected readonly width = signal(WIDTH);
  protected readonly height = HEIGHT;
  protected readonly plot = computed(() => ({
    left: LEFT,
    right: this.width() - RIGHT,
    top: TOP,
    bottom: TOP + PLOT_HEIGHT,
  }));

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const svg = this.svg().nativeElement;
      const observer = new ResizeObserver(() =>
        this.width.set(chartWidth(svg.getBoundingClientRect().width)),
      );
      observer.observe(svg);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected readonly scale = computed(() => {
    const { start, end } = this.range();
    return niceScale(this.series().slice(start, end));
  });

  protected readonly points = computed<Point[]>(() => {
    const { start, end } = this.range();
    const { min, max } = this.scale();
    const series = this.series();
    const split = this.inspected();
    const span = Math.max(1, end - 1 - start);
    const plotWidth = this.width() - LEFT - RIGHT;
    const points: Point[] = [];
    for (let index = start; index < end; index++) {
      points.push({
        index,
        x: LEFT + ((index - start) / span) * plotWidth,
        y: TOP + PLOT_HEIGHT - ((series[index] - min) / (max - min)) * PLOT_HEIGHT,
        after: split !== null && index >= split,
      });
    }
    return points;
  });

  /** The line before the inspected week (all of it when none is). */
  protected readonly beforePath = computed(() => {
    const split = this.inspected();
    return path(this.points().filter((p) => split === null || p.index <= split));
  });

  protected readonly afterPath = computed(() => path(this.points().filter((p) => p.after)));

  protected readonly gridLines = computed(() => {
    const { min, max } = this.scale();
    const format = this.formatValue();
    return [0, 1, 2, 3, 4].map((step) => ({
      y: TOP + (PLOT_HEIGHT / 4) * step,
      label: format(max - ((max - min) * step) / 4),
    }));
  });

  protected readonly ticks = computed(() => {
    const points = this.points();
    const labels = this.labels();
    const count = Math.min(8, points.length);
    const chosen = new Set<number>();
    for (let t = 0; t < count; t++)
      chosen.add(Math.round((t * (points.length - 1)) / Math.max(1, count - 1)));
    const last = points.length - 1;
    // The first and last labels start and end at their weeks, so they stay inside the chart.
    return [...chosen].map((i) => ({
      x: points[i].x,
      label: labels[points[i].index] ?? '',
      anchor: last > 0 && i === 0 ? 'start' : last > 0 && i === last ? 'end' : 'middle',
    }));
  });

  /** Each shown week's tap target: a full-height column centred on the week. */
  protected readonly columns = computed(() => {
    const points = this.points();
    return points.map((point, i) => {
      const left = i === 0 ? LEFT : (points[i - 1].x + point.x) / 2;
      const right =
        i === points.length - 1 ? this.width() - RIGHT : (point.x + points[i + 1].x) / 2;
      return { index: point.index, x: left, width: Math.max(1, right - left) };
    });
  });

  /** The weeks being dragged across, while a drag is under way. */
  protected readonly dragBand = computed(() => {
    const from = this.dragFrom();
    const to = this.dragTo();
    if (from === null || to === null || from === to) return null;
    const columns = this.columns();
    const first = columns.find((c) => c.index === Math.min(from, to));
    const last = columns.find((c) => c.index === Math.max(from, to));
    return first && last ? { x: first.x, width: last.x + last.width - first.x } : null;
  });

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== undefined && event.button !== 0) return;
    const index = this.weekAt(event);
    this.dragFrom.set(index);
    this.dragTo.set(index);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.dragFrom() === null) return;
    this.dragTo.set(this.weekAt(event));
  }

  protected onPointerUp(event: PointerEvent): void {
    const from = this.dragFrom();
    if (from === null) return;
    const to = this.weekAt(event) ?? this.dragTo();
    this.cancelDrag();
    if (to === null || to === from) {
      this.inspect.emit(from);
    } else {
      this.zoomTo.emit({ start: Math.min(from, to), end: Math.max(from, to) + 1 });
    }
  }

  protected cancelDrag(): void {
    this.dragFrom.set(null);
    this.dragTo.set(null);
  }

  /** Left and Right move the inspected week; Home and End go to the first and last shown week. */
  protected onKeydown(event: KeyboardEvent): void {
    const { start, end } = this.range();
    const current = this.inspected();
    let next: number | null = null;
    switch (event.key) {
      case 'ArrowRight':
        next = current === null || current < start ? start : Math.min(current + 1, end - 1);
        break;
      case 'ArrowLeft':
        next = current === null || current >= end ? end - 1 : Math.max(current - 1, start);
        break;
      case 'Home':
        next = start;
        break;
      case 'End':
        next = end - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.inspect.emit(next);
  }

  /**
   * The week under the pointer: from its position when the chart has a layout (touch keeps sending
   * a drag's events to the column where it started), else from the column the event came from.
   */
  private weekAt(event: PointerEvent): number | null {
    const box = this.svg().nativeElement.getBoundingClientRect();
    const points = this.points();
    if (box.width > 0 && points.length > 0) {
      const x = ((event.clientX - box.left) / box.width) * this.width();
      let nearest = points[0];
      for (const point of points)
        if (Math.abs(point.x - x) < Math.abs(nearest.x - x)) nearest = point;
      return nearest.index;
    }
    const target = (event.target as Element | null)?.closest('[data-index]');
    return target ? Number(target.getAttribute('data-index')) : null;
  }

  protected readonly highlight = computed(() => {
    const index = this.inspected() ?? this.marked();
    return this.points().find((p) => p.index === index) ?? null;
  });
}

function path(points: readonly Point[]): string {
  return points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
}

/** A y-axis from a little below the lowest to a little above the highest value, in round steps. */
function niceScale(values: readonly number[]): { min: number; max: number } {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  let range = hi - lo;
  if (!Number.isFinite(range) || range === 0) range = Math.max(1, Math.abs(hi) * 0.2);
  const pad = range * 0.12;
  const rawStep = (range + pad * 2) / 4;
  const power = 10 ** Math.floor(Math.log10(rawStep));
  const ratio = rawStep / power;
  const step = (ratio <= 1 ? 1 : ratio <= 2 ? 2 : ratio <= 5 ? 5 : 10) * power;
  const min = Math.max(0, Math.floor((lo - pad) / step) * step);
  let max = Math.ceil((hi + pad) / step) * step;
  if (max <= min) max = min + step;
  return { min, max };
}

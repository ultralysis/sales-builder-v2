import {
  Component,
  computed,
  effect,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { PLACEMENTS } from './caption-editor';
import { CaptionPlacement, SLIDE_HEIGHT, SLIDE_WIDTH, SlideSpec } from './slide';
import { drawSlide, SlideImages } from './slide-canvas';

/**
 * The live slide preview: the slide model drawn on a 1600 x 900 canvas, scaled to fit, with a text
 * description for screen readers (the canvas itself is hidden from them).
 */
@Component({
  selector: 'sb-slide-preview',
  template: `
    <figure class="preview" data-testid="slide-preview" [attr.data-layout]="layout()">
      <canvas
        #canvas
        [attr.width]="width"
        [attr.height]="height"
        aria-hidden="true"
        (pointerdown)="onPointerDown($event)"
        (pointermove)="onPointerMove($event)"
        (pointerup)="endDrag()"
        (pointercancel)="endDrag()"
      ></canvas>
      <figcaption class="sr-only" data-testid="slide-description">{{ description() }}</figcaption>
    </figure>
  `,
  styles: `
    :host {
      display: block;
    }
    .preview {
      margin: 0;
    }
    canvas {
      display: block;
      width: 100%;
      height: auto;
      aspect-ratio: 16 / 9;
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      background: var(--page);
      box-shadow: 0 4px 14px rgb(0 0 0 / 10%);
      touch-action: none;
    }
  `,
})
export class SlidePreview {
  readonly slide = input.required<SlideSpec>();
  readonly images = input.required<SlideImages>();
  readonly layout = input.required<string>();
  readonly captionPlacement = input<CaptionPlacement>('below');
  /** The photo's file name, or null without a photo. */
  readonly photoName = input<string | null>(null);

  /** The product photo's file name, or null without one. */
  readonly productName = input<string | null>(null);

  protected readonly width = SLIDE_WIDTH;
  protected readonly height = SLIDE_HEIGHT;
  /** A sticker was dragged to a new centre, in slide pixels. */
  readonly moveSticker = output<{ id: string; x: number; y: number }>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly dragging = signal<{
    id: string;
    pointer: number;
    dx: number;
    dy: number;
  } | null>(null);

  protected readonly description = computed(() => {
    const slide = this.slide();
    const texts = slide.texts
      .filter((t) => t.id !== 'footer' && t.id !== 'pageNumber')
      .map((t) => t.lines.join(' '));
    const footer = slide.texts.find((t) => t.id === 'footer');
    const cards = slide.cards.map((c) => `${sentence(c.label)} ${c.value}`);
    const kinds = slide.stickers.map((st) => (st.kind === 'smiley' ? 'smiley' : 'Christmas tree'));
    const stickers = kinds.length > 0 ? [`Stickers: ${kinds.join(', ')}`] : [];
    const where = PLACEMENTS.find((p) => p.id === this.captionPlacement())?.description ?? '';
    const caption = slide.caption
      ? [`Photo caption, ${where}: ${slide.caption.lines.join(' ')}`]
      : [];
    const photo = this.photoName();
    const product = this.productName();
    return `Slide preview. ${[...texts, ...cards, ...caption, photo ? `Photo: ${photo}` : 'No photo', ...(product ? [`Product photo: ${product}`] : []), ...stickers, ...(slide.logo ? [`Customer logo: ${slide.logo.customer}`] : []), ...(footer ? [`Footer: ${footer.lines.join(' ')}`] : [])].join('. ')}.`;
  });

  constructor() {
    effect(() => {
      const context = this.canvas().nativeElement.getContext('2d');
      if (context) drawSlide(context, this.slide(), this.images());
    });
  }

  /** Starts dragging the topmost sticker under the pointer. */
  protected onPointerDown(event: PointerEvent): void {
    const point = this.toSlide(event);
    if (!point) return;
    const hit = [...this.slide().stickers]
      .reverse()
      .find(
        (s) =>
          point.x >= s.box.x &&
          point.x <= s.box.x + s.box.w &&
          point.y >= s.box.y &&
          point.y <= s.box.y + s.box.h,
      );
    if (!hit) return;
    this.dragging.set({
      id: hit.id,
      pointer: event.pointerId,
      dx: point.x - (hit.box.x + hit.box.w / 2),
      dy: point.y - (hit.box.y + hit.box.h / 2),
    });
    this.canvas().nativeElement.setPointerCapture?.(event.pointerId);
  }

  protected onPointerMove(event: PointerEvent): void {
    const drag = this.dragging();
    const point = this.toSlide(event);
    if (!drag || drag.pointer !== event.pointerId || !point) return;
    this.moveSticker.emit({ id: drag.id, x: point.x - drag.dx, y: point.y - drag.dy });
  }

  protected endDrag(): void {
    this.dragging.set(null);
  }

  private toSlide(event: PointerEvent): { x: number; y: number } | null {
    const box = this.canvas().nativeElement.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return null;
    return {
      x: ((event.clientX - box.left) / box.width) * SLIDE_WIDTH,
      y: ((event.clientY - box.top) / box.height) * SLIDE_HEIGHT,
    };
  }
}

/** "SALES CHANGE" as "Sales change". */
function sentence(label: string): string {
  const lower = label.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

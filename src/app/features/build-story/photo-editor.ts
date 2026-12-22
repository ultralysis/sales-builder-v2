import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { BuildStoryState } from './build-story-state';
import { CaptionEditor } from './caption-editor';
import {
  Adjustments,
  CENTRED,
  checkPhotoFile,
  MAX_ZOOM,
  MIN_ZOOM,
  NEUTRAL,
  PhotoLoader,
} from './photo';
import { PhotoShape, shapeOf } from './slide';

const PAN_STEP = 0.1;

/**
 * The store photo: choosing it on the tablet, then the "Adjust your photo" panel with zoom, moving
 * the photo in its frame by dragging or with the arrow keys, "Improve the photo", reset, "Done with
 * photo", and the photo caption. The photo never leaves the tablet.
 */
@Component({
  selector: 'sb-photo-editor',
  imports: [CaptionEditor],
  templateUrl: './photo-editor.html',
  styleUrl: './photo-editor.scss',
})
export class PhotoEditor {
  readonly label = input.required<string>();
  readonly help = input.required<string>();
  readonly required = input(false);
  /** Offer Shelf Reset's optional after photo. */
  readonly afterPhoto = input(false);
  /** The framed photo, as the slide shows it. */
  readonly framed = input<HTMLCanvasElement | null>(null);
  /** The preset's caption example. */
  readonly captionExample = input.required<string>();

  protected readonly state = inject(BuildStoryState);
  private readonly loader = inject(PhotoLoader);
  private readonly area = viewChild<ElementRef<HTMLCanvasElement>>('area');
  private readonly tuneToggle = viewChild<ElementRef<HTMLButtonElement>>('tuneToggle');
  private readonly drag = signal<{ id: number; x: number; y: number } | null>(null);

  protected readonly tuneOpen = signal(false);
  /** The adjustment sliders: range in percent. */
  protected readonly sliders: {
    key: 'brightness' | 'contrast' | 'colour';
    label: string;
    min: number;
    max: number;
  }[] = [
    { key: 'brightness', label: 'Brightness', min: 50, max: 150 },
    { key: 'contrast', label: 'Contrast', min: 50, max: 150 },
    { key: 'colour', label: 'Colour', min: 0, max: 200 },
  ];

  protected readonly shapes: { id: PhotoShape; label: string }[] = [
    { id: 'portrait', label: 'Portrait' },
    { id: 'square', label: 'Square' },
    { id: 'landscape', label: 'Landscape' },
  ];

  protected readonly minZoom = MIN_ZOOM;
  protected readonly maxZoom = MAX_ZOOM;

  protected readonly zoomText = computed(() => `${Number(this.state.framing().zoom.toFixed(1))}×`);

  protected readonly framingText = computed(() => {
    const { zoom, panX, panY } = this.state.framing();
    const moves = [
      panX === 0 ? '' : `${Math.round(Math.abs(panX) * 100)}% ${panX > 0 ? 'right' : 'left'}`,
      panY === 0 ? '' : `${Math.round(Math.abs(panY) * 100)}% ${panY > 0 ? 'down' : 'up'}`,
    ].filter((m) => m !== '');
    return `Zoom ${Number(zoom.toFixed(1))}x, ${moves.length === 0 ? 'centred' : `moved ${moves.join(' and ')}`}`;
  });

  constructor() {
    effect(() => {
      const canvas = this.area()?.nativeElement;
      const framed = this.framed();
      const context = canvas?.getContext('2d');
      if (!canvas || !framed || !context) return;
      canvas.width = framed.width;
      canvas.height = framed.height;
      context.drawImage(framed, 0, 0);
    });
  }

  protected async onFile(event: Event): Promise<void> {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    if (!file) return;
    const problem = checkPhotoFile(file);
    if (problem) {
      this.state.photoError.set(problem);
      field.value = '';
      return;
    }
    try {
      const photo = await this.loader.load(file);
      this.state.photo.set(photo);
      this.state.framing.set(CENTRED);
      this.state.update({ photoShape: shapeOf(photo) });
      this.state.photoLocked.set(false);
      this.state.adjustments.set(NEUTRAL);
      this.state.photoError.set('');
    } catch {
      this.state.photoError.set('This photo could not be opened. Choose another photo.');
    }
  }

  protected readonly afterError = signal('');

  protected async onAfterFile(event: Event): Promise<void> {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    if (!file) return;
    const problem = checkPhotoFile(file);
    if (problem) {
      this.afterError.set(problem);
      field.value = '';
      return;
    }
    try {
      this.state.afterPhoto.set(await this.loader.load(file));
      this.afterError.set('');
    } catch {
      this.afterError.set('This photo could not be opened. Choose another photo.');
    }
  }

  protected chooseShape(photoShape: PhotoShape): void {
    this.state.update({ photoShape });
  }

  protected onZoom(event: Event): void {
    const zoom = Number((event.target as HTMLInputElement).value);
    this.state.framing.update((f) => ({
      ...f,
      zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom)),
    }));
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.state.photoLocked()) return;
    const moves: Record<string, [number, number]> = {
      ArrowRight: [PAN_STEP, 0],
      ArrowLeft: [-PAN_STEP, 0],
      ArrowDown: [0, PAN_STEP],
      ArrowUp: [0, -PAN_STEP],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    this.pan(move[0], move[1]);
  }

  protected onPointerDown(event: PointerEvent): void {
    if (this.state.photoLocked()) return;
    this.drag.set({ id: event.pointerId, x: event.clientX, y: event.clientY });
    (event.target as Element).setPointerCapture?.(event.pointerId);
  }

  protected onPointerMove(event: PointerEvent): void {
    const drag = this.drag();
    const box = this.area()?.nativeElement.getBoundingClientRect();
    if (!drag || drag.id !== event.pointerId || !box || box.width === 0) return;
    // Dragging the photo right shows more of its left side.
    this.pan(
      -((event.clientX - drag.x) / box.width) * 2,
      -((event.clientY - drag.y) / box.height) * 2,
    );
    this.drag.set({ id: drag.id, x: event.clientX, y: event.clientY });
  }

  protected endDrag(): void {
    this.drag.set(null);
  }

  protected onAdjust(key: keyof Omit<Adjustments, 'auto'>, event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.state.adjustments.update((a) => ({ ...a, [key]: value }));
  }

  protected toggleAuto(): void {
    this.state.adjustments.update((a) => ({ ...a, auto: !a.auto }));
  }

  /** Puts the photo back as it was chosen: centred at 1x, with no adjustments. */
  protected resetPhoto(): void {
    this.state.framing.set(CENTRED);
    this.state.adjustments.set(NEUTRAL);
  }

  protected toggleLock(): void {
    this.closeTune(false);
    this.state.photoLocked.update((locked) => !locked);
  }

  protected closeTune(focusToggle: boolean): void {
    if (!this.tuneOpen()) return;
    this.tuneOpen.set(false);
    if (focusToggle) this.tuneToggle()?.nativeElement.focus();
  }

  private pan(dx: number, dy: number): void {
    const round = (v: number) => Math.round(Math.min(1, Math.max(-1, v)) * 100) / 100;
    this.state.framing.update((f) => ({
      ...f,
      panX: round(f.panX + dx),
      panY: round(f.panY + dy),
    }));
  }
}

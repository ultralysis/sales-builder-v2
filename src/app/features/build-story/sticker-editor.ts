import { Component, computed, inject, input } from '@angular/core';
import { BuildStoryState } from './build-story-state';
import { Box, SLIDE_HEIGHT, SLIDE_WIDTH, StickerKind, StickerPlacement } from './slide';
import { MAX_STICKERS, STICKER_NAMES, stickerDataUrl } from './stickers';
import { newUuid } from '../../shared/ids/uuid';

const MOVE_STEP = 20;

/** Stickers on the slide: add a smiley or a Christmas tree from their pictures, move and resize each, remove. */
@Component({
  selector: 'sb-sticker-editor',
  template: `
    <div class="stickers">
      <span class="sb-field-label" id="stickers-label"
        >Stickers <span class="stickers__optional">(optional)</span></span
      >
      <p class="sb-helper" data-testid="sticker-help">
        Add one, then drag it anywhere on the slide.
      </p>
      <div class="stickers__add" role="group" aria-labelledby="stickers-label">
        @for (option of options; track option.kind) {
          <button
            type="button"
            class="stickers__option"
            [disabled]="full()"
            (click)="add(option.kind)"
          >
            <span class="sr-only">Add </span>
            <img class="stickers__thumb" [src]="option.image" alt="" width="42" height="42" />
            <span>{{ option.name }}</span>
          </button>
        }
      </div>
      @if (full()) {
        <p class="sb-helper" data-testid="sticker-limit">
          A slide can have up to {{ max }} stickers.
        </p>
      }
      @if (rows().length > 0) {
        <ul class="stickers__list">
          @for (row of rows(); track row.sticker.id) {
            <li class="stickers__item">
              <span class="stickers__name" data-testid="sticker-name">{{ row.name }}</span>
              <span
                class="stickers__move"
                data-testid="sticker-move"
                tabindex="0"
                role="img"
                [attr.aria-label]="'Move ' + row.name + ' with the arrow keys'"
                [attr.aria-describedby]="'sticker-position-' + row.sticker.id"
                (keydown)="onKeydown(row.sticker, $event)"
              >
                <span aria-hidden="true">&#x2725;</span>
              </span>
              <span
                class="stickers__position"
                [id]="'sticker-position-' + row.sticker.id"
                data-testid="sticker-position"
                aria-live="polite"
                >{{ row.position }}</span
              >
              <label class="stickers__size">
                <span class="sr-only">Size of {{ row.name }}</span>
                <input
                  type="range"
                  min="60"
                  max="240"
                  step="10"
                  [value]="row.sticker.size"
                  (input)="resize(row.sticker, $event)"
                />
              </label>
              <button type="button" class="stickers__remove" (click)="remove(row.sticker)">
                Remove<span class="sr-only"> {{ row.name }}</span>
              </button>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .stickers {
      display: grid;
      gap: 6px;
    }
    .stickers__optional {
      color: var(--muted);
      font-weight: 400;
    }
    .sb-helper {
      margin: 0;
    }
    .stickers__add {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 2px;
    }
    .stickers__option {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 7px 9px;
      border: 1px solid var(--control-border);
      border-radius: var(--radius-sm);
      background: var(--page);
      color: var(--ink);
      font: inherit;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .stickers__option:hover:not(:disabled) {
      background: var(--green-tint);
    }
    .stickers__option:disabled {
      cursor: default;
      opacity: 0.55;
    }
    .stickers__option:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 2px;
    }
    .stickers__thumb {
      display: block;
      width: 42px;
      height: 42px;
      padding: 4px;
      background: var(--row);
      box-sizing: border-box;
    }
    .stickers__list {
      display: grid;
      gap: 4px;
      margin: 4px 0 0;
      padding: 0;
      list-style: none;
    }
    .stickers__item {
      display: grid;
      grid-template-columns: minmax(96px, 1fr) auto minmax(110px, 1fr) minmax(70px, 110px) auto;
      gap: 8px;
      align-items: center;
      padding: 5px 8px;
      background: var(--row);
      font-size: 12px;
    }
    .stickers__name {
      font-weight: 700;
    }
    .stickers__position {
      color: var(--muted);
    }
    .stickers__move {
      display: inline-grid;
      place-items: center;
      width: 32px;
      height: 32px;
      border: 1px solid var(--control-border);
      border-radius: var(--radius-sm);
      background: var(--page);
      cursor: move;
    }
    .stickers__move:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 2px;
    }
    .stickers__size input {
      width: 100%;
      accent-color: var(--green-strong);
    }
    .stickers__remove {
      min-height: 32px;
      padding: 0 4px;
      border: 0;
      background: transparent;
      color: var(--green-strong);
      font: inherit;
      font-size: 12px;
      font-weight: 700;
      text-decoration: underline;
      cursor: pointer;
    }
    .stickers__remove:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 2px;
    }
  `,
})
export class StickerEditor {
  /** Where new stickers go: the photo frame. */
  readonly frame = input.required<Box>();

  private readonly state = inject(BuildStoryState);
  protected readonly max = MAX_STICKERS;
  protected readonly options = (['smiley', 'tree'] as const).map((kind) => ({
    kind,
    name: STICKER_NAMES[kind],
    image: stickerDataUrl(kind),
  }));

  protected readonly rows = computed(() =>
    this.state.inputs().stickers.map((sticker, i) => ({
      sticker,
      name: `${STICKER_NAMES[sticker.kind]} ${i + 1}`,
      position: `${Math.round((sticker.x / SLIDE_WIDTH) * 100)}% across, ${Math.round((sticker.y / SLIDE_HEIGHT) * 100)}% down`,
    })),
  );

  protected readonly full = computed(() => this.state.inputs().stickers.length >= MAX_STICKERS);

  protected add(kind: StickerKind): void {
    if (this.full()) return;
    const frame = this.frame();
    const count = this.state.inputs().stickers.length;
    const sticker: StickerPlacement = {
      id: newUuid(),
      kind,
      x: Math.round(frame.x + frame.w - 70 - count * 30),
      y: Math.round(frame.y + 70 + count * 30),
      size: 100,
    };
    this.state.update({ stickers: [...this.state.inputs().stickers, sticker] });
  }

  protected remove(sticker: StickerPlacement): void {
    this.state.update({
      stickers: this.state.inputs().stickers.filter((s) => s.id !== sticker.id),
    });
  }

  protected resize(sticker: StickerPlacement, event: Event): void {
    this.change(sticker.id, { size: Number((event.target as HTMLInputElement).value) });
  }

  protected onKeydown(sticker: StickerPlacement, event: KeyboardEvent): void {
    const moves: Record<string, [number, number]> = {
      ArrowRight: [MOVE_STEP, 0],
      ArrowLeft: [-MOVE_STEP, 0],
      ArrowDown: [0, MOVE_STEP],
      ArrowUp: [0, -MOVE_STEP],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    this.change(sticker.id, { x: sticker.x + move[0], y: sticker.y + move[1] });
  }

  private change(id: string, change: Partial<StickerPlacement>): void {
    this.state.update({
      stickers: this.state
        .inputs()
        .stickers.map((s) => (s.id === id ? clampToSlide({ ...s, ...change }) : s)),
    });
  }
}

/** Keeps a sticker's centre on the slide. */
export function clampToSlide(sticker: StickerPlacement): StickerPlacement {
  return {
    ...sticker,
    x: Math.min(SLIDE_WIDTH, Math.max(0, Math.round(sticker.x))),
    y: Math.min(SLIDE_HEIGHT, Math.max(0, Math.round(sticker.y))),
  };
}

import { Component, computed, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { BuildStoryState } from './build-story-state';
import { CaptionPlacement } from './slide';

export const CAPTION_LIMIT = 120;

/** The highest caption transparency, as in the prototype. */
const MAX_TRANSPARENCY = 90;

/** The caption placements, in the order the placement button moves through them. */
export const PLACEMENTS: { id: CaptionPlacement; label: string; description: string }[] = [
  { id: 'bottom', label: 'bottom on photo', description: 'at the bottom of the photo' },
  { id: 'top', label: 'top on photo', description: 'at the top of the photo' },
  { id: 'above', label: 'above photo', description: 'above the photo' },
  { id: 'below', label: 'below photo', description: 'below the photo' },
];

/**
 * The photo caption: its text, one button that moves it through the four placements, and a colour
 * swatch that opens its background colour and transparency.
 */
@Component({
  selector: 'sb-caption-editor',
  template: `
    <label class="sb-field-label" for="caption-text"
      >Photo caption <span class="caption__optional">(optional)</span></label
    >
    <input
      id="caption-text"
      class="sb-input"
      type="text"
      [maxLength]="limit"
      [placeholder]="example()"
      [value]="inputs().caption"
      (input)="onText($event)"
      aria-describedby="caption-help caption-left"
    />
    <p class="sb-helper caption__help">
      <span id="caption-help">Choose where it sits on the slide.</span>
      <span id="caption-left" data-testid="caption-left">{{ left() }}</span>
    </p>

    <div class="caption__options" (keydown.escape)="closePicker(true)">
      <button
        type="button"
        class="caption__tool"
        [title]="'Caption placement: ' + placement().label"
        (click)="nextPlacement()"
      >
        <span class="glyph" [attr.data-position]="placement().id" aria-hidden="true"><i></i></span>
        <span class="sr-only">Caption placement: {{ placement().label }}. Press to change.</span>
      </button>
      <span class="caption__placement" data-testid="caption-placement" aria-hidden="true">{{
        placementName()
      }}</span>

      <div class="caption__colour">
        <button
          #pickerToggle
          type="button"
          class="caption__tool"
          title="Caption background colour and transparency"
          aria-controls="caption-picker"
          [attr.aria-expanded]="pickerOpen()"
          (click)="pickerOpen.set(!pickerOpen())"
        >
          <span
            class="swatch"
            data-testid="caption-swatch"
            aria-hidden="true"
            [style.background-color]="inputs().captionColor"
          ></span>
          <span class="sr-only">Caption background colour and transparency</span>
        </button>
        @if (pickerOpen()) {
          <div id="caption-picker" class="picker" role="group" aria-label="Caption background">
            <label class="picker__colour" for="caption-colour">
              <span><span class="sr-only">Caption background </span>Colour</span>
              <input
                id="caption-colour"
                type="color"
                [value]="inputs().captionColor"
                (input)="onColour($event)"
              />
            </label>
            <label class="picker__range">
              <span>Transparency</span>
              <output data-testid="transparency-value">{{ transparency() }}%</output>
              <input
                type="range"
                min="0"
                [max]="maxTransparency"
                step="1"
                [value]="transparency()"
                (input)="onTransparency($event)"
              />
            </label>
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .caption__optional {
      color: var(--muted);
      font-weight: 400;
    }
    .sb-input {
      min-height: 42px;
    }
    .caption__help {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 4px 12px;
      margin: 5px 0 0;
    }
    .caption__options {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 8px;
    }
    .caption__tool {
      display: grid;
      place-items: center;
      width: 38px;
      height: 36px;
      padding: 4px;
      border: 1px solid var(--control-border);
      border-radius: 8px;
      background: var(--page);
      cursor: pointer;
    }
    .caption__tool:hover,
    .caption__tool[aria-expanded='true'] {
      border-color: var(--green-strong);
      background: var(--green-tint);
    }
    .caption__tool:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 2px;
    }
    .caption__placement {
      flex: 1;
      color: var(--muted);
      font-size: 12px;
      font-weight: 700;
    }
    .glyph {
      position: relative;
      display: block;
      width: 24px;
      height: 22px;
    }
    .glyph::before {
      content: '';
      position: absolute;
      top: 2px;
      left: 3px;
      width: 18px;
      height: 18px;
      border: 1.5px solid #6b7889;
      border-radius: 3px;
      background: #f6f8fa;
      box-sizing: border-box;
    }
    .glyph i {
      position: absolute;
      z-index: 1;
      left: 5px;
      width: 14px;
      height: 4px;
      border-radius: 2px;
      background: var(--green-strong);
    }
    .glyph[data-position='top'] i {
      top: 4px;
    }
    .glyph[data-position='bottom'] i {
      bottom: 4px;
    }
    .glyph[data-position='above'] i {
      top: 0;
    }
    .glyph[data-position='below'] i {
      bottom: 0;
    }
    .caption__colour {
      position: relative;
    }
    .swatch {
      display: block;
      width: 24px;
      height: 22px;
      border: 1px solid #8a949f;
      border-radius: 4px;
    }
    .picker {
      position: absolute;
      z-index: 20;
      top: 42px;
      right: 0;
      width: 230px;
      padding: 12px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--page);
      box-shadow: 0 10px 26px rgb(29 39 52 / 16%);
    }
    .picker__colour {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 12px;
      font-weight: 700;
    }
    .picker__colour input {
      width: 48px;
      height: 34px;
      padding: 2px;
      border: 1px solid var(--control-border);
      border-radius: 7px;
      background: var(--page);
    }
    .picker__range {
      display: grid;
      grid-template-columns: 1fr auto;
      align-items: center;
      margin-top: 10px;
      font-size: 12px;
      font-weight: 700;
    }
    .picker__range output {
      font-weight: 400;
    }
    .picker__range input {
      grid-column: 1 / -1;
      width: 100%;
      margin: 7px 0 0;
      accent-color: var(--green-strong);
    }
  `,
})
export class CaptionEditor {
  /** The preset's caption example. */
  readonly example = input.required<string>();

  protected readonly state = inject(BuildStoryState);
  protected readonly inputs = this.state.inputs;
  protected readonly limit = CAPTION_LIMIT;
  protected readonly maxTransparency = MAX_TRANSPARENCY;
  private readonly pickerToggle = viewChild<ElementRef<HTMLButtonElement>>('pickerToggle');

  protected readonly pickerOpen = signal(false);

  protected readonly placement = computed(
    () => PLACEMENTS.find((p) => p.id === this.inputs().captionPlacement) ?? PLACEMENTS[0],
  );
  protected readonly placementName = computed(() => {
    const label = this.placement().label;
    return label.charAt(0).toUpperCase() + label.slice(1);
  });
  protected readonly transparency = computed(() => 100 - this.inputs().captionOpacity);

  protected readonly left = computed(() => {
    const left = CAPTION_LIMIT - this.inputs().caption.length;
    return `${left} ${left === 1 ? 'character' : 'characters'} left`;
  });

  protected onText(event: Event): void {
    this.state.update({ caption: (event.target as HTMLInputElement).value });
  }

  protected nextPlacement(): void {
    const at = PLACEMENTS.findIndex((p) => p.id === this.placement().id);
    this.state.update({ captionPlacement: PLACEMENTS[(at + 1) % PLACEMENTS.length].id });
  }

  protected onColour(event: Event): void {
    this.state.update({ captionColor: (event.target as HTMLInputElement).value });
  }

  protected onTransparency(event: Event): void {
    const transparency = Math.min(
      MAX_TRANSPARENCY,
      Math.max(0, Number((event.target as HTMLInputElement).value)),
    );
    this.state.update({ captionOpacity: 100 - transparency });
  }

  protected closePicker(focusToggle: boolean): void {
    if (!this.pickerOpen()) return;
    this.pickerOpen.set(false);
    if (focusToggle) this.pickerToggle()?.nativeElement.focus();
  }
}

import { Component, computed, inject, input } from '@angular/core';
import { BuildStoryState } from './build-story-state';
import { CaptionPlacement } from './slide';

export const CAPTION_LIMIT = 120;

export const PLACEMENTS: { id: CaptionPlacement; label: string; description: string }[] = [
  { id: 'bottom', label: 'Bottom of photo', description: 'at the bottom of the photo' },
  { id: 'top', label: 'Top of photo', description: 'at the top of the photo' },
  { id: 'above', label: 'Above photo', description: 'above the photo' },
  { id: 'below', label: 'Below photo', description: 'below the photo' },
];

/** The photo caption: its text, where it sits, and its background colour and transparency. */
@Component({
  selector: 'sb-caption-editor',
  template: `
    <div class="caption">
      <label class="sb-field-label" for="caption-text">Photo caption</label>
      <input
        id="caption-text"
        class="sb-input"
        type="text"
        [maxLength]="limit"
        [placeholder]="example()"
        [value]="inputs().caption"
        (input)="onText($event)"
        aria-describedby="caption-left"
      />
      <p class="sb-helper" id="caption-left">{{ left() }}</p>

      <span class="sb-field-label" id="caption-placement-label">Caption position</span>
      <div class="segmented" role="group" aria-labelledby="caption-placement-label">
        @for (placement of placements; track placement.id) {
          <button
            type="button"
            [attr.aria-pressed]="inputs().captionPlacement === placement.id"
            (click)="state.update({ captionPlacement: placement.id })"
          >
            {{ placement.label }}
          </button>
        }
      </div>

      <div class="caption__style">
        <label class="caption__colour">
          <span>Caption background</span>
          <input type="color" [value]="inputs().captionColor" (input)="onColour($event)" />
        </label>
        <label class="caption__range">
          <span>Transparency</span>
          <input type="range" min="0" max="80" step="1" [value]="100 - inputs().captionOpacity" (input)="onTransparency($event)" />
          <output data-testid="transparency-value">{{ 100 - inputs().captionOpacity }}%</output>
        </label>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .caption {
      display: grid;
      gap: 6px;
    }
    .sb-helper {
      margin: 0;
    }
    .segmented {
      display: flex;
      flex-wrap: wrap;
      border: 1px solid var(--control-border);
      border-radius: var(--radius-sm);
      overflow: hidden;
    }
    .segmented button {
      flex: 1 1 auto;
      min-height: 40px;
      padding: 8px 10px;
      border: 0;
      border-right: 1px solid var(--control-border);
      background: var(--page);
      color: var(--ink);
      font: inherit;
      font-size: 13px;
      cursor: pointer;
    }
    .segmented button:last-child {
      border-right: 0;
    }
    .segmented button[aria-pressed='true'] {
      background: var(--selected);
      color: var(--on-green);
      font-weight: 700;
    }
    .segmented button:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: -3px;
      box-shadow: inset 0 0 0 5px var(--page);
    }
    .caption__style {
      display: flex;
      flex-wrap: wrap;
      gap: 12px 20px;
      align-items: center;
      margin-top: 4px;
      font-size: 14px;
    }
    .caption__colour,
    .caption__range {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .caption__colour input {
      width: 44px;
      height: 32px;
      padding: 0;
      border: 1px solid var(--control-border);
      border-radius: var(--radius-sm);
      background: var(--page);
    }
    .caption__range input {
      accent-color: var(--green-strong);
    }
    .caption__range output {
      min-width: 40px;
      color: var(--muted);
    }
  `,
})
export class CaptionEditor {
  /** The preset's caption example. */
  readonly example = input.required<string>();

  protected readonly state = inject(BuildStoryState);
  protected readonly inputs = this.state.inputs;
  protected readonly placements = PLACEMENTS;
  protected readonly limit = CAPTION_LIMIT;

  protected readonly left = computed(() => {
    const left = CAPTION_LIMIT - this.inputs().caption.length;
    return `${left} ${left === 1 ? 'character' : 'characters'} left`;
  });

  protected onText(event: Event): void {
    this.state.update({ caption: (event.target as HTMLInputElement).value });
  }

  protected onColour(event: Event): void {
    this.state.update({ captionColor: (event.target as HTMLInputElement).value });
  }

  protected onTransparency(event: Event): void {
    this.state.update({ captionOpacity: 100 - Number((event.target as HTMLInputElement).value) });
  }
}

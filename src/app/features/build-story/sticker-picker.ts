import { Component, ElementRef, inject, input, output } from '@angular/core';
import { StickerCatalogue } from './sticker-catalogue';
import { Sticker } from './stickers';

/** The offered stickers as picture buttons, or why they are not there yet. */
@Component({
  selector: 'sb-sticker-picker',
  host: { role: 'group', tabindex: '-1' },
  template: `
    @if (catalogue.offered().length > 0) {
      <p class="sb-helper" data-testid="sticker-help">
        Add one, then drag it anywhere on the slide.
      </p>
      <div class="options">
        @for (sticker of catalogue.offered(); track sticker.key) {
          <button type="button" class="option" [disabled]="full()" (click)="pick.emit(sticker)">
            <span class="sr-only">Add </span>
            <img class="option__thumb" [src]="sticker.image" alt="" width="42" height="42" />
            <span class="option__name">{{ sticker.name }}</span>
          </button>
        }
      </div>
    }
    <div class="status" role="status">
      @if (catalogue.loading()) {
        <p class="sb-helper">Loading the stickers...</p>
      } @else if (catalogue.failed()) {
        <p class="status__error">This project's stickers could not be loaded.</p>
      }
    </div>
    @if (catalogue.failed()) {
      <button type="button" class="sb-button" (click)="retry()">
        Try again<span class="sr-only"> to load the stickers</span>
      </button>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    :host:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 2px;
    }
    .sb-helper {
      margin: 0;
    }
    .options {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
      gap: 8px;
      margin-top: 8px;
    }
    .option {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      padding: 7px 9px;
      border: 1px solid var(--control-border);
      border-radius: var(--radius-sm);
      background: var(--page);
      color: var(--ink);
      font: inherit;
      font-size: 12px;
      font-weight: 700;
      text-align: left;
      cursor: pointer;
    }
    .option:hover:not(:disabled) {
      background: var(--green-tint);
    }
    .option:disabled {
      cursor: default;
      opacity: 0.55;
    }
    .option:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 2px;
    }
    .option__thumb {
      display: block;
      flex: none;
      width: 42px;
      height: 42px;
      padding: 4px;
      background: var(--row);
      box-sizing: border-box;
      object-fit: contain;
    }
    .option__name {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .status__error {
      margin: 8px 0;
      color: var(--danger-fg);
      font-size: 12px;
    }
  `,
})
export class StickerPicker {
  /** The slide has as many stickers as it can. */
  readonly full = input(false);
  readonly pick = output<Sticker>();

  protected readonly catalogue = inject(StickerCatalogue);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** The button goes away while the stickers load, so the focus moves to the group. */
  protected retry(): void {
    this.catalogue.retry();
    this.host.nativeElement.focus();
  }
}

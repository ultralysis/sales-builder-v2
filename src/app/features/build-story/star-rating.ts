import { Component, ElementRef, input, model, viewChildren } from '@angular/core';

/**
 * A 1 to 5 star rating as a radio group: tap a star, or use the arrow keys (Right and Up raise,
 * Left and Down lower, Home and End go to 1 and 5). 0 means not rated.
 */
@Component({
  selector: 'sb-star-rating',
  template: `
    <div class="rating" role="radiogroup" [attr.aria-label]="label()">
      @for (star of stars; track star) {
        <button
          #star
          type="button"
          role="radio"
          class="rating__star"
          [class.rating__star--on]="star <= value()"
          [attr.aria-checked]="value() === star"
          [attr.aria-label]="star + ' out of 5 stars'"
          [tabIndex]="star === tabStop() ? 0 : -1"
          (click)="choose(star)"
          (keydown)="onKeydown($event)"
        >
          <span aria-hidden="true">&#9733;</span>
        </button>
      }
    </div>
  `,
  styles: `
    .rating {
      display: inline-flex;
      gap: 4px;
    }
    .rating__star {
      width: 40px;
      height: 40px;
      padding: 0;
      border: 1px solid var(--control-border);
      border-radius: var(--radius-sm);
      background: var(--page);
      color: #8a8f96;
      font-size: 22px;
      line-height: 1;
      cursor: pointer;
    }
    .rating__star--on {
      border-color: #a86b00;
      background: #fff4d6;
      color: #a86b00;
    }
    .rating__star:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 2px;
    }
  `,
})
export class StarRating {
  readonly label = input.required<string>();
  readonly value = model(0);

  protected readonly stars = [1, 2, 3, 4, 5];
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('star');

  /** The one star in the tab order: the chosen one, or the first when not rated. */
  protected tabStop(): number {
    return this.value() === 0 ? 1 : this.value();
  }

  protected choose(star: number): void {
    this.value.set(star);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const current = this.value();
    const next: Record<string, number> = {
      ArrowRight: Math.min(5, current + 1),
      ArrowUp: Math.min(5, current + 1),
      ArrowLeft: Math.max(1, current - 1),
      ArrowDown: Math.max(1, current - 1),
      Home: 1,
      End: 5,
    };
    const star = next[event.key];
    if (star === undefined) return;
    event.preventDefault();
    this.value.set(star);
    this.buttons()[star - 1]?.nativeElement.focus();
  }
}

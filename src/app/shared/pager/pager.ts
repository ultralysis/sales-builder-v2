import { Component, computed, input, output } from '@angular/core';
import { pageItems } from './page-items';

/** Previous, the page numbers and Next, for a list shown a page at a time. */
@Component({
  selector: 'sb-pager',
  template: `
    <nav class="pager" [attr.aria-label]="label()">
      <button
        type="button"
        class="pager__step pager__step--previous"
        [disabled]="page() === 1"
        (click)="pageChange.emit(page() - 1)"
      >
        Previous
      </button>
      <ul class="pager__pages">
        @for (item of items(); track $index) {
          @if (item === 'gap') {
            <li class="pager__gap" data-testid="page-item" aria-hidden="true">…</li>
          } @else {
            <li>
              <button
                type="button"
                class="pager__page"
                data-testid="page-item"
                [attr.aria-current]="item === page() ? 'page' : null"
                (click)="pageChange.emit(item)"
              >
                <span class="sr-only">Page </span>{{ item }}
              </button>
            </li>
          }
        }
      </ul>
      <button
        type="button"
        class="pager__step pager__step--next"
        [disabled]="page() === count()"
        (click)="pageChange.emit(page() + 1)"
      >
        Next
      </button>
    </nav>
  `,
  styles: `
    .pager {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .pager__pages {
      display: flex;
      gap: 4px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    button {
      min-width: 44px;
      min-height: 44px;
      padding: 8px 12px;
      border: 1px solid var(--border);
      border-radius: 3px;
      background: var(--page);
      color: var(--green-strong);
      font: inherit;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
    }
    button:hover:not(:disabled) {
      background: var(--green-tint);
    }
    button:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 2px;
    }
    button:disabled {
      color: var(--muted);
      cursor: not-allowed;
      opacity: 0.6;
    }
    .pager__page[aria-current='page'] {
      border-color: var(--green-strong);
      background: var(--green-strong);
      color: var(--on-green);
    }
    .pager__step--previous::before {
      content: '\\2190\\00a0' / '';
    }
    .pager__step--next::after {
      content: '\\00a0\\2192' / '';
    }
    .pager__gap {
      display: grid;
      place-items: center;
      min-width: 24px;
      color: var(--muted);
    }
  `,
})
export class Pager {
  /** The current page, from 1. */
  readonly page = input.required<number>();
  readonly count = input.required<number>();
  /** Names the navigation landmark, for example "Store pages". */
  readonly label = input.required<string>();
  readonly pageChange = output<number>();

  protected readonly items = computed(() => pageItems(this.page(), this.count()));
}

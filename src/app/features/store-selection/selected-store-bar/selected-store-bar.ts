import { Component, input, output } from '@angular/core';
import { Store } from '../../../core/api/tabapp-v2.types';

/** The chosen store and the Continue action at the foot of Step 1. */
@Component({
  selector: 'sb-selected-store-bar',
  template: `
    <section class="bar" aria-labelledby="selected-store-title">
      <div>
        <h2 id="selected-store-title" class="bar__title">Selected store</h2>
        <p class="bar__name" aria-live="polite" data-testid="selected-store">
          @if (store(); as s) {
            {{ s.customer }} - {{ s.name }}
            <span class="bar__meta">Store {{ s.sno }}</span>
          } @else {
            Choose a store to continue
          }
        </p>
      </div>
      <button type="button" class="sb-button sb-button--primary" [disabled]="!store()" (click)="continue.emit()">
        Continue with this store <span aria-hidden="true">&rarr;</span>
      </button>
    </section>
  `,
  styles: `
    :host {
      position: sticky;
      bottom: 0;
      z-index: 2;
      display: block;
      padding-bottom: 8px;
      background: linear-gradient(to bottom, transparent, var(--page) 24px);
    }
    .bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 15px;
      margin-top: 16px;
      padding: 13px 15px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--green-tint);
    }
    .bar__title {
      margin: 0 0 4px;
      color: var(--green-strong);
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .bar__name {
      margin: 0;
      font-weight: 700;
    }
    .bar__meta {
      display: block;
      color: var(--muted);
      font-size: 13px;
      font-weight: 400;
    }
    @media (max-width: 650px) {
      .bar {
        flex-direction: column;
        align-items: stretch;
      }
    }
  `,
})
export class SelectedStoreBar {
  readonly store = input<Store | null>(null);
  readonly continue = output();
}

import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { STEPS, StepId, StoryFlow } from '../../flow/story-flow';

/** Stands in for Steps 2 and 3 until they are built: names the chosen store and offers a way back. */
@Component({
  selector: 'sb-step-placeholder',
  imports: [RouterLink],
  template: `
    <header class="intro">
      <p class="intro__eyebrow">Step {{ number() }} - {{ label() }}</p>
      <h1>{{ label() }}</h1>
      <p class="intro__lead">This step is coming soon.</p>
    </header>

    @if (flow.store(); as store) {
      <section class="sb-panel" aria-labelledby="chosen-store-title">
        <div class="sb-panel__head">
          <h2 id="chosen-store-title">Your store</h2>
        </div>
        <div class="sb-panel__body chosen">
          <dl>
            <div>
              <dt>Customer</dt>
              <dd>{{ store.customer }}</dd>
            </div>
            <div>
              <dt>Store</dt>
              <dd>{{ store.name }}</dd>
            </div>
            <div>
              <dt>Store number</dt>
              <dd>{{ store.sno }}</dd>
            </div>
          </dl>
          <a class="sb-button" routerLink="/store">
            <span aria-hidden="true">&larr;</span> Change store
          </a>
        </div>
      </section>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .intro {
      margin: 0 0 20px;
      padding: 14px 16px;
      border-bottom: 2px solid var(--rule);
      background: var(--panel);
    }
    .intro h1 {
      margin: 5px 0;
      font-size: clamp(26px, 3vw, 34px);
      line-height: 1.1;
    }
    .intro__eyebrow {
      margin: 0;
      color: var(--green-strong);
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .intro__lead {
      margin: 0;
      color: var(--muted);
      font-size: 16px;
    }
    .chosen {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    dl {
      display: flex;
      flex-wrap: wrap;
      gap: 12px 32px;
      margin: 0;
    }
    dt {
      color: var(--muted);
      font-size: 12px;
      font-weight: 700;
    }
    dd {
      margin: 2px 0 0;
      font-size: 16px;
      font-weight: 700;
    }
  `,
})
export class StepPlaceholder {
  protected readonly flow = inject(StoryFlow);

  /** From the route's data. */
  readonly step = input.required<StepId>();

  protected readonly number = computed(() => STEPS.findIndex((s) => s.id === this.step()) + 1);
  protected readonly label = computed(() => STEPS.find((s) => s.id === this.step())?.label ?? '');
}

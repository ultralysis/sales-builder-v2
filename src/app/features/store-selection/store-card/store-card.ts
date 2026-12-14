import { Component, computed, input, output } from '@angular/core';
import { Store } from '../../../core/api/tabapp-v2.types';
import { customerBadge, customerMonogram } from '../customer-badge';

/** One store as a radio option: customer badge in the customer's colour, store name and number. */
@Component({
  selector: 'sb-store-card',
  templateUrl: './store-card.html',
  styleUrl: './store-card.scss',
})
export class StoreCard {
  readonly store = input.required<Store>();
  readonly selected = input(false);
  /** Radio group name shared by all cards of a list. */
  readonly group = input.required<string>();
  readonly choose = output();

  protected readonly badge = computed(() => customerBadge(this.store().customerColor));
  protected readonly monogram = computed(() => customerMonogram(this.store().customer));
}

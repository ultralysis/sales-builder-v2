import { NgOptimizedImage } from '@angular/common';
import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { Store } from '../../../core/api/tabapp-v2.types';
import { customerLogo } from '../customer-badge';

/**
 * One store as a radio option: the customer's logo image, or its name badge (name in its colour,
 * underlined) when there is no logo or it fails to load, then the store name and number.
 */
@Component({
  selector: 'sb-store-card',
  imports: [NgOptimizedImage],
  templateUrl: './store-card.html',
  styleUrl: './store-card.scss',
})
export class StoreCard {
  readonly store = input.required<Store>();
  readonly selected = input(false);
  /** Radio group name shared by all cards of a list. */
  readonly group = input.required<string>();
  readonly choose = output();

  /** The logo image failed to load; reset when the card shows another store. */
  private readonly logoFailed = linkedSignal({ source: this.store, computation: () => false });
  protected readonly logoImage = computed(() =>
    this.logoFailed() ? null : this.store().customerLogo,
  );

  protected onLogoError(): void {
    this.logoFailed.set(true);
  }

  protected readonly logo = computed(() =>
    customerLogo(this.store().customer, this.store().customerColor),
  );
}

import { Combobox, ComboboxPopup, ComboboxWidget } from '@angular/aria/combobox';
import { Listbox, Option } from '@angular/aria/listbox';
import {
  afterRenderEffect,
  Component,
  computed,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { suggestTerritories } from '../territory-match';

/**
 * Territory code entry: a searchable dropdown of the project's codes (an ARIA combobox from
 * Angular Aria), and the remember-on-this-tablet option. The list is rendered inside the field's
 * wrapper, directly under the input, so it stays within the page in every browser.
 */
@Component({
  selector: 'sb-territory-field',
  imports: [Combobox, ComboboxPopup, ComboboxWidget, Listbox, Option],
  templateUrl: './territory-field.html',
  styleUrl: './territory-field.scss',
})
export class TerritoryField {
  readonly codes = input.required<readonly string[]>();
  readonly text = model.required<string>();
  readonly remember = model.required<boolean>();
  /** The entered code matches none of the project's codes. */
  readonly unknown = input(false);
  /** The code remembered on this tablet, offered as a chip; null for none. */
  readonly recent = input<string | null>(null);
  readonly useRecent = output();

  protected readonly expanded = signal(false);
  protected readonly chosen = signal<string[]>([]);
  protected readonly suggestions = computed(() => suggestTerritories(this.codes(), this.text()));

  private readonly combobox = viewChild(Combobox);
  private readonly listbox = viewChild(Listbox);

  constructor() {
    afterRenderEffect(() => {
      if (this.expanded()) this.listbox()?.scrollActiveItemIntoView();
    });
  }

  protected open(): void {
    this.expanded.set(true);
  }

  /** Puts the chosen code in the field, closes the list and keeps focus in the field. */
  protected commit(): void {
    const [code] = this.chosen();
    if (code !== undefined) this.text.set(code);
    this.expanded.set(false);
    this.combobox()?.element.focus();
  }

  protected onRememberChange(event: Event): void {
    this.remember.set((event.target as HTMLInputElement).checked);
  }
}

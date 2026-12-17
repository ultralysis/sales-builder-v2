import { Store } from '../../core/api/tabapp-v2.types';

/**
 * Full-mode filtering in the browser: the text anywhere in customer name, store name or store number
 * (ignoring case), and the customer, both at once. Order is kept.
 */
export function filterStores(
  stores: readonly Store[],
  text: string,
  customer: number | null,
): Store[] {
  const needle = text.trim().toLowerCase();
  return stores.filter(
    (store) =>
      (customer === null || store.gid === customer) &&
      (needle === '' ||
        [store.customer, store.name, store.sno].some((field) =>
          field.toLowerCase().includes(needle),
        )),
  );
}

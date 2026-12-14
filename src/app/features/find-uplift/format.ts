/** Number and date formats of Step 2 (and the story slide), in British English. */

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const WHOLE = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });

/** "2026-07-03" as "3 Jul 2026". */
export function formatWeekEnding(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return DATE.format(new Date(Date.UTC(year, month - 1, day)));
}

/** A sales value in whole currency units, for example "£1,234" or "-£53". */
export function formatMoney(value: number, currencySign: string): string {
  const rounded = Math.round(value);
  return `${rounded < 0 ? '-' : ''}${currencySign}${WHOLE.format(Math.abs(rounded))}`;
}

/** A number of units, for example "1,234 units". */
export function formatUnits(value: number): string {
  const rounded = Math.round(value);
  return `${WHOLE.format(rounded)} ${Math.abs(rounded) === 1 ? 'unit' : 'units'}`;
}

/** A percentage with its sign, for example "+50%" or "-3%". */
export function formatPercent(value: number): string {
  const rounded = Math.round(value);
  return `${rounded > 0 ? '+' : ''}${rounded}%`;
}

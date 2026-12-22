import { Store } from '../../core/api/tabapp-v2.types';
import { Activity } from '../../flow/story-flow';
import { formatMoney, formatPercent, formatUnits, formatWeekEnding } from '../find-uplift/format';
import { periods } from '../find-uplift/uplift';
import { customerLogo } from '../store-selection/customer-badge';
import { SlideFacts } from './slide';

/** "CARMARTHEN EXTRA" as "Carmarthen Extra"; codes and sizes such as "T6", "KP" and "750ML" stay as they are. */
function readable(name: string): string {
  if (/\p{Ll}/u.test(name)) return name;
  return name.replace(/\d*\p{Lu}[\p{Lu}']*\d*/gu, (word) => {
    if (/\d/.test(word)) return word;
    const [stem, ...endings] = word.split("'");
    const isCode = stem.length > 1 && stem !== 'ST' && !/[AEIOUY\u00c0-\u00de]/.test(stem);
    const start = isCode ? stem : stem[0] + stem.slice(1).toLowerCase();
    // "O'NEILL" keeps its second capital, "KELLOGG'S" does not.
    return [
      start,
      ...endings.map((e) => (e.length > 1 ? e[0] + e.slice(1).toLowerCase() : e.toLowerCase())),
    ].join("'");
  });
}

/**
 * What the slide shows from Steps 1 and 2: the store, the scope, the period, the Step 2 figures and
 * the weeks its chart showed.
 */
export function slideFacts(store: Store, activity: Activity, currencySign: string): SlideFacts {
  const dates = activity.series.map((week) =>
    formatWeekEnding(week.endDate).replace('Sept', 'Sep'),
  );
  const { before, after } = periods(activity.series.length, activity.weekIndex, activity.window);
  const { upliftPercent, addedValue, beforeAverage, afterAverage } = activity.figures;
  const isValue = activity.metric === 'value';
  const amount = (value: number) =>
    isValue ? formatMoney(value, currencySign) : formatUnits(value);
  const { start, end } = activity.shown;
  const mark = customerLogo(store.customer, store.customerColor);
  return {
    customer: store.customer,
    customerMark: { text: mark.text, color: mark.color },
    store: readable(store.name),
    storeNumber: store.sno,
    scopeTitle: readable(activity.title),
    periodText: `${dates[before.start] ?? dates[activity.weekIndex]} - ${dates[after.end - 1]}`,
    upliftText: upliftPercent === null ? null : formatPercent(upliftPercent).replace('+', ''),
    addedText: addedValue === null ? null : amount(addedValue),
    addedLabel: isValue ? 'INCREMENTAL VALUE' : 'INCREMENTAL UNITS',
    beforeText: amount(beforeAverage),
    afterText: amount(afterAverage),
    series: activity.series.slice(start, end).map((week) => week[activity.metric]),
    // The period above the chart gives the year.
    labels: dates.slice(start, end).map((date) => date.replace(/ \d{4}$/, '')),
    split: activity.weekIndex - start,
  };
}

/** One key per activity: another store, week, scope, metric or window starts a new story. */
export function activityKey(store: Store, activity: Activity): string {
  return JSON.stringify([
    store.gid,
    store.sno,
    activity.week.year,
    activity.week.week,
    activity.metric,
    activity.level,
    activity.items,
    activity.window,
  ]);
}

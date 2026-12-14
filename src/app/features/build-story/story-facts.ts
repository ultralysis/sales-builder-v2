import { Store } from '../../core/api/tabapp-v2.types';
import { Activity } from '../../flow/story-flow';
import { formatMoney, formatPercent, formatUnits, formatWeekEnding } from '../find-uplift/format';
import { periods } from '../find-uplift/uplift';
import { SlideFacts } from './slide';

/** What the slide shows from Steps 1 and 2: the store, the scope, the period and the Step 2 figures. */
export function slideFacts(store: Store, activity: Activity, currencySign: string): SlideFacts {
  const labels = activity.series.map((week) => formatWeekEnding(week.endDate));
  const { before, after } = periods(activity.series.length, activity.weekIndex, activity.window);
  const { upliftPercent, addedValue } = activity.figures;
  const isValue = activity.metric === 'value';
  return {
    customer: store.customer,
    store: store.name,
    scopeTitle: activity.title,
    periodText: `${labels[before.start] ?? labels[activity.weekIndex]} to ${labels[after.end - 1]}`,
    upliftText: upliftPercent === null ? null : formatPercent(upliftPercent),
    addedText: addedValue === null ? null : isValue ? formatMoney(addedValue, currencySign) : String(Math.round(addedValue)),
    addedUnitsSuffix: isValue ? '' : formatUnits(addedValue ?? 0).replace(/^[-\d,]+/, ''),
    series: activity.series.map((week) => week[activity.metric]),
    labels,
    split: activity.weekIndex,
    firstLabel: labels[0] ?? '',
    lastLabel: labels[labels.length - 1] ?? '',
  };
}

/** One key per activity: another store, week, scope, metric or window starts a new story. */
export function activityKey(store: Store, activity: Activity): string {
  return JSON.stringify([store.gid, store.sno, activity.week.year, activity.week.week, activity.metric, activity.level, activity.items, activity.window]);
}

import { figures } from '../app/features/find-uplift/uplift';
import { Activity } from '../app/flow/story-flow';
import { sampleStoreWeeks } from './sample-data';

/** The activity Step 2 hands to Step 3 for the sample store: week index 30, a 4-week window, whole store. */
export function sampleActivity(change: Partial<Activity> = {}): Activity {
  const series = sampleStoreWeeks();
  return {
    weekIndex: 30,
    week: series[30],
    series,
    metric: 'value',
    level: null,
    items: [],
    window: 4,
    shown: { start: 26, end: 34 },
    title: 'All store sales',
    figures: figures(
      series.map((w) => w.value),
      30,
      4,
    ),
    ...change,
  };
}

/**
 * The uplift maths of Step 2, in one place so Step 3's slide shows the same figures.
 * Weeks are indexes into the 52-week series, oldest first.
 */

/** Half-open week range: start included, end excluded. */
export interface WeekRange {
  start: number;
  end: number;
}

export interface Periods {
  /** The weeks before the inspected week. */
  before: WeekRange;
  /** The inspected week and the weeks after it. */
  after: WeekRange;
}

export interface Figures {
  beforeWeeks: number;
  afterWeeks: number;
  beforeAverage: number;
  afterAverage: number;
  /** (after average - before average) / before average, in percent; null when not available. */
  upliftPercent: number | null;
  /** (after average - before average) x after weeks; null without weeks on either side. */
  addedValue: number | null;
}

export interface Rise {
  index: number;
  /** The week's sales minus the average of the 3 weeks before it. */
  increase: number;
  previousAverage: number;
  /** The increase as a percentage of that average; null when the average is 0. */
  percent: number | null;
}

/**
 * The before and after periods of an inspected week: by default every week each side;
 * with a window, at most that many weeks each side, within the weeks there are.
 */
export function periods(length: number, index: number, window: number | null): Periods {
  const span = window ?? length;
  return {
    before: { start: Math.max(0, index - span), end: index },
    after: { start: index, end: Math.min(length, index + span) },
  };
}

/** The before and after averages of an inspected week and the uplift they give. */
export function figures(series: readonly number[], index: number, window: number | null): Figures {
  const { before, after } = periods(series.length, index, window);
  const beforeWeeks = before.end - before.start;
  const afterWeeks = after.end - after.start;
  const beforeAverage = average(series, before);
  const afterAverage = average(series, after);
  const hasBoth = beforeWeeks > 0 && afterWeeks > 0;
  return {
    beforeWeeks,
    afterWeeks,
    beforeAverage,
    afterAverage,
    upliftPercent: hasBoth && beforeAverage !== 0 ? ((afterAverage - beforeAverage) / beforeAverage) * 100 : null,
    addedValue: hasBoth ? (afterAverage - beforeAverage) * afterWeeks : null,
  };
}

/** The week, from the fourth on, with the biggest increase over the average of the 3 weeks before it. */
export function largestRise(series: readonly number[]): Rise | null {
  let best: Rise | null = null;
  for (let index = 3; index < series.length; index++) {
    const previousAverage = (series[index - 1] + series[index - 2] + series[index - 3]) / 3;
    const increase = series[index] - previousAverage;
    if (best === null || increase > best.increase) {
      best = { index, increase, previousAverage, percent: previousAverage !== 0 ? (increase / previousAverage) * 100 : null };
    }
  }
  return best;
}

function average(series: readonly number[], range: WeekRange): number {
  const count = range.end - range.start;
  if (count <= 0) return 0;
  let sum = 0;
  for (let i = range.start; i < range.end; i++) sum += series[i];
  return sum / count;
}

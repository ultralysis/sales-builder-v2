import { figures, largestRise, periods } from './uplift';

describe('periods', () => {
  it('takes every week before the inspected week, and the inspected week and every week after it, by default', () => {
    expect(periods(52, 30, null)).toEqual({ before: { start: 0, end: 30 }, after: { start: 30, end: 52 } });
  });

  it('takes at most the window size each side', () => {
    // Inspecting week 30 with a 4-week window: before weeks 26 to 29, after weeks 30 to 33.
    expect(periods(52, 30, 4)).toEqual({ before: { start: 26, end: 30 }, after: { start: 30, end: 34 } });
  });

  it('keeps each side within the weeks there are', () => {
    // Week 2 with a 5-week window: only weeks 0 and 1 before it.
    expect(periods(52, 2, 5)).toEqual({ before: { start: 0, end: 2 }, after: { start: 2, end: 7 } });
    expect(periods(52, 50, 5)).toEqual({ before: { start: 45, end: 50 }, after: { start: 50, end: 52 } });
  });
});

describe('figures', () => {
  it('computes the uplift and added value from the averages, also for uneven periods', () => {
    // 2 weeks before averaging 100, 5 weeks after averaging 130: uplift 30%, added value (130 - 100) x 5.
    const series = [90, 110, 130, 130, 130, 130, 130];

    expect(figures(series, 2, null)).toEqual({
      beforeWeeks: 2,
      afterWeeks: 5,
      beforeAverage: 100,
      afterAverage: 130,
      upliftPercent: 30,
      addedValue: 150,
    });
  });

  it('has no uplift percentage when the before average is 0', () => {
    const result = figures([0, 0, 50, 70], 2, null);

    expect(result.upliftPercent).toBeNull();
    expect(result.addedValue).toBe(120);
  });

  it('has no uplift or added value when there are no weeks before', () => {
    const result = figures([40, 50, 60], 0, null);

    expect(result.beforeWeeks).toBe(0);
    expect(result.upliftPercent).toBeNull();
    expect(result.addedValue).toBeNull();
  });
});

describe('largestRise', () => {
  it('finds the week, from the fourth week on, with the biggest increase over its previous 3-week average', () => {
    const series = [10, 10, 10, 12, 30, 11, 10, 25];

    // Week 4: 30 - average(10, 10, 12) = 30 - 10.67.
    const rise = largestRise(series);
    expect(rise?.index).toBe(4);
    expect(rise?.increase).toBeCloseTo(19.333, 3);
    expect(rise?.percent).toBeCloseTo(181.25, 2);
  });

  it('keeps the earlier week when two rises are equal, and has no percentage over a zero average', () => {
    expect(largestRise([0, 0, 0, 5, 0, 0, 0, 5])).toEqual({ index: 3, increase: 5, previousAverage: 0, percent: null });
  });

  it('has no largest rise with fewer than 4 weeks', () => {
    expect(largestRise([1, 2, 3])).toBeNull();
  });
});

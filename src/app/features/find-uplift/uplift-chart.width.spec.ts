import { chartWidth } from './uplift-chart';

describe('chart drawing width', () => {
  it('keeps the designed 960 units when the chart is narrower, so it scales down as before', () => {
    expect(chartWidth(0)).toBe(960);
    expect(chartWidth(640)).toBe(960);
    expect(chartWidth(1038)).toBe(960);
  });

  it('widens the drawing on wide charts, so text grows at most 1.1 times', () => {
    expect(chartWidth(1933)).toBe(1757);
    expect(1933 / chartWidth(1933)).toBeCloseTo(1.1, 2);
  });
});

/** A y-axis from a little below the lowest to a little above the highest value, in round steps. */
export function niceScale(values: readonly number[]): { min: number; max: number; step: number } {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  let range = hi - lo;
  if (!Number.isFinite(range) || range === 0) range = Math.max(1, Math.abs(hi) * 0.2);
  const pad = range * 0.12;
  const rawStep = (range + pad * 2) / 4;
  const power = 10 ** Math.floor(Math.log10(rawStep));
  const ratio = rawStep / power;
  const step = (ratio <= 1 ? 1 : ratio <= 2 ? 2 : ratio <= 5 ? 5 : 10) * power;
  const min = Math.max(0, Math.floor((lo - pad) / step) * step);
  let max = Math.ceil((hi + pad) / step) * step;
  if (max <= min) max = min + step;
  return { min, max, step };
}

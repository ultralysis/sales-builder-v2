import axe from 'axe-core';

/**
 * Runs axe on a rendered element and returns its violations.
 * jsdom has no layout, so colour contrast is checked in a real browser instead (task 7.2).
 */
export async function axeViolations(element: Element): Promise<axe.Result[]> {
  const results = await axe.run(element, {
    rules: { 'color-contrast': { enabled: false } },
    resultTypes: ['violations'],
  });
  return results.violations;
}

/** Formats violations so a failing expectation names each rule and the offending markup. */
export function describeViolations(violations: axe.Result[]): string[] {
  return violations.map(
    (v) => `${v.id}: ${v.help} -> ${v.nodes.map((n) => n.html).join(' | ')}`,
  );
}

const KEPT_UPPER_CASE = new Set(['SKU', 'PIN', 'AYR']);

/**
 * Shows a client_config label in title case, for example "MY BRAND GROUP" as "My Brand Group".
 * Underscores become spaces, and the acronyms SKU, PIN and AYR stay in upper case.
 */
export function formatLevelLabel(stored: string): string {
  return stored
    .replace(/_/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((word) => word !== '')
    .map((word) => {
      const upper = word.toUpperCase();
      return KEPT_UPPER_CASE.has(upper) ? upper : upper.charAt(0) + upper.slice(1).toLowerCase();
    })
    .join(' ');
}

/**
 * A level label in running text, plural: "Brand" as "brands", "Master SKU" as "master SKUs",
 * "Brand Range" as "brand ranges". Acronyms such as SKU keep their capitals.
 */
export function levelPlural(label: string): string {
  const words = label
    .trim()
    .split(/\s+/)
    .filter((w) => w !== '');
  const shown = words.map((w) =>
    KEPT_UPPER_CASE.has(w.toUpperCase()) ? w.toUpperCase() : w.toLowerCase(),
  );
  const last = shown.pop() ?? '';
  return [...shown, /s$/i.test(last) ? last : `${last}s`].join(' ');
}

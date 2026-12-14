/**
 * Territory codes containing the typed text, ignoring case: codes starting with it first,
 * otherwise in project order. Every code before anything is typed.
 */
export function suggestTerritories(codes: readonly string[], typed: string): string[] {
  const wanted = typed.trim().toUpperCase();
  if (wanted === '') return [...codes];
  const starting: string[] = [];
  const containing: string[] = [];
  for (const code of codes) {
    const upper = code.toUpperCase();
    if (upper.startsWith(wanted)) starting.push(code);
    else if (upper.includes(wanted)) containing.push(code);
  }
  return [...starting, ...containing];
}

/** The project's code that the typed text names exactly, ignoring case, or null. */
export function matchTerritory(codes: readonly string[], typed: string): string | null {
  const wanted = typed.trim().toUpperCase();
  if (wanted === '') return null;
  return codes.find((code) => code.toUpperCase() === wanted) ?? null;
}

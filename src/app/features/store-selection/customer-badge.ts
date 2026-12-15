/** Badge colour used when no colour is configured for a customer (white text on it is 5.7:1). */
export const NEUTRAL_BADGE = '#666666';

export interface BadgeColours {
  background: string;
  text: '#000000' | '#ffffff';
}

/**
 * Badge colours for a customer: its configured colour (or the neutral one) as background,
 * and black or white text, whichever contrasts more, so the text meets WCAG AA on any colour.
 */
export function customerBadge(color: string | null): BadgeColours {
  const background =
    color && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color.trim())
      ? expand(color.trim())
      : NEUTRAL_BADGE;
  const luminance = relativeLuminance(background);
  const onBlack = (luminance + 0.05) / 0.05;
  const onWhite = 1.05 / (luminance + 0.05);
  return { background, text: onBlack >= onWhite ? '#000000' : '#ffffff' };
}

function expand(hex: string): string {
  const digits = hex.slice(1);
  const full = digits.length === 3 ? [...digits].map((d) => d + d).join('') : digits;
  return `#${full.toUpperCase()}`;
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * One or two letters for the badge: the first letters of the first two words (skipping words such as
 * "and"), or the first letter of a one-word name. Full customer names do not fit a badge without breaking mid-word, and the name is on the card.
 */
const JOINING_WORDS = new Set(['AND', 'OF', 'THE', '&']);

export function customerMonogram(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => /\p{L}/u.test(word) && !JOINING_WORDS.has(word.toUpperCase()));
  if (words.length === 0) return '?';
  return words
    .slice(0, 2)
    .map((word) => word.match(/\p{L}/u)?.[0] ?? '')
    .join('')
    .toUpperCase();
}

/** The logo on a store card: the customer's name (or monogram) in its colour, underlined, as in the prototype. */
export interface CustomerLogo {
  text: string;
  /** The text colour: the brand colour, darkened until it reads at 4.5:1 on white. */
  color: string;
  /** The underline: the brand colour as configured. */
  underline: string;
}

/** Longest name and word shown in full in the logo; longer names show the monogram. */
const MAX_LOGO_NAME = 14;
const MAX_LOGO_WORD = 11;
/** Short names are written in capitals, as the prototype writes ASDA and TESCO; longer ones as stored. */
const MAX_CAPITALS = 6;

export function customerLogo(name: string, color: string | null): CustomerLogo {
  const brand =
    color && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color.trim())
      ? expand(color.trim())
      : NEUTRAL_BADGE;
  const trimmed = name.trim();
  const words = trimmed.split(/\s+/);
  const fits = trimmed.length <= MAX_LOGO_NAME && words.every((w) => w.length <= MAX_LOGO_WORD);
  const text = !fits
    ? customerMonogram(trimmed)
    : trimmed.length <= MAX_CAPITALS
      ? trimmed.toUpperCase()
      : trimmed;
  return { text, color: readableOnWhite(brand), underline: brand };
}

/** Contrast of a colour against white (1 to 21). */
export function contrastOnWhite(hex: string): number {
  return 1.05 / (relativeLuminance(expand(hex)) + 0.05);
}

/** The colour, darkened step by step until it reaches 4.5:1 on white. */
function readableOnWhite(hex: string): string {
  let [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  let result = hex;
  while (contrastOnWhite(result) < 4.5) {
    [r, g, b] = [r, g, b].map((c) => Math.floor(c * 0.9));
    result = `#${[r, g, b]
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()}`;
  }
  return result;
}

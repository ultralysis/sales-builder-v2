/**
 * A random version 4 UUID. crypto.randomUUID exists only on secure pages (HTTPS or localhost),
 * and the app is also served over plain HTTP (for example http://ult.loc), so the UUID is built
 * from crypto.getRandomValues, which every page has.
 */
export function newUuid(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

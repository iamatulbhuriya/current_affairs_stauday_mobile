/**
 * `#RRGGBB` (or `#RGB`) → `rgba(r, g, b, alpha)`. The RN version of the
 * web's `color-mix(in srgb, <color> N%, transparent)`.
 */
export function withAlpha(hex: string, alpha: number): string {
  let h = hex.replace('#', '');
  if (h.length === 3) {
    h = h
      .split('')
      .map(c => c + c)
      .join('');
  }
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) {
    return hex;
  }
  const r = Math.floor(n / 65536) % 256;
  const g = Math.floor(n / 256) % 256;
  const b = n % 256;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

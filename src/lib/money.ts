// Money helpers. All amounts are whole cents (integers) so no float rounding drift (rule R1).

/** a / b rounded half-up, for non-negative integers a and integer b > 0. Exact, no floats. */
export function divRoundHalfUp(a: number, b: number): number {
  const twice = 2 * a + b;
  const d = 2 * b;
  return (twice - (twice % d)) / d;
}

/** Formats cents as US dollars, for example 189620 -> "$1,896.20" (rule R10). */
export function formatCents(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const dollars = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, '0');
  return `${sign}$${dollars.toLocaleString('en-US')}.${rest}`;
}

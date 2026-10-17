/** Decimal string conversion keeps display rounding out of stored minor-unit prices. */
export function priceToMinorUnits(input: string): number | undefined {
  if (!/^\d+(?:\.\d{0,2})?$/.test(input.trim())) return undefined;
  const [whole = '0', fraction = ''] = input.trim().split('.');
  const value = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(value) && value >= 0 ? value : undefined;
}
export function minorUnitsToPrice(value: unknown): string {
  return typeof value === 'number' && Number.isSafeInteger(value)
    ? `${Math.floor(value / 100)}.${String(value % 100).padStart(2, '0')}`
    : '';
}

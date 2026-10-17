import { describe, expect, it } from 'vitest';
import { minorUnitsToPrice, priceToMinorUnits } from './price-input';

describe('editor currency entry', () => {
  it('round-trips whole prices, cents and zero without changing stored amounts', () => {
    for (const [text, minor] of [
      ['9500', 950000],
      ['9500.50', 950050],
      ['0.10', 10],
      ['19.99', 1999],
      ['0', 0],
    ] as const) {
      expect(priceToMinorUnits(text)).toBe(minor);
      expect(priceToMinorUnits(minorUnitsToPrice(minor))).toBe(minor);
    }
  });
  it('rejects invalid, negative, over-precise and unsafe prices', () => {
    for (const text of ['', '-1', 'NaN', '1e6', '1.001', '9007199254740991.00'])
      expect(priceToMinorUnits(text)).toBeUndefined();
  });
});

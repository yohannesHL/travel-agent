import { resolveLocale } from '@travel/contracts';
import { expect, it } from 'vitest';
import { createI18n, formatMoney, resources } from './index';

it('provides the same interface translations in each language', () => {
  expect(Object.keys(resources.fr.translation).sort()).toEqual(
    Object.keys(resources.en.translation).sort(),
  );
  expect(createI18n('fr-FR').t('trips')).toBe('Mes voyages');
  expect(resolveLocale('de-DE')).toBe('en');
});
it('formats integer minor units without converting currencies', () => {
  expect(formatMoney({ amount: 129000, currency: 'GBP' }, 'en')).toBe('£1,290');
  expect(formatMoney({ amount: 129050, currency: 'GBP' }, 'en')).toBe('£1,290.50');
  expect(formatMoney({ amount: 129000, currency: 'EUR' }, 'fr')).toContain('1');
});

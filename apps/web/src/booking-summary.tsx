import type { ReservationOffer } from '@travel/contracts';
import { formatMoney } from '@travel/i18n';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocale } from './lib';
import { TravelImage } from './service-discovery';

export function CheckoutSteps({ current }: { current: number }) {
  const { t } = useTranslation();
  return (
    <ol className="checkout-steps" aria-label={t('checkoutSteps')}>
      {['checkoutDetails', 'checkoutReview', 'confirmBooking'].map((key, index) => (
        <li
          key={key}
          className={index <= current ? 'step-active' : ''}
          aria-current={index === current ? 'step' : undefined}
        >
          <span>{index < current ? <Check size={15} aria-hidden="true" /> : index + 1}</span>
          {t(key)}
        </li>
      ))}
    </ol>
  );
}
export function OfferSummary({ offer }: { offer: ReservationOffer }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const valueLabel = (key: string, value: unknown) => {
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value))
      return new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(value));
    if (offer.service === 'flights' && ['origin', 'destination'].includes(key))
      return `${t(`city_${value}`, { defaultValue: String(value) })} (${value})`;
    return t(`option_${value}`, { defaultValue: String(value) });
  };
  return (
    <aside className="booking-summary panel" aria-label={t('selectedBooking')}>
      {offer.image && <TravelImage className="summary-image" image={offer.image} />}
      <span className="summary-service">{t(`service_${offer.service}`)}</span>
      <h2>{offer.title[locale]}</h2>
      <p>{offer.description[locale]}</p>
      <dl className="booking-facts">
        {Object.entries(offer.search.details).map(([key, value]) => (
          <div key={key}>
            <dt>{t(`field_${key}`)}</dt>
            <dd>{valueLabel(key, value)}</dd>
          </div>
        ))}
      </dl>
      <div className="summary-total">
        <span>{t('bookingTotal')}</span>
        <strong className="offer-price">{formatMoney(offer.total, locale)}</strong>
      </div>
    </aside>
  );
}

export function offerSearchPath(offer: ReservationOffer) {
  const params = new URLSearchParams(
    Object.entries(offer.search.details).map(([key, value]) => [key, String(value)]),
  );
  if (offer.search.listingId) params.set('listingId', offer.search.listingId);
  return `/services/${offer.service}?${params}`;
}

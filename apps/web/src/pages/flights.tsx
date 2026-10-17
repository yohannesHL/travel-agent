import { useMutation } from '@tanstack/react-query';
import {
  type ReservationSearch,
  reservationSearchSchema,
  serviceDetailsFromValues,
} from '@travel/contracts';
import { formatMoney } from '@travel/i18n';
import { ArrowRight, Plane } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { FlightSearchForm, flightValues } from '../flight-search';
import { api, ErrorMessage, useLocale } from '../lib';
import { ServiceHero, ServiceRecommendations } from '../service-discovery';

export function Flights() {
  const { t } = useTranslation();
  const locale = useLocale();
  const [search] = useSearchParams();
  const searched = useRef('');
  const draft = useRef(flightValues(search));
  const [preset, setPreset] = useState<{ values: Record<string, string>; version: number } | null>(
    null,
  );
  const formRef = useRef<HTMLDivElement>(null);
  const find = useMutation({ mutationFn: (input: ReservationSearch) => api.searchOffers(input) });
  const { mutate } = find;
  const query = search.toString();
  useEffect(() => {
    draft.current = flightValues(search);
    setPreset(null);
  }, [search]);
  useEffect(() => {
    if (search.get('autoSearch') !== '1' || searched.current === query) return;
    const parsed = reservationSearchSchema.safeParse({
      service: 'flights',
      details: serviceDetailsFromValues('flights', flightValues(search)),
    });
    if (parsed.success) {
      searched.current = query;
      mutate(parsed.data);
    }
  }, [query, search, mutate]);
  return (
    <div className="section page flights-page service-page">
      <ServiceHero service="flights" />
      <div className="flight-booking-layout" ref={formRef}>
        <aside className="flight-search-column">
          <FlightSearchForm
            key={`${query}-${preset?.version ?? 0}`}
            initialValues={preset?.values ?? flightValues(search)}
            onValuesChange={(values) => {
              draft.current = values;
              find.reset();
            }}
            pending={find.isPending}
            onSearch={(values) => {
              const parsed = reservationSearchSchema.parse({
                service: 'flights',
                details: serviceDetailsFromValues('flights', values),
              });
              find.mutate(parsed);
            }}
          />
        </aside>
        <section className="flight-results" aria-live="polite" aria-busy={find.isPending}>
          <ErrorMessage error={find.error} />
          {find.isPending ? (
            <div className="flight-loading" role="status">
              <span>{t('loading')}</span>
              <div />
              <div />
              <div />
            </div>
          ) : find.data ? (
            <>
              <div className="results-heading">
                <h2>{t('flightResults')}</h2>
                <span>{find.data.length.toString().padStart(2, '0')}</span>
              </div>
              {find.data.length === 0 && <p className="panel">{t('noAvailability')}</p>}
              {find.data.map((offer) => (
                <article className="flight-ticket" key={offer.id}>
                  <div className="ticket-heading">
                    <Plane size={22} strokeWidth={1.5} aria-hidden="true" />
                    <div>
                      <h3>{offer.title[locale]}</h3>
                      <p>{offer.description[locale]}</p>
                    </div>
                  </div>
                  <div className="ticket-body">
                    <div className="ticket-segments">
                      {offer.segments.map((segment) => (
                        <div
                          className="ticket-segment"
                          key={`${segment.flightNumber}-${segment.departingAt}`}
                        >
                          <div>
                            <strong>{segment.departingAt.slice(11, 16)}</strong>
                            <span>{segment.origin}</span>
                            <small>{segment.departingAt.slice(0, 10)}</small>
                          </div>
                          <div className="segment-line">
                            <small>{segment.flightNumber}</small>
                            <span>
                              <i />
                              <Plane size={15} aria-hidden="true" />
                              <i />
                            </span>
                          </div>
                          <div>
                            <strong>{segment.arrivingAt.slice(11, 16)}</strong>
                            <span>{segment.destination}</span>
                            <small>{segment.arrivingAt.slice(0, 10)}</small>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="ticket-price">
                      <small>{t('totalFare')}</small>
                      <strong>{formatMoney(offer.total, locale)}</strong>
                      <Link className="button" to={`/checkout/${offer.id}`}>
                        {t('selectOption')}
                        <ArrowRight size={16} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </>
          ) : null}
        </section>
      </div>
      <ServiceRecommendations
        service="flights"
        onChoose={(values) => {
          const next = { ...draft.current, ...values };
          draft.current = next;
          setPreset((current) => ({ values: next, version: (current?.version ?? 0) + 1 }));
          find.reset();
          formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          requestAnimationFrame(() =>
            formRef.current
              ?.querySelector<HTMLInputElement>('input[type="date"]')
              ?.focus({ preventScroll: true }),
          );
        }}
      />
    </div>
  );
}

import { useMutation } from '@tanstack/react-query';
import {
  type ReservationSearch,
  reservationSearchSchema,
  serviceDetailsFromValues,
} from '@travel/contracts';
import { formatMoney } from '@travel/i18n';
import { ArrowRight, Plane } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FlightSearchForm, flightQuery, flightValues } from '../flight-search';
import { api, ErrorMessage, useLocale, useUser } from '../lib';

export function Flights() {
  const { t } = useTranslation();
  const locale = useLocale();
  const user = useUser();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const searched = useRef('');
  const find = useMutation({ mutationFn: (input: ReservationSearch) => api.searchOffers(input) });
  const { mutate } = find;
  const query = search.toString();
  useEffect(() => {
    if (!user.data || search.get('autoSearch') !== '1' || searched.current === query) return;
    const parsed = reservationSearchSchema.safeParse({
      service: 'flights',
      details: serviceDetailsFromValues('flights', flightValues(search)),
    });
    if (parsed.success) {
      searched.current = query;
      mutate(parsed.data);
    }
  }, [user.data, query, search, mutate]);
  return (
    <div className="section page flights-page">
      <div className="flight-page-heading">
        <div>
          <p className="eyebrow">{t('flightHeroEyebrow')}</p>
          <h1>{t('flightSearchTitle')}</h1>
          <p>{t('flightSearchIntro')}</p>
        </div>
        <Plane size={44} strokeWidth={1} aria-hidden="true" />
      </div>
      <div className="flight-booking-layout">
        <aside className="flight-search-column">
          <FlightSearchForm
            key={query}
            initialValues={flightValues(search)}
            pending={find.isPending || user.isPending}
            onSearch={(values) => {
              const parsed = reservationSearchSchema.parse({
                service: 'flights',
                details: serviceDetailsFromValues('flights', values),
              });
              if (!user.data) {
                navigate(`/account?returnTo=${encodeURIComponent(flightQuery(values))}`);
                return;
              }
              find.mutate(parsed);
            }}
          />
          {!user.isPending && !user.data && (
            <Link
              className="text-link flight-signin"
              to={`/account?returnTo=${encodeURIComponent(`/services/flights${query ? `?${query}` : ''}`)}`}
            >
              {t('signIn')}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
          <ErrorMessage error={user.error} />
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
          ) : (
            !find.error && (
              <div className="flight-empty">
                <div className="flight-orbit" aria-hidden="true">
                  <Plane size={34} strokeWidth={1.2} />
                  <span>ADD</span>
                </div>
                <h2>{t('flightEmptyTitle')}</h2>
                <p>{t('flightEmptyText')}</p>
              </div>
            )
          )}
        </section>
      </div>
    </div>
  );
}

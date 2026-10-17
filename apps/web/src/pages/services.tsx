import { useMutation } from '@tanstack/react-query';
import {
  initialServiceValues,
  reservationSearchSchema,
  type ServiceKind,
  serviceDetailsFromValues,
  serviceFields,
  serviceKindSchema,
  serviceKinds,
} from '@travel/contracts';
import { formatMoney } from '@travel/i18n';
import { ArrowUpRight, CarFront, FileCheck, Hotel, Map as MapIcon, Plane } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, ErrorMessage, Loading, useLocale, useUser } from '../lib';
import { Flights } from './flights';

const icons = { flights: Plane, tours: MapIcon, hotels: Hotel, cars: CarFront, visa: FileCheck };
export function ServiceCards() {
  const { t } = useTranslation();
  return (
    <div className="service-grid">
      {serviceKinds.map((kind, i) => {
        const Icon = icons[kind];
        return (
          <Link key={kind} to={`/services/${kind}`} className="service-card">
            <div className="service-card-top">
              <Icon size={27} strokeWidth={1.4} aria-hidden="true" />
              <span>0{i + 1}</span>
            </div>
            <h3>{t(`service_${kind}`)}</h3>
            <p>{t(`service_${kind}_description`)}</p>
            <span className="text-link">
              {t('searchAvailability')}
              <ArrowUpRight size={18} aria-hidden="true" />
            </span>
          </Link>
        );
      })}
    </div>
  );
}
export function Services() {
  const { t } = useTranslation();
  return (
    <div className="section page">
      <p className="eyebrow">{t('servicesEyebrow')}</p>
      <h1>{t('servicesTitle')}</h1>
      <p className="page-intro">{t('servicesIntro')}</p>
      <ServiceCards />
      <div className="agency-note">
        <strong>{t('licenseStatement')}</strong>
        <p>{t('partnershipStatement')}</p>
      </div>
    </div>
  );
}
export function ServiceFormPage() {
  const { service } = useParams();
  const parsed = serviceKindSchema.safeParse(service);
  const { t } = useTranslation();
  return parsed.success ? (
    parsed.data === 'flights' ? (
      <Flights />
    ) : (
      <ServiceForm key={parsed.data} service={parsed.data} />
    )
  ) : (
    <div className="section page">
      <h1>{t('notFound')}</h1>
      <Link to="/services">{t('services')}</Link>
    </div>
  );
}
function ServiceForm({ service }: { service: ServiceKind }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const user = useUser();
  const [search] = useSearchParams();
  const [values, setValues] = useState<Record<string, string>>(() => ({
    ...initialServiceValues(service),
    ...(service === 'flights' ? { origin: 'ADD', destination: 'LHR' } : {}),
    ...(service === 'tours' && search.get('destination')
      ? { destination: (search.get('destination') ?? '').slice(0, 160) }
      : {}),
  }));
  const [invalid, setInvalid] = useState(false);
  const find = useMutation({
    mutationFn: async () => {
      const parsed = reservationSearchSchema.safeParse({
        service,
        details: serviceDetailsFromValues(service, values),
      });
      setInvalid(!parsed.success);
      return parsed.success ? api.searchOffers(parsed.data) : undefined;
    },
  });
  return (
    <div className="section page request-page">
      <Link className="text-link" to="/services">
        ← {t('services')}
      </Link>
      <h1>{t(`service_${service}`)}</h1>
      {user.isPending ? (
        <Loading />
      ) : !user.data ? (
        <Link
          className="button"
          to={`/account?returnTo=${encodeURIComponent(`/services/${service}`)}`}
        >
          {t('signIn')}
        </Link>
      ) : (
        <>
          <form
            className="panel request-form"
            onSubmit={(e) => {
              e.preventDefault();
              find.mutate();
            }}
          >
            <div className="form-grid">
              {serviceFields[service]
                .filter((f) => !(f.name === 'returnDate' && values.journeyType === 'oneWay'))
                .map((f) => (
                  <label className="field" key={f.name} htmlFor={`search-${f.name}`}>
                    {t(`field_${f.name}`)}
                    {f.type === 'select' ? (
                      <select
                        id={`search-${f.name}`}
                        value={values[f.name]}
                        onChange={(e) => {
                          setValues({ ...values, [f.name]: e.target.value });
                          find.reset();
                        }}
                      >
                        {f.options?.map((option) => (
                          <option key={option} value={option}>
                            {t(`option_${option}`)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={`search-${f.name}`}
                        required
                        type={f.type}
                        value={values[f.name] ?? ''}
                        onChange={(e) => {
                          setValues({
                            ...values,
                            [f.name]:
                              service === 'flights' && ['origin', 'destination'].includes(f.name)
                                ? e.target.value.toUpperCase()
                                : e.target.value,
                          });
                          find.reset();
                        }}
                        min={
                          f.type === 'date'
                            ? new Date().toISOString().slice(0, 10)
                            : f.type === 'number'
                              ? 1
                              : undefined
                        }
                        max={f.max}
                        maxLength={
                          service === 'flights' && ['origin', 'destination'].includes(f.name)
                            ? 3
                            : 160
                        }
                      />
                    )}
                  </label>
                ))}
            </div>
            {invalid && (
              <p className="error" role="alert">
                {t('requestValidation')}
              </p>
            )}
            <ErrorMessage error={find.error} />
            <button className="button" type="submit" disabled={find.isPending}>
              {find.isPending ? t('loading') : t('searchAvailability')}
              <ArrowUpRight size={18} aria-hidden="true" />
            </button>
          </form>
          {find.data && (
            <section className="offer-results" aria-live="polite">
              <h2>{t('availableOptions')}</h2>
              {find.data.length === 0 && <p>{t('noAvailability')}</p>}
              {find.data.map((offer) => (
                <article className="panel offer-row" key={offer.id}>
                  <div>
                    <h3>{offer.title[locale]}</h3>
                    <p>{offer.description[locale]}</p>
                    {offer.segments.map((segment) => (
                      <p key={`${segment.flightNumber}-${segment.departingAt}`}>
                        {segment.origin} → {segment.destination} ·{' '}
                        {segment.departingAt.replace('T', ' ')} – {segment.arrivingAt.slice(11, 16)}
                      </p>
                    ))}
                  </div>
                  <div className="offer-action">
                    <strong className="offer-price">{formatMoney(offer.total, locale)}</strong>
                    <Link className="button" to={`/checkout/${offer.id}`}>
                      {t('selectOption')}
                    </Link>
                  </div>
                </article>
              ))}
            </section>
          )}
        </>
      )}
      <ErrorMessage error={user.error} />
    </div>
  );
}

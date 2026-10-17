import { useMutation } from '@tanstack/react-query';
import { serviceDiscovery, travelImages } from '@travel/catalog';
import {
  initialServiceValues,
  reservationSearchSchema,
  type ServiceKind,
  serviceDetailsFromValues,
  serviceFields,
  serviceKindSchema,
  serviceKinds,
} from '@travel/contracts';
import { brand } from '@travel/design-tokens';
import { formatMoney } from '@travel/i18n';
import {
  ArrowUpRight,
  CalendarDays,
  CarFront,
  FileCheck,
  Hotel,
  Map as MapIcon,
  MapPin,
  Plane,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { type CalendarRange, calendarToday, DatePicker, offsetDate } from '../date-picker';
import { api, ErrorMessage, useLocale } from '../lib';
import { ServiceHero, ServiceRecommendations, TravelImage } from '../service-discovery';
import { Flights } from './flights';

const icons = { flights: Plane, tours: MapIcon, hotels: Hotel, cars: CarFront, visa: FileCheck };
export function ServiceCards() {
  const { t } = useTranslation();
  return (
    <div className="service-grid service-image-grid">
      {serviceKinds.map((kind, i) => {
        const Icon = icons[kind];
        return (
          <Link key={kind} to={`/services/${kind}`} className="service-card">
            <TravelImage image={serviceDiscovery[kind].image} />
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
      <Link to="/services/insurance" className="service-card">
        <TravelImage image={travelImages.passport} />
        <div className="service-card-top">
          <ShieldCheck size={27} strokeWidth={1.4} aria-hidden="true" />
          <span>06</span>
        </div>
        <h3>{t('service_insurance')}</h3>
        <p>{t('service_insurance_description')}</p>
        <span className="text-link">
          {t('insuranceContact')}
          <ArrowUpRight size={18} aria-hidden="true" />
        </span>
      </Link>
    </div>
  );
}
export function Services() {
  const { t } = useTranslation();
  return (
    <div className="section page">
      <h1>{t('allServices')}</h1>
      <ServiceCards />
    </div>
  );
}
export function ServiceFormPage() {
  const { service } = useParams();
  const parsed = serviceKindSchema.safeParse(service);
  const { t } = useTranslation();
  if (service === 'insurance') return <TravelInsurance />;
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
function TravelInsurance() {
  const { t } = useTranslation();
  return (
    <div className="section page service-page">
      <div className="service-hero">
        <TravelImage image={travelImages.passport} eager />
        <h1>{t('service_insurance')}</h1>
      </div>
      <section className="insurance-details">
        <div>
          <p>{t('insuranceIntro')}</p>
          <ul>
            {['insuranceMedical', 'insuranceDisruption', 'insuranceBaggage'].map((key) => (
              <li key={key}>
                <ShieldCheck size={22} aria-hidden="true" />
                {t(key)}
              </li>
            ))}
          </ul>
        </div>
        <div className="insurance-contact">
          <h2>{t('insuranceContact')}</h2>
          <a className="button" href={brand.whatsappHref} target="_blank" rel="noreferrer">
            {t('contactOnWhatsapp')}
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
          <a className="text-link" href={brand.emailHref}>
            {t('contactByEmail')}
          </a>
          <a href={brand.phoneHref}>{brand.phone}</a>
        </div>
      </section>
    </div>
  );
}
function ServiceForm({ service }: { service: ServiceKind }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [search] = useSearchParams();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<Record<string, string>>(() => ({
    ...initialServiceValues(service),
    ...(search.get('listingId') ? { listingId: search.get('listingId') ?? '' } : {}),
    ...(service === 'flights' ? { origin: 'ADD', destination: 'LHR' } : {}),
    ...Object.fromEntries(
      serviceFields[service]
        .filter((field) => search.has(field.name))
        .map((field) => [field.name, (search.get(field.name) ?? '').slice(0, 160)]),
    ),
  }));
  const [invalid, setInvalid] = useState(false);
  const find = useMutation({
    mutationFn: async () => {
      const parsed = reservationSearchSchema.safeParse({
        service,
        details: serviceDetailsFromValues(service, values),
        listingId: values.listingId || undefined,
      });
      setInvalid(!parsed.success);
      return parsed.success ? api.searchOffers(parsed.data) : undefined;
    },
  });
  const today = calendarToday();
  const rangeFields =
    service === 'hotels'
      ? ['checkIn', 'checkOut']
      : service === 'cars'
        ? ['pickupDate', 'dropoffDate']
        : undefined;
  const updateValues = (changes: Record<string, string>) => {
    setValues((current) => ({ ...current, ...changes }));
    find.reset();
    setInvalid(false);
  };
  const dateRange = (name: string): CalendarRange | undefined => {
    if (!rangeFields) return undefined;
    const [startKey, endKey] = rangeFields as [string, string];
    return {
      start: values[startKey] ?? '',
      end: values[endKey] ?? '',
      startLabel: t(`field_${startKey}`),
      endLabel: t(`field_${endKey}`),
      part: name === startKey ? 'start' : 'end',
      min: today,
      minNights: service === 'hotels' ? 1 : 0,
      nights: service === 'hotels',
      onChange: (start, end) => updateValues({ [startKey]: start, [endKey]: end }),
    };
  };
  return (
    <div className="section page service-page">
      <ServiceHero service={service} />
      <form
        ref={formRef}
        className={`service-search service-search-${service}`}
        aria-label={t(`service_${service}`)}
        onSubmit={(e) => {
          e.preventDefault();
          find.mutate();
        }}
      >
        <div className="service-fields">
          {serviceFields[service]
            .filter((f) => !(f.name === 'returnDate' && values.journeyType === 'oneWay'))
            .map((f) => (
              <label
                className={`field search-field search-field-${f.name}`}
                key={f.name}
                htmlFor={`search-${f.name}`}
              >
                <span className="search-field-label">
                  {f.type === 'date' ? (
                    <CalendarDays size={17} aria-hidden="true" />
                  ) : f.type === 'number' ? (
                    <Users size={17} aria-hidden="true" />
                  ) : f.type === 'select' ? (
                    <SlidersHorizontal size={17} aria-hidden="true" />
                  ) : (
                    <MapPin size={17} aria-hidden="true" />
                  )}
                  {t(`field_${f.name}`)}
                </span>
                {f.type === 'select' ? (
                  <select
                    aria-label={t(`field_${f.name}`)}
                    id={`search-${f.name}`}
                    value={values[f.name]}
                    onChange={(e) => {
                      setValues({ ...values, [f.name]: e.target.value, listingId: '' });
                      find.reset();
                    }}
                  >
                    {f.options?.map((option) => (
                      <option key={option} value={option}>
                        {t(`option_${option}`)}
                      </option>
                    ))}
                  </select>
                ) : f.type === 'date' ? (
                  <DatePicker
                    id={`search-${f.name}`}
                    label={t(`field_${f.name}`)}
                    value={values[f.name] ?? ''}
                    min={
                      rangeFields?.[1] === f.name && values[rangeFields[0] ?? '']
                        ? offsetDate(
                            values[rangeFields[0] ?? ''] ?? '',
                            service === 'hotels' ? 1 : 0,
                          )
                        : today
                    }
                    range={dateRange(f.name)}
                    onChange={(value) => {
                      const changes = { [f.name]: value };
                      if (rangeFields?.[0] === f.name) {
                        const endKey = rangeFields[1] ?? '';
                        if (
                          values[endKey] &&
                          (values[endKey] ?? '') < offsetDate(value, service === 'hotels' ? 1 : 0)
                        )
                          changes[endKey] = '';
                      }
                      updateValues(changes);
                    }}
                  />
                ) : (
                  <input
                    id={`search-${f.name}`}
                    required
                    type={f.type}
                    value={values[f.name] ?? ''}
                    onChange={(e) => {
                      setValues({
                        ...values,
                        ...(['destination', 'pickup', 'durationDays'].includes(f.name)
                          ? { listingId: '' }
                          : {}),
                        [f.name]:
                          service === 'flights' && ['origin', 'destination'].includes(f.name)
                            ? e.target.value.toUpperCase()
                            : e.target.value,
                      });
                      find.reset();
                    }}
                    min={f.type === 'number' ? 1 : undefined}
                    max={f.max}
                    maxLength={
                      service === 'flights' && ['origin', 'destination'].includes(f.name) ? 3 : 160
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
        <button className="button service-search-submit" type="submit" disabled={find.isPending}>
          <Search size={19} aria-hidden="true" />
          {find.isPending ? t('loading') : t('searchAvailability')}
          <ArrowUpRight size={18} aria-hidden="true" />
        </button>
      </form>
      {find.isPending && (
        <div className="search-skeleton" role="status" aria-label={t('loading')}>
          <div />
          <div />
        </div>
      )}
      {find.data && (
        <section className="offer-results" aria-live="polite">
          <h2>{t('availableOptions')}</h2>
          {find.data.length === 0 && <p>{t('noAvailability')}</p>}
          {find.data.map((offer) => (
            <article className="stay-result" key={offer.id}>
              {offer.image && <TravelImage image={offer.image} />}
              <div className="stay-result-copy">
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
                <span className="price-label">{t('bookingTotal')}</span>
                <strong className="offer-price">{formatMoney(offer.total, locale)}</strong>
                <Link className="button" to={`/checkout/${offer.id}`}>
                  {t('selectOption')}
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}
      <ServiceRecommendations
        service={service}
        onChoose={(chosen) => {
          setValues((current) => ({ ...current, ...chosen }));
          find.reset();
          setInvalid(false);
          formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          formRef.current
            ?.querySelector<HTMLInputElement>('input[type="date"]')
            ?.focus({ preventScroll: true });
        }}
      />
    </div>
  );
}

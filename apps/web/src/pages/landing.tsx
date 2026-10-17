import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  CarFront,
  FileCheck,
  Hotel,
  Map as MapIcon,
  Plane,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { DestinationCard } from '../components';
import { FlightSearchForm, flightQuery } from '../flight-search';
import { api, ErrorMessage, Loading, useLocale, useUser } from '../lib';

export function Landing() {
  const { t } = useTranslation();
  const locale = useLocale();
  const navigate = useNavigate();
  const user = useUser();
  const destinations = useQuery({
    queryKey: ['destinations', locale],
    queryFn: () => api.destinations(locale),
  });
  return (
    <>
      <section className="aviation-hero">
        <img
          className="aviation-image"
          src="https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=2200&q=85"
          alt=""
          fetchPriority="high"
        />
        <div className="aviation-content">
          <div className="aviation-copy">
            <p className="eyebrow">{t('flightHeroEyebrow')}</p>
            <h1>{t('flightHeroTitle')}</h1>
            <p className="aviation-intro">{t('flightHeroText')}</p>
            <div className="agency-signature">
              <span className="signature-line" />
              {t('localExpertise')}
              <span className="signature-code">ADD</span>
            </div>
          </div>
          <FlightSearchForm
            pending={user.isPending}
            onSearch={(values) => {
              const route = flightQuery(values);
              navigate(user.data ? route : `/account?returnTo=${encodeURIComponent(route)}`);
            }}
          />
        </div>
      </section>
      <section className="route-section section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">{t('fromAddis')}</p>
            <h2>{t('routeIdeasTitle')}</h2>
          </div>
          <span className="route-caption">{t('routeIdeas')}</span>
        </div>
        <div className="route-grid">
          {['LHR', 'DXB', 'NBO', 'JED'].map((code, index) => (
            <Link
              key={code}
              className="route-card"
              to={`/services/flights?origin=ADD&destination=${code}`}
              aria-label={`${t('routeExplore')}: ${t(`city_${code}`)}`}
            >
              <span className="route-number">0{index + 1}</span>
              <div className="route-codes">
                <span>ADD</span>
                <Plane size={20} strokeWidth={1.2} aria-hidden="true" />
                <strong>{code}</strong>
              </div>
              <div className="route-city">
                <h3>{t(`city_${code}`)}</h3>
                <ArrowUpRight size={21} aria-hidden="true" />
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="beyond-section section">
        <div className="beyond-copy">
          <p className="eyebrow">{t('travelBeyond')}</p>
          <h2>{t('travelBeyondTitle')}</h2>
          <p>{t('travelBeyondText')}</p>
        </div>
        <div className="beyond-services">
          {(
            [
              { service: 'hotels', Icon: Hotel },
              { service: 'tours', Icon: MapIcon },
              { service: 'cars', Icon: CarFront },
              { service: 'visa', Icon: FileCheck },
            ] as const
          ).map(({ service, Icon }) => (
            <Link key={service} to={`/services/${service}`} className="beyond-service">
              <Icon size={25} strokeWidth={1.3} aria-hidden="true" />
              <div>
                <h3>{t(`service_${service}`)}</h3>
                <p>{t(`service_${service}_description`)}</p>
              </div>
              <ArrowUpRight size={22} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
      <section className="section collection">
        <div className="section-heading">
          <div>
            <p className="eyebrow">{t('toursNav')}</p>
            <h2>{t('collectionTitle')}</h2>
          </div>
          <Link className="text-link" to="/explore">
            {t('viewAll')}
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
        {destinations.isPending && <Loading />}
        <ErrorMessage error={destinations.error} />
        <div className="destination-grid">
          {destinations.data?.slice(0, 3).map((destination) => (
            <DestinationCard key={destination.slug} destination={destination} />
          ))}
        </div>
      </section>
      <section className="agency-section section">
        <div>
          <p className="eyebrow">{t('localExpertise')}</p>
          <h2>{t('flightSupportTitle')}</h2>
        </div>
        <div>
          <p>{t('flightSupportText')}</p>
          <Link className="button" to="/services/flights">
            {t('searchFlights')}
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}

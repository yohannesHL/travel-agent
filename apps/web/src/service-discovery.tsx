import { useQuery } from '@tanstack/react-query';
import { serviceDiscovery } from '@travel/catalog';
import type { ReservationOffer, ServiceKind } from '@travel/contracts';
import { ArrowUpRight, Image as ImageIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { DestinationCard } from './components';
import { api, ErrorMessage, useLocale } from './lib';

export function TravelImage({
  image,
  className = '',
  eager = false,
}: {
  image: NonNullable<ReservationOffer['image']>;
  className?: string;
  eager?: boolean;
}) {
  const locale = useLocale();
  const [failed, setFailed] = useState(false);
  return failed ? (
    <div className={`image-fallback ${className}`} role="img" aria-label={image.alt[locale]}>
      <ImageIcon size={32} aria-hidden="true" />
    </div>
  ) : (
    <img
      className={className}
      src={image.url}
      alt={image.alt[locale]}
      loading={eager ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
    />
  );
}
export function ServiceHero({ service }: { service: ServiceKind }) {
  const locale = useLocale();
  const content = serviceDiscovery[service];
  return (
    <div className="service-hero">
      <TravelImage image={content.image} eager />
      <h1>{content.title[locale]}</h1>
    </div>
  );
}
export function ServiceRecommendations({
  service,
  onChoose,
}: {
  service: ServiceKind;
  onChoose: (values: Record<string, string>) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const content = serviceDiscovery[service];
  const tours = useQuery({
    queryKey: ['destinations', locale],
    queryFn: () => api.destinations(locale),
    enabled: service === 'tours',
  });
  return (
    <section className="service-recommendations" aria-labelledby={`recommendations-${service}`}>
      <div className="section-heading">
        <h2 id={`recommendations-${service}`}>{content.heading[locale]}</h2>
        {service === 'tours' && (
          <Link className="text-link" to="/explore">
            {t('viewAll')}
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        )}
      </div>
      {service === 'tours' ? (
        <>
          <ErrorMessage error={tours.error} />
          <div className="destination-grid">
            {tours.data?.slice(0, 3).map((destination) => (
              <DestinationCard key={destination.slug} destination={destination} />
            ))}
          </div>
        </>
      ) : (
        <div className="recommendation-grid">
          {content.suggestions.map((suggestion) => (
            <button
              type="button"
              className="recommendation-card"
              key={suggestion.id}
              onClick={() => onChoose(suggestion.values)}
            >
              <TravelImage image={suggestion.image} />
              <span className="recommendation-copy">
                <strong>{suggestion.title[locale]}</strong>
                <span>{suggestion.caption[locale]}</span>
                <ArrowUpRight size={21} aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

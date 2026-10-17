import { useQuery } from '@tanstack/react-query';
import { serviceDiscovery } from '@travel/catalog';
import {
  listingSearchValues,
  type ReservationOffer,
  type ServiceKind,
  type ServiceListing,
} from '@travel/contracts';
import { formatMoney } from '@travel/i18n';
import { ArrowUpRight, Image as ImageIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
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
  const listings = useQuery({
    queryKey: ['service-listings', service],
    queryFn: () => (service === 'flights' ? Promise.resolve([]) : api.serviceListings(service)),
    enabled: service !== 'flights',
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
      {service !== 'flights' ? (
        <>
          <ErrorMessage error={listings.error} />
          {listings.isPending && <p role="status">{t('loading')}</p>}
          {listings.data?.length === 0 && <p>{t('noAvailability')}</p>}
          <div className="recommendation-grid">
            {listings.data?.map((listing) => (
              <CatalogListing key={listing.id} listing={listing} onChoose={onChoose} />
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

function CatalogListing({
  listing,
  onChoose,
}: {
  listing: ServiceListing;
  onChoose: (values: Record<string, string>) => void;
}) {
  const locale = useLocale();
  const { t } = useTranslation();
  const detailsUrl = listing.destinationSlug
    ? `/destinations/${listing.destinationSlug}`
    : undefined;
  const content = (
    <>
      <TravelImage image={listing.image} />
      <span className="recommendation-copy">
        <strong>{listing.title[locale]}</strong>
        <span>{listing.description[locale]}</span>
        {listing.available && listing.unitPrice && (
          <span className="listing-price">
            {formatMoney(listing.unitPrice, locale)} · {t(`listingUnit_${listing.priceUnit}`)}
          </span>
        )}
        {(listing.available || detailsUrl) && <ArrowUpRight size={21} aria-hidden="true" />}
      </span>
    </>
  );
  return (
    <article className="catalog-listing">
      {listing.available ? (
        <button
          type="button"
          className="recommendation-card"
          onClick={() => onChoose(listingSearchValues(listing, locale))}
        >
          {content}
        </button>
      ) : detailsUrl ? (
        <Link className="recommendation-card" to={detailsUrl}>
          {content}
        </Link>
      ) : (
        <div className="recommendation-card">{content}</div>
      )}
      {listing.available && listing.service === 'tours' && detailsUrl && (
        <Link className="text-link listing-details" to={detailsUrl}>
          {t('listingItinerary')}
        </Link>
      )}
    </article>
  );
}

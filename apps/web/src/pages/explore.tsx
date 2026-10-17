import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Form, useSearchParams } from 'react-router-dom';
import { DestinationCard } from '../components';
import { api, ErrorMessage, Loading, useLocale } from '../lib';

export function Explore() {
  const { t } = useTranslation();
  const locale = useLocale();
  const [params] = useSearchParams();
  const q = params.get('q') ?? '';
  const region = params.get('region') ?? '';
  const destinations = useQuery({
    queryKey: ['destinations', locale, q, region],
    queryFn: () => api.destinations(locale, { q, region }),
  });
  return (
    <div className="section page">
      <p className="eyebrow">{t('collectionEyebrow')}</p>
      <h1>{t('catalogueTitle')}</h1>
      <p className="lead">{t('catalogueText')}</p>
      <Form className="filters" key={`${q}-${region}`}>
        <div className="field grow">
          <label htmlFor="search">{t('destinationLabel')}</label>
          <input id="search" name="q" defaultValue={q} placeholder={t('searchPlaceholder')} />
        </div>
        <div className="field">
          <label htmlFor="region">{t('region')}</label>
          <select id="region" name="region" defaultValue={region}>
            <option value="">{t('allRegions')}</option>
            {['europe', 'asia', 'africa'].map((item) => (
              <option key={item} value={item}>
                {t(item)}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="button">
          <Search size={18} aria-hidden="true" />
          {t('search')}
        </button>
      </Form>
      {destinations.isPending && <Loading />}
      <ErrorMessage error={destinations.error} />
      {destinations.data?.length === 0 && <p className="empty">{t('noResults')}</p>}
      <div className="destination-grid">
        {destinations.data?.map((destination) => (
          <DestinationCard key={destination.slug} destination={destination} />
        ))}
      </div>
    </div>
  );
}

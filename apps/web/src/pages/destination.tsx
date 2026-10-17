import { useMutation, useQuery } from '@tanstack/react-query';
import { formatMoney } from '@travel/i18n';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, ErrorMessage, Loading, nextDate, queryClient, useLocale, useUser } from '../lib';

export function DestinationPage() {
  const { slug = '' } = useParams();
  const { t } = useTranslation();
  const locale = useLocale();
  const navigate = useNavigate();
  const user = useUser();
  const destination = useQuery({
    queryKey: ['destination', slug, locale],
    queryFn: () => api.destination(slug, locale),
  });
  const create = useMutation({
    mutationFn: api.createTrip,
    onSuccess: async (trip) => {
      await queryClient.invalidateQueries({ queryKey: ['trips'] });
      navigate(`/trips/${trip.id}`);
    },
  });
  if (destination.isPending) return <Loading />;
  if (!destination.data)
    return (
      <div className="section">
        <ErrorMessage error={destination.error} />
        <Link to="/explore">{t('backExplore')}</Link>
      </div>
    );
  const item = destination.data;
  return (
    <div className="section page">
      <Link className="text-link" to="/explore">
        <ArrowLeft size={16} aria-hidden="true" />
        {t('backExplore')}
      </Link>
      <div className="detail-heading">
        <div>
          <p className="eyebrow">
            {item.country} / {t('days', { count: item.durationDays })}
          </p>
          <h1>{item.name}</h1>
          <p className="lead">{item.summary}</p>
        </div>
      </div>
      <img className="detail-image" src={item.image} alt={item.imageAlt} />
      <div className="detail-grid">
        <div>
          <p className="description">{item.description}</p>
          <h2>{t('highlights')}</h2>
          <ul className="highlights">
            {item.highlights.map((highlight) => (
              <li key={highlight}>
                <Check size={20} aria-hidden="true" />
                {highlight}
              </li>
            ))}
          </ul>
        </div>
        <aside className="panel">
          <p className="eyebrow">{t('planTrip')}</p>
          <p className="price">
            {formatMoney(item.price, locale)} <span>{t('perPerson')}</span>
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              create.mutate({
                destinationSlug: slug,
                startDate: String(values.get('startDate')),
                travellers: Number(values.get('travellers')),
                locale,
              });
            }}
          >
            <div className="field">
              <label htmlFor="departure">{t('startDate')}</label>
              <input
                type="date"
                id="departure"
                name="startDate"
                min={new Date().toISOString().slice(0, 10)}
                defaultValue={nextDate()}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="travellers">{t('travellers')}</label>
              <input
                type="number"
                id="travellers"
                name="travellers"
                min="1"
                max="12"
                defaultValue="2"
                required
              />
            </div>
            {user.data ? (
              <button className="button wide" type="submit" disabled={create.isPending}>
                {create.isPending ? t('loading') : t('createTrip')}
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            ) : (
              <Link
                className="button wide"
                to={`/account?returnTo=${encodeURIComponent(`/destinations/${slug}`)}`}
              >
                {t('loginToPlan')}
              </Link>
            )}
            <ErrorMessage error={create.error ?? user.error} />
          </form>
          <Link
            className="button secondary wide"
            to={`/services/tours?destination=${encodeURIComponent(item.name)}`}
          >
            {t('searchAvailability')}
          </Link>
        </aside>
      </div>
    </div>
  );
}

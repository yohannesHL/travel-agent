import { useMutation, useQuery } from '@tanstack/react-query';
import type { Trip } from '@travel/contracts';
import { formatDate } from '@travel/i18n';
import { ArrowLeft, ArrowUpRight, CalendarDays, Users } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { EmptyTrips } from '../components';
import { api, ErrorMessage, Loading, queryClient, useLocale, useUser } from '../lib';

export function Trips() {
  const { t } = useTranslation();
  const locale = useLocale();
  const user = useUser();
  const trips = useQuery({ queryKey: ['trips'], queryFn: api.trips, enabled: !!user.data });
  if (user.isPending) return <Loading />;
  return (
    <div className="section page">
      <p className="eyebrow">{t('trips')}</p>
      <h1>{t('tripsTitle')}</h1>
      <p className="lead">{t('tripsText')}</p>
      <ErrorMessage error={user.error ?? trips.error} />
      {!user.data ? (
        <Link className="button" to="/account?returnTo=/trips">
          {t('signIn')}
        </Link>
      ) : trips.isPending ? (
        <Loading />
      ) : trips.data?.length === 0 ? (
        <EmptyTrips />
      ) : (
        <div className="trip-list">
          {trips.data?.map((trip, i) => (
            <Link className="trip-row" key={trip.id} to={`/trips/${trip.id}`}>
              <span className="trip-index">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h2>{trip.title}</h2>
                <p>
                  <CalendarDays size={16} aria-hidden="true" />
                  {formatDate(trip.startDate, locale)} <Users size={16} aria-hidden="true" />
                  {trip.travellers}
                </p>
              </div>
              <ArrowUpRight size={24} aria-hidden="true" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
export function TripPage() {
  const { id = '' } = useParams();
  const { t } = useTranslation();
  const user = useUser();
  const trip = useQuery({
    queryKey: ['trip', id],
    queryFn: () => api.trip(id),
    enabled: !!user.data,
  });
  if (user.isPending) return <Loading />;
  if (!user.data)
    return (
      <div className="section">
        <ErrorMessage error={user.error} />
        <Link className="button" to={`/account?returnTo=/trips/${id}`}>
          {t('signIn')}
        </Link>
      </div>
    );
  if (trip.isPending) return <Loading />;
  if (!trip.data)
    return (
      <div className="section">
        <ErrorMessage error={trip.error} />
        <Link to="/trips">{t('backTrips')}</Link>
      </div>
    );
  return <TripEditor key={trip.data.id} trip={trip.data} />;
}
function TripEditor({ trip }: { trip: Trip }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [notes, setNotes] = useState(trip.notes);
  const [days, setDays] = useState(trip.days);
  const save = useMutation({
    mutationFn: () => api.updateTrip(trip.id, { notes, days }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['trip', trip.id], updated);
    },
  });
  return (
    <div className="section page">
      <Link className="text-link" to="/trips">
        <ArrowLeft size={16} aria-hidden="true" />
        {t('backTrips')}
      </Link>
      <p className="eyebrow spaced">{t('itinerary')}</p>
      <h1>{trip.title}</h1>
      <p className="lead">
        {formatDate(trip.startDate, locale)} · {t('days', { count: trip.days.length })} ·{' '}
        {trip.travellers} {t('travellers').toLowerCase()}
      </p>
      <div className="detail-grid">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate();
          }}
        >
          <div className="itinerary">
            {days.map((day, index) => (
              <div className="itinerary-day" key={day.day}>
                <span>{String(day.day).padStart(2, '0')}</span>
                <div>
                  <label className="eyebrow" htmlFor={`day-${day.day}`}>
                    {t('day', { count: day.day })}
                  </label>
                  <input
                    className="day-title"
                    id={`day-${day.day}`}
                    value={day.title}
                    maxLength={120}
                    required
                    onChange={(e) => {
                      setDays(
                        days.map((item, i) =>
                          i === index ? { ...item, title: e.target.value } : item,
                        ),
                      );
                      save.reset();
                    }}
                  />
                  <p>{day.activities.join(' ')}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="field">
            <label htmlFor="notes">{t('notes')}</label>
            <textarea
              id="notes"
              rows={5}
              maxLength={4000}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                save.reset();
              }}
            />
          </div>
          <button className="button" type="submit" disabled={save.isPending}>
            {save.isPending ? t('loading') : t('saveNotes')}
          </button>
          {save.isSuccess && <p role="status">{t('saved')}</p>}
          <ErrorMessage error={save.error} />
        </form>
        <aside className="panel booking-panel">
          <h2>{t('booking')}</h2>
          <Link
            className="button"
            to={`/services/tours?destination=${encodeURIComponent(trip.title)}`}
          >
            {t('searchAvailability')}
          </Link>
        </aside>
      </div>
    </div>
  );
}

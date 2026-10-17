import type { Destination } from '@travel/contracts';
import { brand } from '@travel/design-tokens';
import { formatMoney } from '@travel/i18n';
import { ArrowRight, ArrowUpRight, Compass } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Brand } from './brand';
import { useLocale, useUser } from './lib';

export function Layout() {
  const { t, i18n } = useTranslation();
  const locale = useLocale();
  const user = useUser();
  useEffect(() => {
    document.documentElement.lang = locale;
    localStorage.setItem('travel-locale', locale);
  }, [locale]);
  return (
    <>
      <a className="skip" href="#main">
        {t('skip')}
      </a>
      <header className="header">
        <Link className="brand" to="/">
          <Brand />
        </Link>
        <nav aria-label={t('services')}>
          <NavLink to="/services/flights">{t('flightsNav')}</NavLink>
          <NavLink to="/services/hotels">{t('hotelsNav')}</NavLink>
          <NavLink to="/explore">{t('toursNav')}</NavLink>
          <details className="more-nav">
            <summary>
              {t('moreTravel')}
              <span aria-hidden="true">⌄</span>
            </summary>
            <div className="more-menu">
              <Link
                to="/services/cars"
                onClick={(e) => e.currentTarget.closest('details')?.removeAttribute('open')}
              >
                {t('service_cars')}
              </Link>
              <Link
                to="/services/visa"
                onClick={(e) => e.currentTarget.closest('details')?.removeAttribute('open')}
              >
                {t('service_visa')}
              </Link>
              <Link
                to="/services"
                onClick={(e) => e.currentTarget.closest('details')?.removeAttribute('open')}
              >
                {t('services')}
              </Link>
            </div>
          </details>
          <NavLink to="/bookings">{t('myBookings')}</NavLink>
        </nav>
        <div className="header-actions">
          <label className="sr-only" htmlFor="locale">
            {t('language')}
          </label>
          <select
            id="locale"
            value={locale}
            onChange={(e) => void i18n.changeLanguage(e.target.value)}
          >
            <option value="en">EN</option>
            <option value="fr">FR</option>
          </select>
          <Link className="account-link" to="/account">
            {user.data?.name.split(' ')[0] ?? t('signIn')}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <footer className="footer">
        <div>
          <Link className="brand" to="/">
            <Brand />
          </Link>
          <p>{t('aboutAgency')}</p>
        </div>
        <div className="footer-end">
          <Link to="/services/flights">{t('flightsNav')}</Link>
          <Link to="/bookings">{t('myBookings')}</Link>
          <span>
            © {new Date().getFullYear()} {brand.name}
          </span>
        </div>
      </footer>
    </>
  );
}
export function DestinationCard({ destination }: { destination: Destination }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <Link className="destination-card" to={`/destinations/${destination.slug}`}>
      <div className="card-image">
        <img
          src={destination.image}
          alt={destination.imageAlt}
          loading="lazy"
          width="600"
          height="700"
        />
        <span className="image-label">{t('days', { count: destination.durationDays })}</span>
        <span className="card-arrow">
          <ArrowUpRight size={22} aria-hidden="true" />
        </span>
      </div>
      <div className="card-meta">
        <span>{destination.country}</span>
        <span>{destination.tags[0]}</span>
      </div>
      <h3>{destination.name}</h3>
      <p>
        {t('from')} <strong>{formatMoney(destination.price, locale)}</strong>{' '}
        <span>{t('perPerson')}</span>
      </p>
    </Link>
  );
}
export function EmptyTrips() {
  const { t } = useTranslation();
  return (
    <div className="empty">
      <Compass size={42} strokeWidth={1} aria-hidden="true" />
      <h2>{t('emptyTrips')}</h2>
      <Link className="button" to="/explore">
        {t('emptyTripsCta')}
        <ArrowRight size={18} aria-hidden="true" />
      </Link>
    </div>
  );
}

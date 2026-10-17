import type { Destination } from '@travel/contracts';
import { brand } from '@travel/design-tokens';
import { formatMoney } from '@travel/i18n';
import {
  ArrowRight,
  ArrowUpRight,
  CarFront,
  Compass,
  FileCheck,
  Hotel,
  Map as MapIcon,
  Plane,
  ShieldCheck,
} from 'lucide-react';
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
          <NavLink to="/services/flights">
            <Plane size={18} aria-hidden="true" />
            {t('flightsNav')}
          </NavLink>
          <NavLink to="/services/hotels">
            <Hotel size={18} aria-hidden="true" />
            {t('hotelsNav')}
          </NavLink>
          <NavLink to="/services/tours">
            <MapIcon size={18} aria-hidden="true" />
            {t('toursNav')}
          </NavLink>
          <NavLink to="/services/cars">
            <CarFront size={18} aria-hidden="true" />
            {t('service_cars')}
          </NavLink>
          <NavLink to="/services/visa">
            <FileCheck size={18} aria-hidden="true" />
            {t('service_visa')}
          </NavLink>
          <NavLink to="/services/insurance">
            <ShieldCheck size={18} aria-hidden="true" />
            {t('insuranceNav')}
          </NavLink>
        </nav>
        <div className="header-actions">
          <NavLink className="bookings-link" to="/bookings">
            {t('myBookings')}
          </NavLink>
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
          <p>{brand.companyName}</p>
          <div className="footer-contacts">
            <a href={brand.phoneHref}>{brand.phone}</a>
            <a href={brand.emailHref}>{brand.email}</a>
          </div>
          <div className="footer-socials">
            <a href={brand.whatsappHref} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
            <a href={brand.telegramHref} target="_blank" rel="noreferrer">
              Telegram
            </a>
            <a href={brand.facebookHref} target="_blank" rel="noreferrer">
              Facebook
            </a>
          </div>
        </div>
        <div className="footer-end">
          <Link to="/services/flights">{t('flightsNav')}</Link>
          <Link to="/bookings">{t('myBookings')}</Link>
          <span>
            © {new Date().getFullYear()} {brand.companyName}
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
        <span>
          {destination.tags.find((tag) => tag !== destination.country && tag !== destination.name)}
        </span>
      </div>
      <h3>{destination.name}</h3>
      {destination.price && (
        <p>
          {t('from')} <strong>{formatMoney(destination.price, locale)}</strong>{' '}
          <span>{t('perPerson')}</span>
        </p>
      )}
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

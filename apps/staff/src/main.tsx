import { QueryClient, QueryClientProvider, useMutation, useQuery } from '@tanstack/react-query';
import { ApiError, createApiClient } from '@travel/api-client';
import { resolveLocale } from '@travel/contracts';
import { brand, colors } from '@travel/design-tokens';
import { createI18n, errorKeys, formatMoney } from '@travel/i18n';
import { ArrowRight, LogOut, Plane, Search } from 'lucide-react';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nextProvider, useTranslation } from 'react-i18next';
import '@fontsource-variable/outfit';
import './styles.css';

const api = createApiClient({ baseUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:4000' });
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 15_000 } },
});
const i18n = createI18n(localStorage.getItem('travel-locale') ?? navigator.language);
for (const [key, value] of Object.entries(colors))
  document.documentElement.style.setProperty(`--${key}`, value);
function ErrorMessage({ error }: { error: unknown }) {
  const { t } = useTranslation();
  return error ? (
    <p className="error" role="alert">
      {t(error instanceof ApiError ? (errorKeys[error.code] ?? 'genericError') : 'genericError')}
    </p>
  ) : null;
}
function App() {
  const { t, i18n } = useTranslation();
  const locale = resolveLocale(i18n.language);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const user = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return await api.me();
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
  });
  const login = useMutation({
    mutationFn: () => api.login({ email, password }),
    onSuccess: () => {
      setPassword('');
      void client.invalidateQueries({ queryKey: ['me'] });
    },
  });
  const logout = useMutation({
    mutationFn: () => api.logout(),
    onSuccess: () => {
      client.clear();
      client.setQueryData(['me'], null);
      setSearch('');
      setStatus('all');
    },
  });
  const bookings = useQuery({
    queryKey: ['staff-reservations'],
    queryFn: () => api.reservations(true),
    enabled: user.data?.role === 'agent',
    refetchInterval: user.data?.role === 'agent' ? 30_000 : false,
  });
  const filtered = bookings.data?.filter(
    (b) =>
      (status === 'all' || b.status === status) &&
      `${b.reference ?? ''} ${b.contactName} ${b.email} ${b.offer.title[locale]} ${Object.values(b.offer.search.details).join(' ')}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  useEffect(() => {
    document.documentElement.lang = locale;
    localStorage.setItem('travel-locale', locale);
  }, [locale]);
  return (
    <>
      <a className="skip" href="#main">
        {t('skip')}
      </a>
      <header className="portal-header">
        <div className="portal-brand">
          <img src="/janka-official-logo.jpg" alt="" width="56" height="56" />
          <span>
            <strong>{brand.shortName}</strong>
            <small>{brand.descriptor}</small>
          </span>
        </div>
        <span className="portal-label">{t('portalTitle')}</span>
        <div className="portal-actions">
          {user.data?.role === 'agent' && (
            <a
              className="catalog-link"
              href={
                new URL(
                  '/admin/collections/service-listings',
                  import.meta.env.VITE_CMS_URL ?? 'http://localhost:3001',
                ).href
              }
            >
              {t('manageListings')}
            </a>
          )}
          <label>
            <span className="sr-only">{t('language')}</span>
            <select value={locale} onChange={(e) => void i18n.changeLanguage(e.target.value)}>
              <option value="en">EN</option>
              <option value="fr">FR</option>
            </select>
          </label>
          {user.data && (
            <button
              className="logout"
              type="button"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
            >
              <LogOut size={16} aria-hidden="true" />
              {t('signOut')}
            </button>
          )}
        </div>
      </header>
      <main id="main">
        <ErrorMessage error={logout.error ?? user.error} />
        {user.isPending ? (
          <p role="status">{t('loading')}</p>
        ) : !user.data ? (
          <div className="portal-login">
            <div className="login-story">
              <Plane size={40} strokeWidth={1} aria-hidden="true" />
              <h1>{t('portalTitle')}</h1>
              <p>{t('portalIntro')}</p>
            </div>
            <form
              className="login-form"
              onSubmit={(e) => {
                e.preventDefault();
                login.mutate();
              }}
            >
              <p className="eyebrow">{brand.name}</p>
              <h2>{t('portalSignIn')}</h2>
              <label>
                {t('email')}
                <input
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label>
                {t('password')}
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <ErrorMessage error={login.error} />
              <button className="button" type="submit" disabled={login.isPending}>
                {login.isPending ? t('loading') : t('signIn')}
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </form>
          </div>
        ) : user.data.role !== 'agent' ? (
          <div className="restricted">
            <h1>{t('portalTitle')}</h1>
            <p role="alert">{t('portalRestricted')}</p>
          </div>
        ) : (
          <>
            <div className="workspace-heading">
              <div>
                <p className="eyebrow">{brand.name}</p>
                <h1>{t('portalTitle')}</h1>
              </div>
              <span>{user.data.name}</span>
            </div>
            <div className="workspace-toolbar">
              <label className="search">
                <Search size={18} aria-hidden="true" />
                <span className="sr-only">{t('bookingSearch')}</span>
                <input
                  type="search"
                  value={search}
                  placeholder={t('bookingSearchPlaceholder')}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              <label className="status-filter">
                <span className="sr-only">{t('staffStatus')}</span>
                <select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="all">{t('allStatuses')}</option>
                  {['processing', 'confirmed', 'cancelling', 'cancelled', 'failed', 'unknown'].map(
                    (value) => (
                      <option key={value} value={value}>
                        {t(`reservation_${value}`)}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <span className="booking-count">
                {t('bookingCount', { count: filtered?.length ?? 0 })}
              </span>
            </div>
            <ErrorMessage error={bookings.error} />
            {bookings.isPending && <p role="status">{t('loading')}</p>}
            {filtered?.length === 0 && <p className="empty">{t('noMatchingBookings')}</p>}
            <div className="booking-queue">
              {filtered?.map((b) => (
                <details className="booking" key={b.id}>
                  <summary>
                    <div>
                      <span className="booking-reference">{b.reference ?? b.id.slice(0, 8)}</span>
                      <h2>{b.offer.title[locale]}</h2>
                      <span>{t(`service_${b.offer.service}`)}</span>
                    </div>
                    <div className="customer">
                      <strong>{b.contactName}</strong>
                      <span>{b.email}</span>
                    </div>
                    <div className="booking-total">
                      <span className={`status status-${b.status}`}>
                        {t(`reservation_${b.status}`)}
                      </span>
                      <strong>{formatMoney(b.offer.total, locale)}</strong>
                    </div>
                  </summary>
                  <div className="booking-expanded">
                    <div>
                      <h3>{t('contactDetails')}</h3>
                      <p>{b.contactName}</p>
                      <p>{b.email}</p>
                      <p>{b.phone}</p>
                      <p>{b.passengerNames.join(' · ')}</p>
                    </div>
                    <dl>
                      {Object.entries(b.offer.search.details).map(([key, value]) => (
                        <div key={key}>
                          <dt>{t(`field_${key}`)}</dt>
                          <dd>{t(`option_${value}`, { defaultValue: String(value) })}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </details>
              ))}
            </div>
          </>
        )}
      </main>
      <footer>
        © {new Date().getFullYear()} {brand.name}
      </footer>
    </>
  );
}
const root = document.getElementById('root');
if (!root) throw new Error('Missing application root.');
createRoot(root).render(
  <StrictMode>
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={client}>
        <App />
      </QueryClientProvider>
    </I18nextProvider>
  </StrictMode>,
);

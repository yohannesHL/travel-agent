import { QueryClientProvider } from '@tanstack/react-query';
import { colors } from '@travel/design-tokens';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { createBrowserRouter, Link, Navigate, RouterProvider } from 'react-router-dom';
import { Layout } from './components';
import { i18n, queryClient } from './lib';
import { Account } from './pages/account';
import { BookingPage, Bookings, CheckoutPage } from './pages/bookings';
import { DestinationPage } from './pages/destination';
import { Explore } from './pages/explore';
import { Landing } from './pages/landing';
import { ServiceFormPage, Services } from './pages/services';
import { TripPage, Trips } from './pages/trips';
import '@fontsource-variable/outfit';
import './styles.css';
import './refinements.css';
import './journeys.css';
import '@daypicker/react/style.css';
import './date-picker.css';

for (const [key, value] of Object.entries(colors))
  document.documentElement.style.setProperty(`--${key}`, value);
function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="section page">
      <h1>{t('notFound')}</h1>
      <Link className="button" to="/explore">
        {t('backExplore')}
      </Link>
    </div>
  );
}
const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <NotFound />,
    children: [
      { path: '/', element: <Landing /> },
      { path: '/services', element: <Services /> },
      { path: '/services/:service', element: <ServiceFormPage /> },
      { path: '/requests', element: <Navigate to="/bookings" replace /> },
      { path: '/bookings', element: <Bookings /> },
      { path: '/bookings/:id', element: <BookingPage /> },
      { path: '/checkout/:id', element: <CheckoutPage /> },
      { path: '/requests/:id', element: <Navigate to="/bookings" replace /> },
      { path: '/staff/*', element: <Navigate to="/" replace /> },
      { path: '/explore', element: <Explore /> },
      { path: '/destinations/:slug', element: <DestinationPage /> },
      { path: '/account', element: <Account /> },
      { path: '/trips', element: <Trips /> },
      { path: '/trips/:id', element: <TripPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
const root = document.getElementById('root');
if (!root) throw new Error('Missing application root.');
createRoot(root).render(
  <StrictMode>
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </I18nextProvider>
  </StrictMode>,
);

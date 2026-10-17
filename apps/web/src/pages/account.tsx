import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthFields } from '../auth-fields';
import { CheckoutSteps, OfferSummary, offerSearchPath } from '../booking-summary';
import { api, ErrorMessage, Loading, queryClient, useUser } from '../lib';

export function Account() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const user = useUser();
  const returnTo = params.get('returnTo');
  const checkoutId = /^\/checkout\/([a-f0-9-]{36})$/.exec(returnTo ?? '')?.[1];
  const offer = useQuery({
    queryKey: ['offer', checkoutId],
    queryFn: () => api.offer(checkoutId ?? ''),
    enabled: !!checkoutId,
    retry: false,
  });
  const logout = useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' });
      queryClient.setQueryData(['me'], null);
    },
  });
  if (user.isPending) return <Loading />;
  if (user.data && checkoutId) return <Navigate to={`/checkout/${checkoutId}`} replace />;
  if (user.data)
    return (
      <div className="section page narrow">
        <p className="eyebrow">{t('account')}</p>
        <h1>{t('welcome')}</h1>
        <p>
          {t('signedInAs')} {user.data.email}
        </p>
        <Link className="button" to="/trips">
          {t('trips')}
        </Link>
        <button
          type="button"
          className="text-link spaced"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
        >
          {t('signOut')}
        </button>
        <ErrorMessage error={logout.error} />
      </div>
    );
  return (
    <div className={checkoutId ? 'section page checkout-auth' : 'auth-page'}>
      {checkoutId ? (
        <CheckoutSteps current={2} />
      ) : (
        <div className="auth-story">
          <h1>{t('accountTitle')}</h1>
        </div>
      )}
      <div className={checkoutId ? 'checkout-auth-layout' : 'auth-form-wrap'}>
        <div className="panel auth-panel">
          <h2>{t(checkoutId ? 'signInBooking' : 'accountAccess')}</h2>
          <AuthFields
            onAuthenticated={() =>
              navigate(
                returnTo?.startsWith('/') && !returnTo.startsWith('//') && !returnTo.includes('\\')
                  ? returnTo
                  : '/trips',
              )
            }
          />
          <ErrorMessage error={user.error} />
        </div>
        {checkoutId && (
          <div className="checkout-auth-summary">
            {offer.isPending ? (
              <Loading />
            ) : offer.data ? (
              <OfferSummary offer={offer.data} />
            ) : (
              <ErrorMessage error={offer.error} />
            )}
            <Link className="text-link" to={offer.data ? offerSearchPath(offer.data) : '/services'}>
              ← {t('backToSearch')}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

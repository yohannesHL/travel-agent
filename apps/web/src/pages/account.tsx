import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, ErrorMessage, Loading, queryClient, useUser } from '../lib';

export function Account() {
  const { t } = useTranslation();
  const [register, setRegister] = useState(false);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const user = useUser();
  const auth = useMutation({
    mutationFn: (input: { email: string; password: string; name: string }) =>
      register ? api.register(input) : api.login(input),
    onSuccess: ({ user: account }) => {
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' });
      queryClient.setQueryData(['me'], account);
      const returnTo = params.get('returnTo');
      navigate(
        returnTo?.startsWith('/') && !returnTo.startsWith('//') && !returnTo.includes('\\')
          ? returnTo
          : '/trips',
      );
    },
  });
  const logout = useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' });
      queryClient.setQueryData(['me'], null);
    },
  });
  if (user.isPending) return <Loading />;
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
    <div className="auth-page">
      <div className="auth-story">
        <p className="eyebrow">{t('eyebrow')}</p>
        <h1>{t('accountTitle')}</h1>
        <p>{t('accountHint')}</p>
      </div>
      <div className="panel auth-panel">
        <h2>{register ? t('registerTitle') : t('welcome')}</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const values = new FormData(event.currentTarget);
            auth.mutate({
              name: String(values.get('name') ?? ''),
              email: String(values.get('email')),
              password: String(values.get('password')),
            });
          }}
        >
          {register && (
            <div className="field">
              <label htmlFor="name">{t('name')}</label>
              <input
                id="name"
                name="name"
                autoComplete="name"
                minLength={2}
                maxLength={100}
                required
              />
            </div>
          )}
          <div className="field">
            <label htmlFor="email">{t('email')}</label>
            <input type="email" id="email" name="email" autoComplete="email" required />
          </div>
          <div className="field">
            <label htmlFor="password">{t('password')}</label>
            <input
              type="password"
              id="password"
              name="password"
              autoComplete={register ? 'new-password' : 'current-password'}
              minLength={12}
              maxLength={128}
              aria-describedby="password-help"
              required
            />
            <small id="password-help">{t('passwordHelp')}</small>
          </div>
          <ErrorMessage error={auth.error ?? user.error} />
          <button type="submit" className="button wide" disabled={auth.isPending}>
            {auth.isPending ? t('loading') : register ? t('register') : t('signIn')}
          </button>
        </form>
        <p className="small">
          {register ? t('hasAccount') : t('noAccount')}{' '}
          <button
            className="inline-button"
            type="button"
            onClick={() => {
              setRegister(!register);
              auth.reset();
            }}
          >
            {register ? t('signIn') : t('register')}
          </button>
        </p>
      </div>
    </div>
  );
}

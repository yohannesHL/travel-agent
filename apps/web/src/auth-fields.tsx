import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, ErrorMessage, queryClient } from './lib';

export function AuthFields({
  onAuthenticated,
  defaultName = '',
  defaultEmail = '',
  preserveOfferId,
}: {
  onAuthenticated: () => void;
  defaultName?: string;
  defaultEmail?: string;
  preserveOfferId?: string;
}) {
  const { t } = useTranslation();
  const [register, setRegister] = useState(false);
  const auth = useMutation({
    mutationFn: (input: { name: string; email: string; password: string }) =>
      register ? api.register(input) : api.login(input),
    onSuccess: ({ user }) => {
      queryClient.removeQueries({
        predicate: (query) =>
          query.queryKey[0] !== 'me' &&
          !(query.queryKey[0] === 'offer' && query.queryKey[1] === preserveOfferId),
      });
      queryClient.setQueryData(['me'], user);
      onAuthenticated();
    },
  });
  return (
    <>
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
          <label className="field">
            {t('name')}
            <input
              name="name"
              autoComplete="name"
              minLength={2}
              maxLength={100}
              defaultValue={defaultName}
              required
            />
          </label>
        )}
        <label className="field">
          {t('email')}
          <input
            type="email"
            name="email"
            autoComplete="email"
            defaultValue={defaultEmail}
            required
          />
        </label>
        <label className="field">
          {t('password')}
          <input
            type="password"
            name="password"
            autoComplete={register ? 'new-password' : 'current-password'}
            minLength={register ? 12 : 1}
            maxLength={128}
            aria-describedby={register ? 'password-help' : undefined}
            required
          />
        </label>
        {register && <small id="password-help">{t('passwordHelp')}</small>}
        <ErrorMessage error={auth.error} />
        <button type="submit" className="button wide" disabled={auth.isPending}>
          {auth.isPending ? t('loading') : register ? t('register') : t('signIn')}
        </button>
      </form>
      <p className="small">
        {register ? t('hasAccount') : t('noAccount')}{' '}
        <button
          className="inline-button"
          type="button"
          disabled={auth.isPending}
          onClick={() => {
            setRegister(!register);
            auth.reset();
          }}
        >
          {register ? t('signIn') : t('register')}
        </button>
      </p>
    </>
  );
}

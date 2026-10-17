import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, queryClient, saveSession } from './lib';
import { Button, ErrorMessage, Field } from './ui';

export function CheckoutAuth({
  offerId,
  defaultName,
  defaultEmail,
  onAuthenticated,
}: {
  offerId: string;
  defaultName: string;
  defaultEmail: string;
  onAuthenticated: () => void;
}) {
  const { t } = useTranslation();
  const [register, setRegister] = useState(false);
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('');
  const auth = useMutation({
    mutationFn: async () => {
      const session = await (register
        ? api.register({ name, email, password })
        : api.login({ email, password }));
      await saveSession(session.token);
      return session;
    },
    onSuccess: ({ user }) => {
      setPassword('');
      queryClient.removeQueries({
        predicate: (query) =>
          query.queryKey[0] !== 'me' &&
          !(query.queryKey[0] === 'offer' && query.queryKey[1] === offerId),
      });
      queryClient.setQueryData(['me'], user);
      onAuthenticated();
    },
  });
  return (
    <>
      {register && (
        <Field
          label={t('name')}
          value={name}
          onChangeText={setName}
          autoComplete="name"
          maxLength={100}
        />
      )}
      <Field
        label={t('email')}
        value={email}
        onChangeText={setEmail}
        autoComplete="email"
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <Field
        label={t('password')}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete={register ? 'new-password' : 'current-password'}
        autoCapitalize="none"
        maxLength={128}
      />
      <ErrorMessage error={auth.error} />
      <Button
        title={auth.isPending ? t('loading') : register ? t('register') : t('signIn')}
        disabled={auth.isPending}
        onPress={() => auth.mutate()}
      />
      <Button
        secondary
        title={register ? t('signIn') : t('register')}
        disabled={auth.isPending}
        onPress={() => {
          setRegister(!register);
          auth.reset();
        }}
      />
    </>
  );
}

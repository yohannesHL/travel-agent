import { useMutation, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { BookingSummary } from '../../src/booking-summary';
import {
  api,
  changeLocale,
  clearSession,
  queryClient,
  saveSession,
  useLocale,
  useUser,
} from '../../src/lib';
import { Body, Button, ErrorMessage, Field, Loading, Screen, styles, Title } from '../../src/ui';

export default function Account() {
  const { checkoutId } = useLocalSearchParams<{ checkoutId?: string }>();
  const { t } = useTranslation();
  const locale = useLocale();
  const user = useUser();
  const offer = useQuery({
    queryKey: ['offer', checkoutId],
    queryFn: () => api.offer(checkoutId ?? ''),
    enabled: !!checkoutId,
    retry: false,
  });
  const [register, setRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const auth = useMutation({
    mutationFn: async () => {
      const session = await (register
        ? api.register({ name, email, password })
        : api.login({ email, password }));
      await saveSession(session.token);
      return session;
    },
    onSuccess: ({ user: account }) => {
      setPassword('');
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' });
      queryClient.setQueryData(['me'], account);
      if (
        checkoutId &&
        /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(checkoutId)
      ) {
        router.replace({ pathname: '/checkout/[id]', params: { id: checkoutId } });
      }
    },
  });
  const logout = useMutation({
    mutationFn: async () => {
      await api.logout();
      await clearSession();
    },
    onSuccess: () => {
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' });
      queryClient.setQueryData(['me'], null);
    },
  });
  const language = useMutation({ mutationFn: () => changeLocale(locale === 'en' ? 'fr' : 'en') });
  return (
    <Screen>
      <Title>
        {user.data
          ? t('welcome')
          : checkoutId
            ? t(register ? 'createBookingAccount' : 'signInBooking')
            : register
              ? t('registerTitle')
              : t('accountTitle')}
      </Title>
      {user.isPending ? (
        <Loading />
      ) : user.data ? (
        <>
          <Body>{user.data.name}</Body>
          <Body>{user.data.email}</Body>
          <Button
            title={t('signOut')}
            disabled={logout.isPending}
            onPress={() => logout.mutate()}
          />
        </>
      ) : (
        <>
          {!checkoutId && <Body>{t('accountHint')}</Body>}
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
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
          <Field
            label={t('password')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete={register ? 'new-password' : 'current-password'}
            maxLength={128}
          />
          <Text style={styles.small}>{t('passwordHelp')}</Text>
          <Button
            title={auth.isPending ? t('loading') : register ? t('register') : t('signIn')}
            disabled={auth.isPending}
            onPress={() => auth.mutate()}
          />
          <Button
            secondary
            title={register ? t('signIn') : t('register')}
            onPress={() => {
              setRegister(!register);
              auth.reset();
            }}
          />
        </>
      )}
      {!user.data && checkoutId && offer.data && <BookingSummary offer={offer.data} />}
      <ErrorMessage error={offer.error} />
      <ErrorMessage error={auth.error ?? logout.error ?? user.error ?? language.error} />
      <View style={styles.divider} />
      <Text style={styles.label}>{t('language')}</Text>
      <Button
        secondary
        title={locale === 'en' ? 'Français' : 'English'}
        onPress={() => language.mutate()}
      />
    </Screen>
  );
}

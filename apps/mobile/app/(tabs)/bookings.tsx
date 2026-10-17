import { useQuery } from '@tanstack/react-query';
import { formatMoney } from '@travel/i18n';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { api, useLocale, useUser } from '../../src/lib';
import { Body, Button, ErrorMessage, Loading, Screen, styles, Title } from '../../src/ui';
export default function Bookings() {
  const { t } = useTranslation();
  const locale = useLocale();
  const user = useUser();
  const bookings = useQuery({
    queryKey: ['reservations'],
    queryFn: () => api.reservations(),
    enabled: !!user.data,
  });
  return (
    <Screen>
      <Title>{t('myBookings')}</Title>
      {user.isPending ? (
        <Loading />
      ) : !user.data ? (
        <Button title={t('signIn')} onPress={() => router.push('/(tabs)/account')} />
      ) : (
        <>
          <Button secondary title={t('refresh')} onPress={() => void bookings.refetch()} />
          {bookings.isPending && <Loading />}
          {bookings.data?.length === 0 && <Body>{t('noBookings')}</Body>}
          {bookings.data?.map((b) => (
            <View key={b.id} style={[styles.card, styles.cardBody]}>
              <Text style={styles.subtitle}>{b.offer.title[locale]}</Text>
              <Body>{t(`reservation_${b.status}`)}</Body>
              <Body>{b.reference}</Body>
              <Body>{formatMoney(b.offer.total, locale)}</Body>
              <Button
                title={t('bookingDetails')}
                onPress={() => router.push(`/bookings/${b.id}`)}
              />
            </View>
          ))}
        </>
      )}
      <ErrorMessage error={user.error ?? bookings.error} />
    </Screen>
  );
}

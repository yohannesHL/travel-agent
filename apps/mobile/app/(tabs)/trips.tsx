import { useQuery } from '@tanstack/react-query';
import { formatDate } from '@travel/i18n';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import { api, useLocale, useUser } from '../../src/lib';
import { Body, Button, ErrorMessage, Loading, Screen, styles, Title } from '../../src/ui';

export default function Trips() {
  const { t } = useTranslation();
  const locale = useLocale();
  const user = useUser();
  const router = useRouter();
  const trips = useQuery({ queryKey: ['trips'], queryFn: api.trips, enabled: !!user.data });
  return (
    <Screen>
      <Title>{t('tripsTitle')}</Title>
      <Body>{t('tripsText')}</Body>
      {user.isPending ? (
        <Loading />
      ) : !user.data ? (
        <Button title={t('signIn')} onPress={() => router.push('/(tabs)/account')} />
      ) : trips.isPending ? (
        <Loading />
      ) : trips.data?.length === 0 ? (
        <>
          <Body>{t('emptyTrips')}</Body>
          <Button title={t('emptyTripsCta')} onPress={() => router.push('/')} />
        </>
      ) : (
        trips.data?.map((trip) => (
          <Pressable
            key={trip.id}
            accessibilityRole="button"
            onPress={() => router.push(`/trips/${trip.id}`)}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
          >
            <View style={styles.cardBody}>
              <Text style={styles.subtitle}>{trip.title}</Text>
              <Body>
                {formatDate(trip.startDate, locale)} · {trip.travellers} {t('travellers')}
              </Body>
            </View>
          </Pressable>
        ))
      )}
      <ErrorMessage error={user.error ?? trips.error} />
    </Screen>
  );
}

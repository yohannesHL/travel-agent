import { useMutation, useQuery } from '@tanstack/react-query';
import type { Trip } from '@travel/contracts';
import { formatDate } from '@travel/i18n';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { api, queryClient, useLocale, useUser } from '../../src/lib';
import { Body, Button, ErrorMessage, Field, Loading, Screen, styles, Title } from '../../src/ui';

export default function TripPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useUser();
  const { t } = useTranslation();
  const router = useRouter();
  const trip = useQuery({
    queryKey: ['trip', id],
    queryFn: () => api.trip(id),
    enabled: !!user.data,
  });
  if (user.isPending)
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  if (!user.data)
    return (
      <Screen>
        <ErrorMessage error={user.error} />
        <Button title={t('signIn')} onPress={() => router.push('/(tabs)/account')} />
      </Screen>
    );
  if (trip.isPending)
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  return trip.data ? (
    <TripDetail key={trip.data.id} trip={trip.data} />
  ) : (
    <Screen>
      <ErrorMessage error={trip.error} />
    </Screen>
  );
}
function TripDetail({ trip }: { trip: Trip }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const router = useRouter();
  const [notes, setNotes] = useState(trip.notes);
  const save = useMutation({
    mutationFn: () => api.updateTrip(trip.id, { notes }),
    onSuccess: (data) => queryClient.setQueryData(['trip', trip.id], data),
  });
  return (
    <Screen>
      <Text style={styles.eyebrow}>{t('itinerary')}</Text>
      <Title>{trip.title}</Title>
      <Body>
        {formatDate(trip.startDate, locale)} · {trip.travellers} {t('travellers')}
      </Body>
      {trip.days.map((day) => (
        <View style={styles.cardBody} key={day.day}>
          <Text style={styles.eyebrow}>{t('day', { count: day.day })}</Text>
          <Text style={styles.subtitle}>{day.title}</Text>
          {day.activities.map((activity) => (
            <Body key={activity}>{activity}</Body>
          ))}
        </View>
      ))}
      <Field
        label={t('notes')}
        multiline
        value={notes}
        onChangeText={(value) => {
          setNotes(value);
          save.reset();
        }}
        maxLength={4000}
      />
      <Button
        title={save.isPending ? t('loading') : t('saveNotes')}
        disabled={save.isPending}
        onPress={() => save.mutate()}
      />
      {save.isSuccess && (
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          {t('saved')}
        </Text>
      )}
      <Button
        title={t('searchAvailability')}
        onPress={() => router.push(`/services/tours?destination=${encodeURIComponent(trip.title)}`)}
      />
      <ErrorMessage error={save.error} />
    </Screen>
  );
}

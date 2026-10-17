import { useMutation, useQuery } from '@tanstack/react-query';
import { formatMoney } from '@travel/i18n';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Text } from 'react-native';
import { api, queryClient, useLocale, useUser } from '../../src/lib';
import { Body, Button, ErrorMessage, Field, Loading, Screen, styles, Title } from '../../src/ui';

export default function Destination() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { t } = useTranslation();
  const locale = useLocale();
  const user = useUser();
  const [startDate, setStartDate] = useState(
    new Date(Date.now() + 86400_000).toISOString().slice(0, 10),
  );
  const [travellers, setTravellers] = useState('2');
  const destination = useQuery({
    queryKey: ['destination', slug, locale],
    queryFn: () => api.destination(slug, locale),
  });
  const create = useMutation({
    mutationFn: () =>
      api.createTrip({ destinationSlug: slug, startDate, travellers: Number(travellers), locale }),
    onSuccess: async (trip) => {
      await queryClient.invalidateQueries({ queryKey: ['trips'] });
      router.push(`/trips/${trip.id}`);
    },
  });
  if (destination.isPending)
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  if (!destination.data)
    return (
      <Screen>
        <ErrorMessage error={destination.error} />
        <Button title={t('retry')} onPress={() => void destination.refetch()} />
      </Screen>
    );
  const item = destination.data;
  return (
    <Screen>
      <Text style={styles.eyebrow}>
        {item.country} · {t('days', { count: item.durationDays })}
      </Text>
      <Title>{item.name}</Title>
      <Image source={{ uri: item.image }} style={styles.image} accessibilityLabel={item.imageAlt} />
      <Body>{item.description}</Body>
      <Text style={styles.subtitle}>{t('highlights')}</Text>
      {item.highlights.map((highlight) => (
        <Body key={highlight}>• {highlight}</Body>
      ))}
      <Text style={styles.subtitle}>
        {formatMoney(item.price, locale)} {t('perPerson')}
      </Text>
      <Button
        secondary
        title={t('searchAvailability')}
        onPress={() =>
          router.push({
            pathname: '/services/[service]',
            params: { service: 'tours', destination: item.name },
          })
        }
      />
      {user.data ? (
        <>
          <Field
            label={`${t('startDate')} (YYYY-MM-DD)`}
            value={startDate}
            onChangeText={setStartDate}
            autoCapitalize="none"
            maxLength={10}
          />
          <Field
            label={t('travellers')}
            value={travellers}
            onChangeText={setTravellers}
            keyboardType="number-pad"
            maxLength={2}
          />
          <Button
            title={create.isPending ? t('loading') : t('createTrip')}
            disabled={create.isPending}
            onPress={() => create.mutate()}
          />
        </>
      ) : (
        <>
          <Body>{t('signInFirst')}</Body>
          <Button title={t('signIn')} onPress={() => router.push('/(tabs)/account')} />
        </>
      )}
      <ErrorMessage error={create.error ?? user.error} />
    </Screen>
  );
}

import { useQuery } from '@tanstack/react-query';
import { formatMoney } from '@travel/i18n';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, Text, View } from 'react-native';
import { api, useLocale } from '../../src/lib';
import { Body, Button, ErrorMessage, Field, Loading, Screen, styles, Title } from '../../src/ui';

export default function Explore() {
  const { t } = useTranslation();
  const locale = useLocale();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const destinations = useQuery({
    queryKey: ['destinations', locale, search],
    queryFn: () => api.destinations(locale, { q: search }),
  });
  return (
    <Screen>
      <Text style={styles.eyebrow}>{t('flightHeroEyebrow')}</Text>
      <Title>{t('flightHeroTitle')}</Title>
      <Body>{t('flightHeroText')}</Body>
      <Button title={t('searchFlights')} onPress={() => router.push('/services/flights')} />
      <View style={styles.divider} />
      <Text style={styles.subtitle}>{t('toursNav')}</Text>
      <Field
        label={t('destinationLabel')}
        value={query}
        onChangeText={setQuery}
        placeholder={t('searchPlaceholder')}
        returnKeyType="search"
        onSubmitEditing={() => setSearch(query)}
      />
      <Button title={t('search')} onPress={() => setSearch(query)} />
      {destinations.isPending && <Loading />}
      <ErrorMessage error={destinations.error} />
      {destinations.isError && (
        <Button secondary title={t('retry')} onPress={() => void destinations.refetch()} />
      )}
      {destinations.data?.length === 0 && <Body>{t('noResults')}</Body>}
      {destinations.data?.map((destination) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${destination.name}, ${t('viewJourney')}`}
          key={destination.slug}
          onPress={() => router.push(`/destinations/${destination.slug}`)}
          style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
        >
          <Image
            source={{ uri: destination.image }}
            accessibilityLabel={destination.imageAlt}
            style={styles.image}
          />
          <View style={styles.cardBody}>
            <Text style={styles.eyebrow}>
              {destination.country} · {t('days', { count: destination.durationDays })}
            </Text>
            <Text style={styles.subtitle}>{destination.name}</Text>
            <Body>{destination.summary}</Body>
            <Text style={styles.label}>
              {t('from')} {formatMoney(destination.price, locale)} {t('perPerson')}
            </Text>
          </View>
        </Pressable>
      ))}
    </Screen>
  );
}

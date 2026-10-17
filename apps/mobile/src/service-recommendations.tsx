import { useQuery } from '@tanstack/react-query';
import { serviceDiscovery } from '@travel/catalog';
import type { ServiceKind } from '@travel/contracts';
import { router } from 'expo-router';
import { Image, Pressable, Text, View } from 'react-native';
import { api, useLocale } from './lib';
import { Body, ErrorMessage, styles } from './ui';

export function ServiceRecommendations({
  service,
  onChoose,
}: {
  service: ServiceKind;
  onChoose: (values: Record<string, string>) => void;
}) {
  const locale = useLocale();
  const content = serviceDiscovery[service];
  const tours = useQuery({
    queryKey: ['destinations', locale],
    queryFn: () => api.destinations(locale),
    enabled: service === 'tours',
  });
  return (
    <View style={{ gap: 18 }}>
      <Text style={styles.subtitle}>{content.heading[locale]}</Text>
      {content.suggestions.map((suggestion) => (
        <Pressable
          key={suggestion.id}
          accessibilityRole="button"
          accessibilityLabel={suggestion.title[locale]}
          style={styles.card}
          onPress={() => onChoose(suggestion.values)}
        >
          <Image
            source={{ uri: suggestion.image.url }}
            accessibilityLabel={suggestion.image.alt[locale]}
            style={[styles.image, { height: 170 }]}
          />
          <View style={styles.cardBody}>
            <Text style={styles.subtitle}>{suggestion.title[locale]}</Text>
            <Body>{suggestion.caption[locale]}</Body>
          </View>
        </Pressable>
      ))}
      {service === 'tours' && (
        <>
          <ErrorMessage error={tours.error} />
          {tours.data?.slice(0, 3).map((tour) => (
            <Pressable
              key={tour.slug}
              accessibilityRole="button"
              accessibilityLabel={tour.name}
              style={styles.card}
              onPress={() => router.push(`/destinations/${tour.slug}`)}
            >
              <Image
                source={{ uri: tour.image }}
                accessibilityLabel={tour.imageAlt}
                style={[styles.image, { height: 170 }]}
              />
              <View style={styles.cardBody}>
                <Text style={styles.subtitle}>{tour.name}</Text>
              </View>
            </Pressable>
          ))}
        </>
      )}
    </View>
  );
}

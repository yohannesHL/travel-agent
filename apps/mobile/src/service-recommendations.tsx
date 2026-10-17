import { useQuery } from '@tanstack/react-query';
import { serviceDiscovery } from '@travel/catalog';
import { listingSearchValues, type ServiceKind } from '@travel/contracts';
import { formatMoney } from '@travel/i18n';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
  const content = serviceDiscovery[service];
  const listings = useQuery({
    queryKey: ['service-listings', service],
    queryFn: () => (service === 'flights' ? Promise.resolve([]) : api.serviceListings(service)),
    enabled: service !== 'flights',
  });
  return (
    <View style={{ gap: 18 }}>
      <Text style={styles.subtitle}>{content.heading[locale]}</Text>
      {service === 'flights' &&
        content.suggestions.map((suggestion) => (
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
      {service !== 'flights' && (
        <>
          <ErrorMessage error={listings.error} />
          {listings.isPending && <Body>{t('loading')}</Body>}
          {listings.data?.length === 0 && <Body>{t('noAvailability')}</Body>}
          {listings.data?.map((listing) => (
            <View key={listing.id} style={{ gap: 8 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={listing.title[locale]}
                style={styles.card}
                disabled={!listing.available && !listing.destinationSlug}
                onPress={() =>
                  listing.available
                    ? onChoose(listingSearchValues(listing, locale))
                    : listing.destinationSlug &&
                      router.push(`/destinations/${listing.destinationSlug}`)
                }
              >
                <Image
                  source={{ uri: listing.image.url }}
                  accessibilityLabel={listing.image.alt[locale]}
                  style={[styles.image, { height: 170 }]}
                />
                <View style={styles.cardBody}>
                  <Text style={styles.subtitle}>{listing.title[locale]}</Text>
                  <Body>{listing.description[locale]}</Body>
                  {listing.available && listing.unitPrice && (
                    <Body>
                      {formatMoney(listing.unitPrice, locale)} ·{' '}
                      {t(`listingUnit_${listing.priceUnit}`)}
                    </Body>
                  )}
                </View>
              </Pressable>
              {listing.available && listing.service === 'tours' && listing.destinationSlug && (
                <Pressable
                  accessibilityRole="link"
                  onPress={() => router.push(`/destinations/${listing.destinationSlug}`)}
                >
                  <Text style={[styles.body, { textDecorationLine: 'underline' }]}>
                    {t('listingItinerary')}
                  </Text>
                </Pressable>
              )}
            </View>
          ))}
        </>
      )}
    </View>
  );
}

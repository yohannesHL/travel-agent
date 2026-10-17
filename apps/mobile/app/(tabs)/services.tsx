import { serviceDiscovery } from '@travel/catalog';
import { serviceKinds } from '@travel/contracts';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, Text, View } from 'react-native';
import { useLocale } from '../../src/lib';
import { Body, Button, Screen, styles, Title } from '../../src/ui';
export default function Services() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <Screen>
      <Title>{t('allServices')}</Title>
      {serviceKinds.map((service) => (
        <View key={service} style={[styles.card, styles.cardBody]}>
          <Image
            source={{ uri: serviceDiscovery[service].image.url }}
            accessibilityLabel={serviceDiscovery[service].image.alt[locale]}
            style={[styles.image, { height: 160, borderRadius: 6 }]}
          />
          <Text style={styles.subtitle}>{t(`service_${service}`)}</Text>
          <Body>{t(`service_${service}_description`)}</Body>
          <Button
            title={t(service === 'flights' ? 'searchFlights' : 'searchAvailability')}
            onPress={() => router.push(`/services/${service}`)}
          />
        </View>
      ))}
    </Screen>
  );
}

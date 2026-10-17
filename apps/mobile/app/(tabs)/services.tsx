import { serviceKinds } from '@travel/contracts';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { Body, Button, Screen, styles, Title } from '../../src/ui';
export default function Services() {
  const { t } = useTranslation();
  return (
    <Screen>
      <Text style={styles.eyebrow}>{t('localExpertise')}</Text>
      <Title>{t('flightSearchTitle')}</Title>
      <Body>{t('flightSearchIntro')}</Body>
      {serviceKinds.map((service) => (
        <View key={service} style={[styles.card, styles.cardBody]}>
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

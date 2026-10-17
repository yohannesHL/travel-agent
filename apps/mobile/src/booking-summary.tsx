import type { ReservationOffer } from '@travel/contracts';
import { formatMoney } from '@travel/i18n';
import { useTranslation } from 'react-i18next';
import { Image, Text, View } from 'react-native';
import { useLocale } from './lib';
import { Body, styles } from './ui';
export function BookingSummary({ offer }: { offer: ReservationOffer }) {
  const locale = useLocale();
  const { t } = useTranslation();
  return (
    <View style={[styles.card, styles.cardBody]}>
      {offer.image && (
        <Image
          source={{ uri: offer.image.url }}
          accessibilityLabel={offer.image.alt[locale]}
          style={[styles.image, { height: 170, borderRadius: 6 }]}
        />
      )}
      <Text style={styles.subtitle}>{offer.title[locale]}</Text>
      <Body>{offer.description[locale]}</Body>
      {Object.entries(offer.search.details).map(([key, value]) => (
        <Body key={key}>
          {t(`field_${key}`)}: {t(`option_${value}`, { defaultValue: String(value) })}
        </Body>
      ))}
      <Text style={styles.subtitle}>{formatMoney(offer.total, locale)}</Text>
    </View>
  );
}

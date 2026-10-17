import { useMutation } from '@tanstack/react-query';
import {
  initialServiceValues,
  reservationSearchSchema,
  type ServiceKind,
  serviceDetailsFromValues,
  serviceFields,
  serviceKindSchema,
} from '@travel/contracts';
import { formatMoney } from '@travel/i18n';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { api, useLocale, useUser } from '../../src/lib';
import { Body, Button, ErrorMessage, Field, Loading, Screen, styles, Title } from '../../src/ui';
export default function ServicePage() {
  const { service, destination } = useLocalSearchParams<{
    service: string;
    destination?: string;
  }>();
  const parsed = serviceKindSchema.safeParse(service);
  const { t } = useTranslation();
  return parsed.success ? (
    <ServiceForm key={service} service={parsed.data} destination={destination} />
  ) : (
    <Screen>
      <Title>{t('notFound')}</Title>
    </Screen>
  );
}
function ServiceForm({ service, destination }: { service: ServiceKind; destination?: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const user = useUser();
  const [values, setValues] = useState<Record<string, string>>(() => ({
    ...initialServiceValues(service),
    ...(service === 'flights' ? { origin: 'ADD', destination: 'LHR' } : {}),
    ...(destination && service === 'tours' ? { destination: destination.slice(0, 160) } : {}),
  }));
  const [invalid, setInvalid] = useState(false);
  const search = useMutation({
    mutationFn: async () => {
      const input = reservationSearchSchema.safeParse({
        service,
        details: serviceDetailsFromValues(service, values),
      });
      setInvalid(!input.success);
      return input.success ? api.searchOffers(input.data) : undefined;
    },
  });
  return (
    <Screen>
      <Title>{t(`service_${service}`)}</Title>
      {user.isPending ? (
        <Loading />
      ) : !user.data ? (
        <Button title={t('signIn')} onPress={() => router.push('/(tabs)/account')} />
      ) : (
        <>
          {serviceFields[service]
            .filter((f) => !(f.name === 'returnDate' && values.journeyType === 'oneWay'))
            .map((f) =>
              f.type === 'select' ? (
                <View style={{ gap: 10 }} key={f.name}>
                  <Text style={styles.label}>{t(`field_${f.name}`)}</Text>
                  <View style={styles.row}>
                    {f.options?.map((option) => (
                      <Button
                        key={option}
                        title={t(`option_${option}`)}
                        secondary={values[f.name] !== option}
                        onPress={() => {
                          setValues({ ...values, [f.name]: option });
                          search.reset();
                        }}
                      />
                    ))}
                  </View>
                </View>
              ) : (
                <Field
                  key={f.name}
                  label={t(`field_${f.name}`)}
                  value={values[f.name] ?? ''}
                  onChangeText={(value) => {
                    setValues({
                      ...values,
                      [f.name]:
                        service === 'flights' && ['origin', 'destination'].includes(f.name)
                          ? value.toUpperCase()
                          : value,
                    });
                    search.reset();
                  }}
                  keyboardType={f.type === 'number' ? 'number-pad' : 'default'}
                  placeholder={f.type === 'date' ? 'YYYY-MM-DD' : undefined}
                  maxLength={f.type === 'date' ? 10 : 160}
                />
              ),
            )}
          {invalid && (
            <Text style={styles.error} accessibilityRole="alert">
              {t('requestValidation')}
            </Text>
          )}
          <ErrorMessage error={search.error} />
          <Button
            title={search.isPending ? t('loading') : t('searchAvailability')}
            disabled={search.isPending}
            onPress={() => search.mutate()}
          />
          {search.data && <Text style={styles.subtitle}>{t('availableOptions')}</Text>}
          {search.data?.length === 0 && <Body>{t('noAvailability')}</Body>}
          {search.data?.map((offer) => (
            <View key={offer.id} style={[styles.card, styles.cardBody]}>
              <Text style={styles.subtitle}>{offer.title[locale]}</Text>
              <Body>{offer.description[locale]}</Body>
              {offer.segments.map((s) => (
                <Body key={`${s.flightNumber}-${s.departingAt}`}>
                  {s.origin} → {s.destination} · {s.departingAt.replace('T', ' ')}
                </Body>
              ))}
              <Body>{formatMoney(offer.total, locale)}</Body>
              <Button
                title={t('selectOption')}
                onPress={() => router.push(`/checkout/${offer.id}`)}
              />
            </View>
          ))}
        </>
      )}
      <ErrorMessage error={user.error} />
    </Screen>
  );
}

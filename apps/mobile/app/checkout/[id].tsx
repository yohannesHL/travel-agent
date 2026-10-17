import { useMutation, useQuery } from '@tanstack/react-query';
import {
  emptyPassenger,
  type FlightPassenger,
  passportFields,
  type ReservationOffer,
  reservationCheckoutSchema,
  travellerCount,
} from '@travel/contracts';
import { randomUUID } from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type ScrollView, Text, View } from 'react-native';
import { BookingSummary } from '../../src/booking-summary';
import { CheckoutAuth } from '../../src/checkout-auth';
import { api, queryClient, useUser } from '../../src/lib';
import { Button, ErrorMessage, Field, Loading, Screen, styles, Title } from '../../src/ui';
export default function Checkout() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const user = useUser();
  const { t } = useTranslation();
  const offer = useQuery({
    queryKey: ['offer', id],
    queryFn: () => api.offer(id),
    enabled: !!id,
    retry: false,
  });
  if (user.isPending)
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  if (offer.isPending)
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  return offer.data ? (
    <CheckoutForm
      key={id}
      offer={offer.data}
      name={user.data?.name ?? ''}
      email={user.data?.email ?? ''}
    />
  ) : (
    <Screen>
      <ErrorMessage error={offer.error} />
      <Button title={t('searchAvailability')} onPress={() => router.replace('/(tabs)/services')} />
    </Screen>
  );
}
function CheckoutForm({
  offer,
  name,
  email: initialEmail,
}: {
  offer: ReservationOffer;
  name: string;
  email: string;
}) {
  const { t } = useTranslation();
  const user = useUser();
  const [signingIn, setSigningIn] = useState(false);
  const [contactName, setName] = useState(name);
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState('');
  const [operationId] = useState(() => randomUUID());
  const scrollRef = useRef<ScrollView>(null);
  const [review, setReview] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [passengers, setPassengers] = useState<FlightPassenger[]>(() =>
    offer.service === 'flights'
      ? Array.from({ length: travellerCount(offer.search) }, (_, i) => emptyPassenger(i))
      : [],
  );
  const book = useMutation({
    mutationFn: async () => {
      const input = reservationCheckoutSchema.safeParse({
        operationId,
        offerId: offer.id,
        expectedTotal: offer.total,
        contactName,
        email,
        phone,
        passengers,
      });
      setInvalid(!input.success);
      return input.success ? api.reserve(input.data) : undefined;
    },
    onSuccess: (result) => {
      if (result) {
        setPassengers([]);
        void queryClient.invalidateQueries({ queryKey: ['reservations'] });
        router.replace(`/bookings/${result.id}`);
      }
    },
  });
  return (
    <Screen scrollRef={scrollRef}>
      <Title>{t(signingIn ? 'signInBooking' : review ? 'reviewBooking' : 'completeBooking')}</Title>
      <BookingSummary offer={offer} />
      {signingIn ? (
        <CheckoutAuth
          offerId={offer.id}
          defaultName={contactName}
          defaultEmail={email}
          onAuthenticated={() => setSigningIn(false)}
        />
      ) : (
        <>
          {!review ? (
            <>
              <Text style={styles.subtitle}>{t('contactDetails')}</Text>
              <Field
                label={t('contactName')}
                value={contactName}
                onChangeText={setName}
                maxLength={100}
              />
              <Field
                label={t('email')}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <Field
                label={t('phone')}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="+251911123456"
              />
              {passengers.map((passenger, index) => (
                <View key={passenger.id} style={{ gap: 14 }}>
                  <Text style={styles.subtitle}>{t('passengerNumber', { number: index + 1 })}</Text>
                  {passportFields.map((field) => (
                    <Field
                      key={field.name}
                      label={t(`passport_${field.name}`)}
                      value={passenger[field.name]}
                      placeholder={field.type === 'date' ? 'YYYY-MM-DD' : undefined}
                      maxLength={
                        field.type === 'date'
                          ? 10
                          : ['nationality', 'passportIssuingCountry'].includes(field.name)
                            ? 2
                            : 100
                      }
                      autoComplete="off"
                      onChangeText={(value) =>
                        setPassengers(
                          passengers.map((p, i) =>
                            i === index ? { ...p, [field.name]: value } : p,
                          ),
                        )
                      }
                    />
                  ))}
                  <Text style={styles.label}>{t('passport_gender')}</Text>
                  <View style={styles.row}>
                    {(['m', 'f'] as const).map((gender) => (
                      <Button
                        key={gender}
                        title={t(`gender_${gender}`)}
                        secondary={passenger.gender !== gender}
                        onPress={() =>
                          setPassengers(
                            passengers.map((p, i) => (i === index ? { ...p, gender } : p)),
                          )
                        }
                      />
                    ))}
                  </View>
                </View>
              ))}
            </>
          ) : (
            <View style={{ gap: 14 }}>
              <Text style={styles.subtitle}>{t('bookingContact')}</Text>
              <Text style={styles.body}>{contactName}</Text>
              <Text style={styles.body}>{email}</Text>
              <Text style={styles.body}>{phone}</Text>
              {passengers.map((passenger) => (
                <View key={passenger.id}>
                  <Text style={styles.label}>
                    {passenger.givenName} {passenger.familyName}
                  </Text>
                  <Text style={styles.small}>
                    {t('passportEnding', { digits: passenger.passportNumber.slice(-4) })}
                  </Text>
                </View>
              ))}
              <Button
                secondary
                title={t('editDetails')}
                disabled={book.isPending}
                onPress={() => setReview(false)}
              />
            </View>
          )}
          {invalid && (
            <Text style={styles.error} accessibilityRole="alert">
              {t('checkoutValidation')}
            </Text>
          )}
          <ErrorMessage error={book.error} />
          <Button
            title={
              book.isPending
                ? t('loading')
                : t(review ? (user.data ? 'confirmBooking' : 'continueToSignIn') : 'continueReview')
            }
            disabled={book.isPending}
            onPress={() => {
              if (review) {
                if (!user.data) {
                  setSigningIn(true);
                  scrollRef.current?.scrollTo({ y: 0, animated: true });
                  return;
                }
                book.mutate();
                return;
              }
              const parsed = reservationCheckoutSchema.safeParse({
                operationId,
                offerId: offer.id,
                expectedTotal: offer.total,
                contactName,
                email,
                phone,
                passengers,
              });
              setInvalid(!parsed.success);
              if (parsed.success) {
                setReview(true);
                scrollRef.current?.scrollTo({ y: 0, animated: true });
              }
            }}
          />
        </>
      )}
    </Screen>
  );
}

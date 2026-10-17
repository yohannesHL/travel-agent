import { useMutation, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { BookingSummary } from '../../src/booking-summary';
import { api, queryClient, useUser } from '../../src/lib';
import { Body, Button, ErrorMessage, Loading, Screen, Title } from '../../src/ui';
export default function BookingPage() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const user = useUser();
  const booking = useQuery({
    queryKey: ['reservation', id],
    queryFn: () => api.reservation(id),
    enabled: !!user.data,
    refetchInterval: (q) =>
      ['processing', 'cancelling'].includes(q.state.data?.status ?? '') ? 2000 : false,
  });
  const cancel = useMutation({
    mutationFn: () => api.cancelReservation(id),
    onSuccess: (result) => {
      queryClient.setQueryData(['reservation', id], result);
      void queryClient.invalidateQueries({ queryKey: ['reservations'] });
    },
  });
  return (
    <Screen>
      {user.isPending ? (
        <Loading />
      ) : !user.data ? (
        <Button title={t('signIn')} onPress={() => router.push('/(tabs)/account')} />
      ) : booking.isPending ? (
        <Loading />
      ) : (
        booking.data && (
          <>
            <Title>{t(`reservation_${booking.data.status}`)}</Title>
            <Body>
              {t('reference')}: {booking.data.reference ?? booking.data.id}
            </Body>
            {booking.data.status === 'unknown' && <Body>{t('bookingPendingHelp')}</Body>}
            <BookingSummary offer={booking.data.offer} />
            <Body>{booking.data.contactName}</Body>
            <Body>{booking.data.email}</Body>
            <Body>{booking.data.phone}</Body>
            <Body>{booking.data.passengerNames.join(' · ')}</Body>
            {booking.data.status === 'confirmed' && (
              <Button
                secondary
                title={t('cancelReservation')}
                disabled={cancel.isPending}
                onPress={() => cancel.mutate()}
              />
            )}
          </>
        )
      )}
      <ErrorMessage error={user.error ?? booking.error ?? cancel.error} />
    </Screen>
  );
}

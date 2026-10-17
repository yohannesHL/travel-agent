import { brand, colors } from '@travel/design-tokens';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

export default function Layout() {
  const { t } = useTranslation();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.ink,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface },
        tabBarIconStyle: { display: 'none' },
        tabBarLabelStyle: { fontSize: 11, marginTop: 12, marginBottom: 12 },
      }}
    >
      <Tabs.Screen name="services" options={{ title: t('services') }} />
      <Tabs.Screen name="index" options={{ title: t('explore'), headerTitle: brand.name }} />
      <Tabs.Screen name="trips" options={{ title: t('trips') }} />
      <Tabs.Screen name="requests" options={{ href: null }} />
      <Tabs.Screen name="bookings" options={{ title: t('myBookings') }} />
      <Tabs.Screen name="account" options={{ title: t('account') }} />
    </Tabs>
  );
}

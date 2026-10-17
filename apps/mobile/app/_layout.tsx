import { QueryClientProvider } from '@tanstack/react-query';
import { brand, colors } from '@travel/design-tokens';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { I18nextProvider } from 'react-i18next';
import { i18n, loadLocale, queryClient } from '../src/lib';

export default function Layout() {
  useEffect(() => {
    void loadLocale().catch(() => {
      /* Device locale remains available if storage is unavailable. */
    });
  }, []);
  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.ink,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="destinations/[slug]" options={{ title: brand.name }} />
          <Stack.Screen name="services/[service]" options={{ title: brand.name }} />
          <Stack.Screen name="checkout/[id]" options={{ title: brand.name }} />
          <Stack.Screen name="bookings/[id]" options={{ title: brand.name }} />
          <Stack.Screen name="requests/[id]" options={{ title: brand.name }} />
          <Stack.Screen name="trips/[id]" options={{ title: brand.name }} />
        </Stack>
      </QueryClientProvider>
    </I18nextProvider>
  );
}

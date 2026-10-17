import { QueryClient, useQuery } from '@tanstack/react-query';
import { ApiError, createApiClient } from '@travel/api-client';
import { resolveLocale } from '@travel/contracts';
import { createI18n } from '@travel/i18n';
import { getRandomBytesAsync } from 'expo-crypto';
import { getLocales } from 'expo-localization';
import * as SecureStore from 'expo-secure-store';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

export const native = Platform.OS !== 'web';
export const i18n = createI18n(getLocales()[0]?.languageCode ?? 'en');
export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});
// One promise serializes initialization so simultaneous requests share the same guest identity.
let guestToken: Promise<string> | undefined;
function getGuestToken() {
  guestToken ??= (async () => {
    const stored = await SecureStore.getItemAsync('travel-guest');
    if (stored) return stored;
    const token = Array.from(await getRandomBytesAsync(32), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('');
    await SecureStore.setItemAsync('travel-guest', token);
    return token;
  })().catch((error) => {
    guestToken = undefined;
    throw error;
  });
  return guestToken;
}
export const api = createApiClient({
  baseUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000',
  mobile: native,
  guestToken: native ? getGuestToken : undefined,
  token: native ? () => SecureStore.getItemAsync('travel-session') : undefined,
});
export const useLocale = () => resolveLocale(useTranslation().i18n.language);
export async function saveSession(token?: string) {
  if (native && token) {
    await SecureStore.setItemAsync('travel-session', token);
    await SecureStore.deleteItemAsync('travel-guest');
    guestToken = undefined;
  }
}
export async function clearSession() {
  if (native) await SecureStore.deleteItemAsync('travel-session');
}
export async function loadLocale() {
  if (!native) return;
  const locale = await SecureStore.getItemAsync('travel-locale');
  if (locale) await i18n.changeLanguage(resolveLocale(locale));
}
export async function changeLocale(locale: string) {
  await i18n.changeLanguage(resolveLocale(locale));
  if (native) await SecureStore.setItemAsync('travel-locale', locale);
}
export function useUser() {
  return useQuery({
    queryKey: ['me'],
    retry: false,
    queryFn: async () => {
      try {
        return await api.me();
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
  });
}

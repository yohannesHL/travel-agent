import { QueryClient, useQuery } from '@tanstack/react-query';
import { ApiError, createApiClient } from '@travel/api-client';
import { resolveLocale } from '@travel/contracts';
import { createI18n, errorKeys } from '@travel/i18n';
import { useTranslation } from 'react-i18next';

export const api = createApiClient({
  baseUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:4000',
});
export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false } },
});
export const i18n = createI18n(localStorage.getItem('travel-locale') ?? navigator.language);
export const useLocale = () => resolveLocale(useTranslation().i18n.language);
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
export function ErrorMessage({ error }: { error: unknown }) {
  const { t } = useTranslation();
  if (!error) return null;
  return (
    <p className="error" role="alert">
      {t(error instanceof ApiError ? (errorKeys[error.code] ?? 'genericError') : 'genericError')}
    </p>
  );
}
export function Loading() {
  const { t } = useTranslation();
  return (
    <p className="feedback" role="status">
      {t('loading')}
    </p>
  );
}
export function nextDate() {
  return new Date(Date.now() + 86400_000).toISOString().slice(0, 10);
}

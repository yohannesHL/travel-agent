import { expect, it, vi } from 'vitest';
import { createApiClient } from './index';

it('sends native session tokens and excludes browser cookies', async () => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(Response.json([]));
  const client = createApiClient({
    baseUrl: 'https://api.example/',
    mobile: true,
    token: async () => 'session-token',
    guestToken: async () => 'guest-token',
    fetch: fetcher,
  });
  await client.destinations('fr', { q: 'rice & coast' });
  const [url, options] = fetcher.mock.calls[0] ?? [];
  expect(url).toBe('https://api.example/v1/destinations?locale=fr&q=rice+%26+coast');
  expect(new Headers(options?.headers).get('Authorization')).toBe('Bearer session-token');
  expect(new Headers(options?.headers).get('X-Guest-Token')).toBe('guest-token');
  expect(options?.credentials).toBe('omit');
});
it('preserves structured API errors', async () => {
  const client = createApiClient({
    baseUrl: 'https://api.example',
    fetch: vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        Response.json({ error: { code: 'unauthorized', message: 'Sign in.' } }, { status: 401 }),
      ),
  });
  await expect(client.me()).rejects.toMatchObject({ code: 'unauthorized', status: 401 });
});
it('rejects malformed successful responses instead of trusting types', async () => {
  const client = createApiClient({
    baseUrl: 'https://api.example',
    fetch: vi.fn<typeof fetch>().mockResolvedValue(Response.json([{ slug: 'incomplete' }])),
  });
  await expect(client.destinations('en')).rejects.toMatchObject({ code: 'invalid_response' });
});
it('reports connection failures consistently', async () => {
  const client = createApiClient({
    baseUrl: 'https://api.example',
    fetch: vi.fn<typeof fetch>().mockRejectedValue(new TypeError('offline')),
  });
  await expect(client.me()).rejects.toMatchObject({ code: 'network_error', status: 0 });
});

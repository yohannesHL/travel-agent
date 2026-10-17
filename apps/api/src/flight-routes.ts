import { flightSearchSchema } from '@travel/contracts';
import type { Hono } from 'hono';
import { z } from 'zod';
import { type Env, user } from './app';
import type { FlightShoppingProvider } from './integrations/flights';
import { AppError } from './providers';

export function registerFlightRoutes(app: Hono<Env>, provider?: FlightShoppingProvider) {
  const shopping = () => {
    if (!provider)
      throw new AppError(
        'supplier_unconfigured',
        'Flight search requires a configured supplier account.',
        503,
      );
    return provider;
  };
  // Search requires an account to avoid exposing a supplier-funded endpoint anonymously.
  app.post('/v1/flights/search', async (c) => {
    user(c);
    const input = flightSearchSchema.parse(await c.req.json());
    return c.json(await shopping().search(input));
  });
  app.get('/v1/flights/offers/:id', async (c) => {
    user(c);
    const id = z
      .string()
      .regex(/^off_[A-Za-z0-9]+$/)
      .parse(c.req.param('id'));
    return c.json(await shopping().getOffer(id));
  });
  app.post('/v1/flights/book', (c) => {
    user(c);
    // Fail before reading passenger documents. No payment or issuing adapter is activated.
    throw new AppError(
      'checkout_unconfigured',
      'Ticket issuance requires supplier activation and a payment integration.',
      503,
    );
  });
}

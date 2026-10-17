import {
  type Reservation,
  type ReservationOffer,
  reservationCheckoutSchema,
  reservationOfferSchema,
  reservationSearchSchema,
  type ServiceKind,
  serviceKinds,
  travellerCount,
} from '@travel/contracts';
import type { Hono } from 'hono';
import { z } from 'zod';
import { type Env, owner, user } from './app';
import type { ReservationProvider, ReservationProviders } from './integrations/reservations';
import { AppError } from './providers';
import type { Repository } from './repository';

export function registerReservationRoutes(
  app: Hono<Env>,
  repository: Repository,
  provider?: ReservationProvider | ReservationProviders,
) {
  const resolve = (target: ServiceKind | ReservationOffer) =>
    !provider
      ? undefined
      : 'forService' in provider
        ? typeof target === 'string'
          ? provider.forService(target)
          : provider.forOffer(target)
        : typeof target === 'string' || provider.id === target.supplierId
          ? provider
          : undefined;
  const supplier = (target: ServiceKind | ReservationOffer) => {
    const found = resolve(target);
    if (!found)
      throw new AppError('supplier_unconfigured', 'Booking is currently unavailable.', 503);
    return found;
  };
  const staff = (c: Parameters<typeof user>[0]) => {
    if (user(c).role !== 'agent') throw new AppError('forbidden', 'Staff access required.', 403);
  };
  app.get('/v1/booking-capabilities', (c) =>
    c.json(
      Object.fromEntries(
        serviceKinds.map((kind) => [kind, { search: !!resolve(kind), checkout: !!resolve(kind) }]),
      ),
    ),
  );
  app.post('/v1/offers/search', async (c) => {
    const identity = owner(c);
    const input = reservationSearchSchema.parse(await c.req.json());
    const offers = z
      .array(reservationOfferSchema)
      .parse(await supplier(input.service).search(input));
    await repository.saveOffers(identity, offers);
    return c.json(offers);
  });
  app.get('/v1/offers/:id', async (c) => {
    const offer = await repository.offer(z.uuid().parse(c.req.param('id')), owner(c));
    if (!offer) throw new AppError('not_found', 'Option not found.', 404);
    if (Date.parse(offer.expiresAt) <= Date.now())
      throw new AppError('offer_expired', 'Search again for current availability.', 409);
    return c.json(offer);
  });
  app.get('/v1/reservations', async (c) => c.json(await repository.reservations(user(c).id)));
  app.get('/v1/staff/reservations', async (c) => {
    staff(c);
    return c.json(await repository.reservations());
  });
  app.get('/v1/reservations/:id', async (c) => {
    const record = await repository.reservation(z.uuid().parse(c.req.param('id')));
    if (!record || record.userId !== user(c).id)
      throw new AppError('not_found', 'Booking not found.', 404);
    return c.json(record);
  });
  app.post('/v1/reservations', async (c) => {
    const account = user(c);
    if (!provider)
      throw new AppError('supplier_unconfigured', 'Booking is currently unavailable.', 503);
    const input = reservationCheckoutSchema.parse(await c.req.json());
    const existing = await repository.reservation(input.operationId);
    const replay = (record: Reservation) => {
      if (record.userId !== account.id || record.offer.id !== input.offerId)
        throw new AppError(
          'booking_conflict',
          'This booking identifier has already been used.',
          409,
        );
      return c.json(record);
    };
    if (existing) return replay(existing);
    const offer = await repository.offer(input.offerId, account.id);
    if (!offer) throw new AppError('not_found', 'Option not found.', 404);
    const activeSupplier = supplier(offer);
    if (offer.supplierId !== activeSupplier.id || Date.parse(offer.expiresAt) <= Date.now())
      throw new AppError('offer_expired', 'Search again for current availability.', 409);
    if (offer.service === 'flights') {
      if (
        input.passengers.length !== travellerCount(offer.search) ||
        new Set(input.passengers.map((p) => p.passportNumber)).size !== input.passengers.length
      )
        throw new AppError('invalid_input', 'Enter a distinct passport for every passenger.');
      const details = offer.search.details as { departureDate: string; returnDate?: string };
      const lastDate = details.returnDate ?? details.departureDate;
      if (input.passengers.some((p) => p.passportExpiry <= lastDate))
        throw new AppError('invalid_input', 'Check passport validity for these dates.');
    } else if (input.passengers.length)
      throw new AppError('invalid_input', 'Passport details are only required for flights.');
    const current = await activeSupplier.revalidate(offer);
    if (
      current.total.amount !== offer.total.amount ||
      current.total.currency !== offer.total.currency ||
      input.expectedTotal.amount !== current.total.amount ||
      input.expectedTotal.currency !== current.total.currency
    )
      throw new AppError('price_changed', 'The price changed. Search again before booking.', 409);
    const pending: Reservation = {
      id: input.operationId,
      userId: account.id,
      offer,
      contactName: input.contactName,
      email: input.email,
      phone: input.phone,
      passengerNames: input.passengers.map((p) => `${p.givenName} ${p.familyName}`),
      status: 'processing',
      createdAt: new Date().toISOString(),
    };
    // Persist before issuing. Unique offer and operation IDs make simultaneous submissions safe.
    const reserved = await repository.addReservation(pending);
    if (!reserved.created) return replay(reserved.record);
    let record: Reservation;
    try {
      const result = await activeSupplier.book(offer, input);
      record = { ...pending, status: 'confirmed', reference: result.reference };
    } catch {
      // A timeout may have happened after issuance. Never automatically submit a second order.
      record = { ...pending, status: 'unknown' };
    }
    await repository.updateReservation(record, 'processing');
    return c.json(record, 201);
  });
  app.post('/v1/reservations/:id/cancel', async (c) => {
    const record = await repository.reservation(z.uuid().parse(c.req.param('id')));
    if (!record || record.userId !== user(c).id)
      throw new AppError('not_found', 'Booking not found.', 404);
    if (record.status === 'cancelled') return c.json(record);
    if (record.status !== 'confirmed')
      throw new AppError('booking_conflict', 'This booking cannot be cancelled now.', 409);
    const activeSupplier = supplier(record.offer);
    if (activeSupplier.id !== record.offer.supplierId)
      throw new AppError('supplier_unconfigured', 'Original supplier is unavailable.', 503);
    const pending = { ...record, status: 'cancelling' as const };
    if (!(await repository.updateReservation(pending, 'confirmed')))
      throw new AppError('booking_conflict', 'This booking has changed.', 409);
    let updated: Reservation;
    try {
      await activeSupplier.cancel(record.id);
      updated = { ...record, status: 'cancelled' };
    } catch {
      updated = { ...record, status: 'unknown' };
    }
    await repository.updateReservation(updated, 'cancelling');
    return c.json(updated);
  });
}

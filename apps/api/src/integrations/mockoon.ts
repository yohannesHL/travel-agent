import { randomUUID } from 'node:crypto';
import {
  inventorySchema,
  type ReservationOffer,
  type ReservationSearch,
  supplierBookingInputSchema,
  supplierConfirmationSchema,
  travellerCount,
} from '@travel/contracts';
import { z } from 'zod';
import { AppError } from '../providers';
import type { ReservationProvider } from './reservations';

export function createMockoonProvider(baseUrl: string, fetcher = fetch): ReservationProvider {
  const url = new URL(baseUrl);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
    throw new Error('Mockoon must run on loopback.');
  async function call<T>(path: string, body: unknown, schema: z.ZodType<T>): Promise<T> {
    try {
      const response = await fetcher(new URL(path, url), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error('Supplier rejected request');
      return schema.parse(await response.json());
    } catch {
      throw new AppError(
        'supplier_unavailable',
        'The supplier could not complete this operation.',
        503,
      );
    }
  }
  async function search(input: ReservationSearch): Promise<ReservationOffer[]> {
    const items = await call('/inventory/search', input, inventorySchema);
    const d = input.details as Record<string, string | number>;
    const days = (a: string, b: string) =>
      Math.max(1, Math.ceil((Date.parse(String(d[b])) - Date.parse(String(d[a]))) / 86400000));
    const units =
      input.service === 'hotels'
        ? days('checkIn', 'checkOut') * Number(d.rooms)
        : input.service === 'cars'
          ? days('pickupDate', 'dropoffDate')
          : input.service === 'flights'
            ? travellerCount(input) * (d.journeyType === 'return' ? 2 : 1)
            : travellerCount(input);
    const cabinMultiplier =
      input.service === 'flights'
        ? { economy: 1, premiumEconomy: 1.5, business: 2.5, first: 4 }[input.details.cabin]
        : 1;
    return items
      .filter((item) => item.service === input.service)
      .map((item, i) => ({
        id: randomUUID(),
        supplierId: 'mockoon',
        supplierOfferId: item.id,
        service: input.service,
        title: item.title,
        description: item.description,
        image: item.image,
        total: {
          ...item.unitPrice,
          amount: Math.round(item.unitPrice.amount * units * cabinMultiplier),
        },
        expiresAt: new Date(Date.now() + 15 * 60000).toISOString(),
        search: input,
        segments:
          input.service === 'flights'
            ? [
                {
                  origin: input.details.origin,
                  destination: input.details.destination,
                  departingAt: `${input.details.departureDate}T${i ? '14' : '08'}:00:00`,
                  arrivingAt: `${input.details.departureDate}T${i ? '18' : '12'}:00:00`,
                  carrier: item.title.en,
                  flightNumber: `ET${700 + i}`,
                },
                ...(input.details.returnDate
                  ? [
                      {
                        origin: input.details.destination,
                        destination: input.details.origin,
                        departingAt: `${input.details.returnDate}T10:00:00`,
                        arrivingAt: `${input.details.returnDate}T14:00:00`,
                        carrier: item.title.en,
                        flightNumber: `ET${701 + i}`,
                      },
                    ]
                  : []),
              ]
            : [],
      }));
  }
  return {
    id: 'mockoon',
    search,
    async revalidate(offer) {
      const current = (await search(offer.search)).find(
        (item) => item.supplierOfferId === offer.supplierOfferId,
      );
      if (!current) throw new AppError('offer_expired', 'This option is no longer available.', 409);
      return { ...current, id: offer.id, expiresAt: offer.expiresAt };
    },
    async book(offer, checkout) {
      // Mockoon receives no contact data or passport documents. Live adapters receive the validated checkout in memory.
      const input = supplierBookingInputSchema.parse({
        operationId: checkout.operationId,
        supplierOfferId: offer.supplierOfferId,
        service: offer.service,
        total: offer.total,
        travellers: travellerCount(offer.search),
      });
      const result = await call('/reservations', input, supplierConfirmationSchema);
      if (result.id !== checkout.operationId)
        throw new AppError('supplier_unavailable', 'Supplier returned an unexpected booking.', 503);
      return result;
    },
    async cancel(operationId) {
      await call(
        '/reservations/cancel',
        { operationId },
        z.object({ status: z.literal('cancelled') }),
      );
    },
  };
}

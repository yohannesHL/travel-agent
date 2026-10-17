import { z } from 'zod';
import { flightPassengerSchema, flightSegmentSchema } from './flights';
import { moneySchema } from './money';
import { detailsSchema, type ServiceKind, serviceKindSchema } from './services';

export const reservationSelectionSchema = detailsSchema.and(
  z.object({
    listingId: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .max(160)
      .optional(),
  }),
);
export const reservationSearchSchema = reservationSelectionSchema.superRefine((input, ctx) => {
  const d = input.details as Record<string, unknown>;
  for (const key of [
    'departureDate',
    'returnDate',
    'checkIn',
    'checkOut',
    'pickupDate',
    'dropoffDate',
  ]) {
    if (typeof d[key] === 'string' && d[key] < new Date().toISOString().slice(0, 10))
      ctx.addIssue({ code: 'custom', message: 'Choose a future date.', path: ['details', key] });
  }
  const bad = (key: string) =>
    ctx.addIssue({ code: 'custom', message: 'Check this value.', path: ['details', key] });
  if (input.service === 'flights') {
    const f = input.details;
    if (!/^[A-Z]{3}$/.test(f.origin)) bad('origin');
    if (!/^[A-Z]{3}$/.test(f.destination) || f.origin === f.destination) bad('destination');
    if (f.travellers > 9) bad('travellers');
    if (f.journeyType === 'return' && (!f.returnDate || f.returnDate < f.departureDate))
      bad('returnDate');
    if (f.journeyType === 'oneWay' && f.returnDate) bad('returnDate');
  }
  if (input.service === 'hotels' && input.details.checkOut <= input.details.checkIn)
    bad('checkOut');
  if (input.service === 'cars' && input.details.dropoffDate < input.details.pickupDate)
    bad('dropoffDate');
});
export type ReservationSearch = z.infer<typeof reservationSearchSchema>;
export const localizedTextSchema = z.object({ en: z.string().min(1), fr: z.string().min(1) });
export const offerImageSchema = z.object({
  url: z
    .url()
    .refine(
      (url) => ['http:', 'https:'].includes(new URL(url).protocol),
      'Use an HTTP(S) image URL.',
    ),
  alt: localizedTextSchema,
});
export const inventoryItemSchema = z.object({
  id: z.string().min(1),
  service: serviceKindSchema,
  title: localizedTextSchema,
  description: localizedTextSchema,
  image: offerImageSchema.optional(),
  unitPrice: moneySchema,
});
export const inventorySchema = z.array(inventoryItemSchema);
export type InventoryItem = z.infer<typeof inventoryItemSchema>;
export const reservationOfferSchema = z.object({
  id: z.uuid(),
  supplierId: z.string(),
  supplierOfferId: z.string(),
  service: serviceKindSchema,
  title: localizedTextSchema,
  description: localizedTextSchema,
  image: offerImageSchema.optional(),
  total: moneySchema,
  expiresAt: z.iso.datetime(),
  search: reservationSelectionSchema,
  segments: z.array(flightSegmentSchema).default([]),
});
export type ReservationOffer = z.infer<typeof reservationOfferSchema>;
export const reservationCheckoutSchema = z.object({
  operationId: z.uuid(),
  offerId: z.uuid(),
  expectedTotal: moneySchema,
  contactName: z.string().trim().min(2).max(100),
  email: z.email(),
  phone: z
    .string()
    .trim()
    .regex(/^\+[1-9]\d{6,14}$/),
  passengers: z.array(flightPassengerSchema).max(9).default([]),
});
export type ReservationCheckout = z.infer<typeof reservationCheckoutSchema>;
export const supplierConfirmationSchema = z.object({
  id: z.uuid(),
  reference: z.string().min(1).max(100),
  status: z.literal('confirmed'),
});
export const supplierBookingInputSchema = z.object({
  operationId: z.uuid(),
  supplierOfferId: z.string().min(1),
  service: serviceKindSchema,
  total: moneySchema,
  travellers: z.number().int().min(1).max(30),
});
export const reservationSchema = z.object({
  id: z.uuid(),
  userId: z.uuid(),
  offer: reservationOfferSchema,
  contactName: z.string(),
  email: z.email(),
  phone: z.string(),
  passengerNames: z.array(z.string()),
  status: z.enum(['processing', 'confirmed', 'unknown', 'cancelling', 'cancelled']),
  reference: z.string().optional(),
  createdAt: z.iso.datetime(),
});
export type Reservation = z.infer<typeof reservationSchema>;
export function travellerCount(search: ReservationSearch): number {
  const d = search.details as Record<string, unknown>;
  return Number(d.travellers ?? d.guests ?? d.passengers ?? 1);
}
export const passportFields = [
  { name: 'givenName', type: 'text' },
  { name: 'familyName', type: 'text' },
  { name: 'dateOfBirth', type: 'date' },
  { name: 'nationality', type: 'text' },
  { name: 'passportNumber', type: 'text' },
  { name: 'passportIssuingCountry', type: 'text' },
  { name: 'passportExpiry', type: 'date' },
] as const;
export function emptyPassenger(index: number) {
  return {
    id: `passenger-${index + 1}`,
    givenName: '',
    familyName: '',
    dateOfBirth: '',
    nationality: 'ET',
    passportNumber: '',
    passportIssuingCountry: 'ET',
    passportExpiry: '',
    gender: 'm' as const,
  };
}
export type BookingCapabilities = Record<ServiceKind, { search: boolean; checkout: boolean }>;

import { z } from 'zod';

const airport = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/);
export const flightSearchSchema = z
  .object({
    origin: airport,
    destination: airport,
    departureDate: z.iso.date(),
    returnDate: z.iso.date().optional(),
    adults: z.number().int().min(1).max(9),
    cabin: z.enum(['economy', 'premium_economy', 'business', 'first']),
  })
  .superRefine((input, ctx) => {
    if (input.origin === input.destination)
      ctx.addIssue({ code: 'custom', message: 'Airports must differ.', path: ['destination'] });
    if (input.departureDate < new Date().toISOString().slice(0, 10))
      ctx.addIssue({
        code: 'custom',
        message: 'Choose a future departure.',
        path: ['departureDate'],
      });
    if (input.returnDate && input.returnDate < input.departureDate)
      ctx.addIssue({
        code: 'custom',
        message: 'Return cannot precede departure.',
        path: ['returnDate'],
      });
  });
export type FlightSearch = z.infer<typeof flightSearchSchema>;
export const flightSegmentSchema = z.object({
  origin: airport,
  destination: airport,
  departingAt: z.string(),
  arrivingAt: z.string(),
  carrier: z.string(),
  flightNumber: z.string(),
});
export const flightOfferSchema = z.object({
  id: z.string().min(1),
  provider: z.literal('duffel'),
  live: z.boolean(),
  expiresAt: z.iso.datetime(),
  total: z.object({
    amount: z.string().regex(/^\d+(\.\d+)?$/),
    currency: z.string().regex(/^[A-Z]{3}$/),
  }),
  segments: z.array(flightSegmentSchema).min(1),
  passengerIds: z.array(z.string()).min(1),
});
export type FlightOffer = z.infer<typeof flightOfferSchema>;
const country = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2}$/);
export const flightPassengerSchema = z
  .object({
    id: z.string().min(1),
    givenName: z.string().trim().min(1).max(100),
    familyName: z.string().trim().min(1).max(100),
    dateOfBirth: z.iso.date(),
    nationality: country,
    gender: z.enum(['m', 'f']),
    passportNumber: z
      .string()
      .trim()
      .toUpperCase()
      .min(4)
      .max(30)
      .regex(/^[A-Z0-9-]+$/),
    passportIssuingCountry: country,
    passportExpiry: z.iso.date(),
  })
  .superRefine((input, ctx) => {
    const today = new Date().toISOString().slice(0, 10);
    if (input.dateOfBirth >= today)
      ctx.addIssue({ code: 'custom', message: 'Check the birth date.', path: ['dateOfBirth'] });
    if (input.passportExpiry <= today)
      ctx.addIssue({
        code: 'custom',
        message: 'Passport must be valid.',
        path: ['passportExpiry'],
      });
  });
export type FlightPassenger = z.infer<typeof flightPassengerSchema>;
export const flightCheckoutSchema = z.object({
  offerId: z.string().min(1).max(100),
  passengers: z.array(flightPassengerSchema).min(1).max(9),
  email: z.email(),
  phone: z.string().regex(/^\+[1-9]\d{6,14}$/),
});
export type FlightCheckout = z.infer<typeof flightCheckoutSchema>;
export const bookingCapabilitiesSchema = z.record(
  z.enum(['flights', 'hotels', 'cars', 'tours', 'visa']),
  z.object({ search: z.boolean(), checkout: z.boolean() }),
);
export const flightSearchFields = [
  { name: 'origin', type: 'text' },
  { name: 'destination', type: 'text' },
  { name: 'departureDate', type: 'date' },
  { name: 'returnDate', type: 'date' },
  { name: 'adults', type: 'number' },
] as const;

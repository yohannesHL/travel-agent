import { z } from 'zod';

export const locales = ['en', 'fr'] as const;
export const localeSchema = z.enum(locales);
export type Locale = z.infer<typeof localeSchema>;

import { moneySchema } from './money';

export * from './money';
export * from './service-listings';

export const destinationSchema = z.object({
  slug: z.string(),
  name: z.string(),
  country: z.string(),
  region: z.enum(['europe', 'asia', 'africa']),
  summary: z.string(),
  description: z.string(),
  image: z.url(),
  imageAlt: z.string(),
  durationDays: z.number().int().min(1).max(30),
  price: moneySchema.optional(),
  tags: z.array(z.string()),
  highlights: z.array(z.string()),
});
export type Destination = z.infer<typeof destinationSchema>;

export const credentialsSchema = z.object({
  email: z.email().trim().toLowerCase().max(254),
  password: z.string().min(12).max(128),
});
export const registrationSchema = credentialsSchema.extend({
  name: z.string().trim().min(2).max(100),
});
export const userSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.email(),
  role: z.enum(['traveller', 'agent']).default('traveller'),
});
export type User = z.infer<typeof userSchema>;
export const sessionSchema = z.object({ user: userSchema, token: z.string().optional() });
export type Session = z.infer<typeof sessionSchema>;

export const itineraryDaySchema = z.object({
  day: z.number().int().positive(),
  title: z.string().trim().min(1).max(120),
  activities: z.array(z.string().trim().min(1).max(300)).max(12),
});
export const createTripSchema = z.object({
  destinationSlug: z.string().min(1).max(100),
  startDate: z.iso.date(),
  travellers: z.number().int().min(1).max(12),
  locale: localeSchema.default('en'),
});
export const updateTripSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  notes: z.string().max(4000).optional(),
  days: z.array(itineraryDaySchema).min(1).max(30).optional(),
});
export const tripSchema = z.object({
  id: z.uuid(),
  userId: z.uuid().nullable(),
  destinationSlug: z.string(),
  title: z.string(),
  startDate: z.iso.date(),
  travellers: z.number().int().positive(),
  locale: localeSchema,
  notes: z.string(),
  days: z.array(itineraryDaySchema),
  createdAt: z.iso.datetime(),
});
export type Trip = z.infer<typeof tripSchema>;
export type CreateTrip = z.input<typeof createTripSchema>;
export type UpdateTrip = z.infer<typeof updateTripSchema>;
export const quoteSchema = z.object({
  tripId: z.uuid(),
  total: moneySchema,
  mode: z.enum(['demo', 'unconfigured']),
});
export type Quote = z.infer<typeof quoteSchema>;
export const bookingSchema = z.object({
  id: z.uuid(),
  userId: z.uuid(),
  tripId: z.uuid(),
  reference: z.string(),
  status: z.enum(['demo-confirmed', 'cancelled']),
  total: moneySchema,
  createdAt: z.iso.datetime(),
});
export type Booking = z.infer<typeof bookingSchema>;
export const createBookingSchema = z.object({ tripId: z.uuid() });
export const errorSchema = z.object({ error: z.object({ code: z.string(), message: z.string() }) });

export function resolveLocale(value?: string | null): Locale {
  return value?.toLowerCase().split('-')[0] === 'fr' ? 'fr' : 'en';
}

export * from './flights';
export * from './reservations';
export * from './services';

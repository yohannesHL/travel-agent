import { z } from 'zod';

export const serviceKinds = ['flights', 'tours', 'hotels', 'cars', 'visa'] as const;
export const serviceKindSchema = z.enum(serviceKinds);
export type ServiceKind = z.infer<typeof serviceKindSchema>;
const place = z.string().trim().min(2).max(160);
const count = z.number().int().min(1).max(30);
export const detailsSchema = z.discriminatedUnion('service', [
  z.object({
    service: z.literal('flights'),
    details: z.object({
      journeyType: z.enum(['return', 'oneWay']),
      origin: place,
      destination: place,
      departureDate: z.iso.date(),
      returnDate: z.iso.date().optional(),
      travellers: count,
      cabin: z.enum(['economy', 'premiumEconomy', 'business', 'first']),
    }),
  }),
  z.object({
    service: z.literal('tours'),
    details: z.object({
      destination: place,
      departureDate: z.iso.date(),
      travellers: count,
      durationDays: z.number().int().min(1).max(90),
    }),
  }),
  z.object({
    service: z.literal('hotels'),
    details: z.object({
      destination: place,
      checkIn: z.iso.date(),
      checkOut: z.iso.date(),
      guests: count,
      rooms: count,
      preference: z.enum(['any', 'standard', 'premium', 'luxury']),
    }),
  }),
  z.object({
    service: z.literal('cars'),
    details: z.object({
      pickup: place,
      dropoff: place,
      pickupDate: z.iso.date(),
      dropoffDate: z.iso.date(),
      passengers: count,
      driver: z.enum(['withDriver', 'selfDrive']),
    }),
  }),
  z.object({
    service: z.literal('visa'),
    details: z.object({
      nationality: place,
      residence: place,
      destination: place,
      departureDate: z.iso.date(),
      assistance: z.enum(['visaApplication', 'documentReview', 'documentAssistance']),
      purpose: z.string().trim().min(2).max(500),
    }),
  }),
]);
const contactSchema = z.object({
  contactName: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .min(7)
    .max(32)
    .regex(/^\+?[\d\s().-]+$/)
    .refine((value) => value.replace(/\D/g, '').length >= 7),
  notes: z.string().trim().max(2000).default(''),
  locale: z.enum(['en', 'fr']).default('en'),
});
export const createServiceRequestSchema = z
  .object({ requestId: z.uuid() })
  .extend(contactSchema.shape)
  .and(detailsSchema)
  .superRefine((input, ctx) => {
    const d = input.details as Record<string, unknown>;
    const dates = [
      'departureDate',
      'returnDate',
      'checkIn',
      'checkOut',
      'pickupDate',
      'dropoffDate',
    ];
    for (const key of dates) {
      if (typeof d[key] === 'string' && d[key] < new Date().toISOString().slice(0, 10))
        ctx.addIssue({ code: 'custom', message: 'Choose a future date.', path: ['details', key] });
    }
    const bad = (key: string) =>
      ctx.addIssue({ code: 'custom', message: 'Check the date range.', path: ['details', key] });
    if (input.service === 'flights') {
      const f = input.details;
      if (f.origin.toLowerCase() === f.destination.toLowerCase()) bad('destination');
      if (f.journeyType === 'return' && (!f.returnDate || f.returnDate < f.departureDate))
        bad('returnDate');
      if (f.journeyType === 'oneWay' && f.returnDate) bad('returnDate');
    }
    if (input.service === 'hotels' && input.details.checkOut <= input.details.checkIn)
      bad('checkOut');
    if (input.service === 'cars' && input.details.dropoffDate < input.details.pickupDate)
      bad('dropoffDate');
  });
export type CreateServiceRequest = z.input<typeof createServiceRequestSchema>;
export const requestStatuses = [
  'submitted',
  'reviewing',
  'quoted',
  'accepted',
  'fulfilled',
  'cancelled',
] as const;
export const requestStatusSchema = z.enum(requestStatuses);
export const serviceQuoteSchema = z.object({
  total: z.object({
    amount: z.number().int().min(1).max(1_000_000_000),
    currency: z.enum(['ETB', 'USD', 'EUR', 'GBP']),
  }),
  summary: z.string().trim().min(5).max(2000),
  terms: z.string().trim().min(5).max(4000),
  expiresAt: z.iso.datetime(),
});
export const serviceRequestSchema = z
  .object({
    id: z.uuid(),
    reference: z.string(),
    userId: z.uuid(),
    email: z.email(),
    ...contactSchema.shape,
    status: requestStatusSchema,
    revision: z.number().int().positive(),
    quote: serviceQuoteSchema.optional(),
    fulfillment: z.object({ reference: z.string(), note: z.string() }).optional(),
    history: z.array(
      z.object({
        status: requestStatusSchema,
        revision: z.number().int().positive(),
        at: z.iso.datetime(),
        actorId: z.uuid(),
        note: z.string(),
      }),
    ),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .and(detailsSchema);
export type ServiceRequest = z.infer<typeof serviceRequestSchema>;
export const requestActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('review'), revision: z.number().int().positive() }),
  z.object({
    action: z.literal('quote'),
    revision: z.number().int().positive(),
    quote: serviceQuoteSchema,
  }),
  z.object({ action: z.literal('accept'), revision: z.number().int().positive() }),
  z.object({ action: z.literal('cancel'), revision: z.number().int().positive() }),
  z.object({
    action: z.literal('fulfill'),
    revision: z.number().int().positive(),
    reference: z.string().trim().min(2).max(120),
    note: z.string().trim().min(5).max(2000),
  }),
]);
export type RequestAction = z.infer<typeof requestActionSchema>;

export type ServiceField = {
  name: string;
  type: 'text' | 'date' | 'number' | 'select';
  options?: readonly string[];
  max?: number;
};
const field = (
  name: string,
  type: ServiceField['type'] = 'text',
  options?: readonly string[],
  max?: number,
): ServiceField => ({ name, type, options, max });
export const serviceFields: Record<ServiceKind, ServiceField[]> = {
  flights: [
    field('journeyType', 'select', ['return', 'oneWay']),
    field('origin'),
    field('destination'),
    field('departureDate', 'date'),
    field('returnDate', 'date'),
    field('travellers', 'number', undefined, 9),
    field('cabin', 'select', ['economy', 'premiumEconomy', 'business', 'first']),
  ],
  tours: [
    field('destination'),
    field('departureDate', 'date'),
    field('travellers', 'number', undefined, 30),
    field('durationDays', 'number', undefined, 90),
  ],
  hotels: [
    field('destination'),
    field('checkIn', 'date'),
    field('checkOut', 'date'),
    field('guests', 'number', undefined, 30),
    field('rooms', 'number', undefined, 30),
    field('preference', 'select', ['any', 'standard', 'premium', 'luxury']),
  ],
  cars: [
    field('pickup'),
    field('dropoff'),
    field('pickupDate', 'date'),
    field('dropoffDate', 'date'),
    field('passengers', 'number', undefined, 30),
    field('driver', 'select', ['withDriver', 'selfDrive']),
  ],
  visa: [
    field('nationality'),
    field('residence'),
    field('destination'),
    field('departureDate', 'date'),
    field('assistance', 'select', ['visaApplication', 'documentReview', 'documentAssistance']),
    field('purpose'),
  ],
};
export function initialServiceValues(service: ServiceKind): Record<string, string> {
  return Object.fromEntries(
    serviceFields[service].map((f) => [f.name, f.options?.[0] ?? (f.type === 'number' ? '1' : '')]),
  );
}
export function serviceDetailsFromValues(service: ServiceKind, values: Record<string, string>) {
  return Object.fromEntries(
    serviceFields[service]
      .filter(
        (f) =>
          !(service === 'flights' && f.name === 'returnDate' && values.journeyType === 'oneWay'),
      )
      .map((f) => [f.name, f.type === 'number' ? Number(values[f.name]) : values[f.name]]),
  );
}

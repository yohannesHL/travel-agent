import { type ManagedService, servicePriceUnits } from '@travel/contracts';
import type { CollectionConfig } from 'payload';
import { isAdmin, isStaff, publishedOrStaff } from './collections';

const integer = (value: unknown) => (Number.isSafeInteger(value) ? true : 'Use a whole number.');
export const ServiceListings: CollectionConfig = {
  slug: 'service-listings',
  labels: { singular: 'Service listing', plural: 'Service listings' },
  admin: {
    useAsTitle: 'title',
    group: 'Travel catalogue',
    defaultColumns: ['title', 'service', 'available', '_status'],
  },
  access: {
    read: publishedOrStaff,
    create: isStaff,
    update: isStaff,
    delete: isAdmin,
    readVersions: isStaff,
  },
  versions: { drafts: true },
  defaultSort: 'sortOrder',
  fields: [
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      validate: (value: unknown) =>
        typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
          ? true
          : 'Use lowercase words separated by hyphens.',
    },
    {
      name: 'service',
      type: 'select',
      required: true,
      index: true,
      options: [
        { label: 'Hotels', value: 'hotels' },
        { label: 'Tour packages', value: 'tours' },
        { label: 'Car hire', value: 'cars' },
        { label: 'Visa & documents', value: 'visa' },
      ],
    },
    { name: 'title', type: 'text', localized: true, required: true },
    { name: 'description', type: 'textarea', localized: true, required: true },
    { name: 'location', type: 'text', localized: true, required: true },
    {
      name: 'image',
      type: 'text',
      required: true,
      admin: { description: 'Public HTTPS image URL, including uploaded Media.' },
      validate: (value: unknown) => {
        try {
          return typeof value === 'string' && new URL(value).protocol === 'https:'
            ? true
            : 'Use an HTTPS image URL.';
        } catch {
          return 'Use an HTTPS image URL.';
        }
      },
    },
    { name: 'imageAlt', type: 'text', localized: true, required: true },
    {
      name: 'unitPrice',
      type: 'group',
      fields: [
        {
          name: 'amount',
          type: 'number',
          min: 0,
          required: true,
          validate: integer,
          admin: { description: 'Minor currency units: 950000 = ETB 9,500.' },
        },
        {
          name: 'currency',
          type: 'select',
          options: ['ETB', 'USD', 'EUR', 'GBP'],
          defaultValue: 'ETB',
          required: true,
        },
      ],
    },
    {
      name: 'priceUnit',
      type: 'select',
      required: true,
      validate: (value: unknown, { siblingData }: { siblingData: { service?: ManagedService } }) =>
        servicePriceUnits[siblingData.service ?? 'hotels']?.includes(String(value))
          ? true
          : 'Choose a pricing unit suitable for this service.',
      options: [
        { label: 'Per room / night', value: 'roomNight' },
        { label: 'Per day', value: 'day' },
        { label: 'Per person', value: 'person' },
        { label: 'Per booking', value: 'booking' },
      ],
    },
    {
      name: 'available',
      type: 'checkbox',
      defaultValue: true,
      admin: { description: 'Turn off to remove this listing from browsing and new bookings.' },
    },
    {
      name: 'capacity',
      type: 'number',
      defaultValue: 30,
      min: 1,
      max: 100,
      required: true,
      validate: integer,
      admin: {
        description:
          'Maximum guests per room for hotels, passengers per vehicle for cars, or travellers per booking.',
      },
    },
    {
      name: 'searchTerms',
      type: 'array',
      admin: {
        description:
          'City names and aliases to match. Use * for a service available for any destination.',
      },
      fields: [{ name: 'label', type: 'text', required: true }],
    },
    {
      name: 'hotelClass',
      type: 'select',
      options: ['any', 'standard', 'premium', 'luxury'],
      defaultValue: 'any',
      admin: { condition: (data) => data.service === 'hotels' },
    },
    {
      name: 'driver',
      type: 'select',
      options: ['either', 'withDriver', 'selfDrive'],
      defaultValue: 'either',
      admin: { condition: (data) => data.service === 'cars' },
    },
    {
      name: 'assistance',
      type: 'select',
      options: ['visaApplication', 'documentReview', 'documentAssistance'],
      defaultValue: 'visaApplication',
      admin: { condition: (data) => data.service === 'visa' },
    },
    {
      name: 'durationDays',
      type: 'number',
      defaultValue: 7,
      min: 1,
      max: 90,
      validate: integer,
      admin: { condition: (data) => data.service === 'tours' },
    },
    {
      name: 'destinationSlug',
      type: 'text',
      admin: {
        condition: (data) => data.service === 'tours',
        description: 'Optional slug of the editorial Destination page.',
      },
    },
    { name: 'sortOrder', type: 'number', defaultValue: 0, required: true, validate: integer },
  ],
};

import { type ManagedService, servicePriceUnits } from '@travel/contracts';
import { type CollectionConfig, ValidationError } from 'payload';
import { isAdmin, isStaff, publishedOrStaff } from './collections';

const integer = (value: unknown) =>
  Number.isSafeInteger(value) && Number(value) >= 0 ? true : 'Use a positive whole number.';
const wholeBetween = (min: number, max: number) => (value: unknown) =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
    ? true
    : `Enter a whole number between ${min} and ${max}.`;
const serviceIs = (service: ManagedService) => (data: Record<string, unknown>) =>
  data.service === service;

export const ServiceListings: CollectionConfig = {
  slug: 'service-listings',
  labels: { singular: 'Service listing', plural: 'Service listings' },
  admin: {
    useAsTitle: 'title',
    group: 'Travel catalogue',
    defaultColumns: ['title', 'service', 'available', '_status'],
    description:
      'Hotels, tours, car hire and visa services. Choose a service, add its details and publish.',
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
  hooks: {
    beforeValidate: [
      ({ data, originalDoc }) => {
        if (!data) return data;
        if (!data.slug && !originalDoc?.slug && typeof data.title === 'string')
          data.slug = data.title
            .normalize('NFKD')
            .replace(/\p{Diacritic}/gu, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
            .slice(0, 160);
        const current = { ...originalDoc, ...data };
        const price = { ...originalDoc?.unitPrice, ...data.unitPrice };
        if (
          current._status === 'published' &&
          (current.available || current.service !== 'tours') &&
          (typeof price.amount !== 'number' ||
            !Number.isSafeInteger(price.amount) ||
            price.amount < 0)
        )
          throw new ValidationError({
            errors: [
              { path: 'unitPrice.amount', message: 'Enter a price before accepting bookings.' },
            ],
          });
        if (current._status === 'published' && !current.slug)
          throw new ValidationError({
            errors: [
              {
                path: 'slug',
                message: 'Enter a unique listing reference using lowercase letters and hyphens.',
              },
            ],
          });
        if (current._status === 'published' && !current.photo && !current.image)
          throw new ValidationError({
            errors: [
              {
                path: 'photo',
                message: 'Upload a cover photo or add an image URL before publishing.',
              },
            ],
          });
        return data;
      },
    ],
  },
  fields: [
    {
      name: 'service',
      label: 'What are you adding?',
      type: 'radio',
      index: true,
      required: true,
      defaultValue: 'hotels',
      admin: { layout: 'horizontal' },
      options: [
        { label: 'Hotel', value: 'hotels' },
        { label: 'Tour package', value: 'tours' },
        { label: 'Car hire', value: 'cars' },
        { label: 'Visa & documents', value: 'visa' },
      ],
    },
    {
      name: 'title',
      label: 'Listing name',
      type: 'text',
      localized: true,
      required: true,
      admin: { placeholder: 'e.g. Bole Business Hotel' },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Details',
          fields: [
            {
              name: 'description',
              label: 'What is included?',
              type: 'textarea',
              localized: true,
              required: true,
              admin: {
                description:
                  'Describe the experience, inclusions and any exclusions customers should know.',
              },
            },
            {
              name: 'location',
              label: 'City or destination',
              type: 'text',
              localized: true,
              required: true,
            },
            {
              type: 'collapsible',
              label: 'Hotel details',
              admin: { condition: serviceIs('hotels') },
              fields: [
                {
                  name: 'hotelClass',
                  label: 'Hotel category',
                  type: 'select',
                  defaultValue: 'any',
                  options: [
                    { label: 'Any category', value: 'any' },
                    { label: 'Standard', value: 'standard' },
                    { label: 'Premium', value: 'premium' },
                    { label: 'Luxury', value: 'luxury' },
                  ],
                  admin: {
                    description:
                      'Include the room type, meals, amenities and check-in arrangements in the description.',
                  },
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Tour details',
              admin: { condition: serviceIs('tours') },
              fields: [
                {
                  name: 'durationDays',
                  label: 'Tour length (days)',
                  type: 'number',
                  defaultValue: 7,
                  min: 1,
                  max: 90,
                  validate: wholeBetween(1, 90),
                  admin: {
                    description:
                      'Include the route, daily highlights, transport and included meals in the description.',
                  },
                },
                {
                  name: 'destinationSlug',
                  label: 'Itinerary page (optional)',
                  type: 'text',
                  admin: {
                    description:
                      'Enter an existing Destination slug, such as bali, to link its itinerary.',
                  },
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Car-hire details',
              admin: { condition: serviceIs('cars') },
              fields: [
                {
                  name: 'driver',
                  label: 'Driver arrangement',
                  type: 'select',
                  defaultValue: 'either',
                  options: [
                    { label: 'Both options', value: 'either' },
                    { label: 'With a driver', value: 'withDriver' },
                    { label: 'Self-drive', value: 'selfDrive' },
                  ],
                  admin: {
                    description:
                      'Include the vehicle class, luggage space, fuel policy and mileage in the description.',
                  },
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Visa & document details',
              admin: { condition: serviceIs('visa') },
              fields: [
                {
                  name: 'assistance',
                  label: 'Service provided',
                  type: 'select',
                  defaultValue: 'visaApplication',
                  options: [
                    { label: 'Visa application support', value: 'visaApplication' },
                    { label: 'Document review', value: 'documentReview' },
                    { label: 'Document & appointment assistance', value: 'documentAssistance' },
                  ],
                  admin: {
                    description:
                      'Describe the support offered and whether embassy or third-party fees are included.',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Photos',
          fields: [
            {
              name: 'photo',
              label: 'Cover photo',
              type: 'upload',
              relationTo: 'media',
              admin: {
                description:
                  'Upload a photo from your computer or choose one from the media library.',
              },
            },
            {
              name: 'imageAlt',
              label: 'Photo description (optional)',
              type: 'text',
              localized: true,
              admin: { description: 'Uses the uploaded photo’s description when left blank.' },
            },
            {
              type: 'collapsible',
              label: 'Use an image link instead',
              admin: { initCollapsed: true },
              fields: [
                {
                  name: 'image',
                  label: 'Image URL',
                  type: 'text',
                  admin: {
                    description:
                      'Optional HTTPS image link. An uploaded cover photo takes priority.',
                  },
                  validate: (value: unknown) => {
                    if (!value) return true;
                    try {
                      return typeof value === 'string' && new URL(value).protocol === 'https:'
                        ? true
                        : 'Use an HTTPS image URL.';
                    } catch {
                      return 'Use an HTTPS image URL.';
                    }
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Price & availability',
          fields: [
            {
              name: 'unitPrice',
              label: 'Price',
              type: 'group',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'currency',
                      type: 'select',
                      options: ['ETB', 'USD', 'EUR', 'GBP'],
                      defaultValue: 'ETB',
                      required: true,
                      admin: { width: '30%' },
                    },
                    {
                      name: 'amount',
                      type: 'number',
                      min: 0,
                      validate: (value: unknown) => (value == null ? true : integer(value)),
                      admin: {
                        width: '70%',
                        components: { Field: './components/PriceField#PriceField' },
                      },
                    },
                  ],
                },
              ],
            },
            {
              name: 'priceUnit',
              label: 'Charge per',
              type: 'select',
              required: true,
              options: [
                { label: 'Room / night', value: 'roomNight' },
                { label: 'Rental day', value: 'day' },
                { label: 'Person', value: 'person' },
                { label: 'Booking', value: 'booking' },
              ],
              filterOptions: ({ data, options }) =>
                options.filter((option) =>
                  servicePriceUnits[(data?.service as ManagedService) ?? 'hotels']?.includes(
                    typeof option === 'string' ? option : option.value,
                  ),
                ),
              validate: (
                value: unknown,
                { siblingData }: { siblingData: { service?: ManagedService } },
              ) =>
                servicePriceUnits[siblingData.service ?? 'hotels']?.includes(String(value))
                  ? true
                  : 'Choose a pricing unit suitable for this service.',
            },
            {
              name: 'capacity',
              label: 'Maximum guests / passengers',
              type: 'number',
              defaultValue: 2,
              min: 1,
              max: 100,
              required: true,
              validate: wholeBetween(1, 100),
              admin: {
                components: { Label: './components/CapacityLabel#CapacityLabel' },
              },
            },
            {
              name: 'available',
              label: 'Accept new bookings',
              type: 'checkbox',
              defaultValue: true,
              admin: {
                description: 'Tours can stay published without a price while this is switched off.',
              },
            },
          ],
        },
        {
          label: 'Search & display',
          fields: [
            {
              name: 'searchTerms',
              label: 'Search locations & aliases',
              type: 'array',
              admin: {
                description:
                  'Add city names, airport codes or alternative spellings. Use * for services available worldwide.',
              },
              fields: [
                { name: 'label', label: 'Location or keyword', type: 'text', required: true },
              ],
            },
            {
              name: 'slug',
              label: 'Listing reference',
              type: 'text',
              unique: true,
              index: true,
              maxLength: 160,
              admin: {
                description: 'Created from the listing name if left blank. Must be unique.',
              },
              validate: (value: unknown) =>
                !value ||
                (typeof value === 'string' &&
                  value.length <= 160 &&
                  /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value))
                  ? true
                  : 'Use lowercase words separated by hyphens.',
            },
            {
              name: 'sortOrder',
              label: 'Display order',
              type: 'number',
              defaultValue: 0,
              required: true,
              validate: integer,
              admin: { description: 'Lower numbers appear first.' },
            },
          ],
        },
      ],
    },
  ],
};

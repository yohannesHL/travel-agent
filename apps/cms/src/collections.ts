import type { Access, CollectionConfig } from 'payload';

export const isAdmin: Access = ({ req }) => req.user?.role === 'admin';
export const isStaff: Access = ({ req }) => Boolean(req.user);
export const publishedOrStaff: Access = ({ req }) =>
  req.user ? true : { _status: { equals: 'published' } };
const editorial = {
  read: publishedOrStaff,
  create: isStaff,
  update: isStaff,
  delete: isAdmin,
  readVersions: isStaff,
};

export const Staff: CollectionConfig = {
  slug: 'staff',
  auth: { maxLoginAttempts: 5, lockTime: 10 * 60 * 1000 },
  admin: { useAsTitle: 'email' },
  access: {
    admin: ({ req }) => Boolean(req.user),
    create: isAdmin,
    read: ({ req }) =>
      !req.user ? false : req.user.role === 'admin' ? true : { id: { equals: req.user.id } },
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'role',
      type: 'select',
      options: ['admin', 'editor'],
      defaultValue: 'editor',
      required: true,
      access: {
        create: ({ req }) => req.user?.role === 'admin',
        update: ({ req }) => req.user?.role === 'admin',
      },
    },
  ],
};
export const Media: CollectionConfig = {
  slug: 'media',
  admin: { group: 'Travel catalogue', useAsTitle: 'alt' },
  access: { read: () => true, create: isStaff, update: isStaff, delete: isAdmin },
  upload: {
    staticDir: 'media',
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
    imageSizes: [{ name: 'card', width: 1200, height: 800, position: 'centre' }],
  },
  fields: [{ name: 'alt', type: 'text', localized: true, required: true }],
};
export const Destinations: CollectionConfig = {
  slug: 'destinations',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'country', '_status'],
    description:
      'Tour overview and highlights. Linked Service listings control the name, description, cover photo and booking price.',
  },
  access: editorial,
  versions: { drafts: true },
  fields: [
    {
      name: 'slug',
      type: 'text',
      unique: true,
      required: true,
      index: true,
      validate: (value: unknown) =>
        typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
          ? true
          : 'Use lowercase words separated by hyphens.',
    },
    { name: 'name', type: 'text', localized: true, required: true },
    { name: 'country', type: 'text', localized: true, required: true },
    { name: 'region', type: 'select', options: ['europe', 'asia', 'africa'], required: true },
    { name: 'summary', type: 'textarea', localized: true, required: true },
    { name: 'description', type: 'textarea', localized: true, required: true },
    {
      name: 'image',
      type: 'text',
      required: true,
      admin: { description: 'Public image URL; upload to Media and paste its URL here.' },
      validate: (value: unknown) => {
        try {
          return typeof value === 'string' && ['http:', 'https:'].includes(new URL(value).protocol)
            ? true
            : 'Use a valid HTTP(S) image URL.';
        } catch {
          return 'Use a valid HTTP(S) image URL.';
        }
      },
    },
    { name: 'imageAlt', type: 'text', localized: true, required: true },
    {
      name: 'durationDays',
      type: 'number',
      min: 1,
      max: 30,
      required: true,
      validate: (value: unknown) =>
        Number.isInteger(value) ? true : 'Use a whole number of days.',
    },
    {
      name: 'price',
      type: 'group',
      fields: [
        {
          name: 'amount',
          type: 'number',
          min: 0,
          admin: {
            components: { Field: './components/PriceField#PriceField' },
            description:
              'Optional per-person display price. For a linked tour, manage its booking price in Service listings.',
          },
          validate: (value: unknown) =>
            value == null || Number.isSafeInteger(value) ? true : 'Use whole minor currency units.',
        },
        {
          name: 'currency',
          type: 'select',
          options: ['GBP', 'EUR', 'USD', 'ETB'],
          defaultValue: 'GBP',
          required: true,
        },
      ],
    },
    {
      name: 'tags',
      type: 'array',
      fields: [{ name: 'label', type: 'text', localized: true, required: true }],
    },
    {
      name: 'highlights',
      type: 'array',
      fields: [{ name: 'label', type: 'text', localized: true, required: true }],
    },
  ],
};
export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: { useAsTitle: 'title' },
  access: editorial,
  versions: { drafts: true },
  fields: [
    { name: 'slug', type: 'text', required: true, unique: true },
    { name: 'title', type: 'text', required: true, localized: true },
    { name: 'body', type: 'richText', localized: true },
    { name: 'seoDescription', type: 'textarea', localized: true },
  ],
};
export const Articles: CollectionConfig = {
  slug: 'articles',
  admin: { useAsTitle: 'title' },
  access: editorial,
  versions: { drafts: true },
  fields: [
    { name: 'slug', type: 'text', required: true, unique: true },
    { name: 'title', type: 'text', localized: true, required: true },
    { name: 'excerpt', type: 'textarea', localized: true },
    { name: 'cover', type: 'upload', relationTo: 'media' },
    { name: 'body', type: 'richText', localized: true },
    { name: 'destination', type: 'relationship', relationTo: 'destinations' },
  ],
};

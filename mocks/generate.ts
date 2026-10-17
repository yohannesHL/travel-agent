import { writeFile } from 'node:fs/promises';
import { BuildEnvironment, BuildHTTPRoute } from '@mockoon/commons';
import {
  inventorySchema,
  reservationSearchSchema,
  supplierBookingInputSchema,
  supplierConfirmationSchema,
} from '@travel/contracts';

import { travelImages } from '../packages/catalog/src/discovery';

const products = inventorySchema.parse([
  {
    id: 'flight-morning',
    service: 'flights',
    title: { en: 'Ethiopian Airlines · morning', fr: 'Ethiopian Airlines · matin' },
    description: {
      en: 'Checked baggage 23 kg · cabin baggage 7 kg',
      fr: 'Bagage en soute 23 kg · bagage cabine 7 kg',
    },
    unitPrice: { amount: 3200000, currency: 'ETB' },
  },
  {
    id: 'flight-afternoon',
    service: 'flights',
    title: { en: 'Ethiopian Airlines · afternoon', fr: 'Ethiopian Airlines · après-midi' },
    description: {
      en: 'Checked baggage 23 kg · cabin baggage 7 kg',
      fr: 'Bagage en soute 23 kg · bagage cabine 7 kg',
    },
    unitPrice: { amount: 3650000, currency: 'ETB' },
  },
  {
    id: 'hotel-city',
    image: travelImages.hotel,
    service: 'hotels',
    title: { en: 'City Garden Hotel', fr: 'Hôtel City Garden' },
    description: {
      en: 'Double room · breakfast included · free Wi-Fi',
      fr: 'Chambre double · petit-déjeuner inclus · Wi-Fi gratuit',
    },
    unitPrice: { amount: 950000, currency: 'ETB' },
  },
  {
    id: 'hotel-resort',
    image: travelImages.resort,
    service: 'hotels',
    title: { en: 'The Terrace Resort', fr: 'The Terrace Resort' },
    description: {
      en: 'Superior room · breakfast · pool access',
      fr: 'Chambre supérieure · petit-déjeuner · piscine',
    },
    unitPrice: { amount: 1450000, currency: 'ETB' },
  },
  {
    id: 'car-sedan',
    image: travelImages.car,
    service: 'cars',
    title: { en: 'Comfort sedan', fr: 'Berline confort' },
    description: { en: 'Air conditioning · 2 large bags', fr: 'Climatisation · 2 grandes valises' },
    unitPrice: { amount: 550000, currency: 'ETB' },
  },
  {
    id: 'car-van',
    image: travelImages.road,
    service: 'cars',
    title: { en: 'Family minivan', fr: 'Minibus familial' },
    description: { en: 'Air conditioning · 4 large bags', fr: 'Climatisation · 4 grandes valises' },
    unitPrice: { amount: 850000, currency: 'ETB' },
  },
  {
    id: 'tour-discover',
    image: travelImages.bali,
    service: 'tours',
    title: { en: 'Discover & explore', fr: 'Découvrir et explorer' },
    description: {
      en: 'Local guide · accommodation · airport transfers',
      fr: 'Guide local · hébergement · transferts aéroport',
    },
    unitPrice: { amount: 4200000, currency: 'ETB' },
  },
  {
    id: 'tour-signature',
    image: travelImages.italy,
    service: 'tours',
    title: { en: 'Signature journey', fr: 'Voyage signature' },
    description: {
      en: 'Private guide · premium accommodation · transfers',
      fr: 'Guide privé · hébergement haut de gamme · transferts',
    },
    unitPrice: { amount: 6800000, currency: 'ETB' },
  },
  {
    id: 'visa-support',
    image: travelImages.passport,
    service: 'visa',
    title: { en: 'Application & document assistance', fr: 'Accompagnement visa et documents' },
    description: {
      en: 'Document review · application preparation · appointment support',
      fr: 'Vérification des documents · préparation du dossier · aide au rendez-vous',
    },
    unitPrice: { amount: 650000, currency: 'ETB' },
  },
]);
const route = (endpoint: string, body: string) => {
  const result = BuildHTTPRoute(true, { endpoint, body });
  result.method = 'post' as typeof result.method;
  return result;
};
const routes = [
  route('inventory/search', JSON.stringify(products)),
  route(
    'reservations',
    JSON.stringify({
      id: "{{body 'operationId'}}",
      reference: "WF-{{body 'operationId'}}",
      status: 'confirmed',
    }),
  ),
  route('reservations/cancel', JSON.stringify({ status: 'cancelled' })),
];
const health = BuildHTTPRoute(true, { endpoint: 'health', body: '{"status":"ok"}' });
routes.push(health);
const environment = {
  ...BuildEnvironment({
    port: 4010,
    hasDefaultRoute: false,
    hasContentTypeHeader: true,
    hasCorsHeaders: false,
  }),
  name: 'Wayfarer supplier API',
  hostname: '127.0.0.1',
  routes,
  rootChildren: routes.map((r) => ({ type: 'route', uuid: r.uuid })),
};
// Deterministic IDs keep regeneration reviewable.
let sequence = 0;
const stableIds = new Map<string, string>();
const stable = JSON.stringify(
  environment,
  (key, value) => {
    if (key !== 'uuid' || typeof value !== 'string') return value;
    if (!stableIds.has(value))
      stableIds.set(value, `00000000-0000-4000-8000-${String(++sequence).padStart(12, '0')}`);
    return stableIds.get(value);
  },
  2,
);
const content = (schema: object) => ({ 'application/json': { schema } });
const operation = (input: object, output: object) => ({
  requestBody: { required: true, content: content(input) },
  responses: { '200': { description: 'Success', content: content(output) } },
});
const openapi = {
  openapi: '3.1.0',
  info: { title: 'Wayfarer normalized supplier contract', version: '1.0.0' },
  servers: [{ url: 'http://127.0.0.1:4010' }],
  paths: {
    '/inventory/search': {
      post: operation(reservationSearchSchema.toJSONSchema(), inventorySchema.toJSONSchema()),
    },
    '/reservations': {
      post: operation(
        supplierBookingInputSchema.toJSONSchema(),
        supplierConfirmationSchema.toJSONSchema(),
      ),
    },
    '/reservations/cancel': {
      post: operation(
        {
          type: 'object',
          required: ['operationId'],
          properties: { operationId: { type: 'string', format: 'uuid' } },
        },
        { type: 'object', required: ['status'], properties: { status: { const: 'cancelled' } } },
      ),
    },
  },
};
await writeFile('mocks/travel.mockoon.json', `${stable}\n`);
await writeFile('mocks/openapi.json', `${JSON.stringify(openapi, null, 2)}\n`);

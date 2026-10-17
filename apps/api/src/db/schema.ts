import type {
  Booking,
  Reservation,
  ReservationOffer,
  ServiceRequest,
  Trip,
} from '@travel/contracts';
import { sql } from 'drizzle-orm';
import { check, index, integer, jsonb, pgSchema, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const travel = pgSchema('travel');
export const users = travel.table('users', {
  id: uuid('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ['traveller', 'agent'] })
    .notNull()
    .default('traveller'),
});
export const sessions = travel.table('sessions', {
  hash: text('hash').primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});
export const trips = travel.table(
  'trips',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').references(() => users.id),
    guestHash: text('guest_hash'),
    data: jsonb('data').$type<Trip>().notNull(),
  },
  (table) => [
    check('trips_owner', sql`(${table.userId} is null) <> (${table.guestHash} is null)`),
    index('trips_guest_idx').on(table.guestHash),
  ],
);
export const bookings = travel.table('bookings', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id),
  tripId: uuid('trip_id')
    .notNull()
    .unique()
    .references(() => trips.id),
  data: jsonb('data').$type<Booking>().notNull(),
});

export const serviceRequests = travel.table('service_requests', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id),
  revision: integer('revision').notNull(),
  data: jsonb('data').$type<ServiceRequest>().notNull(),
});

export const reservationOffers = travel.table(
  'reservation_offers',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').references(() => users.id),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    guestHash: text('guest_hash'),
    data: jsonb('data').$type<ReservationOffer>().notNull(),
  },
  (table) => [
    check(
      'reservation_offers_owner',
      sql`(${table.userId} is null) <> (${table.guestHash} is null)`,
    ),
    index('reservation_offers_guest_idx').on(table.guestHash),
  ],
);
export const reservations = travel.table('reservations', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id),
  offerId: uuid('offer_id').notNull().unique(),
  status: text('status').notNull(),
  data: jsonb('data').$type<Reservation>().notNull(),
});

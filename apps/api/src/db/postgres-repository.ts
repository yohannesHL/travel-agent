import type { Booking, Trip } from '@travel/contracts';
import { and, eq, gt, lte, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import type { Owner, Repository, StoredUser } from '../repository';
import {
  bookings,
  reservationOffers,
  reservations,
  serviceRequests,
  sessions,
  trips,
  users,
} from './schema';

export function createPostgresRepository(url: string): Repository {
  const client = postgres(url, { max: 10 });
  const db = drizzle(client);
  const owned = (table: typeof trips | typeof reservationOffers, owner: Owner) =>
    typeof owner === 'string' ? eq(table.userId, owner) : eq(table.guestHash, owner.guestHash);
  const ownership = (owner: Owner) =>
    typeof owner === 'string'
      ? { userId: owner, guestHash: null }
      : { userId: null, guestHash: owner.guestHash };
  return {
    async claimGuest(guestHash, userId) {
      await db.transaction(async (tx) => {
        await tx
          .update(reservationOffers)
          .set({ userId, guestHash: null })
          .where(eq(reservationOffers.guestHash, guestHash));
        await tx
          .update(trips)
          .set({
            userId,
            guestHash: null,
            data: sql`jsonb_set(${trips.data}, '{userId}', to_jsonb(${userId}::text))`,
          })
          .where(eq(trips.guestHash, guestHash));
      });
    },
    async saveOffers(owner, offers) {
      await db.delete(reservationOffers).where(lte(reservationOffers.expiresAt, new Date()));
      if (offers.length)
        await db.insert(reservationOffers).values(
          offers.map((offer) => ({
            id: offer.id,
            ...ownership(owner),
            expiresAt: new Date(offer.expiresAt),
            data: offer,
          })),
        );
    },
    async offer(id, owner) {
      return (
        await db
          .select()
          .from(reservationOffers)
          .where(and(eq(reservationOffers.id, id), owned(reservationOffers, owner)))
          .limit(1)
      )[0]?.data;
    },
    async reservations(userId) {
      return (
        await db
          .select()
          .from(reservations)
          .where(userId ? eq(reservations.userId, userId) : undefined)
      )
        .map((r) => r.data)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async reservation(id) {
      return (await db.select().from(reservations).where(eq(reservations.id, id)).limit(1))[0]
        ?.data;
    },
    async addReservation(record) {
      const [created] = await db
        .insert(reservations)
        .values({
          id: record.id,
          userId: record.userId,
          offerId: record.offer.id,
          status: record.status,
          data: record,
        })
        .onConflictDoNothing()
        .returning();
      if (created) return { created: true, record: created.data };
      const rows = await db
        .select()
        .from(reservations)
        .where(
          sql`${reservations.id} = ${record.id} or ${reservations.offerId} = ${record.offer.id}`,
        );
      const existing = rows.find((r) => r.id === record.id) ?? rows[0];
      if (!existing) throw new Error('Reservation conflict could not be resolved.');
      return { created: false, record: existing.data };
    },
    async updateReservation(record, previousStatus) {
      return (
        (
          await db
            .update(reservations)
            .set({ status: record.status, data: record })
            .where(and(eq(reservations.id, record.id), eq(reservations.status, previousStatus)))
            .returning()
        ).length === 1
      );
    },
    async requests(userId) {
      return (
        await db
          .select()
          .from(serviceRequests)
          .where(userId ? eq(serviceRequests.userId, userId) : undefined)
      )
        .map((row) => row.data)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async request(id) {
      return (await db.select().from(serviceRequests).where(eq(serviceRequests.id, id)).limit(1))[0]
        ?.data;
    },
    async addRequest(request) {
      const [created] = await db
        .insert(serviceRequests)
        .values({
          id: request.id,
          userId: request.userId,
          revision: request.revision,
          data: request,
        })
        .onConflictDoNothing()
        .returning();
      if (created) return created.data;
      const [existing] = await db
        .select()
        .from(serviceRequests)
        .where(eq(serviceRequests.id, request.id));
      if (!existing) throw new Error('Request conflict could not be resolved.');
      return existing.data;
    },
    async updateRequest(request, revision) {
      const rows = await db
        .update(serviceRequests)
        .set({ data: request, revision: request.revision })
        .where(and(eq(serviceRequests.id, request.id), eq(serviceRequests.revision, revision)))
        .returning({ id: serviceRequests.id });
      return rows.length === 1;
    },
    async grantAgent(email) {
      return (
        (await db.update(users).set({ role: 'agent' }).where(eq(users.email, email)).returning())
          .length === 1
      );
    },
    async ping() {
      await db.execute(sql`select 1`);
    },
    async close() {
      await client.end();
    },
    async findUser(email) {
      return (await db.select().from(users).where(eq(users.email, email)).limit(1))[0];
    },
    async addUser(user: StoredUser) {
      return (await db.insert(users).values(user).onConflictDoNothing().returning()).length > 0;
    },
    async addSession(hash, userId, expiresAt) {
      await db.delete(sessions).where(lte(sessions.expiresAt, new Date()));
      await db.insert(sessions).values({ hash, userId, expiresAt });
    },
    async sessionUser(hash) {
      const [row] = await db
        .select({ id: users.id, name: users.name, email: users.email, role: users.role })
        .from(sessions)
        .innerJoin(users, eq(users.id, sessions.userId))
        .where(and(eq(sessions.hash, hash), gt(sessions.expiresAt, new Date())))
        .limit(1);
      return row;
    },
    async deleteSession(hash) {
      await db.delete(sessions).where(eq(sessions.hash, hash));
    },
    async trips(owner) {
      return (await db.select().from(trips).where(owned(trips, owner)))
        .map((row) => row.data)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async trip(id, owner) {
      return (
        await db
          .select()
          .from(trips)
          .where(and(eq(trips.id, id), owned(trips, owner)))
          .limit(1)
      )[0]?.data;
    },
    async saveTrip(trip: Trip, owner?: Owner) {
      const identity = owner ?? trip.userId;
      if (!identity) throw new Error('Trip owner is required.');
      const saved = await db
        .insert(trips)
        .values({ id: trip.id, ...ownership(identity), data: trip })
        .onConflictDoUpdate({
          target: trips.id,
          set: { data: trip },
          setWhere: owned(trips, identity),
        })
        .returning({ id: trips.id });
      return saved.length > 0;
    },
    async bookings(userId) {
      return (await db.select().from(bookings).where(eq(bookings.userId, userId))).map(
        (row) => row.data,
      );
    },
    async bookingForTrip(tripId, userId) {
      return (
        await db
          .select()
          .from(bookings)
          .where(and(eq(bookings.tripId, tripId), eq(bookings.userId, userId)))
          .limit(1)
      )[0]?.data;
    },
    async addBooking(booking: Booking) {
      const [inserted] = await db
        .insert(bookings)
        .values({ id: booking.id, userId: booking.userId, tripId: booking.tripId, data: booking })
        .onConflictDoNothing({ target: bookings.tripId })
        .returning();
      if (inserted) return inserted.data;
      const [existing] = await db
        .select()
        .from(bookings)
        .where(and(eq(bookings.tripId, booking.tripId), eq(bookings.userId, booking.userId)));
      if (!existing) throw new Error('Booking conflict could not be resolved.');
      return existing.data;
    },
    async cancelBooking(id, userId) {
      const [updated] = await db
        .update(bookings)
        .set({ data: sql`jsonb_set(${bookings.data}, '{status}', '"cancelled"')` })
        .where(and(eq(bookings.id, id), eq(bookings.userId, userId)))
        .returning();
      return updated?.data;
    },
  };
}

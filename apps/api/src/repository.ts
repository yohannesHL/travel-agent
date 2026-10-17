import type {
  Booking,
  Reservation,
  ReservationOffer,
  ServiceRequest,
  Trip,
  User,
} from '@travel/contracts';

export type Owner = string | { guestHash: string };
const sameOwner = (a: Owner, b: Owner) =>
  typeof a === 'string' ? a === b : typeof b !== 'string' && a.guestHash === b.guestHash;
export type StoredUser = User & { passwordHash: string };
export interface Repository {
  claimGuest(guestHash: string, userId: string): Promise<void>;
  saveOffers(owner: Owner, offers: ReservationOffer[]): Promise<void>;
  offer(id: string, owner: Owner): Promise<ReservationOffer | undefined>;
  reservations(userId?: string): Promise<Reservation[]>;
  reservation(id: string): Promise<Reservation | undefined>;
  addReservation(record: Reservation): Promise<{ created: boolean; record: Reservation }>;
  updateReservation(record: Reservation, previousStatus: Reservation['status']): Promise<boolean>;
  requests(userId?: string): Promise<ServiceRequest[]>;
  request(id: string): Promise<ServiceRequest | undefined>;
  addRequest(request: ServiceRequest): Promise<ServiceRequest>;
  updateRequest(request: ServiceRequest, revision: number): Promise<boolean>;
  grantAgent(email: string): Promise<boolean>;
  ping(): Promise<void>;
  close(): Promise<void>;
  findUser(email: string): Promise<StoredUser | undefined>;
  addUser(user: StoredUser): Promise<boolean>;
  addSession(hash: string, userId: string, expiresAt: Date): Promise<void>;
  sessionUser(hash: string): Promise<User | undefined>;
  deleteSession(hash: string): Promise<void>;
  trips(owner: Owner): Promise<Trip[]>;
  trip(id: string, owner: Owner): Promise<Trip | undefined>;
  saveTrip(trip: Trip, owner?: Owner): Promise<boolean>;
  bookings(userId: string): Promise<Booking[]>;
  bookingForTrip(tripId: string, userId: string): Promise<Booking | undefined>;
  addBooking(booking: Booking): Promise<Booking>;
  cancelBooking(id: string, userId: string): Promise<Booking | undefined>;
}

export class MemoryRepository implements Repository {
  private offers = new Map<string, { owner: Owner; offer: ReservationOffer }>();
  private reservationRecords = new Map<string, Reservation>();
  async saveOffers(owner: Owner, offers: ReservationOffer[]) {
    for (const [key, value] of this.offers)
      if (Date.parse(value.offer.expiresAt) <= Date.now()) this.offers.delete(key);
    for (const offer of offers) this.offers.set(offer.id, { owner, offer: structuredClone(offer) });
  }
  async offer(id: string, owner: Owner) {
    const record = this.offers.get(id);
    return record && sameOwner(record.owner, owner) ? structuredClone(record.offer) : undefined;
  }
  async reservations(userId?: string) {
    return structuredClone(
      [...this.reservationRecords.values()]
        .filter((r) => !userId || r.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  }
  async reservation(id: string) {
    return structuredClone(this.reservationRecords.get(id));
  }
  async addReservation(record: Reservation) {
    const existing =
      this.reservationRecords.get(record.id) ??
      [...this.reservationRecords.values()].find((r) => r.offer.id === record.offer.id);
    if (existing) return { created: false, record: structuredClone(existing) };
    this.reservationRecords.set(record.id, structuredClone(record));
    return { created: true, record: structuredClone(record) };
  }
  async updateReservation(record: Reservation, previousStatus: Reservation['status']) {
    if (this.reservationRecords.get(record.id)?.status !== previousStatus) return false;
    this.reservationRecords.set(record.id, structuredClone(record));
    return true;
  }
  private requestRecords = new Map<string, ServiceRequest>();
  private users = new Map<string, StoredUser>();
  private sessions = new Map<string, { userId: string; expiresAt: Date }>();
  private tripRecords = new Map<string, Trip>();
  private tripOwners = new Map<string, Owner>();
  async claimGuest(guestHash: string, userId: string) {
    for (const record of this.offers.values())
      if (sameOwner(record.owner, { guestHash })) record.owner = userId;
    for (const [id, owner] of this.tripOwners)
      if (sameOwner(owner, { guestHash })) {
        this.tripOwners.set(id, userId);
        const trip = this.tripRecords.get(id);
        if (trip) trip.userId = userId;
      }
  }
  private bookingRecords = new Map<string, Booking>();
  async requests(userId?: string) {
    return structuredClone(
      [...this.requestRecords.values()]
        .filter((r) => !userId || r.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  }
  async request(id: string) {
    return structuredClone(this.requestRecords.get(id));
  }
  async addRequest(request: ServiceRequest) {
    const existing = this.requestRecords.get(request.id);
    if (existing) return structuredClone(existing);
    this.requestRecords.set(request.id, structuredClone(request));
    return structuredClone(request);
  }
  async updateRequest(request: ServiceRequest, revision: number) {
    if (this.requestRecords.get(request.id)?.revision !== revision) return false;
    this.requestRecords.set(request.id, structuredClone(request));
    return true;
  }
  async grantAgent(email: string) {
    const user = this.users.get(email);
    if (!user) return false;
    user.role = 'agent';
    return true;
  }
  async ping() {}
  async close() {}
  async findUser(email: string) {
    return this.users.get(email);
  }
  async addUser(user: StoredUser) {
    if (this.users.has(user.email)) return false;
    this.users.set(user.email, user);
    return true;
  }
  async addSession(hash: string, userId: string, expiresAt: Date) {
    for (const [key, session] of this.sessions)
      if (session.expiresAt <= new Date()) this.sessions.delete(key);
    this.sessions.set(hash, { userId, expiresAt });
  }
  async sessionUser(hash: string) {
    const session = this.sessions.get(hash);
    if (!session || session.expiresAt <= new Date()) {
      this.sessions.delete(hash);
      return;
    }
    const user = [...this.users.values()].find((item) => item.id === session.userId);
    return user ? { id: user.id, email: user.email, name: user.name, role: user.role } : undefined;
  }
  async deleteSession(hash: string) {
    this.sessions.delete(hash);
  }
  async trips(owner: Owner) {
    return structuredClone(
      [...this.tripRecords.values()]
        .filter((item) => sameOwner(this.tripOwners.get(item.id) ?? '', owner))
        .reverse(),
    );
  }
  async trip(id: string, owner: Owner) {
    const trip = this.tripRecords.get(id);
    return trip && sameOwner(this.tripOwners.get(id) ?? '', owner)
      ? structuredClone(trip)
      : undefined;
  }
  async saveTrip(trip: Trip, owner?: Owner) {
    const identity = owner ?? trip.userId;
    if (!identity) throw new Error('Trip owner is required.');
    const previousOwner = this.tripOwners.get(trip.id);
    if (previousOwner && !sameOwner(previousOwner, identity)) return false;
    this.tripOwners.set(trip.id, identity);
    this.tripRecords.set(trip.id, structuredClone(trip));
    return true;
  }
  async bookings(userId: string) {
    return structuredClone(
      [...this.bookingRecords.values()].filter((item) => item.userId === userId),
    );
  }
  async bookingForTrip(tripId: string, userId: string) {
    return (await this.bookings(userId)).find((booking) => booking.tripId === tripId);
  }
  async addBooking(booking: Booking) {
    const existing = [...this.bookingRecords.values()].find(
      (item) => item.tripId === booking.tripId,
    );
    if (existing) return structuredClone(existing);
    this.bookingRecords.set(booking.id, structuredClone(booking));
    return structuredClone(booking);
  }
  async cancelBooking(id: string, userId: string) {
    const booking = this.bookingRecords.get(id);
    if (!booking || booking.userId !== userId) return;
    booking.status = 'cancelled';
    return structuredClone(booking);
  }
}

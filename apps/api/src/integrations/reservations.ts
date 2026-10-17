import type { ReservationCheckout, ReservationOffer, ReservationSearch } from '@travel/contracts';

/** Normalized supplier boundary. Production adapters own currency, stock and payment authorization. */
export interface ReservationProvider {
  readonly id: string;
  search(input: ReservationSearch): Promise<ReservationOffer[]>;
  revalidate(offer: ReservationOffer): Promise<ReservationOffer>;
  book(
    offer: ReservationOffer,
    checkout: ReservationCheckout,
  ): Promise<{ id: string; reference: string }>;
  cancel(operationId: string): Promise<void>;
}

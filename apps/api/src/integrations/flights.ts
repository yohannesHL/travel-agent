import type { FlightCheckout, FlightOffer, FlightSearch } from '@travel/contracts';

/** Search and pricing are separate from payment and ticket issuance. */
export interface FlightShoppingProvider {
  readonly id: 'duffel';
  search(input: FlightSearch): Promise<FlightOffer[]>;
  getOffer(id: string): Promise<FlightOffer>;
}
/** Activation requires a durable operation ledger and a server-verified payment. */
export interface FlightIssuingProvider {
  createOrder(
    input: FlightCheckout,
    authorization: {
      paymentId: string;
      operationId: string;
      expectedAmount: string;
      currency: string;
    },
  ): Promise<{
    providerOrderId: string;
    bookingReference: string;
    ticketNumbers: string[];
    status: 'pending' | 'ticketed';
  }>;
  retrieveOrder(providerOrderId: string): Promise<{
    bookingReference: string;
    ticketNumbers: string[];
    status: 'pending' | 'ticketed' | 'cancelled';
  }>;
}

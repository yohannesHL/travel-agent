import type {
  ReservationCheckout,
  ReservationOffer,
  ReservationSearch,
  ServiceKind,
} from '@travel/contracts';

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

export interface ReservationProviders {
  readonly id: 'service-routing';
  forService(service: ServiceKind): ReservationProvider | undefined;
  forOffer(offer: ReservationOffer): ReservationProvider | undefined;
}
export function reservationProviders(
  services: Partial<Record<ServiceKind, ReservationProvider>>,
  installed: ReservationProvider[],
): ReservationProviders {
  const providers = new Map(installed.map((provider) => [provider.id, provider]));
  return {
    id: 'service-routing',
    forService: (service) => services[service],
    forOffer: (offer) => providers.get(offer.supplierId),
  };
}

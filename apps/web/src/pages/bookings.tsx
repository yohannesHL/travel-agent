import { useMutation, useQuery } from '@tanstack/react-query';
import {
  emptyPassenger,
  type FlightPassenger,
  passportFields,
  type ReservationOffer,
  reservationCheckoutSchema,
  travellerCount,
} from '@travel/contracts';
import { formatMoney } from '@travel/i18n';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AuthFields } from '../auth-fields';
import { CheckoutSteps, OfferSummary, offerSearchPath } from '../booking-summary';
import { calendarToday, DatePicker } from '../date-picker';
import { api, ErrorMessage, Loading, queryClient, useLocale, useUser } from '../lib';

export function CheckoutPage() {
  const { id = '' } = useParams();
  const { t } = useTranslation();
  const user = useUser();
  const offer = useQuery({
    queryKey: ['offer', id],
    queryFn: () => api.offer(id),
    enabled: !!id,
    retry: false,
  });
  if (user.isPending) return <Loading />;
  if (user.error)
    return (
      <div className="section page">
        <ErrorMessage error={user.error} />
      </div>
    );
  if (offer.isPending) return <Loading />;
  return offer.data ? (
    <CheckoutForm
      key={id}
      offer={offer.data}
      name={user.data?.name ?? ''}
      email={user.data?.email ?? ''}
    />
  ) : (
    <div className="section page">
      <ErrorMessage error={offer.error} />
      <Link to="/services">{t('searchAvailability')}</Link>
    </div>
  );
}
function CheckoutForm({
  offer,
  name,
  email: defaultEmail,
}: {
  offer: ReservationOffer;
  name: string;
  email: string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useUser();
  const [contactName, setName] = useState(name);
  const [email, setEmail] = useState(defaultEmail);
  const [phone, setPhone] = useState('');
  const [passengers, setPassengers] = useState<FlightPassenger[]>(() =>
    offer.service === 'flights'
      ? Array.from({ length: travellerCount(offer.search) }, (_, i) => emptyPassenger(i))
      : [],
  );
  const [operationId] = useState(() => {
    const key = `booking-operation:${offer.id}`;
    const id = sessionStorage.getItem(key) ?? crypto.randomUUID();
    sessionStorage.setItem(key, id);
    return id;
  });
  const [invalid, setInvalid] = useState(false);
  const [step, setStep] = useState<'details' | 'review' | 'signin'>('details');
  const book = useMutation({
    mutationFn: async () => {
      const parsed = reservationCheckoutSchema.safeParse({
        operationId,
        offerId: offer.id,
        expectedTotal: offer.total,
        contactName,
        email,
        phone,
        passengers,
      });
      setInvalid(!parsed.success);
      return parsed.success ? api.reserve(parsed.data) : undefined;
    },
    onSuccess: (result) => {
      if (result) {
        setPassengers([]);
        void queryClient.invalidateQueries({ queryKey: ['reservations'] });
        navigate(`/bookings/${result.id}`, { replace: true });
      }
    },
  });
  return (
    <div className="section page checkout-page">
      <Link className="text-link" to={offerSearchPath(offer)}>
        ← {t('back')}
      </Link>
      <CheckoutSteps current={step === 'details' ? 0 : step === 'review' ? 1 : 2} />
      <h1 tabIndex={-1} id="checkout-title">
        {t(
          step === 'details'
            ? 'completeBooking'
            : step === 'signin'
              ? 'signInBooking'
              : 'reviewBooking',
        )}
      </h1>
      <div className="request-layout checkout-layout">
        {step === 'signin' ? (
          <div className="panel auth-panel checkout-inline-auth">
            <AuthFields
              defaultName={contactName}
              defaultEmail={email}
              preserveOfferId={offer.id}
              onAuthenticated={() => setStep('review')}
            />
            <button type="button" className="text-link" onClick={() => setStep('review')}>
              ← {t('reviewBooking')}
            </button>
          </div>
        ) : (
          <form
            className="panel request-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (step === 'review') {
                if (!user.data) {
                  setStep('signin');
                  return;
                }
                book.mutate();
                return;
              }
              const parsed = reservationCheckoutSchema.safeParse({
                operationId,
                offerId: offer.id,
                expectedTotal: offer.total,
                contactName,
                email,
                phone,
                passengers,
              });
              setInvalid(!parsed.success);
              if (parsed.success) {
                setStep('review');
                requestAnimationFrame(() => document.getElementById('checkout-title')?.focus());
              }
            }}
          >
            {step === 'details' ? (
              <>
                <h2>{t('contactDetails')}</h2>
                <div className="form-grid">
                  <label className="field">
                    {t('contactName')}
                    <input
                      required
                      value={contactName}
                      onChange={(e) => setName(e.target.value)}
                      autoComplete="name"
                      maxLength={100}
                    />
                  </label>
                  <label className="field">
                    {t('email')}
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                    />
                  </label>
                  <label className="field">
                    {t('phone')}
                    <input
                      required
                      type="tel"
                      pattern="\+[1-9][0-9]{6,14}"
                      placeholder="+251911123456"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      autoComplete="tel"
                    />
                  </label>
                </div>
                {passengers.map((passenger, index) => (
                  <fieldset key={passenger.id} className="passenger-fields">
                    <legend>{t('passengerNumber', { number: index + 1 })}</legend>
                    <div className="form-grid">
                      {passportFields.map((field) => (
                        <label
                          className="field"
                          key={field.name}
                          htmlFor={`${passenger.id}-${field.name}`}
                        >
                          {t(`passport_${field.name}`)}
                          {field.type === 'date' ? (
                            <DatePicker
                              id={`${passenger.id}-${field.name}`}
                              label={t(`passport_${field.name}`)}
                              value={passenger[field.name]}
                              min={
                                field.name === 'passportExpiry'
                                  ? String(
                                      (
                                        offer.search.details as {
                                          returnDate?: string;
                                          departureDate?: string;
                                        }
                                      ).returnDate ??
                                        (offer.search.details as { departureDate?: string })
                                          .departureDate,
                                    )
                                  : undefined
                              }
                              max={field.name === 'dateOfBirth' ? calendarToday() : undefined}
                              onChange={(value) =>
                                setPassengers(
                                  passengers.map((p, i) =>
                                    i === index ? { ...p, [field.name]: value } : p,
                                  ),
                                )
                              }
                            />
                          ) : (
                            <input
                              id={`${passenger.id}-${field.name}`}
                              required
                              type={field.type}
                              value={passenger[field.name]}
                              autoComplete="off"
                              maxLength={
                                field.name === 'nationality' ||
                                field.name === 'passportIssuingCountry'
                                  ? 2
                                  : field.name === 'passportNumber'
                                    ? 30
                                    : 100
                              }
                              onChange={(e) =>
                                setPassengers(
                                  passengers.map((p, i) =>
                                    i === index ? { ...p, [field.name]: e.target.value } : p,
                                  ),
                                )
                              }
                            />
                          )}
                        </label>
                      ))}
                      <label className="field">
                        {t('passport_gender')}
                        <select
                          value={passenger.gender}
                          onChange={(e) =>
                            setPassengers(
                              passengers.map((p, i) =>
                                i === index ? { ...p, gender: e.target.value as 'm' | 'f' } : p,
                              ),
                            )
                          }
                        >
                          <option value="m">{t('gender_m')}</option>
                          <option value="f">{t('gender_f')}</option>
                        </select>
                      </label>
                    </div>
                  </fieldset>
                ))}
              </>
            ) : (
              <div className="checkout-review">
                <section>
                  <h2>{t('bookingContact')}</h2>
                  <p>{contactName}</p>
                  <p>{email}</p>
                  <p>{phone}</p>
                </section>
                {passengers.length > 0 && (
                  <section>
                    <h2>{t('bookingTravellers')}</h2>
                    {passengers.map((passenger) => (
                      <div className="review-traveller" key={passenger.id}>
                        <strong>
                          {passenger.givenName} {passenger.familyName}
                        </strong>
                        <span>
                          {t('passportEnding', { digits: passenger.passportNumber.slice(-4) })}
                        </span>
                      </div>
                    ))}
                  </section>
                )}
                <button
                  type="button"
                  className="text-link"
                  disabled={book.isPending}
                  onClick={() => {
                    setStep('details');
                    book.reset();
                  }}
                >
                  {t('editDetails')}
                </button>
              </div>
            )}
            {invalid && (
              <p className="error" role="alert">
                {t('checkoutValidation')}
              </p>
            )}
            <ErrorMessage error={book.error} />
            <button className="button wide" type="submit" disabled={book.isPending}>
              {book.isPending
                ? t('loading')
                : t(
                    step === 'details'
                      ? 'continueReview'
                      : user.data
                        ? 'confirmBooking'
                        : 'continueToSignIn',
                  )}
            </button>
          </form>
        )}
        <OfferSummary offer={offer} />
      </div>
    </div>
  );
}
export function Bookings() {
  const { t } = useTranslation();
  const locale = useLocale();
  const user = useUser();
  const bookings = useQuery({
    queryKey: ['reservations'],
    queryFn: () => api.reservations(),
    enabled: !!user.data,
  });
  return (
    <div className="section page">
      <h1>{t('myBookings')}</h1>
      {user.isPending ? (
        <Loading />
      ) : !user.data ? (
        <Link className="button" to="/account?returnTo=/bookings">
          {t('signIn')}
        </Link>
      ) : (
        <>
          {bookings.isPending && <Loading />}
          {bookings.data?.length === 0 && (
            <div className="booking-empty">
              <span className="empty-route" aria-hidden="true">
                ADD <span>✈</span> ···
              </span>
              <h2>{t('bookingEmptyTitle')}</h2>
              <p>{t('bookingEmptyText')}</p>
            </div>
          )}
          <div className="offer-results">
            {bookings.data?.map((b) => (
              <article className="panel offer-row" key={b.id}>
                <div>
                  <p className="eyebrow">{t(`service_${b.offer.service}`)}</p>
                  <h2>{b.offer.title[locale]}</h2>
                  <p>{t(`reservation_${b.status}`)}</p>
                  <p>{b.reference}</p>
                </div>
                <div className="offer-action">
                  <strong>{formatMoney(b.offer.total, locale)}</strong>
                  <Link className="button secondary" to={`/bookings/${b.id}`}>
                    {t('bookingDetails')}
                  </Link>
                </div>
              </article>
            ))}
          </div>
          <Link className="button" to="/services/flights">
            {t('searchFlights')}
          </Link>
        </>
      )}
      <ErrorMessage error={user.error ?? bookings.error} />
    </div>
  );
}
export function BookingPage() {
  const { id = '' } = useParams();
  const { t } = useTranslation();
  const user = useUser();
  const booking = useQuery({
    queryKey: ['reservation', id],
    queryFn: () => api.reservation(id),
    enabled: !!user.data,
    refetchInterval: (q) =>
      ['processing', 'cancelling'].includes(q.state.data?.status ?? '') ? 2000 : false,
  });
  const cancel = useMutation({
    mutationFn: () => api.cancelReservation(id),
    onSuccess: (result) => {
      queryClient.setQueryData(['reservation', id], result);
      void queryClient.invalidateQueries({ queryKey: ['reservations'] });
    },
  });
  return (
    <div className="section page">
      <Link className="text-link" to="/bookings">
        ← {t('myBookings')}
      </Link>
      {user.isPending ? (
        <Loading />
      ) : !user.data ? (
        <Link className="button" to={`/account?returnTo=/bookings/${id}`}>
          {t('signIn')}
        </Link>
      ) : booking.isPending ? (
        <Loading />
      ) : (
        booking.data && (
          <>
            <h1>{t(`reservation_${booking.data.status}`)}</h1>
            <p>
              {t('reference')}: <strong>{booking.data.reference ?? booking.data.id}</strong>
            </p>
            {booking.data.status === 'unknown' && <p>{t('bookingPendingHelp')}</p>}
            <div className="request-layout">
              <OfferSummary offer={booking.data.offer} />
              <div className="panel">
                <h2>{t('contactDetails')}</h2>
                <p>{booking.data.contactName}</p>
                <p>{booking.data.email}</p>
                <p>{booking.data.phone}</p>
                <p>{booking.data.passengerNames.join(' · ')}</p>
                {booking.data.status === 'confirmed' && (
                  <button
                    className="button secondary"
                    type="button"
                    disabled={cancel.isPending}
                    onClick={() => cancel.mutate()}
                  >
                    {t('cancelReservation')}
                  </button>
                )}
              </div>
            </div>
          </>
        )
      )}
      <ErrorMessage error={user.error ?? booking.error ?? cancel.error} />
    </div>
  );
}

import {
  initialServiceValues,
  reservationSearchSchema,
  serviceDetailsFromValues,
} from '@travel/contracts';
import { ArrowRight, ArrowRightLeft, Plane } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type CalendarRange, calendarToday, DatePicker } from './date-picker';

export function flightValues(search = new URLSearchParams()) {
  const values: Record<string, string> = {
    ...initialServiceValues('flights'),
    origin: 'ADD',
    destination: '',
  };
  for (const key of Object.keys(values)) {
    const value = search.get(key);
    if (value !== null) values[key] = value.slice(0, 160);
  }
  return values;
}
export function flightQuery(values: Record<string, string>) {
  return `/services/flights?${new URLSearchParams({ ...values, autoSearch: '1' })}`;
}
export function FlightSearchForm({
  initialValues,
  onSearch,
  pending = false,
  onValuesChange,
}: {
  initialValues?: Record<string, string>;
  onSearch: (values: Record<string, string>) => void;
  pending?: boolean;
  onValuesChange?: (values: Record<string, string>) => void;
}) {
  const { t } = useTranslation();
  const dateId = useId();
  const [values, setValues] = useState(() => initialValues ?? flightValues());
  const [invalid, setInvalid] = useState(false);
  const updateValues = (changes: Record<string, string>) => {
    const next = { ...values, ...changes };
    setValues(next);
    onValuesChange?.(next);
    setInvalid(false);
  };
  const update = (key: string, value: string) => {
    updateValues({
      [key]: value,
      ...(key === 'departureDate' && values.returnDate && values.returnDate < value
        ? { returnDate: '' }
        : {}),
    });
  };
  const today = calendarToday();
  const range: Omit<CalendarRange, 'part'> | undefined =
    values.journeyType === 'oneWay'
      ? undefined
      : {
          start: values.departureDate ?? '',
          end: values.returnDate ?? '',
          startLabel: t('field_departureDate'),
          endLabel: t('field_returnDate'),
          min: today,
          onChange: (departureDate, returnDate) => updateValues({ departureDate, returnDate }),
        };
  return (
    <form
      className="flight-search"
      onSubmit={(event) => {
        event.preventDefault();
        const parsed = reservationSearchSchema.safeParse({
          service: 'flights',
          details: serviceDetailsFromValues('flights', values),
        });
        setInvalid(!parsed.success);
        if (parsed.success) onSearch(values);
      }}
    >
      <datalist id="airport-suggestions">
        {['ADD', 'LHR', 'DXB', 'NBO', 'JED', 'DPS', 'FCO'].map((code) => (
          <option key={code} value={code}>
            {t(`city_${code}`)}
          </option>
        ))}
      </datalist>
      <div className="flight-search-top">
        <span className="flight-form-title">
          <Plane size={19} aria-hidden="true" />
          {t('flightTab')}
        </span>
        <label className="journey-choice">
          <span className="sr-only">{t('field_journeyType')}</span>
          <select
            aria-label={t('field_journeyType')}
            value={values.journeyType}
            onChange={(e) => update('journeyType', e.target.value)}
          >
            <option value="return">{t('roundTrip')}</option>
            <option value="oneWay">{t('oneWay')}</option>
          </select>
        </label>
      </div>
      <div className="flight-airports">
        <label className="airport-field">
          <span>{t('field_origin')}</span>
          <input
            aria-label={t('field_origin')}
            name="origin"
            required
            pattern="[A-Z]{3}"
            maxLength={3}
            placeholder="ADD"
            value={values.origin}
            onChange={(e) => update('origin', e.target.value.toUpperCase())}
            list="airport-suggestions"
            autoComplete="off"
          />
          <small>{t(`city_${values.origin}`, { defaultValue: t('airportHelp') })}</small>
        </label>
        <button
          type="button"
          className="swap-airports"
          aria-label={t('swapAirports')}
          onClick={() =>
            (() => {
              const next = {
                ...values,
                origin: values.destination ?? '',
                destination: values.origin ?? '',
              };
              setValues(next);
              onValuesChange?.(next);
            })()
          }
        >
          <ArrowRightLeft size={18} aria-hidden="true" />
        </button>
        <label className="airport-field">
          <span>{t('field_destination')}</span>
          <input
            aria-label={t('field_destination')}
            name="destination"
            required
            pattern="[A-Z]{3}"
            maxLength={3}
            placeholder="LHR"
            value={values.destination}
            onChange={(e) => update('destination', e.target.value.toUpperCase())}
            list="airport-suggestions"
            autoComplete="off"
          />
          <small>{t(`city_${values.destination}`, { defaultValue: t('airportHelp') })}</small>
        </label>
      </div>
      <div className="flight-dates">
        <label className="field" htmlFor={`${dateId}-departure`}>
          {t('field_departureDate')}
          <DatePicker
            id={`${dateId}-departure`}
            name="departureDate"
            label={t('field_departureDate')}
            min={today}
            value={values.departureDate ?? ''}
            onChange={(value) => update('departureDate', value)}
            range={range ? { ...range, part: 'start' } : undefined}
          />
        </label>
        {values.journeyType !== 'oneWay' && (
          <label className="field" htmlFor={`${dateId}-return`}>
            {t('field_returnDate')}
            <DatePicker
              id={`${dateId}-return`}
              name="returnDate"
              label={t('field_returnDate')}
              min={values.departureDate || today}
              value={values.returnDate ?? ''}
              onChange={(value) => update('returnDate', value)}
              range={range ? { ...range, part: 'end' } : undefined}
            />
          </label>
        )}
      </div>
      <div className="flight-dates">
        <label className="field">
          {t('field_travellers')}
          <input
            name="travellers"
            type="number"
            required
            min={1}
            max={9}
            value={values.travellers}
            onChange={(e) => update('travellers', e.target.value)}
          />
        </label>
        <label className="field">
          {t('field_cabin')}
          <select value={values.cabin} onChange={(e) => update('cabin', e.target.value)}>
            {['economy', 'premiumEconomy', 'business', 'first'].map((cabin) => (
              <option key={cabin} value={cabin}>
                {t(`option_${cabin}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {invalid && (
        <p className="error" role="alert">
          {t('requestValidation')}
        </p>
      )}
      <button className="button flight-submit" type="submit" disabled={pending}>
        {pending ? t('loading') : t('searchFlights')}
        <ArrowRight size={19} aria-hidden="true" />
      </button>
    </form>
  );
}

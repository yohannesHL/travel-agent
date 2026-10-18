import {
  initialServiceValues,
  reservationSearchSchema,
  serviceDetailsFromValues,
} from '@travel/contracts';
import { ArrowRight, ArrowRightLeft, ChevronDown, Plane } from 'lucide-react';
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

const airportCodes = ['ADD', 'LHR', 'DXB', 'NBO', 'JED', 'DPS', 'FCO'];

function AirportField({
  label,
  name,
  placeholder,
  value,
  onChange,
  align = 'start',
}: {
  label: string;
  name: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  align?: 'start' | 'end';
}) {
  const { t } = useTranslation();
  const listboxId = useId();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [searchText, setSearchText] = useState('');
  const query = searchText.trim().toLowerCase();
  const options = airportCodes.filter((code) => {
    const city = t(`city_${code}`).toLowerCase();
    return !query || code.toLowerCase().includes(query) || city.includes(query);
  });
  const activeCode = activeIndex >= 0 ? options[activeIndex] : undefined;

  return (
    <div className="airport-field">
      <span>{label}</span>
      <span
        className={`airport-code-control${align === 'end' ? ' airport-code-control--end' : ''}`}
      >
        <input
          aria-label={label}
          aria-autocomplete="list"
          aria-controls={open && options.length ? listboxId : undefined}
          aria-expanded={open && options.length > 0}
          aria-activedescendant={activeCode ? `${listboxId}-${activeCode}` : undefined}
          aria-haspopup="listbox"
          autoComplete="off"
          maxLength={3}
          name={name}
          onBlur={() => setOpen(false)}
          onChange={(event) => {
            onChange(event.target.value.toUpperCase());
            setSearchText(event.target.value);
            setActiveIndex(-1);
            setOpen(true);
          }}
          onFocus={() => {
            setSearchText('');
            setActiveIndex(-1);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' && options.length) {
              event.preventDefault();
              setOpen(true);
              setActiveIndex((index) => (index < 0 ? 0 : Math.min(index + 1, options.length - 1)));
            } else if (event.key === 'ArrowUp' && options.length) {
              event.preventDefault();
              setOpen(true);
              setActiveIndex((index) => (index < 0 ? options.length - 1 : Math.max(index - 1, 0)));
            } else if (event.key === 'Enter' && open && activeCode) {
              event.preventDefault();
              onChange(activeCode);
              setSearchText('');
              setOpen(false);
              setActiveIndex(-1);
            } else if (event.key === 'Escape') {
              setOpen(false);
              setActiveIndex(-1);
            }
          }}
          pattern="[A-Z]{3}"
          placeholder={placeholder}
          required
          role="combobox"
          value={value}
        />
        <ChevronDown className="flight-control-chevron" size={14} aria-hidden="true" />
        {open && options.length > 0 && (
          <div
            className="airport-suggestions"
            id={listboxId}
            role="listbox"
            aria-label={`${label} airport suggestions`}
          >
            {options.map((code, index) => (
              <button
                type="button"
                tabIndex={-1}
                aria-selected={index === activeIndex}
                className={`airport-suggestion${index === activeIndex ? ' is-active' : ''}`}
                id={`${listboxId}-${code}`}
                key={code}
                onClick={() => {
                  onChange(code);
                  setSearchText('');
                  setOpen(false);
                  setActiveIndex(-1);
                }}
                onPointerDown={(event) => event.preventDefault()}
                onMouseMove={() => setActiveIndex(index)}
                role="option"
              >
                <span>{t(`city_${code}`)}</span>
                <span className="airport-suggestion-code">{code}</span>
              </button>
            ))}
          </div>
        )}
      </span>
      {/* <small>{t(`city_${value}`, { defaultValue: ''})}</small> */}
    </div>
  );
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
        <AirportField
          label={t('field_origin')}
          name="origin"
          placeholder="ADD"
          value={values.origin ?? ''}
          onChange={(value) => update('origin', value)}
        />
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
        <AirportField
          label={t('field_destination')}
          name="destination"
          placeholder="LHR"
          value={values.destination ?? ''}
          onChange={(value) => update('destination', value)}
          align="end"
        />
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
          <span className="flight-select-control">
            <select value={values.cabin} onChange={(e) => update('cabin', e.target.value)}>
              {['economy', 'premiumEconomy', 'business', 'first'].map((cabin) => (
                <option key={cabin} value={cabin}>
                  {t(`option_${cabin}`)}
                </option>
              ))}
            </select>
            <ChevronDown className="flight-control-chevron" size={14} aria-hidden="true" />
          </span>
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

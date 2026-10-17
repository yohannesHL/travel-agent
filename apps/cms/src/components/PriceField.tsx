'use client';

import { useField, useFormFields } from '@payloadcms/ui';
import type { NumberFieldClientComponent } from 'payload';
import { useEffect, useState } from 'react';
import { minorUnitsToPrice, priceToMinorUnits } from '../price-input';

export const PriceField: NumberFieldClientComponent = ({ path, field, readOnly }) => {
  const currencyPath = `${path.slice(0, path.lastIndexOf('.'))}.currency`;
  const currency = useFormFields(([fields]) => fields[currencyPath]?.value) ?? 'ETB';
  const available = useFormFields(([fields]) => fields.available?.value);
  const required = field.required || (path === 'unitPrice.amount' && available === true);
  const { value, setValue, showError, errorMessage, disabled } = useField<number | null>({
    path,
    validate: (amount: unknown) =>
      (!required && amount == null) ||
      (typeof amount === 'number' && Number.isSafeInteger(amount) && amount >= 0)
        ? true
        : 'Enter a price with up to two decimal places.',
  });
  const [text, setText] = useState(() => minorUnitsToPrice(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setText(minorUnitsToPrice(value));
  }, [value, focused]);
  const invalid = text !== '' && priceToMinorUnits(text) === undefined;
  const id = `field-${path.replaceAll('.', '__')}`;
  return (
    <div className={`field-type text catalogue-price${showError || invalid ? ' error' : ''}`}>
      <label className="field-label" htmlFor={id}>
        Price ({String(currency)}){required && <span className="required"> *</span>}
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={text}
        disabled={disabled || readOnly}
        aria-invalid={showError || invalid}
        aria-describedby={`${id}-help`}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          if (!invalid) setFocused(false);
        }}
        onChange={(event) => {
          setText(event.target.value);
          setValue(priceToMinorUnits(event.target.value) ?? null);
        }}
      />
      <div
        id={`${id}-help`}
        className={showError || invalid ? 'catalogue-error' : 'field-description'}
      >
        {invalid || showError
          ? errorMessage || 'Enter a price with up to two decimal places.'
          : 'For example, 9500 or 9500.50.'}
      </div>
    </div>
  );
};

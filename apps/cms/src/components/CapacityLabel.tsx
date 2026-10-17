'use client';
import { useFormFields } from '@payloadcms/ui';
export function CapacityLabel() {
  const service = useFormFields(([fields]) => fields.service?.value);
  const label =
    service === 'hotels'
      ? 'Guests per room'
      : service === 'cars'
        ? 'Passengers per vehicle'
        : 'Travellers per booking';
  return (
    <label className="field-label" htmlFor="field-capacity">
      {label}
      <span className="required"> *</span>
    </label>
  );
}

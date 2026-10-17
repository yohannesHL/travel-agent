import { type DateRange, DayPicker } from '@daypicker/react';
import { enGB, fr } from '@daypicker/react/locale';
import { CalendarDays, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

// Calendar dates stay in local time; converting them through UTC shifts the day in some zones.
function parseDate(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year ?? 0, (month ?? 1) - 1, day ?? 1);
  return dateValue(date) === value ? date : undefined;
}
function dateValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function calendarToday() {
  return dateValue(new Date());
}
export function offsetDate(value: string, days: number) {
  const date = parseDate(value);
  if (!date) return '';
  date.setDate(date.getDate() + days);
  return dateValue(date);
}

export type CalendarRange = {
  start: string;
  end: string;
  startLabel: string;
  endLabel: string;
  part: 'start' | 'end';
  min?: string;
  minNights?: number;
  nights?: boolean;
  onChange: (start: string, end: string) => void;
};
type Props = {
  id?: string;
  name?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  range?: CalendarRange;
};

export function DatePicker({ id, name, label, value, onChange, min, max, range }: Props) {
  const { t } = useTranslation();
  const dialogId = useId();
  const [open, setOpen] = useState(false);
  return (
    <span className="date-control">
      <input
        id={id}
        name={name}
        aria-label={label}
        type="date"
        required
        value={value}
        min={min}
        max={max}
        onChange={(event) => onChange(event.target.value)}
        onClick={(event) => {
          event.preventDefault();
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === ' ' || (event.altKey && event.key === 'ArrowDown')) {
            event.preventDefault();
            setOpen(true);
          }
        }}
      />
      <button
        type="button"
        className="date-calendar-trigger"
        aria-label={t('calendarOpen', { field: label })}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        onClick={() => setOpen(true)}
      >
        <CalendarDays size={19} aria-hidden="true" />
      </button>
      {open &&
        createPortal(
          <CalendarDialog
            id={dialogId}
            label={label}
            value={value}
            min={min}
            max={max}
            range={range}
            onChange={onChange}
            onClose={() => setOpen(false)}
          />,
          document.body,
        )}
    </span>
  );
}

function CalendarDialog({
  id,
  label,
  value,
  min,
  max,
  range,
  onChange,
  onClose,
}: Props & { id: string; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 780px)').matches);
  const [part, setPart] = useState(range?.part ?? 'start');
  const [selection, setSelection] = useState<DateRange>({
    from: parseDate(range?.start ?? value),
    to: parseDate(range?.end),
  });
  const earliest = parseDate(range?.min ?? min);
  const latest = parseDate(max);
  const candidateMonth =
    parseDate(value) ?? parseDate(range?.start) ?? earliest ?? latest ?? new Date();
  const initialMonth =
    earliest && candidateMonth < earliest
      ? earliest
      : latest && candidateMonth > latest
        ? latest
        : candidateMonth;
  const [month, setMonth] = useState(initialMonth);
  const locale = i18n.resolvedLanguage?.startsWith('fr') ? fr : enGB;
  const format = (date?: Date) =>
    date
      ? new Intl.DateTimeFormat(locale.code, {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }).format(date)
      : t('calendarSelect');

  useEffect(() => {
    const media = window.matchMedia('(max-width: 780px)');
    const resize = () => setCompact(media.matches);
    media.addEventListener('change', resize);
    const previousOverflow = document.body.style.overflow;
    const returnFocus = document.activeElement;
    document.body.style.overflow = 'hidden';
    dialog.current?.showModal();
    dialog.current?.querySelector<HTMLButtonElement>('.rdp-day_button[tabindex="0"]')?.focus();
    const element = dialog.current;
    return () => {
      media.removeEventListener('change', resize);
      document.body.style.overflow = previousOverflow;
      element?.close();
      if (returnFocus instanceof HTMLElement) returnFocus.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    if (part === 'end' && selection.from && !selection.to) {
      const frame = requestAnimationFrame(() => {
        dialog.current
          ?.querySelector<HTMLButtonElement>(
            '.rdp-day_button:not(:disabled):not([aria-disabled="true"])',
          )
          ?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [part, selection.from, selection.to]);

  const choose = (date: Date) => {
    if (!range) {
      setSelection({ from: date });
    } else if (part === 'start' || !selection.from) {
      setSelection({ from: date });
      setPart('end');
      const next = parseDate(offsetDate(dateValue(date), range.minNights ?? 0));
      const lastVisibleMonth = month.getFullYear() * 12 + month.getMonth() + (compact ? 0 : 1);
      if (next && next.getFullYear() * 12 + next.getMonth() > lastVisibleMonth) {
        setMonth(compact ? next : date);
      }
    } else {
      setSelection({ from: selection.from, to: date });
    }
  };
  const endMinimum =
    range && part === 'end' && selection.from
      ? parseDate(offsetDate(dateValue(selection.from), range.minNights ?? 0))
      : undefined;
  const lowerBound = endMinimum && (!earliest || endMinimum > earliest) ? endMinimum : earliest;
  const disabled = [
    ...(lowerBound ? [{ before: lowerBound }] : []),
    ...(latest ? [{ after: latest }] : []),
  ];
  const valid =
    selection.from &&
    (!earliest || selection.from >= earliest) &&
    (!latest || selection.from <= latest) &&
    (!range ||
      (selection.to &&
        dateValue(selection.to) >= offsetDate(dateValue(selection.from), range.minNights ?? 0)));
  const nights =
    selection.from && selection.to
      ? Math.round(
          (Date.UTC(selection.to.getFullYear(), selection.to.getMonth(), selection.to.getDate()) -
            Date.UTC(
              selection.from.getFullYear(),
              selection.from.getMonth(),
              selection.from.getDate(),
            )) /
            86400000,
        )
      : 0;
  const calendarProps = {
    locale,
    month,
    onMonthChange: setMonth,
    numberOfMonths: compact || !range ? 1 : 2,
    fixedWeeks: true,
    disabled,
    startMonth: earliest ?? new Date(new Date().getFullYear() - 120, 0),
    endMonth: latest ?? new Date(new Date().getFullYear() + 100, 11),
    navLayout: 'around' as const,
    captionLayout: range ? ('label' as const) : ('dropdown' as const),
    labels: {
      labelNext: () => t('calendarNext'),
      labelPrevious: () => t('calendarPrevious'),
      labelMonthDropdown: () => t('calendarMonth'),
      labelYearDropdown: () => t('calendarYear'),
    },
  };
  return (
    <dialog
      ref={dialog}
      id={id}
      className={`calendar-dialog ${range ? 'calendar-range' : ''}`}
      aria-labelledby={`${id}-title`}
      onCancel={onClose}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
        }
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          onClose();
      }}
    >
      <div className="calendar-heading">
        <h2 id={`${id}-title`}>{range ? t('calendarDates') : label}</h2>
        <button
          type="button"
          className="calendar-close"
          aria-label={t('calendarClose')}
          onClick={onClose}
        >
          <X size={22} aria-hidden="true" />
        </button>
      </div>
      {range && (
        <div className="calendar-selection">
          {(['start', 'end'] as const).map((key) => (
            <button
              type="button"
              key={key}
              aria-pressed={part === key}
              className={part === key ? 'active' : ''}
              onClick={() => {
                setPart(key);
                const date = key === 'start' ? selection.from : (selection.to ?? selection.from);
                if (date) setMonth(date);
              }}
            >
              <span>{key === 'start' ? range.startLabel : range.endLabel}</span>
              <strong>{format(key === 'start' ? selection.from : selection.to)}</strong>
            </button>
          ))}
        </div>
      )}
      <div className="calendar-body">
        {range ? (
          <DayPicker
            {...calendarProps}
            mode="range"
            selected={selection}
            onSelect={(_, date) => choose(date)}
          />
        ) : (
          <DayPicker
            {...calendarProps}
            mode="single"
            selected={selection.from}
            onSelect={(_, date) => choose(date)}
          />
        )}
      </div>
      <div className="calendar-footer">
        <span className="calendar-status" aria-live="polite" aria-atomic="true">
          {range
            ? valid
              ? range.nights
                ? t('calendarNights', { count: nights })
                : t('calendarDatesSelected')
              : t('calendarChoose', { field: part === 'start' ? range.startLabel : range.endLabel })
            : format(selection.from)}
        </span>
        <button
          type="button"
          className="button"
          disabled={!valid}
          onClick={() => {
            if (!valid || !selection.from) return;
            if (range && selection.to)
              range.onChange(dateValue(selection.from), dateValue(selection.to));
            else onChange(dateValue(selection.from));
            onClose();
          }}
        >
          {t('calendarApply')}
        </button>
      </div>
    </dialog>
  );
}

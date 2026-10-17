import { brand } from '@travel/design-tokens';
export function Brand() {
  return (
    <span className="brand-lockup">
      <svg
        className="brand-symbol"
        width="44"
        height="44"
        viewBox="0 0 44 44"
        fill="none"
        aria-hidden="true"
      >
        <path d="M6 33 21 7l17 30-16-8-16 4Z" fill="currentColor" />
        <path d="m12 27 10-13 4 10-14 3Z" fill="var(--brand-cutout, var(--background))" />
        <path d="m22 29 16 8-9-15-7 7Z" fill="var(--accent)" />
      </svg>
      <span>
        <strong>{brand.shortName}</strong>
        <small>{brand.descriptor}</small>
      </span>
    </span>
  );
}

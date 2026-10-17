import { brand } from '@travel/design-tokens';
export function Brand() {
  return (
    <span className="brand-lockup">
      <img
        className="brand-symbol"
        src="/janka-official-logo.jpg"
        width="64"
        height="64"
        alt=""
        aria-hidden="true"
      />
      <span>
        <strong>{brand.shortName}</strong>
        <small>{brand.descriptor}</small>
      </span>
    </span>
  );
}

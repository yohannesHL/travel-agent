# Working in this repository

Use **Recon** for semantic source navigation, as requested by the project owner. The repository includes `.recon.toml` and a local TypeScript language-server dependency. Use `rg` for literal strings/configuration; use `recon symbols`, `definition`, `references` and `hover` to follow symbols. No CodeGraph initialization is required.

Run commands from the workspace root with pnpm. The root README describes service ports, environment files and verification. Keep customer application logic in Hono and editorial content management in Payload. Shared transport contracts belong in `packages/contracts`; keep UI translations consistent across `en` and `fr`.

The default provider/data modes are explicit demonstrations. Never turn demo bookings into live reservations, charge payments or connect a supplier silently. Follow the user's requested integration scope, implement provider idempotency and webhook verification, and verify ownership checks at the API boundary.

Use `pnpm check` after relevant code changes. Run the PostgreSQL test with `TEST_DATABASE_URL` only against a disposable migrated database. `pnpm test:e2e` exercises the web journey. CMS changes should include type generation, import-map generation where needed, and reviewed migrations. Expo uses SDK-compatible package versions; verify with `pnpm --filter @travel/mobile exec expo install --check`.

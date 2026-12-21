# TicketSafe

Student/nightlife ticketing: organisers sell through Studio, buyers can resell. Vite + React + TS on
GitHub Pages (ticket-safe.eu), backend on Supabase project `lgmnatfvdzzjzyxlenry` (Postgres + Edge Functions).

## Commands
- Node comes from Homebrew: `export PATH="/opt/homebrew/bin:$PATH"` first.
- Lint `npm run lint` · Tests `npm test` · One file `npx vitest run src/__tests__/<name>.test.ts` · Build `npm run build`
- Typecheck `npm run typecheck` (tsconfig.app.json + tsconfig.node.json; CI runs the same). Never a bare
  `npx tsc --noEmit`: the root `tsconfig.json` has `"files": []`, so it checks nothing. Main has 0 errors.
- `.claude/hooks/pre-push-gates.sh` runs lint, tests and the typecheck before any `git push` by Claude
  and blocks the push if one fails.

## Shipping
- A push to `main` deploys the site (workflow "Deploy to GitHub Pages": lint, tsc, test, build). Other sessions
  push to main too: `git fetch` and check `HEAD..origin/main` before pushing.
- Edge Functions: CI deploys only `ticket-access` and `export-event-sales`. Every other function, and every
  payment function, is deployed by hand, one at a time, by name. Never deploy all functions: some repo files are
  stubs whose real body only exists deployed (`mark-payout-batch-sent`, `request-seller-payout`).
- Deployed functions can be ahead of the repo. Before reasoning about or redeploying one, compare:
  `supabase functions download <fn>` then `git diff -w` (or `get_edge_function` through the Supabase MCP).
- `stripe-connect-webhook` and `stripe-connect-payout-cron` must be deployed with `--no-verify-jwt`
  (Stripe and pg_net send no JWT).
- Repo and remote migration histories differ; `supabase db push` needs `--dry-run` first and placeholder files
  for remote-only versions.

## Payments
- Stripe Connect, Express accounts, **destination charges** on the platform (`transfer_data.destination` +
  `application_fee_amount`, no `on_behalf_of`). Refunds reverse the transfer (`_shared/stripeRefund.ts`).
- Fee: the buyer pays 4 % + 0,80 € per ticket, clamped to [0,70 €; 3,50 €], 0 for free tickets; the organiser
  gets 100 % of the ticket price; Stripe's fee is TicketSafe's cost. Single source: SQL
  `get_studio_commission_cents`. Never move a fee onto the organiser.
- `events.payment_provider` picks the organiser checkout (default `stripe`; old events with paid Revolut orders
  stay `revolut`). Resale checkout is `stripe-connect-resale-checkout`. Listing boosts still use Revolut.
  Refunds pick the rail per order.

## Data model gotchas
- `event_tickets` = tickets people own; `tickets` = resale listings (`studio_ticket_id` → `event_tickets.id`).
- `event_tiers.max_per_order` is NOT NULL: send a number (fallback 10), never `null`.
- `src/integrations/supabase/types.ts` lags the database; regenerate it with the Supabase MCP
  (`generate_typescript_types`). Migrations in the repo are not proof a table exists: `user_consents`,
  `data_requests`, `access_audit_log` and the RPC `external_set_tier_active` were never applied.
- Data export and account deletion live on `/settings/privacy` (`privacy-request` function), not `/privacy`.

## Tests
- On Node 22+ the bare `localStorage` is Node's, not jsdom's; `src/__tests__/setup.ts` installs an in-memory
  one for every test. `indexedDB` is not available in tests.
- In a worktree with a symlinked `node_modules`, `qrValidator.test.ts` fails with "Denied ID …pdf.worker"
  (Vite `fs.allow`). That is the setup, not the code.

## Known risks
- `src/pages/Chat.tsx` (`/chat`) calls the Anthropic API from the browser with `VITE_ANTHROPIC_API_KEY`:
  never set that variable for a build, and flag it when touching routes or security.

## UI
- Studio (`src/pages/studio/`, wrapper `.theme-studio`) uses the site's night navy theme since 2026-11-24.
- For "make it look less generic" work, use the `de-ai-ify` skill in `.claude/skills/`.

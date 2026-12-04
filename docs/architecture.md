# Braincepto architecture and operation

## Request flow

Vite proxies `/api` to Express in development. The API serves the built web app
and provides same-origin REST routes in the container. Browser storage retains
only an active gameplay session reference. Authentication is opaque server
state, backed by expiring database records and an HTTP-only cookie. State
changes require the CSRF header issued by `GET /api/v1/auth/me`.

## Storage and transactions

Prisma schema defines users, sessions, expiring tokens, child profiles, game
attempts, preview entitlements, expiring quotes, purchase authorizations,
immutable credit entries, orders, refunds, disputes, support threads and audit
events. Stripe and mock orders share the same wallet and retain their currency
on the original quote. Payment fulfillment and credit ledger writes occur in
one transaction. Gameplay charges use a conditional balance update and a
unique ledger reference. Refund approval reserves credits and retries the
provider with an idempotency key before finalizing the refund record.
An ambiguous provider refund remains in processing for manual reconciliation.

## Gameplay

The server assigns the seed and difficulty. A preview entitlement grants one
40-second preview per identified player and game, and a persisted session can
be paused and resumed. Paid sessions have a fixed ten-minute wall-clock
deadline. The app saves the game snapshot and restores it on reload. The game
client currently calculates score, so public ranking integrity requires
server-side verification of game inputs before a public launch.

## API groups

The router definitions in `backend/src` list authentication and account routes,
games and sessions, pricing and payments, family, refunds, tickets, and admin.
All use the prefix `/api/v1`. Merchant identity comes from environment variables.
Development purchase budgets aggregate USD and EUR minor units under the same
limit. Production payment and new child-profile enrollment are disabled.

## Deployment and recovery

Build and run the supplied Dockerfile with MongoDB, email delivery, and HTTPS
`APP_ORIGIN` configured in container secrets. Run `npm run db:push` to create
indexes before routing traffic. Use a MongoDB replica set for transactions.
MongoDB write conflicts are retried, and guarded writes serialize concurrent
checkout, fulfillment, refund, and game session changes. Set `TRUST_PROXY=1` only
behind one trusted reverse proxy that replaces forwarded headers. Configure
TLS on that proxy and route traffic to the container internally. Monitor the
readiness endpoint, transaction errors, pending orders and refunds. Capture
structured stdout in the hosting log service.

Use scheduled MongoDB backups with restore testing. Before migrating,
verify backups and available capacity. During recovery, restore into a
separate database, check ledger totals against payment and refund records,
then reconnect traffic after validation. Keep evidence of any corrections
in an administrator audit trail.

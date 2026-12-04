# Braincepto development plan

## Implemented

- npm workspaces, React and Vite application, Express API, Prisma schema,
  MongoDB index setup, Docker and Docker Compose, and GitHub Actions.
- Original dark arcade design and SVG/Canvas artwork, searchable catalogue,
  25 interactive boards with difficulty controls, daily challenge, and responsive
  public, policy, account, payment, administrator, and system routes.
- Argon2id accounts, expiring database-backed authentication sessions, email
  tokens, reset flow, session management, and administrator sign-in.
- Database-backed previews, state snapshots, 25-credit paid attempts, wallet
  accounting, favorites, game history, personal bests, and opt-in rankings.
- USD and EUR slider, expiring server quotes, password-confirmed purchase
  authorization, test spending limits, atomic mock fulfillment, Stripe hosted
  test integration, original-currency receipts, manual refund review, and
  ingestion of Stripe test dispute events.
- Child-profile session mode, password-gated parent mode and gameplay approval,
  ticket threads and administration, basic audit events, development policy
  templates, OpenAPI reference, and local startup documentation.

## Verified on MongoDB

- Updated workspace layout to `frontend/` and `backend/`. Both applications
  passed linting, TypeScript checks, and the production build.
- Applied Prisma collections and indexes on a local MongoDB 8.2 replica set.
- Passed 36 unit and API tests, including concurrent preview creation, wallet
  charge deduplication, original-currency refunds, and mock checkout in both
  currencies against MongoDB.
- Passed 60 desktop and mobile browser tests, including both database-backed
  purchase journeys. Payment coverage uses the mock provider.
- Verified local registration, delivery to Mailpit, email confirmation, login,
  and the 25-game catalogue on the running MongoDB preview.
- Added a Render Docker Blueprint configured for MongoDB Atlas and HTTPS
  account email. The cloud deployment still needs an authorized Render account,
  an Atlas URI, and transactional email secrets.

## Historical PostgreSQL verification

- Initial PostgreSQL migration applied to an isolated local cluster.
- All 34 Vitest cases passed, including five database journeys covering
  authentication, dual-currency issuance, deduplication, paid game concurrency,
  child access restrictions, administrator sign-in, and original-currency mock refunds.
- All 58 desktop and mobile Playwright checks passed against the compiled
  frontend, including initialization for each of the 25 games, calculator
  switching, One Move completion, keyboard navigation, and viewport overflow.
- ESLint, TypeScript and production builds passed.
- Both desktop and mobile full-stack browser journeys passed against the built
  Express app and isolated PostgreSQL. Each registered and verified a test
  account, completed both currency checkouts, verified receipts and the combined
  wallet, restored a paused preview, and confirmed a 25-credit deduction.
  These journeys use the mock provider and a database-seeded verification token,
  so they do not verify Stripe or SMTP delivery.

## Remaining acceptance work

1. **Gameplay integrity and as-specified details.** Add server-verified input
   replay and score validation before public rankings. Verify full completion,
   difficulty variants, accessibility, sound, and pause/resume for every game.
   Improve variant generation for Water Works, One Move, Route Recall,
   Weight Guess, Next Move, and Hidden Order, add flowing water animation,
   and verify inactivity handling and saved attempt restoration under disconnects.
   Complete a restart, technical-failure recovery, and verified credit restoration
   flow and expand achievements beyond personal bests. Split gameplay modules
   further into the per-game package structure in the brief.
2. **Finance and risk.** Verify real Stripe sandbox webhooks, refunds, and
   disputes using separate credentials. Add credit lots and consumption tracking,
   external refund and chargeback reconciliation, cross-currency exchange-aware
   risk budgets, provider tax integration, alternative gateway adapter, automated
   receipt notices, and broader payment failure and replay tests.
3. **Administration.** Add separate staff roles and enrolled per-user MFA, scoped
   permissions, pagination and search, charts and date filters, wallet correction
   workflow, change controls for catalogue/pricing/content/legal, evidence and
   notes on disputes, manual risk review, and ticket assignment and priority.
   The present console provides record views, suspension, ticket replies and
   refund decisions. Several configuration screens currently display read-only data.
4. **Family and privacy.** Add configurable jurisdictional enrollment and consent,
   child-specific game collections, time and spending limits, consent history
   and account-deletion handling. Family enrollment is disabled in production.
5. **Release readiness.** Configure actual SMTP and verify delivery across
   registration, recovery and transaction events. Review merchant details, taxes,
   policy language, retention, card-network and acquiring-bank requirements.
   Run accessibility and security audits, service monitoring and recovery drills.
   Create an operations reconciliation procedure and complete the compliance work
   in the production launch checklist.

## Credentials and configuration decisions

Local services use the Docker Compose setup in the README. No external service
credentials were provided. The test checkout uses zero tax and a single shared
nominal USD/EUR spending budget. Prepare email, MongoDB Atlas and Stripe test
credentials and the administrator enrollment secret in a private environment
file. Use verified organization details and approved policies before serving
customers. Production currently accepts only the disabled payment provider.

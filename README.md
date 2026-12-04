# Braincepto

Braincepto is an original browser arcade with short challenges in memory, logic,
numbers, perception, and precision. The workspace contains a React and Vite
frontend, an Express JSON API, and a MongoDB database accessed through Prisma.

- [frontend](frontend) contains the React, TypeScript, and Vite application.
- [backend](backend) contains the Node.js, TypeScript, and Express API and
  the Prisma schema.
- [packages/shared](packages/shared) contains the game catalogue and pricing rules
  used by both applications.

Open the root `percepto` folder in VS Code to see both workspaces together.
After the database and email setup below, run just the UI with
`npm run dev -w @percepto/web` or just the API with
`npm run dev -w @percepto/api`.

## Start locally

To connect your own MongoDB, set `PERCEPTO_MANAGED_MONGO=0` and save
`MONGO_URI`, `MONGO_URL`, or `DATABASE_URL` in `backend/.env`. A URL
without a database name uses `percepto`. An explicitly exported connection
variable takes priority over both files. Run
`npm run db:check` to verify the connection, `npm run db:push` to provision
the schema, and restart `npm run dev` after changing the URL.

Run `npm run dev` from the project root. With `PERCEPTO_MANAGED_MONGO=1`
in the root `.env`, it uses the local `DATABASE_URL` from that file, starts a
MongoDB replica set, and applies the schema. The frontend starts when the API
can reach MongoDB. Restarting the command reopens the existing data.
The first start may download MongoDB. `npm run db:local` starts just the managed
database for an already-running frontend and API. For a fresh managed setup,
copy `.env.example` to `.env`, set `PERCEPTO_MANAGED_MONGO=1`, run `npm install`
and `npm run db:generate`, then run `npm run dev`. Email testing still needs an
SMTP inbox if you are testing registration or password reset.

### Docker or an external local replica set

Requirements are Node.js 24, npm, and Docker Compose, or a MongoDB replica set and
an SMTP inbox configured independently.

```powershell
Copy-Item .env.example .env
npm install
docker compose up -d --wait mongo mail
npm run db:generate
npm run db:push
npm run dev
```

The web app is at http://127.0.0.1:5173. Use http://localhost:8025 to retrieve
registration and reset emails when running Mailpit. Change `APP_ORIGIN` only if
you use a different browser address, and keep the browser address the same
throughout a test. API probes are `/api/health` and `/api/ready` on port 3000.

1. Register an adult account and sign in. For credit-purchase testing, request email
   verification from the dashboard and open the link in Mailpit.
2. In **Dashboard → Purchase controls**, enable purchases and set test budgets.
   If sign-in was over ten minutes ago, confirm your password in **Security**.
3. Choose USD or EUR on **Credits**, get a quote, confirm your password and the
   purchase terms, and approve a mock payment on the development checkout page.
4. Open **Wallet** or **Transactions** to see the shared balance and receipt.
   Start an eligible 40-second preview and confirm a 25 Gaming Credit deduction
   after the preview to continue the same attempt.

The slider defaults to 25 units and supports 5–500 in increments of 5.
Each USD or EUR unit adds 100 Gaming Credits. All amounts are stored in minor
units. These test purchases carry zero test tax. Tax jurisdiction, calculation,
and approved merchant limits still need production configuration.

## Administrator

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the untracked `.env`, then run
`npm run db:seed`. Sign in at `/admin/login` with your password and
`ADMIN_USERNAME` (defaults to `admin`) or `ADMIN_EMAIL`. The seed marks
the admin email as verified.

To seed a test customer in a development database, also set
`TEST_ACCOUNT_EMAIL` and `TEST_ACCOUNT_PASSWORD` before running the seed.

## Deployment

See [Deploy Braincepto on Render](docs/deploy-render.md) for the Docker service,
MongoDB Atlas setup, and email configuration.

## Stripe sandbox

Set `PAYMENT_PROVIDER=stripe` and configure a Stripe test secret plus the
webhook signing secret. Forward Stripe test events to
`http://127.0.0.1:3000/api/v1/payments/webhooks/stripe`. The handler verifies the
signature on the original request body and looks up the Checkout Session before
wallet fulfillment. Checkout runs on Stripe's hosted page. Use Stripe's test
payment guide for test card values. [Stripe Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment)

## Games

- **Water Works** (Logic). Turn pipes to carry water from source to drain.
- **Second Sense** (Precision). Estimate a duration without watching a clock.
- **Memory Vault** (Memory). Flip tiles and find the matching symbols.
- **Eye Measure** (Perception). Place a marker at the center of a polygon.
- **Number Nest** (Numbers). Put a shuffled grid of numbers in order.
- **Perfect Pour** (Precision). Fill a vessel to the requested level.
- **Crowd Count** (Perception). Estimate how many objects you saw.
- **Hidden Change** (Memory). Spot the object that changed.
- **Safe Passage** (Logic). Navigate a grid of moving obstacles.
- **Size Wise** (Perception). Arrange shapes from smallest to largest.
- **Reverse Recall** (Memory). Repeat a sequence in reverse order.
- **Equal Cut** (Precision). Divide a shape into two equal areas.
- **Quick Count** (Perception). Count only the symbols that match.
- **Missing Piece** (Logic). Find the tile that completes the pattern.
- **Number Hunt** (Numbers). Pick out a target number among lookalikes.
- **One Move** (Logic). Fix the arrangement by moving a single piece.
- **Route Recall** (Memory). Watch a route and trace it from memory.
- **Almost Twins** (Perception). Find the only completely identical pair.
- **Next Move** (Logic). Predict where an object goes next.
- **Perfect Fit** (Precision). Align and resize a shape to fit its outline.
- **Weight Guess** (Logic). Use balance scales to compare hidden weights.
- **Flash Find** (Memory). Recall all the places where marks appeared.
- **Color Sense** (Perception). Pick the one tile with a different shade.
- **Piece Exchange** (Logic). Restore a scrambled geometric illustration.
- **Hidden Order** (Numbers). Work out what comes next in a sequence.

## Checks

```powershell
npm run lint
npm run typecheck
npm run test
npx playwright install chromium
npm run test:e2e
npm run build
```

The arcade browser suite uses isolated preview API responses. Set
`PERCEPTO_TEST_DATABASE_URL` to a dedicated `percepto_test` MongoDB database,
and apply the migrations there, to enable both the database integration suite
and the desktop and mobile full-stack checkout journeys.

See [OpenAPI](docs/openapi.yml) for the implemented API routes.
See [development status](DEVELOPMENT_PLAN.md) for the verification and open work.
See [architecture and operations](docs/architecture.md) for invariants and
deployment, and [launch checklist](PRODUCTION_LAUNCH_CHECKLIST.md) for approvals.

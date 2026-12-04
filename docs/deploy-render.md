# Deploy Braincepto on Render

Braincepto uses a Render Docker web service and a MongoDB Atlas replica set.
The Docker image serves the compiled React site and Express API from the same
HTTPS origin.

1. Create an Atlas cluster and database user with read/write access to the
   Braincepto database. Put the database name in the connection URI path.
   Allow the Render service's outbound addresses in Atlas network access.
   [Render's Atlas setup guide](https://render.com/docs/connect-to-mongodb-atlas)
2. Push the root Braincepto workspace to a repository accessible to Render and
   create a Blueprint from the root [render.yaml](../render.yaml). It builds
   [the Dockerfile](../Dockerfile) and checks `/api/ready`.
   [Render Blueprints](https://render.com/docs/infrastructure-as-code)
3. Supply `DATABASE_URL`, `RESEND_API_KEY`, and `MAIL_FROM` in Render's
   environment settings. Set `DATABASE_URL` to your Atlas connection URI and
   use an email address on a verified Resend sender domain.
   [Render environment settings](https://render.com/docs/configure-environment-variables)
   [Resend domain setup](https://resend.com/docs/dashboard/domains/introduction)
4. Open the Render URL after the service becomes healthy. Check the homepage,
   `/api/ready`, a guest game, and registration without email confirmation.
   Check email delivery separately by requesting a password reset for an inbox
   you control.
   The Blueprint keeps payments disabled.

The service default for the application origin is `RENDER_EXTERNAL_URL`.
When using a custom domain, set `APP_ORIGIN` to its exact HTTPS origin without
a trailing slash and use that address for sign-in and email links.

For local Atlas development, save the Atlas URI in the untracked
`backend/.env` as `MONGO_URI` and set `PERCEPTO_MANAGED_MONGO=0` in the root
`.env`. Add your development machine's public IP address to the Atlas
project's IP access list and run `npm run db:check` before starting the site.
[Atlas connection troubleshooting](https://www.mongodb.com/docs/atlas/troubleshoot-connection/)

On startup the Blueprint runs `npm run db:push` to provision MongoDB indexes
and then starts Express. It does not opt into destructive schema changes.
If you choose a paid service, you can move this command to the pre-deploy
step and use the image's default start command. Use a separate database for
development and tests.

The Blueprint uses Render Free for previews. For a public launch that needs to
serve games immediately after idle periods, choose a paid web service. Render
Free spins down when idle. Keep `/api/ready` configured so Render checks the
Atlas connection before routing traffic to a new instance.
[Render Free limitations](https://render.com/docs/free) · [Render health checks](https://render.com/docs/health-checks)

Changing the database engine creates a fresh MongoDB database. Existing
PostgreSQL data, if any, needs a separate export and import plan.

## Before enabling card payments

Set `MERCHANT_NAME`, `MERCHANT_ADDRESS`, `MERCHANT_COUNTRY`, and at least one of
`SUPPORT_EMAIL` or `SUPPORT_PHONE` to the verified operator details. Set
`MERCHANT_COUNTRY` to the merchant outlet country confirmed by your acquirer.
Configured details appear on Contact and next to the quoted checkout total.
Set `MERCHANT_REGISTRATION` if appropriate for the business.

Confirm the published policies with the operator and payment provider for the
countries served, including refund eligibility and timelines, privacy contacts,
and applicable taxes or consumer rights. Review the checkout acknowledgment and
test fulfillment and refunds before launch. The current production checkout is
disabled. Display acceptance marks only for the card brands actually accepted.

[Visa merchant website requirements](https://corporate.visa.com/content/dam/VCOM/download/about-visa/visa-rules-public.pdf#page=439) · [Visa refund disclosure guidance](https://bd.visa.com/content/dam/VCOM/global/support-legal/documents/merchants-dispute-management-guidelines.pdf#page=18) · [Mastercard e-commerce requirements](https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/transaction-processing-rules.pdf#page=179)

# Security

Report weaknesses privately to the configured merchant support channel. Avoid
sending credentials, payment details, or personal information in a report.

Braincepto uses Argon2id, opaque HTTP-only sessions, CSRF checks, rate limits,
ownership controls, and a hosted test checkout.
Build and deployment status are tracked in DEVELOPMENT_PLAN.md. Production
configuration keeps payment processing disabled. Rotate secrets if they are
exposed and use only sandbox credentials for tests.

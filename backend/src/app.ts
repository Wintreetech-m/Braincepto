import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import limiter from "express-rate-limit";
import pinoHttp from "pino-http";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { merchantDefaults } from "@percepto/shared";
import { ApiError, checkCsrf, db, origin, prod } from "./core";
import { auth } from "./auth";
import { gameRoutes } from "./game-routes";
import { pay, stripeEvent } from "./payment";
import { customer } from "./customer";
import { adminRoutes } from "./admin-routes";
import { mailConfigured } from "./mail";
export function createApp() {
  if (
    prod &&
    (!process.env.DATABASE_URL ||
      !origin.startsWith("https://") ||
      !mailConfigured ||
      !process.env.MAIL_FROM)
  )
    throw new Error(
      "Production requires DATABASE_URL, HTTPS APP_ORIGIN, MAIL_FROM, and RESEND_API_KEY or SMTP_URL.",
    );
  const app = express();
  if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(
    pinoHttp({
      autoLogging: process.env.NODE_ENV !== "test",
      redact: ["res.headers['set-cookie']"],
      serializers: {
        req(req) {
          return {
            id: req.id,
            method: req.method,
            url: String(req.url).split("?")[0],
          };
        },
      },
    }),
  );
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: { "style-src": ["'self'", "'unsafe-inline'"] },
      },
      strictTransportSecurity: prod ? undefined : false,
    }),
  );
  app.get("/api/health", (_req, res) => res.json({ ok: true }));
  app.get("/api/ready", async (_req, res) => {
    await db.$runCommandRaw({ ping: 1 });
    res.json({ ready: true });
  });
  app.post(
    "/api/v1/payments/webhooks/stripe",
    express.raw({ type: "application/json", limit: "256kb" }),
    async (req, res) => {
      await stripeEvent(req.body, req.get("stripe-signature") ?? "");
      res.json({ ok: true });
    },
  );
  app.use(
    "/api/v1",
    limiter({
      windowMs: 60000,
      limit: 180,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { error: "Too many requests." },
    }),
  );
  app.use(
    "/api/v1",
    express.json({ limit: "32kb" }),
    cookieParser(),
    checkCsrf,
  );
  app.use("/api/v1", (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  app.get("/api/v1/merchant", (_req, res) =>
    res.json({
      name: process.env.MERCHANT_NAME?.trim() || merchantDefaults.name,
      address:
        process.env.MERCHANT_ADDRESS?.trim() ||
        merchantDefaults.address,
      country: process.env.MERCHANT_COUNTRY?.trim() || merchantDefaults.country,
      registration:
        process.env.MERCHANT_REGISTRATION?.trim() || merchantDefaults.registration,
      email: process.env.SUPPORT_EMAIL?.trim() || merchantDefaults.email,
      phone: process.env.SUPPORT_PHONE?.trim() || merchantDefaults.phone,
    }),
  );
  app.use("/api/v1/auth", auth);
  app.use("/api/v1/admin", adminRoutes);
  app.use("/api/v1", gameRoutes, pay, customer);
  app.use("/api", (_req, res) =>
    res.status(404).json({ error: "API route not found." }),
  );
  const staticDir = resolve(
    dirname(fileURLToPath(import.meta.url)),
    "../../frontend/dist",
  );
  if (existsSync(staticDir)) {
    app.use(express.static(staticDir));
    app.get("/{*splat}", (_req, res) =>
      res.sendFile(resolve(staticDir, "index.html")),
    );
  }
  const handler: ErrorRequestHandler = (error, req, res, _next) => {
    if (
      req.path === "/api/ready" ||
      error instanceof Prisma.PrismaClientInitializationError ||
      (error instanceof Prisma.PrismaClientKnownRequestError &&
        ["P1001", "P1002", "P1017"].includes(error.code))
    ) {
      req.log.error({ err: error }, "Database unavailable");
      res.status(503).json({
        error:
          "The game server is temporarily unavailable. Please try again shortly.",
      });
      return;
    }
    if (error instanceof ZodError) {
      res
        .status(400)
        .json({ error: error.issues[0]?.message ?? "Invalid request." });
      return;
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      res.status(409).json({ error: "This record already exists." });
      return;
    }
    if (
      error instanceof ApiError ||
      (typeof error.status === "number" &&
        error.status >= 400 &&
        error.status < 500)
    ) {
      res.status(error.status).json({ error: error.message });
      return;
    }
    req.log.error({ err: error }, "Request failed");
    res.status(500).json({ error: "Braincepto could not complete the request." });
  };
  app.use(handler);
  return app;
}
export { origin };

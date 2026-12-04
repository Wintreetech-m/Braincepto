import { Router } from "express";
import { hash, verify, Algorithm } from "@node-rs/argon2";
import limiter from "express-rate-limit";
import { z } from "zod";
import {
  cookie,
  csrf,
  db,
  fail,
  hashToken,
  loginCookie,
  opaque,
  origin,
  policyVersion,
  safeUser,
  signedIn,
  viewer,
} from "./core";
import { mailConfigured, sendAccountMail } from "./mail";
export const auth = Router();
const email = z
  .email()
  .max(254)
  .transform((s) => s.toLowerCase());
const pass = z.string().min(12).max(128);
const limit = limiter({
  windowMs: 15 * 60000,
  limit: 25,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many requests. Please try again later." },
});
const options = {
  algorithm: Algorithm.Argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};
async function sendToken(
  user: { id: string; email: string },
  purpose: "verify-email" | "reset-password",
) {
  if (!mailConfigured) fail(503, "Email delivery is not configured.");
  const token = opaque();
  await db.token.create({
    data: {
      id: hashToken(token),
      userId: user.id,
      purpose,
      expiresAt: new Date(
        Date.now() + (purpose === "verify-email" ? 86400000 : 3600000),
      ),
    },
  });
  const link = new URL("/" + purpose, origin);
  link.searchParams.set("token", token);
  await sendAccountMail(
    user.email,
    purpose === "verify-email"
      ? "Verify your Braincepto email"
      : "Reset your Braincepto password",
    link.toString(),
  );
}
auth.get("/me", async (req, res) => {
  const a = await viewer(req);
  res.json({
    user: a && !a.childId ? safeUser(a.user) : null,
    child: a?.childId ? { id: a.childId } : null,
    csrf: csrf(req, res),
  });
});
auth.post("/register", limit, async (req, res) => {
  const data = z
    .object({
      email,
      name: z.string().trim().min(2).max(40).default("Player"),
      password: pass,
      adult: z.boolean().default(false),
      minimumAge: z.boolean().optional(),
      accepted: z.literal(true),
    })
    .refine(
      (data) => data.minimumAge ?? data.adult,
      "You must be at least 15 to register.",
    )
    .parse(req.body);
  const password = await hash(data.password, options);
  await db.user.create({
    data: {
      email: data.email,
      name: data.name,
      password,
      adult: data.adult,
      policyVersion,
    },
  });
  res.status(201).json({
    message: "Your account is ready. Log in to start playing.",
  });
});
auth.post("/login", limit, async (req, res) => {
  const {
    email: address,
    username,
    password,
    remember,
  } = z
    .object({
      email: email.optional(),
      username: z.string().trim().toLowerCase().min(1).max(40).optional(),
      password: z.string().max(128),
      remember: z.boolean().default(false),
    })
    .refine((data) => Boolean(data.email) !== Boolean(data.username), {
      message: "Enter an email address or username.",
    })
    .parse(req.body);
  const adminUsername =
    process.env.ADMIN_USERNAME?.trim().toLowerCase() || "admin";
  const loginEmail =
    address ||
    (username === adminUsername
      ? process.env.ADMIN_EMAIL?.trim().toLowerCase()
      : undefined);
  if (!loginEmail) throw ErrorInvalidLogin();
  const u = await db.user.findUnique({ where: { email: loginEmail } });
  if (
    !u ||
    (username && u.role !== "ADMIN") ||
    !(await verify(u.password, password)) ||
    u.suspended
  )
    throw ErrorInvalidLogin();
  const token = opaque(),
    maxAge = (remember ? 30 : 1) * 86400000;
  await db.loginSession.create({
    data: {
      id: hashToken(token),
      userId: u.id,
      expiresAt: new Date(Date.now() + maxAge),
      reauthAt: new Date(),
    },
  });
  res
    .cookie(loginCookie, token, { ...cookie, ...(remember ? { maxAge } : {}) })
    .json({ user: safeUser(u) });
});
function ErrorInvalidLogin() {
  return Object.assign(new Error("Check your username or email and password."), {
    status: 401,
  });
}
auth.post("/leave-child", limit, async (req, res) => {
  const a = await viewer(req);
  if (
    !a?.childId ||
    !(await verify(
      a.user.password,
      z.string().max(128).parse(req.body.password),
    ))
  )
    fail(401, "Check the parent password.");
  if (!a) return;
  await db.loginSession.update({
    where: { id: a.id },
    data: { childId: null, reauthAt: new Date() },
  });
  res.json({ ok: true });
});
auth.post("/logout", async (req, res) => {
  const a = await viewer(req);
  if (a) await db.loginSession.deleteMany({ where: { id: a.id } });
  res.clearCookie(loginCookie, cookie).json({ ok: true });
});
auth.post("/resend-verification", limit, async (req, res) => {
  const a = await signedIn(req);
  if (!a.user.verified) await sendToken(a.user, "verify-email");
  res.json({ message: "If verification was needed, a link was sent." });
});
auth.post("/forgot-password", limit, async (req, res) => {
  const address = email.parse(req.body.email);
  const u = await db.user.findUnique({ where: { email: address } });
  if (u)
    await sendToken(u, "reset-password").catch((error) =>
      req.log.warn({ error }, "Password reset delivery failed"),
    );
  res.json({
    message: "If the account exists, we sent a password reset link.",
  });
});
for (const purpose of ["verify-email", "reset-password"] as const) {
  auth.post("/" + purpose, limit, async (req, res) => {
    const token = hashToken(z.string().length(43).parse(req.body.token));
    const password =
      purpose === "reset-password"
        ? await hash(pass.parse(req.body.password), options)
        : null;
    await db.$transaction(async (t) => {
      const row = await t.token.findUnique({ where: { id: token } });
      if (!row || row.purpose !== purpose || row.expiresAt <= new Date())
        throw Object.assign(
          new Error("This link has expired or already been used."),
          { status: 400 },
        );
      if ((await t.token.deleteMany({ where: { id: token } })).count !== 1)
        fail(409, "This link has already been used.");
      await t.user.update({
        where: { id: row.userId },
        data: password ? { password } : { verified: true },
      });
      if (password)
        await t.loginSession.deleteMany({ where: { userId: row.userId } });
      if (password)
        await t.token.deleteMany({ where: { userId: row.userId, purpose } });
    });
    res.json({
      message:
        purpose === "verify-email"
          ? "Your email is verified."
          : "Your password was updated. Log in to continue.",
    });
  });
}
auth.post("/reauthenticate", limit, async (req, res) => {
  const a = await signedIn(req),
    password = z.string().max(128).parse(req.body.password);
  if (!(await verify(a.user.password, password)))
    fail(401, "Check your password.");
  await db.loginSession.update({
    where: { id: a.id },
    data: { reauthAt: new Date() },
  });
  res.json({ ok: true });
});
auth.post("/change-password", limit, async (req, res) => {
  const a = await signedIn(req);
  const { current, password } = z
    .object({ current: z.string().max(128), password: pass })
    .parse(req.body);
  if (!(await verify(a.user.password, current)))
    fail(401, "Check your current password.");
  const next = await hash(password, options);
  await db.$transaction([
    db.user.update({ where: { id: a.userId }, data: { password: next } }),
    db.loginSession.deleteMany({
      where: { userId: a.userId, id: { not: a.id } },
    }),
  ]);
  res.json({ message: "Password updated. Other sessions were signed out." });
});

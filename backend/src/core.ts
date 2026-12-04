import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import type { Request, Response } from "express";
import { z } from "zod";
export const db = new PrismaClient();
export const prod = process.env.NODE_ENV === "production";
export const origin =
  process.env.APP_ORIGIN ??
  (prod ? (process.env.RENDER_EXTERNAL_URL ?? "") : "http://127.0.0.1:5173");
export { policyVersion } from "@percepto/shared";
export const cookie = {
  httpOnly: true,
  secure: prod,
  sameSite: "lax" as const,
  path: "/",
};
export const opaque = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export const csrfCookie = "percepto_csrf";
export const loginCookie = "percepto_auth";
export const guestCookie = "percepto_guest";
export const uuid = z.uuid();
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const fail = (status: number, message: string): never => {
  throw new ApiError(status, message);
};
export function ensure<T>(
  value: T | null | undefined,
  status = 404,
  message = "This record could not be found.",
): T {
  if (value === null || value === undefined)
    throw new ApiError(status, message);
  return value;
}
export function csrf(req: Request, res: Response) {
  const existing = req.cookies[csrfCookie];
  if (typeof existing === "string" && /^[\w-]{43}$/.test(existing))
    return existing;
  const token = opaque();
  res.cookie(csrfCookie, token, cookie);
  return token;
}
export function checkCsrf(req: Request, res: Response, next: () => void) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    next();
    return;
  }
  const header = req.get("X-CSRF-Token") ?? "",
    stored = req.cookies[csrfCookie];
  if (
    (req.get("Origin") && req.get("Origin") !== origin) ||
    typeof stored !== "string" ||
    !/^[\w-]{43}$/.test(header) ||
    !/^[\w-]{43}$/.test(stored) ||
    !timingSafeEqual(Buffer.from(header), Buffer.from(stored))
  ) {
    res.status(403).json({ error: "Refresh the page to continue." });
    return;
  }
  next();
}
export async function viewer(req: Request) {
  const token = req.cookies[loginCookie];
  if (typeof token !== "string") return null;
  const login = await db.loginSession.findUnique({
    where: { id: hashToken(token) },
    include: { user: true },
  });
  if (!login || login.expiresAt <= new Date() || login.user.suspended)
    return null;
  return login;
}
export const signedIn = async (req: Request) => {
  const account = ensure(await viewer(req), 401, "Log in to continue.");
  if (account.childId)
    fail(403, "Switch to the parent account to use this feature.");
  return account;
};
export async function admin(req: Request) {
  const a = await signedIn(req);
  if (a.user.role !== "ADMIN" || !a.user.verified)
    fail(403, "Administrator access is required.");
  return a;
}
export function safeUser(u: {
  id: string;
  name: string;
  email: string;
  credits: number;
  verified: boolean;
  role: string;
  leaderboard: boolean;
}) {
  const { id, name, email, credits, verified, role, leaderboard } = u;
  return { id, name, email, credits, verified, role, leaderboard };
}
export function guest(req: Request, res: Response) {
  const token = req.cookies[guestCookie];
  if (typeof token === "string" && /^[\w-]{43}$/.test(token))
    return hashToken(token);
  const next = opaque();
  res.cookie(guestCookie, next, { ...cookie, maxAge: 30 * 86400000 });
  return hashToken(next);
}
export function cleanPath(req: Request, key = "id") {
  return uuid.parse(req.params[key]);
}
export const stamp = () => new Date();

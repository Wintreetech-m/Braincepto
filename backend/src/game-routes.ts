import { randomInt } from "node:crypto";
import { Router, type Request, type Response } from "express";
import { Prisma, type GameSession } from "@prisma/client";
import { z } from "zod";
import { verify } from "@node-rs/argon2";
import {
  creditsPerGame,
  dailyGame,
  games,
  featured,
  paidMs,
  previewMs,
} from "@percepto/shared";
import { cleanPath, db, ensure, fail, guest, signedIn, viewer } from "./core";
import { guardedTransaction } from "./transactions";
export const gameRoutes = Router();
const known = (slug: unknown) =>
  ensure(
    games.find((g) => g.slug === slug),
    404,
    "Game not found.",
  );
const startData = z.object({
  difficulty: z.number().int().min(0).max(2),
  childId: z.uuid().optional(),
  newAttempt: z.boolean().optional(),
});
const progress = z.object({
  state: z.json().optional(),
  score: z.number().int().min(0).max(1400).optional(),
  parentPassword: z.string().max(128).optional(),
});
const elapsed = (row: GameSession, now: Date) =>
  row.startedAt ? Math.max(0, now.getTime() - row.startedAt.getTime()) : 0;
const shape = (row: GameSession) => {
  const now = new Date(),
    remaining = row.paidUntil
      ? Math.max(0, row.paidUntil.getTime() - now.getTime())
      : Math.max(
          0,
          previewMs -
            row.previewUsed -
            (row.status === "PREVIEW_ACTIVE" ? elapsed(row, now) : 0),
        );
  const status =
    remaining === 0
      ? row.status.startsWith("PREVIEW")
        ? "PREVIEW_EXPIRED"
        : row.status.startsWith("PAID")
          ? "EXPIRED"
          : row.status
      : row.status;
  return {
    id: row.id,
    seed: row.seed,
    difficulty: row.difficulty,
    status,
    remaining: ["PAYMENT_REQUIRED", "PREVIEW_EXPIRED", "EXPIRED"].includes(
      status,
    )
      ? 0
      : remaining,
    state: row.state,
    score: row.score,
  };
};
async function owners(req: Request, res: Response) {
  const a = await viewer(req),
    g = "guest:" + guest(req, res);
  return {
    a,
    g,
    owner: a?.childId ? "child:" + a.childId : a ? "user:" + a.userId : g,
  };
}
gameRoutes.get("/games", (_req, res) => res.json(games));
gameRoutes.get("/games/featured", (_req, res) => res.json(featured));
gameRoutes.get("/games/popularity", async (_req, res) => {
  const groups = await db.gameSession.groupBy({
    by: ["game"],
    _count: true,
    where: { status: "COMPLETED" },
  });
  res.json(Object.fromEntries(groups.map((g) => [g.game, g._count])));
});
gameRoutes.get("/games/:slug", (req, res) => res.json(known(req.params.slug)));
gameRoutes.get("/daily-challenge", (_req, res) => res.json(dailyGame()));
gameRoutes.get(["/leaderboards", "/leaderboards/:game"], async (req, res) => {
  const game = req.params.game ? known(req.params.game) : dailyGame();
  const rows = await db.gameSession.groupBy({
    by: ["userId"],
    where: {
      game: game.slug,
      score: { not: null },
      paidUntil: { not: null },
      childId: null,
      user: { leaderboard: true, suspended: false },
    },
    _max: { score: true },
    orderBy: { _max: { score: "desc" } },
    take: 20,
  });
  const users = await db.user.findMany({
    where: { id: { in: rows.flatMap((r) => (r.userId ? [r.userId] : [])) } },
    select: { id: true, name: true },
  });
  res.json(
    rows
      .map((r) => ({
        name: users.find((u) => u.id === r.userId)?.name,
        score: r._max.score,
      }))
      .filter((r) => r.name),
  );
});
gameRoutes.post("/games/:id/preview", async (req, res) => {
  const game = known(req.params.id),
    { difficulty, newAttempt } = startData.parse(req.body),
    { a, g, owner } = await owners(req, res);
  const childId = a?.childId ?? undefined;
  if (childId)
    ensure(
      await db.child.findFirst({
        where: { id: childId, userId: a?.userId ?? "" },
      }),
      403,
      "This child profile is unavailable.",
    );
  const identity = childId ? "child:" + childId : owner;
  const row = await guardedTransaction(
    "preview:" + identity + ":" + game.slug,
    async (t) => {
      const active = await t.gameSession.findFirst({
        where: {
          owner: identity,
          game: game.slug,
          status: {
            in: [
              "PREVIEW_ACTIVE",
              "PREVIEW_PAUSED",
              "PREVIEW_EXPIRED",
              "PAYMENT_REQUIRED",
              "PAID_ACTIVE",
              "PAID_PAUSED",
            ],
          },
        },
        orderBy: { createdAt: "desc" },
      });
      if (active && !newAttempt) return active;
      if (
        active &&
        active.paidUntil &&
        active.paidUntil > new Date() &&
        active.status.startsWith("PAID")
      )
        return active;
      const used = await t.preview.findFirst({
        where: {
          game: game.slug,
          owner: { in: childId ? [identity] : [identity, g] },
        },
      });
      const next = await t.gameSession.create({
        data: {
          owner: identity,
          game: game.slug,
          difficulty,
          childId: childId ?? null,
          userId: a?.userId ?? null,
          score: null,
          paidUntil: null,
          seed: randomInt(1, 2147483647),
          status: used ? "PAYMENT_REQUIRED" : "PREVIEW_ACTIVE",
          startedAt: used ? null : new Date(),
        },
      });
      if (!used)
        await t.preview.create({
          data: { owner: identity, game: game.slug, gameSessionId: next.id },
        });
      return next;
    },
  );
  res.json(shape(row));
});
gameRoutes.get("/sessions/:id", async (req, res) => {
  const { a, g, owner } = await owners(req, res);
  const row = ensure(
    await db.gameSession.findUnique({ where: { id: cleanPath(req) } }),
  );
  if (
    row.owner !== owner &&
    (a?.childId || (row.owner !== g && row.userId !== a?.userId))
  )
    fail(404, "Game session not found.");
  res.json(shape(row));
});
for (const action of [
  "progress",
  "pause",
  "resume",
  "continue",
  "complete",
  "exit",
] as const) {
  gameRoutes.post("/sessions/:id/" + action, async (req, res) => {
    const { a, g, owner } = await owners(req, res),
      id = cleanPath(req),
      payload = progress.parse(req.body);
    if (
      action === "continue" &&
      a?.childId &&
      (!payload.parentPassword ||
        !(await verify(a.user.password, payload.parentPassword)))
    )
      fail(401, "Enter the parent password to authorize this attempt.");
    const updated = await guardedTransaction(
      "game-session:" + id,
      async (t) => {
        const row = ensure(await t.gameSession.findUnique({ where: { id } }));
        if (
          row.owner !== owner &&
          (a?.childId || (row.owner !== g && row.userId !== a?.userId))
        )
          fail(404, "Game session not found.");
        const now = new Date(),
          current = shape(row).status;
        const changes: Prisma.GameSessionUncheckedUpdateInput = {
          status: current,
        };
        if (
          payload.state !== undefined &&
          ["PREVIEW_ACTIVE", "PAID_ACTIVE"].includes(current)
        )
          changes.state = payload.state;
        if (action === "continue") {
          const account = a?.childId ? a : await signedIn(req);
          if (["PAID_ACTIVE", "PAID_PAUSED"].includes(current)) return row;
          if (!["PREVIEW_EXPIRED", "PAYMENT_REQUIRED"].includes(current))
            fail(409, "This session cannot be continued.");
          if (row.childId) {
            const child = await t.child.findUnique({
              where: { id: row.childId },
            });
            if (!child?.paidEnabled)
              fail(
                403,
                "A parent needs to enable paid gameplay for this profile.",
              );
          } else if (a?.childId) {
            fail(403, "This gameplay session belongs to a different profile.");
          }
          const debit = await t.user.updateMany({
            where: {
              id: account.userId,
              credits: { gte: creditsPerGame },
            },
            data: { credits: { decrement: creditsPerGame } },
          });
          if (!debit.count)
            fail(
              409,
              `You need at least ${creditsPerGame} Gaming Credits to continue.`,
            );
          const balance = ensure(
            await t.user.findUnique({ where: { id: account.userId } }),
          ).credits;
          await t.ledger.create({
            data: {
              userId: account.userId,
              delta: -creditsPerGame,
              balance,
              reason: "GAME_SESSION",
              reference: id,
            },
          });
          Object.assign(changes, {
            userId: account.userId,
            owner: row.childId ? "child:" + row.childId : owner,
            status: "PAID_ACTIVE",
            paidUntil: new Date(now.getTime() + paidMs),
            startedAt: now,
          });
        }
        if (current === "PREVIEW_ACTIVE" && action === "pause")
          Object.assign(changes, {
            status: "PREVIEW_PAUSED",
            previewUsed: row.previewUsed + elapsed(row, now),
            startedAt: null,
          });
        if (current === "PAID_ACTIVE" && action === "pause")
          changes.status = "PAID_PAUSED";
        if (current === "PREVIEW_PAUSED" && action === "resume")
          Object.assign(changes, { status: "PREVIEW_ACTIVE", startedAt: now });
        if (current === "PAID_PAUSED" && action === "resume")
          changes.status = "PAID_ACTIVE";
        if (
          action === "complete" &&
          ["PREVIEW_ACTIVE", "PAID_ACTIVE"].includes(current) &&
          payload.score !== undefined
        )
          Object.assign(changes, {
            status: "COMPLETED",
            score: payload.score,
            startedAt: null,
            userId: row.userId ?? a?.userId,
          });
        if (
          action === "exit" &&
          [
            "PREVIEW_ACTIVE",
            "PREVIEW_PAUSED",
            "PAID_ACTIVE",
            "PAID_PAUSED",
          ].includes(current)
        )
          changes.status = "ABANDONED";
        return t.gameSession.update({ where: { id }, data: changes });
      },
    );
    res.json(shape(updated));
  });
}

import { Router, type Request } from "express";
import { z } from "zod";
import { games } from "@percepto/shared";
import { cleanPath, db, ensure, fail, prod, safeUser, signedIn } from "./core";
export const customer = Router();
const short = z.string().trim().min(2).max(100);
const body = z.string().trim().min(4).max(4000);
const slug = z
  .string()
  .refine((v) => games.some((g) => g.slug === v), "Unknown game.");
customer.get("/users/me", async (req, res) =>
  res.json(safeUser((await signedIn(req)).user)),
);
customer.patch("/users/me", async (req, res) => {
  const a = await signedIn(req),
    data = z
      .object({
        name: z.string().trim().min(2).max(40).optional(),
        leaderboard: z.boolean().optional(),
      })
      .parse(req.body);
  res.json(safeUser(await db.user.update({ where: { id: a.userId }, data })));
});
customer.get("/wallet", async (req, res) =>
  res.json({ credits: (await signedIn(req)).user.credits }),
);
customer.get("/wallet/ledger", async (req, res) => {
  const a = await signedIn(req);
  res.json(
    await db.ledger.findMany({
      where: { userId: a.userId },
      take: 100,
      orderBy: { createdAt: "desc" },
    }),
  );
});
customer.get("/users/me/history", async (req, res) => {
  const a = await signedIn(req);
  res.json(
    await db.gameSession.findMany({
      where: { userId: a.userId },
      take: 100,
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        game: true,
        status: true,
        score: true,
        childId: true,
        createdAt: true,
      },
    }),
  );
});
customer.get("/users/me/achievements", async (req, res) => {
  const a = await signedIn(req);
  const results = await db.gameSession.groupBy({
    by: ["game"],
    where: { userId: a.userId, childId: null, status: "COMPLETED" },
    _max: { score: true },
  });
  res.json(results.map((r) => ({ game: r.game, score: r._max.score })));
});
customer.get("/users/me/favorites", async (req, res) => {
  const a = await signedIn(req);
  res.json(await db.favorite.findMany({ where: { userId: a.userId } }));
});
customer.post("/users/me/favorites", async (req, res) => {
  const a = await signedIn(req),
    game = slug.parse(req.body.game),
    record = { userId: a.userId, game };
  res.json(
    await db.favorite.upsert({
      where: { userId_game: record },
      create: record,
      update: {},
    }),
  );
});
customer.delete("/users/me/favorites/:id", async (req, res) => {
  const a = await signedIn(req);
  await db.favorite.deleteMany({
    where: { userId: a.userId, game: slug.parse(req.params.id) },
  });
  res.json({ ok: true });
});
customer.get("/family/profiles", async (req, res) => {
  const a = await signedIn(req);
  res.json(await db.child.findMany({ where: { userId: a.userId } }));
});
function recentAuth(a: { reauthAt: Date | null }) {
  if (!a.reauthAt || Date.now() - a.reauthAt.getTime() > 10 * 60000)
    fail(
      403,
      "Confirm your password in Security to change purchase or family controls.",
    );
}
customer.post("/family/profiles", async (req, res) => {
  const a = await signedIn(req);
  if (!a.user.adult)
    fail(403, "An adult account is required to create family profiles.");
  recentAuth(a);
  if (prod) fail(403, "Family profiles are unavailable in this deployment.");
  const name = z.string().trim().min(2).max(30).parse(req.body.name);
  res
    .status(201)
    .json(await db.child.create({ data: { userId: a.userId, name } }));
});
customer.post("/family/profiles/:id/enter", async (req, res) => {
  const a = await signedIn(req);
  if (prod) fail(403, "Family profiles are unavailable in this deployment.");
  const child = ensure(
    await db.child.findFirst({
      where: { id: cleanPath(req), userId: a.userId },
    }),
  );
  await db.loginSession.update({
    where: { id: a.id },
    data: { childId: child.id, reauthAt: null },
  });
  res.json({ id: child.id });
});
customer.patch("/family/profiles/:id", async (req, res) => {
  const a = await signedIn(req);
  recentAuth(a);
  const data = z
    .object({
      name: z.string().trim().min(2).max(30).optional(),
      paidEnabled: z.boolean().optional(),
    })
    .parse(req.body);
  const count = await db.child.updateMany({
    where: { id: cleanPath(req), userId: a.userId },
    data,
  });
  if (!count.count) fail(404, "Child profile not found.");
  res.json({ ok: true });
});
customer.delete("/family/profiles/:id", async (req, res) => {
  const a = await signedIn(req);
  recentAuth(a);
  await db.child.deleteMany({
    where: { id: cleanPath(req), userId: a.userId },
  });
  res.json({ ok: true });
});
customer.get("/purchase-controls", async (req, res) => {
  const a = await signedIn(req);
  const { purchasesEnabled, perPurchase, dailyLimit, monthlyLimit } = a.user;
  res.json({ purchasesEnabled, perPurchase, dailyLimit, monthlyLimit });
});
customer.patch("/purchase-controls", async (req, res) => {
  const a = await signedIn(req);
  if (!a.user.adult)
    fail(403, "An adult account is required to change purchase controls.");
  recentAuth(a);
  const limit = z.number().int().min(500).max(10000000);
  const data = z
    .object({
      purchasesEnabled: z.boolean(),
      perPurchase: limit,
      dailyLimit: limit,
      monthlyLimit: limit,
    })
    .refine(
      (row) =>
        row.perPurchase <= row.dailyLimit && row.dailyLimit <= row.monthlyLimit,
      "Daily and monthly limits must cover the per-purchase limit.",
    )
    .parse(req.body);
  await db.user.update({ where: { id: a.userId }, data });
  res.json(data);
});
customer.get("/refunds", async (req, res) => {
  const a = await signedIn(req);
  res.json(
    await db.refund.findMany({
      where: { userId: a.userId },
      include: { order: { include: { quote: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  );
});
customer.get("/refunds/:id", async (req, res) => {
  const a = await signedIn(req);
  res.json(
    ensure(
      await db.refund.findFirst({
        where: { id: cleanPath(req), userId: a.userId },
        include: { order: { include: { quote: true } } },
      }),
    ),
  );
});
customer.post("/refunds", async (req, res) => {
  const a = await signedIn(req),
    data = z.object({ orderId: z.uuid(), reason: body }).parse(req.body);
  ensure(
    await db.paymentOrder.findFirst({
      where: { id: data.orderId, userId: a.userId, status: "PAID" },
    }),
    404,
    "Paid order not found.",
  );
  res
    .status(201)
    .json(await db.refund.create({ data: { ...data, userId: a.userId } }));
});
customer.get("/support/tickets", async (req, res) => {
  const a = await signedIn(req);
  res.json(
    await db.ticket.findMany({
      where: { userId: a.userId },
      include: { messages: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  );
});
async function ticket(req: Request) {
  const a = await signedIn(req);
  return ensure(
    await db.ticket.findFirst({
      where: { id: cleanPath(req), userId: a.userId },
      include: { messages: true },
    }),
  );
}
customer.get("/support/tickets/:id", async (req, res) =>
  res.json(await ticket(req)),
);
customer.post("/support/tickets", async (req, res) => {
  const a = await signedIn(req),
    data = z.object({ subject: short, body }).parse(req.body);
  res.status(201).json(
    await db.ticket.create({
      data: {
        userId: a.userId,
        subject: data.subject,
        messages: { create: { body: data.body } },
      },
    }),
  );
});
customer.post("/support/tickets/:id/messages", async (req, res) => {
  const row = await ticket(req);
  if (row.status !== "OPEN") fail(409, "This ticket is closed.");
  res.status(201).json(
    await db.ticketMessage.create({
      data: { ticketId: row.id, body: body.parse(req.body.body) },
    }),
  );
});
customer.get("/users/me/sessions", async (req, res) => {
  const a = await signedIn(req);
  const sessions = await db.loginSession.findMany({
    where: { userId: a.userId, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
    select: { id: true, createdAt: true, expiresAt: true },
  });
  res.json(
    sessions.map((s) => ({
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      current: s.id === a.id,
    })),
  );
});
customer.post("/users/me/signout-others", async (req, res) => {
  const a = await signedIn(req);
  recentAuth(a);
  await db.loginSession.deleteMany({
    where: { userId: a.userId, id: { not: a.id } },
  });
  res.json({ ok: true });
});
customer.post("/users/me/data-export", async (req, res) => {
  const a = await signedIn(req);
  recentAuth(a);
  const user = await db.user.findUnique({
    where: { id: a.userId },
    select: {
      id: true,
      email: true,
      name: true,
      verified: true,
      createdAt: true,
      credits: true,
      leaderboard: true,
      favorites: true,
      ledger: true,
      orders: { include: { quote: true } },
      tickets: { include: { messages: true } },
      children: { select: { id: true, name: true, paidEnabled: true } },
    },
  });
  res.json(user);
});

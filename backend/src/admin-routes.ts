import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { games, pricing } from "@percepto/shared";
import { admin, cleanPath, db, ensure, fail, policyVersion } from "./core";
import { providerRefund } from "./payment";
import { guardedTransaction, transaction } from "./transactions";
export const adminRoutes = Router();
adminRoutes.use(async (req, _res, next) => {
  await admin(req);
  next();
});
adminRoutes.get("/overview", async (_req, res) => {
  const [
    users,
    gameSessions,
    paidOrders,
    openTickets,
    refundRequests,
    disputes,
  ] = await Promise.all([
    db.user.count(),
    db.gameSession.count(),
    db.paymentOrder.count({ where: { status: "PAID" } }),
    db.ticket.count({ where: { status: "OPEN" } }),
    db.refund.count({ where: { status: "REQUESTED" } }),
    db.dispute.count(),
  ]);
  res.json({
    users,
    gameSessions,
    paidOrders,
    openTickets,
    refundRequests,
    disputes,
  });
});
adminRoutes.get("/users", async (req, res) => {
  const search = z.string().trim().max(128).optional().parse(req.query.q);
  res.json(
    await db.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        verified: true,
        suspended: true,
        role: true,
        credits: true,
        createdAt: true,
      },
      where: search
        ? {
            OR: [
              { email: { contains: search, mode: "insensitive" } },
              { name: { contains: search, mode: "insensitive" } },
            ],
          }
        : undefined,
      take: 100,
      orderBy: { createdAt: "desc" },
    }),
  );
});
adminRoutes.post("/users/:id/credits", async (req, res) => {
  const staff = await admin(req);
  const id = cleanPath(req);
  const { balance, previousBalance, reason } = z
    .object({
      balance: z.number().int().min(0).max(2147483647),
      previousBalance: z.number().int().min(0).max(2147483647),
      reason: z.string().trim().min(3).max(128),
    })
    .parse(req.body);

  await transaction(async (t) => {
    const user = ensure(
      await t.user.findUnique({ where: { id }, select: { credits: true } }),
    );
    if (user.credits === balance) return;
    if (user.credits !== previousBalance) {
      fail(
        409,
        "Available points changed. Check the current total and try again.",
      );
    }
    await t.user.update({ where: { id }, data: { credits: balance } });
    await t.ledger.create({
      data: {
        userId: id,
        delta: balance - user.credits,
        balance,
        reason: "Admin adjustment: " + reason,
        reference: "admin-adjustment:" + randomUUID(),
      },
    });
    await t.audit.create({
      data: {
        actor: staff.userId,
        action: "ADMIN_CREDIT_ADJUSTED",
        target: id,
      },
    });
  });
  res.json({ credits: balance });
});
adminRoutes.get("/games", (_req, res) => res.json(games));
adminRoutes.get("/game-sessions", async (_req, res) =>
  res.json(
    await db.gameSession.findMany({
      select: {
        id: true,
        game: true,
        status: true,
        score: true,
        createdAt: true,
      },
      take: 100,
      orderBy: { createdAt: "desc" },
    }),
  ),
);
adminRoutes.get("/credit-pricing", (_req, res) => res.json(pricing));
adminRoutes.get("/wallets", async (_req, res) =>
  res.json(
    await db.ledger.findMany({ take: 100, orderBy: { createdAt: "desc" } }),
  ),
);
adminRoutes.get("/payments", async (_req, res) =>
  res.json(
    await db.paymentOrder.findMany({
      include: { quote: true },
      take: 100,
      orderBy: { createdAt: "desc" },
    }),
  ),
);
adminRoutes.get("/refunds", async (_req, res) =>
  res.json(
    await db.refund.findMany({
      include: { order: { include: { quote: true } } },
      take: 100,
      orderBy: { createdAt: "desc" },
    }),
  ),
);
adminRoutes.get("/disputes", async (_req, res) =>
  res.json(
    await db.dispute.findMany({ take: 100, orderBy: { updatedAt: "desc" } }),
  ),
);
adminRoutes.get("/risk", async (_req, res) => {
  const [suspended, failedPayments, disputes] = await Promise.all([
    db.user.count({ where: { suspended: true } }),
    db.paymentOrder.count({ where: { status: "FAILED" } }),
    db.dispute.count(),
  ]);
  res.json({ suspended, failedPayments, disputes });
});
adminRoutes.get("/support", async (_req, res) =>
  res.json(
    await db.ticket.findMany({
      include: { messages: true },
      take: 100,
      orderBy: { createdAt: "desc" },
    }),
  ),
);
adminRoutes.get("/content", (_req, res) =>
  res.json({
    catalogueSize: games.length,
    brand: "Braincepto",
    tagline: "How sharp are you?",
  }),
);
adminRoutes.get("/legal", (_req, res) =>
  res.json({ purchasePolicyVersion: policyVersion }),
);
adminRoutes.get("/settings", (_req, res) =>
  res.json({
    provider: process.env.PAYMENT_PROVIDER ?? "disabled",
    livePayments: false,
  }),
);
adminRoutes.get("/audit-logs", async (_req, res) =>
  res.json(
    await db.audit.findMany({ take: 100, orderBy: { createdAt: "desc" } }),
  ),
);
adminRoutes.get("/reports", async (_req, res) => {
  const orders = await db.paymentOrder.findMany({
    where: { status: "PAID" },
    select: {
      quote: { select: { currency: true, total: true, credits: true } },
    },
  });
  res.json(
    ["USD", "EUR"].map((currency) => ({
      currency,
      orders: orders.filter((o) => o.quote.currency === currency).length,
      amountMinor: orders
        .filter((o) => o.quote.currency === currency)
        .reduce((s, o) => s + o.quote.total, 0),
    })),
  );
});
adminRoutes.patch("/users/:id", async (req, res) => {
  const a = await admin(req),
    id = cleanPath(req),
    suspended = z.boolean().parse(req.body.suspended);
  if (a.userId === id)
    fail(403, "You cannot suspend your own administrator account.");
  await transaction(async (t) => {
    await t.user.update({ where: { id }, data: { suspended } });
    if (suspended) await t.loginSession.deleteMany({ where: { userId: id } });
    await t.audit.create({
      data: {
        actor: a.userId,
        action: suspended ? "USER_SUSPENDED" : "USER_REACTIVATED",
        target: id,
      },
    });
  });
  res.json({ ok: true });
});
adminRoutes.post("/support/:id", async (req, res) => {
  const a = await admin(req),
    id = cleanPath(req),
    data = z
      .object({
        body: z.string().trim().min(2).max(4000),
        close: z.boolean().optional(),
      })
      .parse(req.body);
  await db.$transaction([
    db.ticket.update({
      where: { id },
      data: {
        status: data.close ? "CLOSED" : "OPEN",
        messages: { create: { body: data.body, staff: true } },
      },
    }),
    db.audit.create({
      data: { actor: a.userId, action: "SUPPORT_REPLIED", target: id },
    }),
  ]);
  res.json({ ok: true });
});
adminRoutes.post("/refunds/:id", async (req, res) => {
  const a = await admin(req),
    id = cleanPath(req),
    action = z.enum(["approve", "reject"]).parse(req.body.action);
  const row = ensure(
    await db.refund.findUnique({
      where: { id },
      include: { order: { include: { quote: true } } },
    }),
  );
  if (action === "reject") {
    await transaction(async (t) => {
      const result = await t.refund.updateMany({
        where: { id, status: "REQUESTED" },
        data: { status: "REJECTED" },
      });
      if (!result.count)
        fail(409, "This request is already in review or resolved.");
      await t.audit.create({
        data: { actor: a.userId, action: "REFUND_REJECTED", target: id },
      });
    });
    res.json({ ok: true });
    return;
  }
  await guardedTransaction("refund:" + id, async (t) => {
    const latest = ensure(await t.refund.findUnique({ where: { id } }));
    if (latest.status === "PROCESSING" || latest.status === "APPROVED") return;
    if (latest.status !== "REQUESTED")
      fail(409, "This request is already resolved.");
    const credits = row.order.quote.credits;
    const changed = await t.user.updateMany({
      where: { id: row.userId, credits: { gte: credits } },
      data: { credits: { decrement: credits } },
    });
    if (!changed.count)
      fail(
        409,
        "The customer has already spent some of the points from this purchase.",
      );
    const user = ensure(await t.user.findUnique({ where: { id: row.userId } }));
    await t.ledger.create({
      data: {
        userId: row.userId,
        delta: -credits,
        balance: user.credits,
        reason: "REFUND",
        reference: "refund:" + id,
      },
    });
    await t.refund.update({ where: { id }, data: { status: "PROCESSING" } });
  });
  if (row.status !== "APPROVED") await providerRefund(row.order);
  await transaction(async (t) => {
    const changed = await t.refund.updateMany({
      where: { id, status: "PROCESSING" },
      data: { status: "APPROVED" },
    });
    if (!changed.count) return;
    await t.paymentOrder.update({
      where: { id: row.orderId },
      data: { status: "REFUNDED" },
    });
    await t.audit.create({
      data: { actor: a.userId, action: "REFUND_APPROVED", target: id },
    });
  });
  res.json({ ok: true });
});

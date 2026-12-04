import { Router, type Request } from "express";
import Stripe from "stripe";
import { verify } from "@node-rs/argon2";
import { z } from "zod";
import { pricing, quote } from "@percepto/shared";
import {
  cleanPath,
  db,
  ensure,
  fail,
  origin,
  policyVersion,
  prod,
  signedIn,
} from "./core";
import { guardedTransaction } from "./transactions";
export const pay = Router();
const provider = process.env.PAYMENT_PROVIDER ?? "disabled";
if (!["disabled", "mock", "stripe"].includes(provider))
  throw new Error("Unknown payment provider.");
if (prod && provider !== "disabled")
  throw new Error("Production payments are disabled.");
const stripeKey = process.env.STRIPE_SECRET_KEY ?? "";
const webhookKey = process.env.STRIPE_WEBHOOK_SECRET ?? "";
if (
  provider === "stripe" &&
  (!/^(sk|rk)_test_/.test(stripeKey) || !webhookKey.startsWith("whsec_"))
)
  throw new Error(
    "Stripe requires test credentials and a webhook signing secret.",
  );
const stripe = provider === "stripe" ? new Stripe(stripeKey) : null;
const ownOrder = async (req: Request) => {
  const a = await signedIn(req);
  return ensure(
    await db.paymentOrder.findFirst({
      where: { id: cleanPath(req), userId: a.userId },
      include: { quote: true },
    }),
  );
};
async function purchaser(req: Request) {
  const a = await signedIn(req);
  if (!a.user.verified || !a.user.adult || !a.user.purchasesEnabled)
    fail(
      403,
      "Purchases require a verified, eligible adult account with purchases enabled.",
    );
  if (provider === "disabled") fail(503, "Checkout is currently unavailable.");
  return a;
}
export async function fulfill({
  id,
  ref,
  intent,
  amount,
  currency,
  event,
  method,
}: {
  id: string;
  ref: string;
  intent?: string;
  amount: number;
  currency: string;
  event: string;
  method: string;
}) {
  return guardedTransaction("payment:" + id, async (t) => {
    const order = ensure(
      await t.paymentOrder.findUnique({
        where: { id },
        include: { quote: true },
      }),
    );
    if (
      order.provider !== method ||
      order.quote.total !== amount ||
      order.quote.currency !== currency.toUpperCase() ||
      (order.providerRef && order.providerRef !== ref)
    )
      fail(409, "Payment amount or reference mismatch.");
    if (order.status === "PAID" || order.status === "REFUNDED") return order;
    if (order.status !== "PENDING")
      fail(409, "This order cannot be fulfilled.");
    await t.webhookEvent.create({
      data: { id: event, provider: method, type: "PAID" },
    });
    const user = await t.user.update({
      where: { id: order.userId },
      data: { credits: { increment: order.quote.credits } },
    });
    await t.ledger.create({
      data: {
        userId: user.id,
        delta: order.quote.credits,
        balance: user.credits,
        reason: "PURCHASE",
        reference: order.id,
      },
    });
    return t.paymentOrder.update({
      where: { id },
      data: {
        status: "PAID",
        paidAt: new Date(),
        providerRef: ref,
        providerRefKey: ref,
        paymentIntent: intent,
        paymentIntentKey: intent,
      },
    });
  });
}
pay.get("/pricing/config", (_req, res) =>
  res.json({
    ...pricing,
    currencies: ["USD", "EUR"],
    available: provider !== "disabled",
  }),
);
pay.post("/pricing/quote", async (req, res) => {
  const a = await purchaser(req),
    data = z
      .object({ amount: z.number().int(), currency: z.enum(["USD", "EUR"]) })
      .parse(req.body);
  let calculated;
  try {
    calculated = quote(data.amount, data.currency);
  } catch {
    fail(400, "Choose a purchase from 5 to 500 in steps of 5.");
  }
  const q = calculated!;
  const row = await db.quote.create({
    data: {
      userId: a.userId,
      amount: q.amount,
      currency: q.currency,
      credits: q.credits,
      tax: 0,
      total: q.amount,
      version: pricing.version,
      expiresAt: new Date(Date.now() + 15 * 60000),
    },
  });
  res.status(201).json(row);
});
pay.post("/purchase-authorizations", async (req, res) => {
  const a = await purchaser(req);
  const { quoteId, password } = z
    .object({ quoteId: z.uuid(), password: z.string().max(128) })
    .parse(req.body);
  if (!(await verify(a.user.password, password)))
    fail(401, "Check your password.");
  const q = ensure(
    await db.quote.findFirst({
      where: { id: quoteId, userId: a.userId, expiresAt: { gt: new Date() } },
    }),
    409,
    "Request a fresh quote.",
  );
  const authorization = await db.purchaseAuthorization.upsert({
    where: { quoteId },
    create: { quoteId, loginId: a.id, expiresAt: q.expiresAt, usedAt: null },
    update: { loginId: a.id, expiresAt: q.expiresAt },
  });
  if (authorization.usedAt) fail(409, "This authorization has been used.");
  res.status(201).json({ id: authorization.id });
});
pay.get("/pricing/quotes/:id", async (req, res) => {
  const a = await signedIn(req);
  res.json(
    ensure(
      await db.quote.findFirst({
        where: { id: cleanPath(req), userId: a.userId },
      }),
    ),
  );
});
pay.post("/payments/checkout", async (req, res) => {
  const a = await purchaser(req),
    { quoteId, accepted, authorizationId } = z
      .object({
        quoteId: z.uuid(),
        accepted: z.literal(true),
        authorizationId: z.uuid(),
      })
      .parse(req.body);
  const q = ensure(
    await db.quote.findFirst({ where: { id: quoteId, userId: a.userId } }),
  );
  const row = await guardedTransaction("checkout:" + a.userId, async (t) => {
    const prior = await t.paymentOrder.findUnique({ where: { quoteId } });
    if (prior) return prior;
    if (q.expiresAt <= new Date() || q.version !== pricing.version)
      fail(409, "This quote expired. Request a new quote.");
    const now = new Date();
    const authorization = await t.purchaseAuthorization.updateMany({
      where: {
        id: authorizationId,
        quoteId,
        loginId: a.id,
        expiresAt: { gt: now },
        usedAt: null,
      },
      data: { usedAt: now },
    });
    if (!authorization.count) fail(403, "Authenticate this purchase again.");
    const account = ensure(
      await t.user.findUnique({ where: { id: a.userId } }),
    );
    const day = new Date(now);
    day.setUTCHours(0, 0, 0, 0);
    const month = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
    );
    const orders = await t.paymentOrder.findMany({
      where: {
        userId: a.userId,
        status: { in: ["PENDING", "PAID", "REFUNDED"] },
        createdAt: { gte: month },
      },
      include: { quote: true },
    });
    // Test spending limits aggregate nominal USD/EUR minor units in one budget.
    const total = (date: Date) =>
      orders
        .filter((o) => o.createdAt >= date)
        .reduce((sum, o) => sum + o.quote.total, 0);
    if (
      !account.purchasesEnabled ||
      q.total > account.perPurchase ||
      total(day) + q.total > account.dailyLimit ||
      total(month) + q.total > account.monthlyLimit
    )
      fail(403, "This order exceeds your configured spending controls.");
    return t.paymentOrder.create({
      data: {
        quoteId,
        userId: a.userId,
        providerRef: null,
        provider,
        acceptedVersion: accepted ? policyVersion : 0,
      },
    });
  });
  if (row.provider !== provider)
    fail(409, "The checkout provider changed. Request a new quote.");
  if (row.status === "PAID") {
    res.json({ id: row.id, url: "/payment/success?order=" + row.id });
    return;
  }
  if (stripe) {
    const session = row.providerRef
      ? await stripe.checkout.sessions.retrieve(row.providerRef)
      : await stripe.checkout.sessions.create(
          {
            mode: "payment",
            payment_method_types: ["card"],
            client_reference_id: row.id,
            line_items: [
              {
                quantity: 1,
                price_data: {
                  currency: q.currency.toLowerCase(),
                  unit_amount: q.total,
                  product_data: {
                    name:
                      q.credits.toLocaleString() + " Braincepto Gaming Credits",
                  },
                },
              },
            ],
            payment_intent_data: { metadata: { perceptoOrder: row.id } },
            success_url: origin + "/payment/processing?order=" + row.id,
            cancel_url: origin + "/payment/cancelled?order=" + row.id,
            customer_email: a.user.email,
          },
          { idempotencyKey: row.id },
        );
    await db.paymentOrder.updateMany({
      where: { id: row.id, providerRef: null },
      data: { providerRef: session.id, providerRefKey: session.id },
    });
    res.json({
      id: row.id,
      url: ensure(
        session.url,
        409,
        "This checkout session is unavailable. Request a new quote.",
      ),
    });
    return;
  }
  res.json({ id: row.id, url: "/payment/processing?order=" + row.id });
});
pay.get("/payments/history", async (req, res) => {
  const a = await signedIn(req);
  res.json(
    await db.paymentOrder.findMany({
      where: { userId: a.userId },
      include: { quote: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  );
});
pay.get("/payments/orders/:id", async (req, res) =>
  res.json(await ownOrder(req)),
);
pay.get("/payments/receipts/:id", async (req, res) => {
  const order = await ownOrder(req);
  if (!order.paidAt) fail(404, "This receipt is not available.");
  res.json(order);
});
pay.post("/payments/mock/:id", async (req, res) => {
  if (provider !== "mock" || prod) fail(404, "Payment provider unavailable.");
  const row = await ownOrder(req);
  const action = z
    .enum(["approve", "decline", "cancel"])
    .parse(req.body.action);
  if (action === "approve")
    await fulfill({
      id: row.id,
      ref: "mock-" + row.id,
      amount: row.quote.total,
      currency: row.quote.currency,
      event: "mock-" + row.id,
      method: "mock",
    });
  else
    await db.paymentOrder.updateMany({
      where: { id: row.id, status: "PENDING" },
      data: { status: action === "cancel" ? "CANCELLED" : "FAILED" },
    });
  res.json({ ok: true });
});
export async function stripeEvent(body: Buffer, signature: string) {
  if (!stripe) fail(404, "Payment provider unavailable.");
  let event: Stripe.Event;
  try {
    event = stripe!.webhooks.constructEvent(body, signature, webhookKey);
  } catch {
    throw Object.assign(new Error("Invalid payment webhook signature."), {
      status: 400,
    });
  }
  if (event.livemode) fail(400, "Live events are disabled.");
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = await stripe!.checkout.sessions.retrieve(
        event.data.object.id,
      );
      if (
        session.livemode ||
        session.mode !== "payment" ||
        session.payment_status !== "paid"
      )
        return;
      await fulfill({
        id: z.uuid().parse(session.client_reference_id),
        ref: session.id,
        intent:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : undefined,
        amount: ensure(session.amount_total),
        currency: ensure(session.currency),
        event: event.id,
        method: "stripe",
      });
      return;
    }
    case "checkout.session.expired":
    case "checkout.session.async_payment_failed": {
      await db.paymentOrder.updateMany({
        where: {
          provider: "stripe",
          providerRef: event.data.object.id,
          status: "PENDING",
        },
        data: {
          status:
            event.type === "checkout.session.expired" ? "CANCELLED" : "FAILED",
        },
      });
      return;
    }
    case "charge.dispute.created":
    case "charge.dispute.updated":
    case "charge.dispute.closed": {
      const dispute = event.data.object,
        paymentIntent =
          typeof dispute.payment_intent === "string"
            ? dispute.payment_intent
            : dispute.payment_intent?.id;
      if (
        !paymentIntent ||
        !(await db.paymentOrder.findUnique({
          where: { paymentIntentKey: paymentIntent },
        }))
      )
        return;
      const latest = await stripe!.disputes.retrieve(dispute.id);
      const data = {
        paymentIntent,
        status: latest.status,
        amount: latest.amount,
        currency: latest.currency.toUpperCase(),
        reason: latest.reason,
      };
      await db.dispute.upsert({
        where: { id: latest.id },
        create: { id: latest.id, ...data },
        update: data,
      });
    }
  }
}
export async function providerRefund(order: {
  id: string;
  provider: string;
  paymentIntent: string | null;
}) {
  if (order.provider === "mock" && provider === "mock" && !prod) return;
  if (order.provider === "stripe" && stripe && order.paymentIntent) {
    const refund = await stripe.refunds.create(
      { payment_intent: order.paymentIntent },
      { idempotencyKey: "refund-" + order.id },
    );
    if (refund.status !== "succeeded")
      fail(
        409,
        "The provider refund has not completed. Review the provider record before retrying.",
      );
    return;
  }
  fail(503, "The payment provider for this refund is unavailable.");
}

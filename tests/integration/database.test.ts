import { randomBytes } from "node:crypto";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { creditsPerGame, previewMs } from "@percepto/shared";
const testUrl = process.env.PERCEPTO_TEST_DATABASE_URL;
const enabled = !!testUrl;
describe.runIf(enabled)("isolated MongoDB account and payment journey", () => {
  const email = "test-" + randomBytes(7).toString("hex") + "@percepto.test";
  const password = randomBytes(18).toString("hex");
  let agent: ReturnType<typeof request.agent>, csrf: string, id: string;
  let app: ReturnType<typeof import("../../backend/src/app").createApp>;
  let db: typeof import("../../backend/src/core").db;
  let hashToken: typeof import("../../backend/src/core").hashToken;
  let usd: string, eur: string, attempt: string;
  const post = (path: string, data: unknown = {}) =>
    agent
      .post("/api/v1" + path)
      .set("X-CSRF-Token", csrf)
      .send(data as object);
  beforeAll(async () => {
    if (!/percepto_test(?:\?|$)/.test(testUrl ?? ""))
      throw new Error("Use a dedicated percepto_test database.");
    process.env.DATABASE_URL = testUrl;
    process.env.PAYMENT_PROVIDER = "mock";
    ({ db, hashToken } = await import("../../backend/src/core"));
    app = (await import("../../backend/src/app")).createApp();
    agent = request.agent(app);
    const me = await agent.get("/api/v1/auth/me").expect(200);
    csrf = me.body.csrf;
  });
  afterAll(async () => {
    await db?.$disconnect();
  });
  it("registers and signs in without verification, then verifies separately for purchases", async () => {
    await post("/auth/register", {
      email,
      password,
      adult: true,
      accepted: true,
    }).expect(201);
    id = (await db.user.findUniqueOrThrow({ where: { email } })).id;
    expect(await db.token.count({ where: { userId: id } })).toBe(0);
    const login = await post("/auth/login", { email, password }).expect(200);
    expect(login.body.user).toMatchObject({ name: "Player", verified: false });
    await post("/pricing/quote", { amount: 500, currency: "USD" }).expect(403);
    const token = randomBytes(32).toString("base64url");
    await db.token.create({
      data: {
        id: hashToken(token),
        userId: id,
        purpose: "verify-email",
        expiresAt: new Date(Date.now() + 60000),
      },
    });
    await post("/auth/verify-email", { token }).expect(200);
    await post("/auth/verify-email", { token }).expect(400);
    await post("/pricing/quote", { amount: 500, currency: "USD" }).expect(403);
    await agent
      .patch("/api/v1/purchase-controls")
      .set("X-CSRF-Token", csrf)
      .send({
        purchasesEnabled: true,
        perPurchase: 50000,
        dailyLimit: 50000,
        monthlyLimit: 100000,
      })
      .expect(200);
  });
  it("registers a player aged 15–17 with a display name and limits adult controls", async () => {
    const teen = request.agent(app);
    const token = (await teen.get("/api/v1/auth/me").expect(200)).body.csrf;
    const address = "teen-" + randomBytes(7).toString("hex") + "@percepto.test";
    const account = {
      email: address,
      password,
      name: "Puzzle Player",
      adult: false,
      accepted: true,
    };
    await teen
      .post("/api/v1/auth/register")
      .set("X-CSRF-Token", token)
      .send(account)
      .expect(400);
    await teen
      .post("/api/v1/auth/register")
      .set("X-CSRF-Token", token)
      .send({ ...account, minimumAge: true })
      .expect(201);
    expect(
      await db.user.findUnique({ where: { email: address } }),
    ).toMatchObject({ adult: false, name: "Puzzle Player" });
    const login = await teen
      .post("/api/v1/auth/login")
      .set("X-CSRF-Token", token)
      .send({ email: address, password })
      .expect(200);
    expect(login.body.user.name).toBe("Puzzle Player");
    await teen
      .patch("/api/v1/purchase-controls")
      .set("X-CSRF-Token", token)
      .send({ purchasesEnabled: true })
      .expect(403);
    await teen
      .post("/api/v1/family/profiles")
      .set("X-CSRF-Token", token)
      .send({ name: "Child profile" })
      .expect(403);
  });
  async function order(amount: number, currency: string) {
    const q = (await post("/pricing/quote", { amount, currency }).expect(201))
      .body;
    expect(q).toMatchObject({
      credits: amount,
      currency,
      total: amount,
      tax: 0,
    });
    const a = (
      await post("/purchase-authorizations", {
        quoteId: q.id,
        password,
      }).expect(201)
    ).body;
    const data = { quoteId: q.id, authorizationId: a.id, accepted: true };
    const o = (await post("/payments/checkout", data).expect(200)).body;
    const repeat = (await post("/payments/checkout", data).expect(200)).body;
    expect(o.id).toBe(repeat.id);
    return o.id as string;
  }
  it("validates pricing, rejects stale quotes, and fulfills USD and EUR once each", async () => {
    await post("/pricing/quote", { amount: 501, currency: "USD" }).expect(400);
    const expired = (
      await post("/pricing/quote", { amount: 500, currency: "USD" }).expect(201)
    ).body;
    await db.quote.update({
      where: { id: expired.id },
      data: { expiresAt: new Date(0) },
    });
    await post("/purchase-authorizations", {
      quoteId: expired.id,
      password,
    }).expect(409);
    usd = await order(500, "USD");
    eur = await order(1000, "EUR");
    await Promise.all([
      post("/payments/mock/" + usd, { action: "approve" }).expect(200),
      post("/payments/mock/" + usd, { action: "approve" }).expect(200),
      post("/payments/mock/" + eur, { action: "approve" }).expect(200),
    ]);
    const wallet = (await agent.get("/api/v1/wallet").expect(200)).body;
    expect(wallet.credits).toBe(1500);
    expect(
      (await agent.get("/api/v1/payments/receipts/" + eur).expect(200)).body
        .quote.currency,
    ).toBe("EUR");
  });
  it("preserves preview state, expires the preview, and charges once under concurrency", async () => {
    const [start, duplicate] = await Promise.all([
      post("/games/water-works/preview", { difficulty: 0 }).expect(200),
      post("/games/water-works/preview", { difficulty: 0 }).expect(200),
    ]);
    attempt = start.body.id;
    expect(start.body.remaining).toBeGreaterThan(previewMs - 1000);
    expect(start.body.remaining).toBeLessThanOrEqual(previewMs);
    expect(duplicate.body.id).toBe(attempt);
    const paused = (
      await post("/sessions/" + attempt + "/pause", {
        state: { rotations: [1, 2, 3] },
      }).expect(200)
    ).body;
    expect(paused.status).toBe("PREVIEW_PAUSED");
    expect(paused.state).toEqual({ rotations: [1, 2, 3] });
    await post("/sessions/" + attempt + "/resume").expect(200);
    await db.gameSession.update({
      where: { id: attempt },
      data: { startedAt: new Date(Date.now() - 30000) },
    });
    const stillPlaying = (
      await agent.get("/api/v1/sessions/" + attempt).expect(200)
    ).body;
    expect(stillPlaying.status).toBe("PREVIEW_ACTIVE");
    expect(stillPlaying.remaining).toBeGreaterThan(8000);
    await db.gameSession.update({
      where: { id: attempt },
      data: { startedAt: new Date(Date.now() - previewMs - 1) },
    });
    const expired = (await agent.get("/api/v1/sessions/" + attempt).expect(200))
      .body;
    expect(expired).toMatchObject({
      status: "PREVIEW_EXPIRED",
      remaining: 0,
      state: { rotations: [1, 2, 3] },
    });
    await Promise.all([
      post("/sessions/" + attempt + "/continue").expect(200),
      post("/sessions/" + attempt + "/continue").expect(200),
    ]);
    expect((await agent.get("/api/v1/wallet").expect(200)).body.credits).toBe(
      1475,
    );
    await post("/sessions/" + attempt + "/complete", { score: 420 }).expect(
      200,
    );
    expect(
      (await agent.get("/api/v1/users/me/history").expect(200)).body[0],
    ).toMatchObject({ status: "COMPLETED", score: 420 });
  });
  it("keeps a child-mode session out of checkout and parent settings", async () => {
    const child = (
      await post("/family/profiles", { name: "Child test" }).expect(201)
    ).body;
    await post("/family/profiles/" + child.id + "/enter").expect(200);
    await post("/pricing/quote", { amount: 500, currency: "USD" }).expect(403);
    await agent.get("/api/v1/payments/history").expect(403);
    await agent.get("/api/v1/purchase-controls").expect(403);
    await post("/auth/leave-child", { password: "incorrect" }).expect(401);
    await post("/auth/leave-child", { password }).expect(200);
  });
  async function createStaff() {
    const adminEmail =
      "admin-" + randomBytes(7).toString("hex") + "@percepto.test";
    const credential = await db.user.findUniqueOrThrow({ where: { id } });
    await db.user.create({
      data: {
        email: adminEmail,
        name: "QA admin",
        password: credential.password,
        adult: true,
        verified: true,
        role: "ADMIN",
        policyVersion: 1,
      },
    });
    const staff = request.agent(app);
    const headers = (await staff.get("/api/v1/auth/me").expect(200)).body.csrf;
    const staffPost = (path: string, data: object) =>
      staff
        .post("/api/v1" + path)
        .set("X-CSRF-Token", headers)
        .send(data);
    return { adminEmail, staffPost };
  }
  it("lets an unverified player spend credits added by an admin", async () => {
    const player = request.agent(app);
    const token = (await player.get("/api/v1/auth/me").expect(200)).body.csrf;
    const address = "funded-" + randomBytes(7).toString("hex") + "@percepto.test";
    const playerPost = (path: string, data: object = {}) =>
      player.post("/api/v1" + path).set("X-CSRF-Token", token).send(data);
    await playerPost("/auth/register", {
      email: address,
      password,
      adult: true,
      accepted: true,
    }).expect(201);
    const user = await db.user.update({
      where: { email: address },
      data: { purchasesEnabled: true },
    });
    const { adminEmail, staffPost } = await createStaff();
    await staffPost("/auth/login", { email: adminEmail, password }).expect(200);
    await staffPost("/admin/users/" + user.id + "/credits", {
      balance: 10000,
      previousBalance: 0,
      reason: "Gameplay credit grant",
    }).expect(200, { credits: 10000 });
    const login = await playerPost("/auth/login", {
      email: address,
      password,
    }).expect(200);
    expect(login.body.user).toMatchObject({ verified: false, credits: 10000 });
    await playerPost("/pricing/quote", {
      amount: 500,
      currency: "USD",
    }).expect(403);

    const { id: sessionId } = (
      await playerPost("/games/water-works/preview", { difficulty: 0 }).expect(
        200,
      )
    ).body;
    await db.gameSession.update({
      where: { id: sessionId },
      data: { startedAt: new Date(Date.now() - previewMs - 1) },
    });
    const continuePath = "/sessions/" + sessionId + "/continue";
    const results = await Promise.all([
      playerPost(continuePath).expect(200),
      playerPost(continuePath).expect(200),
    ]);
    for (const result of results)
      expect(result.body).toMatchObject({
        id: sessionId,
        status: "PAID_ACTIVE",
      });
    expect((await player.get("/api/v1/wallet").expect(200)).body.credits).toBe(
      10000 - creditsPerGame,
    );
    expect(
      await db.ledger.findMany({
        where: { userId: user.id, reason: "GAME_SESSION" },
      }),
    ).toMatchObject([
      { delta: -creditsPerGame, reason: "GAME_SESSION", reference: sessionId },
    ]);
  });
  it("signs in admins by email or username with a password and refunds in the original currency", async () => {
    const refund = (
      await post("/refunds", {
        orderId: eur,
        reason: "Sandbox verification",
      }).expect(201)
    ).body;
    const { adminEmail, staffPost } = await createStaff();
    process.env.ADMIN_EMAIL = adminEmail;
    process.env.ADMIN_USERNAME = "admin";
    await staffPost("/auth/login", {
      username: "admin",
      password: password + "-wrong",
    }).expect(401);
    await staffPost("/auth/login", {
      email: adminEmail,
      password,
    }).expect(200);
    await staffPost("/auth/logout", {}).expect(200);
    await staffPost("/auth/login", {
      username: "admin",
      password,
    }).expect(200);
    await staffPost("/admin/refunds/" + refund.id, {
      action: "approve",
    }).expect(200);
    const receipt = (
      await agent.get("/api/v1/payments/receipts/" + eur).expect(200)
    ).body;
    expect(receipt).toMatchObject({
      status: "REFUNDED",
      quote: { currency: "EUR", total: 1000 },
    });
    expect((await agent.get("/api/v1/wallet").expect(200)).body.credits).toBe(
      475,
    );
    const adjustment = {
      balance: 600,
      previousBalance: 475,
      reason: "Test credit adjustment",
    };
    const path = "/admin/users/" + id + "/credits";
    await post(path, adjustment).expect(403);
    await staffPost(path, { ...adjustment, balance: -1 }).expect(400);
    await staffPost(path, adjustment).expect(200, { credits: 600 });
    await staffPost(path, adjustment).expect(200, { credits: 600 });
    await staffPost(path, { ...adjustment, balance: 700 }).expect(409);
    expect((await agent.get("/api/v1/wallet").expect(200)).body.credits).toBe(
      600,
    );
    expect(
      await db.ledger.findMany({
        where: {
          userId: id,
          reason: "Admin adjustment: Test credit adjustment",
        },
      }),
    ).toMatchObject([{ delta: 125, balance: 600 }]);
    expect(
      await db.audit.count({
        where: { target: id, action: "ADMIN_CREDIT_ADJUSTED" },
      }),
    ).toBe(1);
  });
});

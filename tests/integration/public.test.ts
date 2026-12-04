import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../../backend/src/app";
import { db } from "../../backend/src/core";
const app = createApp();
describe("public API and authorization middleware", () => {
  it("reports unavailable MongoDB as unhealthy and recovers when the connection returns", async () => {
    const ping = vi.spyOn(db, "$runCommandRaw");
    ping.mockRejectedValueOnce(new Error("Database connection unavailable"));
    ping.mockResolvedValueOnce({ ok: 1 });
    try {
      await request(app).get("/api/ready").expect(503);
      await request(app).get("/api/ready").expect(200, { ready: true });
    } finally {
      ping.mockRestore();
    }
  });
  it("exposes the public game catalogue", async () => {
    const response = await request(app).get("/api/v1/games").expect(200);
    expect(response.body).toHaveLength(25);
  });
  it("requires CSRF for state changes and login for wallet and admin access", async () => {
    await request(app).post("/api/v1/auth/logout").send({}).expect(403);
    await request(app).get("/api/v1/wallet").expect(401);
    await request(app).get("/api/v1/admin/overview").expect(401);
  });
  it("rejects an invalid guest request before creating a session", async () => {
    const guest = request.agent(app),
      me = await guest.get("/api/v1/auth/me").expect(200);
    await guest
      .post("/api/v1/games/water-works/preview")
      .set("X-CSRF-Token", me.body.csrf)
      .send({ difficulty: 3 })
      .expect(400);
  });
});
